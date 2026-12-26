import json, os
import cleanup

U = "https://soundmaps.dyski.co/scores/email/%s.png"


def tabs(rows):
    """rows: (tab, institution, status, slug or None)"""
    t = {"Institutions": [["Institution", "City", "Score image", "Score image (full size)"]],
         "UK and Europe": [["Email", "Institution", "Score image", "Status"]],
         "Music orgs": [["Email", "Organisation", "Status"]]}
    for tab, inst, status, slug in rows:
        if tab == "Music orgs":
            t[tab].append(["x@example.com", inst, status])
        else:
            t[tab].append(["x@example.com", inst, U % slug, status])
        if slug:
            t["Institutions"].append([inst, "Town", U % slug, ""])
    return t


def test_score_goes_only_when_every_contact_declined_or_was_never_reached():
    u = cleanup.uses(tabs([
        ("UK and Europe", "A Uni", "Do not contact", "a-uni"),
        ("UK and Europe", "A Uni", "Bounced", "a-uni"),
        ("UK and Europe", "B Uni", "Do not contact", "b-uni"),
        ("UK and Europe", "B Uni", "Sent", "b-uni"),
        ("UK and Europe", "C Uni", "Not interested", "c-uni"),
        ("UK and Europe", "C Uni", "To check", "c-uni"),
    ]))
    p = cleanup.plan(u, have={"a-uni", "b-uni", "c-uni"}, removed=set(), same_as_email=set())
    assert p["remove"] == ["a-uni"]


def test_music_orgs_rows_match_their_score_by_organisation_name():
    u = cleanup.uses(tabs([
        ("UK and Europe", "Sound Place", "Sent", "sound-place"),
        ("Music orgs", "Sound Place", "Not interested", None),
    ]))
    assert sorted(u["sound-place"]) == ["Not interested", "Sent"]


def test_removed_score_comes_back_when_a_contact_is_live_again():
    u = cleanup.uses(tabs([("UK and Europe", "D Uni", "Ready", "d-uni")]))
    p = cleanup.plan(u, have=set(), removed={"d-uni"}, same_as_email=set())
    assert p["restore"] == ["d-uni"] and p["missing"] == []


def test_engaged_places_get_the_sharp_version_and_missing_sent_scores_are_listed():
    u = cleanup.uses(tabs([
        ("UK and Europe", "E Uni", "Interested", "e-uni"),
        ("UK and Europe", "F Uni", "Sent", "f-uni"),
    ]))
    p = cleanup.plan(u, have={"e-uni"}, removed=set(), same_as_email={"e-uni"})
    assert p["sharpen"] == ["e-uni"] and p["missing"] == ["f-uni"]


def test_apply_deletes_files_and_records_them(tmp_path):
    root = tmp_path
    os.makedirs(root / "scores" / "email"); os.makedirs(root / ".github" / "score-job")
    for s in ("a-uni", "b-uni"):
        (root / "scores" / (s + ".png")).write_bytes(b"x"); (root / "scores" / "email" / (s + ".png")).write_bytes(b"x")
    t = tabs([("UK and Europe", "A Uni", "Do not contact", "a-uni"), ("UK and Europe", "B Uni", "Sent", "b-uni")])
    files = []
    for name, rows in t.items():
        f = root / (name.replace(" ", "_") + ".json"); json.dump({"range": "'%s'!A1:Z" % name, "values": rows}, open(f, "w")); files.append(str(f))
    cleanup.main([str(root)] + files + ["--apply"])
    assert not (root / "scores" / "a-uni.png").exists() and not (root / "scores" / "email" / "a-uni.png").exists()
    assert (root / "scores" / "b-uni.png").exists()
    assert json.load(open(root / ".github" / "score-job" / "removed.json")) == ["a-uni"]
