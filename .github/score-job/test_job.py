"""Tests for the automatic score job. Run with: python -m pytest .github/score-job -q"""
import json, os, subprocess, sys, tempfile

sys.path.insert(0, os.path.dirname(__file__))
import job, publish


# ---------- which places a run draws ----------

def test_queue_from_web_app_reply():
    reply = json.dumps({"places": [{"name": "A", "city": "X", "lat": 1, "lon": 2, "slug": "a"}]})
    assert job.parse_queue(reply) == [{"name": "A", "city": "X", "lat": 1.0, "lon": 2.0, "slug": "a"}]


def test_queue_drops_places_without_a_usable_slug_or_position():
    reply = json.dumps({"places": [
        {"name": "A", "city": "X", "lat": 1, "lon": 2, "slug": "a"},
        {"name": "B", "city": "Y", "lat": None, "lon": 2, "slug": "b"},
        {"name": "C", "city": "Z", "lat": 1, "lon": 2, "slug": "../c"},
        {"name": "D", "city": "Z", "lat": 1, "lon": 2, "slug": ""},
    ]})
    assert [p["slug"] for p in job.parse_queue(reply)] == ["a"]


def test_each_run_takes_its_own_share_and_skips_drawn_places():
    q = [{"slug": s} for s in "abcdef"]
    assert [p["slug"] for p in job.select_todo(q, have={"c"}, shard=0, shards=2)] == ["a", "e"]
    assert [p["slug"] for p in job.select_todo(q, have={"c"}, shard=1, shards=2)] == ["b", "d", "f"]


# ---------- what gets published ----------

def test_only_new_score_images_are_published():
    names = ["scores/new.png", "scores/email/new.png", "index.html", "scores/notes.txt",
             "scores/sub/deep.png", "data/institutions.json", ".github/score-job/job.py"]
    assert publish.score_files(names) == ["scores/email/new.png", "scores/new.png"]


def _git(repo, *a):
    return subprocess.run(["git", *a], cwd=repo, check=True, capture_output=True, text=True).stdout.strip()


def test_publish_tree_is_live_site_plus_new_images_only():
    """main has unpublished page work and a new score; only the score goes on top of what is live."""
    repo = tempfile.mkdtemp()
    _git(repo, "init", "-q")
    _git(repo, "config", "user.email", "t@t"); _git(repo, "config", "user.name", "t")
    os.makedirs(os.path.join(repo, "scores", "email"))
    open(os.path.join(repo, "index.html"), "w").write("live")
    open(os.path.join(repo, "scores", "old.png"), "w").write("old")
    _git(repo, "add", "-A"); _git(repo, "commit", "-qm", "live")
    _git(repo, "branch", "published")
    open(os.path.join(repo, "index.html"), "w").write("unfinished work")
    open(os.path.join(repo, "scores", "new.png"), "w").write("new")
    open(os.path.join(repo, "scores", "email", "new.png"), "w").write("new small")
    _git(repo, "add", "-A"); _git(repo, "commit", "-qm", "work")
    tree, added = publish.build_tree(repo, "published", "HEAD")
    assert added == ["scores/email/new.png", "scores/new.png"]
    files = _git(repo, "ls-tree", "-r", "--name-only", tree).split("\n")
    assert sorted(files) == ["index.html", "scores/email/new.png", "scores/new.png", "scores/old.png"]
    assert _git(repo, "show", tree + ":index.html") == "live"


def test_nothing_new_means_nothing_to_publish():
    repo = tempfile.mkdtemp()
    _git(repo, "init", "-q")
    _git(repo, "config", "user.email", "t@t"); _git(repo, "config", "user.name", "t")
    open(os.path.join(repo, "index.html"), "w").write("live")
    _git(repo, "add", "-A"); _git(repo, "commit", "-qm", "live")
    _git(repo, "branch", "published")
    assert publish.build_tree(repo, "published", "HEAD") == (None, [])


# ---------- redrawing scores that were drawn wrongly ----------

def test_places_marked_redraw_are_drawn_again_even_though_drawn():
    q = [{"slug": "a"}, {"slug": "b", "redraw": True}, {"slug": "c"}]
    assert [p["slug"] for p in job.select_todo(q, have={"a", "b"}, shard=0, shards=1)] == ["b", "c"]


def test_redrawn_score_images_are_published_too():
    """A score image that changed on main replaces the live one; other changed files still wait."""
    repo = tempfile.mkdtemp()
    _git(repo, "init", "-q")
    _git(repo, "config", "user.email", "t@t"); _git(repo, "config", "user.name", "t")
    os.makedirs(os.path.join(repo, "scores", "email"))
    open(os.path.join(repo, "index.html"), "w").write("live")
    open(os.path.join(repo, "scores", "old.png"), "w").write("broken")
    _git(repo, "add", "-A"); _git(repo, "commit", "-qm", "live")
    _git(repo, "branch", "published")
    open(os.path.join(repo, "index.html"), "w").write("unfinished work")
    open(os.path.join(repo, "scores", "old.png"), "w").write("fixed")
    _git(repo, "add", "-A"); _git(repo, "commit", "-qm", "work")
    tree, added = publish.build_tree(repo, "published", "HEAD")
    assert added == ["scores/old.png"]
    assert _git(repo, "show", tree + ":scores/old.png") == "fixed"
    assert _git(repo, "show", tree + ":index.html") == "live"


def test_redraw_list_is_added_to_the_queue_and_cleared_once_drawn(tmp_path, monkeypatch):
    monkeypatch.setattr(job, "JOB", str(tmp_path))
    (tmp_path / "places.json").write_text(json.dumps([{"slug": "new"}]))
    (tmp_path / "redraw.json").write_text(json.dumps([{"slug": "old", "name": "Old", "city": "X", "lat": 1, "lon": 2}]))
    q = job.load_queue()
    assert [(p["slug"], bool(p.get("redraw"))) for p in q] == [("new", False), ("old", True)]
    job.clear_redrawn(["old"])
    assert json.loads((tmp_path / "redraw.json").read_text()) == []


# ---------- size of new scores, and scores removed for good ----------

def test_new_score_is_email_size_at_both_addresses_and_keeps_its_colours(tmp_path):
    from PIL import Image
    im = Image.new("RGB", (3000, 2121), "white")
    from PIL import ImageDraw
    d = ImageDraw.Draw(im)
    d.rectangle((0, 1000, 2999, 1008), fill=(31, 64, 230))     # a blue line, as thick as a score's
    d.rectangle((0, 1200, 2999, 1208), fill=(240, 110, 20))    # an orange one
    import io
    buf = io.BytesIO(); im.save(buf, "PNG")
    files = job.render("x", buf.getvalue(), str(tmp_path))
    full = Image.open(tmp_path / files[0])
    email = Image.open(tmp_path / files[1])
    assert email.size == (1200, 848)
    # the full size address holds the very same picture as the email copy, so it is stored once
    assert (tmp_path / files[0]).read_bytes() == (tmp_path / files[1]).read_bytes()
    cols = {c for _, c in full.convert("RGB").getcolors(1 << 20)}
    assert any(b > 150 and r < 120 for r, g, b in cols), "blue kept"
    assert any(r > 180 and b < 100 for r, g, b in cols), "orange kept"


def test_removed_scores_are_never_drawn_again(tmp_path, monkeypatch):
    monkeypatch.setattr(job, "JOB", str(tmp_path))
    json.dump(["gone"], open(tmp_path / "removed.json", "w"))
    q = [{"slug": s} for s in ["gone", "new"]]
    assert [p["slug"] for p in job.select_todo(q, have=job.load_removed(), shard=0, shards=1)] == ["new"]
    assert job.load_removed() == {"gone"}


def test_a_place_with_only_its_email_copy_counts_as_drawn(tmp_path, monkeypatch):
    os.makedirs(tmp_path / "scores" / "email")
    (tmp_path / "scores" / "email" / "trimmed.png").write_bytes(b"x")
    (tmp_path / "scores" / "both.png").write_bytes(b"x"); (tmp_path / "scores" / "email" / "both.png").write_bytes(b"x")
    assert job.drawn(str(tmp_path)) == {"trimmed", "both"}
