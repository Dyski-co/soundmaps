"""Tests for the China page and its daily map picture. Run with: python -m pytest .github/china-map -q"""
import os, re, subprocess, sys, tempfile

HERE = os.path.dirname(__file__)
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
sys.path.insert(0, HERE)
import publish_map, snap

PAGE = os.path.join(ROOT, "china.html")


def page():
    return open(PAGE, encoding="utf-8").read()


# ---------- the page has to load inside China ----------

def test_page_exists():
    assert os.path.exists(PAGE)


def test_page_loads_nothing_from_blocked_or_shaky_services():
    blocked = ["google", "gstatic", "jsdelivr", "unpkg", "cdnjs", "cloudflare", "openfreemap", "nominatim"]
    html = page().lower()
    for b in blocked:
        assert b not in html, b


def test_page_runs_no_scripts_and_skips_the_shared_footer_script():
    html = page()
    assert "<script" not in html
    assert "dyski-foot.html" not in html  # the shared footer loads dyski.js, which calls Google


def test_page_links_only_to_its_own_files_or_dyski():
    for src in re.findall(r'(?:src|href)="([^"]+)"', page()):
        if src.startswith(("mailto:", "#", "/", "{{")) or not re.match(r"^[a-z]+:", src):
            continue
        assert re.match(r"^https://(soundmaps\.)?dyski\.co", src), src


def test_page_shows_the_daily_map_and_an_example_score():
    html = page()
    assert 'src="images/china/map.png' in html
    assert 'src="images/china/score.png"' in html


def test_every_picture_on_the_page_is_a_real_file():
    # the example score was once taken off the site by the score tidy, and the page kept pointing at it
    html = open(PAGE, encoding="utf-8").read()
    for src in re.findall(r'<img[^>]* src="([^"?]+)', html):
        assert os.path.exists(os.path.join(ROOT, src)), src


def test_sign_up_goes_by_email_to_hello():
    html = page()
    assert 'href="mailto:hello@dyski.co?subject=' in html
    assert "hello@dyski.co" in re.sub(r"<[^>]+>", "", html)  # the address is also there in plain text to copy


def test_page_has_chinese_and_english():
    html = page()
    assert re.search(r"[一-鿿]", html)
    assert 'lang="zh' in html and "Sign up" in html


def test_page_has_the_live_dates():
    text = re.sub(r"<[^>]+>", " ", page())
    for d in ["3 January", "4 January", "1 February"]:
        assert d in text, d


def test_no_dashes_in_the_english_copy():
    text = re.sub(r"<[^>]+>", " ", page())
    text = re.sub(r"\d\s*[–-]\s*\d", "", text)  # dates and numbers may use them
    assert "—" not in text and "–" not in text and " - " not in text


# ---------- the daily picture ----------

def test_snap_waits_for_the_live_dots_before_taking_the_picture():
    assert snap.READY == "#mapcount:not([hidden])"
    assert snap.URL == "https://soundmaps.dyski.co/"
    assert snap.OUT == os.path.join("images", "china", "map.png")


def test_only_the_map_picture_is_published():
    names = ["images/china/map.png", "china.html", "index.html",
             "images/china/other.png", "scores/new.png"]
    assert publish_map.map_files(names) == ["images/china/map.png"]


def _git(repo, *a):
    return subprocess.run(["git", *a], cwd=repo, check=True, capture_output=True, text=True).stdout.strip()


def test_publish_adds_only_the_map_on_top_of_what_is_live():
    with tempfile.TemporaryDirectory() as d:
        _git(d, "init", "-q")
        _git(d, "config", "user.email", "t@t"); _git(d, "config", "user.name", "t")
        os.makedirs(os.path.join(d, "images", "china"))
        open(os.path.join(d, "index.html"), "w").write("live")
        _git(d, "add", "-A"); _git(d, "commit", "-qm", "live")
        live = _git(d, "rev-parse", "HEAD")
        open(os.path.join(d, "index.html"), "w").write("unfinished work")
        open(os.path.join(d, "china.html"), "w").write("new page waiting")
        open(os.path.join(d, "images", "china", "map.png"), "wb").write(b"png")
        _git(d, "add", "-A"); _git(d, "commit", "-qm", "work")
        tree, added = publish_map.build_tree(d, live, "HEAD")
        assert added == ["images/china/map.png"]
        files = _git(d, "ls-tree", "-r", "--name-only", tree).split("\n")
        assert "china.html" not in files
        assert _git(d, "show", tree + ":index.html") == "live"
        assert _git(d, "show", tree + ":images/china/map.png") == "png"


# ---------- the share picture (the thumbnail when the Duets page is shared) ----------

import share_card


def test_share_picture_is_made_from_the_daily_map():
    assert share_card.MAP == os.path.join("images", "china", "map.png")
    assert share_card.OUT == "share.png"
    assert share_card.SIZE == (1200, 630)


def test_share_picture_is_published_with_the_map():
    names = ["images/china/map.png", "share.png", "index.html", "scores/new.png"]
    assert publish_map.map_files(names) == ["images/china/map.png", "share.png"]


def test_share_picture_has_the_title_and_line_in_u001():
    html = share_card.page("map.png", "u001-reg.woff2")
    assert "Sound Maps" in html and "Duets" in html
    assert "Two people, two places, one graphic score" in html
    assert "u001-reg.woff2" in html


def test_share_picture_comes_out_at_1200_by_630():
    from PIL import Image
    with tempfile.TemporaryDirectory() as d:
        os.makedirs(os.path.join(d, "images", "china"))
        os.makedirs(os.path.join(d, "fonts"))
        Image.new("RGB", (2252, 1128), "white").save(os.path.join(d, share_card.MAP))
        open(os.path.join(d, "fonts", "u001-reg.woff2"), "wb").write(open(os.path.join(ROOT, "fonts", "u001-reg.woff2"), "rb").read())
        share_card.main(d)
        assert Image.open(os.path.join(d, "share.png")).size == (1200, 630)
