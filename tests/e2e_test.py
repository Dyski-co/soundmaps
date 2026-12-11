"""Browser tests: the real site files, in Chrome, against the real Code.gs (tests/server.js).

Outside services are stood in for: the CDN libraries come from a local npm folder, place search and
reverse lookups return set answers, height tiles are flat land at 40 m, and OpenStreetMap features are empty.

  npm i d3@7.9.0 topojson-client@3.1.0 maplibre-gl@5.6.0 maplibre-contour@0.2.0   (in E2E_MODULES)
  python3 -m pytest tests/e2e_test.py
"""
import json, os, re, socket, subprocess, sys, time, threading, functools, http.server, urllib.request
from pathlib import Path
import pytest
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
MODULES = Path(os.environ.get("E2E_MODULES", "/home/claude/e2e/node_modules"))
LAND_PNG = Path(os.environ.get("E2E_LAND", "/home/claude/e2e/land40.png")).read_bytes()
API = 8765
SITE = 8766
GEOCODE = {"answer": {"address": {"village": "Zennor"}}}
OVERPASS = {"hang": set()}   # map servers that never answer, to test a busy one


def free(port):
    with socket.socket() as s:
        return s.connect_ex(("127.0.0.1", port)) != 0


@pytest.fixture(scope="session")
def servers():
    api = subprocess.Popen(["node", str(ROOT / "tests" / "server.js"), str(API)], stdout=subprocess.PIPE)
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT))
    handler.log_message = lambda *a: None
    site = http.server.ThreadingHTTPServer(("127.0.0.1", SITE), handler)
    threading.Thread(target=site.serve_forever, daemon=True).start()
    for _ in range(50):
        if not free(API):
            break
        time.sleep(0.1)
    yield
    api.kill(); site.shutdown()


def admin(path):
    return json.loads(urllib.request.urlopen(f"http://127.0.0.1:{API}/admin/{path}").read())


def call(path, body=None):
    req = urllib.request.Request(f"http://127.0.0.1:{API}/exec{path}", data=json.dumps(body).encode() if body else None)
    return json.loads(urllib.request.urlopen(req).read())


@pytest.fixture
def page(servers):
    admin("reset")
    GEOCODE["answer"] = {"address": {"village": "Zennor"}}
    OVERPASS["hang"] = set()
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        ctx = b.new_context(viewport={"width": 1280, "height": 900})
        errors = []

        def cdn(route):
            m = re.match(r"https://cdn\.jsdelivr\.net/npm/((?:@[^/]+/)?[^@/]+)@[^/]+/(.*)", route.request.url)
            f = MODULES / m.group(1) / m.group(2)
            if f.exists():
                route.fulfill(body=f.read_bytes(), content_type="text/css" if f.suffix == ".css" else "application/javascript")
            else:
                route.fulfill(status=404, body="")

        def apps_script(route):
            r = route.request
            u = f"http://127.0.0.1:{API}/exec" + (("?" + r.url.split("?", 1)[1]) if "?" in r.url else "")
            req = urllib.request.Request(u, data=r.post_data_buffer if r.method == "POST" else None)
            route.fulfill(body=urllib.request.urlopen(req).read(), content_type="application/json", headers={"Access-Control-Allow-Origin": "*"})

        def nominatim(route):
            if "/search" in route.request.url:
                route.fulfill(json=[{"lat": "35.0116", "lon": "135.7681", "name": "Kyoto", "display_name": "Kyoto, Japan"}], headers={"Access-Control-Allow-Origin": "*"})
            else:
                route.fulfill(json=GEOCODE["answer"], headers={"Access-Control-Allow-Origin": "*"})

        ctx.route("https://cdn.jsdelivr.net/**", cdn)
        ctx.route("https://script.google.com/**", apps_script)
        ctx.route("https://nominatim.openstreetmap.org/**", nominatim)
        ctx.route("https://s3.amazonaws.com/elevation-tiles-prod/**", lambda r: r.fulfill(body=LAND_PNG, content_type="image/png", headers={"Access-Control-Allow-Origin": "*"}))
        def overpass(route):
            host = route.request.url.split("/")[2]
            if host in OVERPASS["hang"]:
                return   # leave it hanging, like a busy server
            route.fulfill(json={"elements": []}, headers={"Access-Control-Allow-Origin": "*"})

        ctx.route(re.compile(r"https://(overpass[^/]*|maps\.mail\.ru)/.*"), overpass)
        ctx.route("https://tiles.openfreemap.org/**", lambda r: r.fulfill(status=404, body=""))
        ctx.route("https://bandcamp.com/**", lambda r: r.fulfill(body="<html></html>", content_type="text/html"))
        pg = ctx.new_page()
        pg.on("pageerror", lambda e: errors.append(str(e)))
        pg.errors = errors
        yield pg
        b.close()


def open_site(page, q=""):
    page.goto(f"http://127.0.0.1:{SITE}/{q}")
    page.wait_for_function("window.SMMAP && window.SMMAP.getSource('osm')", timeout=30000)


def open_score(page, token):
    page.goto(f"http://127.0.0.1:{SITE}/?t={token}")
    page.wait_for_url(re.compile(r".*score\.html\?t=.+"), timeout=15000)


def drop_pin(page, lng, lat):
    page.click("#pickMap")
    page.wait_for_timeout(600)
    xy = page.evaluate(f"(() => {{ const p = window.SMMAP.project([{lng}, {lat}]); const r = window.SMMAP.getCanvas().getBoundingClientRect(); return [r.left + p.x, r.top + p.y]; }})()")
    page.mouse.click(xy[0], xy[1])
    page.wait_for_timeout(800)


def fill_signup(page, name, collabs="1"):
    page.fill("#sname", name)
    page.fill("#semail", name.lower() + "@example.com")
    page.select_option("#scollabs", collabs)
    page.check("#sadult")
    page.check("#sconsent")


def signed_up(name):
    return [p for p in admin("state")["people"] if p["name"] == name]


def test_sign_up_by_dropping_a_pin_on_the_map(page):
    open_site(page, "join.html?via=modwiggler")
    page.evaluate("window.SMMAP.jumpTo({center: [-5.57, 50.19], zoom: 9})")
    drop_pin(page, -5.584, 50.193)
    assert page.input_value("#splace") == "Zennor"
    assert page.is_visible("#pinhint")
    fill_signup(page, "Pip")
    page.click("#signupForm button.primary")
    page.wait_for_function("document.getElementById('signmsg').textContent.includes('signed up')")
    [p] = signed_up("Pip")
    assert p["place"] == "Zennor"
    assert abs(p["lat"] - 50.2) < 0.03 and abs(p["lon"] + 5.58) < 0.03
    assert p["heard via"] == "modwiggler"
    assert not page.errors


def test_a_pin_where_no_place_name_is_found_asks_for_one(page):
    GEOCODE["answer"] = {"error": "Unable to geocode"}
    open_site(page)
    page.evaluate("window.SMMAP.jumpTo({center: [-7, 49.5], zoom: 7})")
    drop_pin(page, -7.2, 49.4)
    fill_signup(page, "Sal")
    page.click("#signupForm button.primary")
    page.wait_for_timeout(800)
    assert "place" in page.text_content("#signmsg").lower()
    assert signed_up("Sal") == [], "not signed up as a bare pair of numbers"
    page.fill("#splace", "Isles of Scilly")
    page.click("#signupForm button.primary")
    page.wait_for_function("document.getElementById('signmsg').textContent.includes('signed up')")
    assert signed_up("Sal")[0]["place"] == "Isles of Scilly"


def test_sign_up_by_search(page):
    open_site(page)
    page.fill("#sq", "Kyoto")
    page.click("#sfind")
    page.click("#results button")
    fill_signup(page, "Kei", "2")
    page.click("#signupForm button.primary")
    page.wait_for_function("document.getElementById('signmsg').textContent.includes('signed up')")
    [p] = signed_up("Kei")
    assert p["place"] == "Kyoto" and p["wants"] == 2


def two_who_want_two_and_a_third():
    for n, place, lat, lon, c in [("Pip", "Zennor", 50.193, -5.584, 2), ("Kei", "Kyoto", 35.01, 135.77, 2), ("Ola", "Lagos", 6.52, 3.38, 1)]:
        call("", {"action": "signup", "name": n, "email": n.lower() + "@example.com", "place": place, "lat": lat, "lon": lon, "collabs": c, "consent": True, "adult": True})
    return admin("pair")["pairs"]


def test_private_score_for_a_map_pin_place_draws_and_saves_its_map(page):
    pairs = two_who_want_two_and_a_third()
    pair = next(p for p in pairs if "Zennor" in (p["first place"], p["second place"]))
    open_score(page, pair["token"])
    page.wait_for_selector("#sheet svg", timeout=60000)
    assert "Zennor" in page.text_content("#scoreTitle")
    assert page.is_visible("#submitForm")
    assert page.locator("#readings tr").count() > 3
    page.wait_for_timeout(500)
    assert "50.200,354.420.json" in admin("state")["files"], "the place's map is saved so it isn't fetched again"
    page.fill("#stitle", "Granite and cedar")
    page.fill("#slink", "https://we.tl/t-abc")
    page.check("#sown")
    page.click("#submitForm button.primary")
    page.wait_for_function("!/Sending/.test(document.getElementById('smsg').textContent) && document.getElementById('smsg').textContent.trim()")
    assert "Thanks" in page.text_content("#smsg"), page.text_content("#smsg")
    assert not page.errors


def test_both_score_links_for_someone_with_two_partners_open(page):
    pairs = two_who_want_two_and_a_third()
    assert len(pairs) == 2, "Pip and Kei want two, Ola wants one: two pairs and nobody left out"
    for pair in pairs:
        open_score(page, pair["token"])
        page.wait_for_selector("#sheet svg", timeout=60000)
        title = page.text_content("#scoreTitle")
        assert pair["first place"] in title and pair["second place"] in title


def test_the_map_shows_people_working_and_published_tracks(page):
    pairs = two_who_want_two_and_a_third()
    open_site(page)
    page.wait_for_function("window.SMMAP.getSource('people') && window.SMMAP.getSource('people').serialize().data.features.length > 0", timeout=15000)
    feats = page.evaluate("window.SMMAP.getSource('people').serialize().data.features")
    assert len([f for f in feats if f["geometry"]["type"] == "Point"]) == 3
    assert len([f for f in feats if f["geometry"]["type"] == "LineString"]) == 2 * len(pairs)
    call("", {"action": "submit", "t": pairs[0]["token"], "title": "Granite and cedar", "link": "https://we.tl/x"})
    admin("publish?row=2")
    open_site(page)
    page.wait_for_selector("#tracks button")
    assert "Granite and cedar" in page.text_content("#tracks")
    page.click("#tracks button")
    page.wait_for_selector("#sheet svg", timeout=60000)
    assert page.is_visible("#copyLink")
    assert not page.errors


def test_signing_up_prepares_your_map_in_the_background(page):
    open_site(page)
    page.fill("#sq", "Kyoto")
    page.click("#sfind")
    page.click("#results button")
    fill_signup(page, "Kei")
    page.click("#signupForm button.primary")
    page.wait_for_function("document.getElementById('signmsg').textContent.includes('signed up')")
    for _ in range(40):
        if "35.020,495.760.json" in admin("state")["files"]:
            break
        page.wait_for_timeout(250)
    assert "35.020,495.760.json" in admin("state")["files"], "their place's map is saved before anyone is paired with them"


def test_a_busy_map_server_does_not_hold_up_the_score(page):
    OVERPASS["hang"] = {"overpass-api.de"}
    pairs = two_who_want_two_and_a_third()
    open_score(page, pairs[0]["token"])
    page.wait_for_selector("#sheet svg", timeout=20000)


def test_picking_on_a_small_screen_says_what_to_do_and_zooms_in_on_the_pin(page):
    page.set_viewport_size({"width": 375, "height": 812})
    open_site(page)
    page.click("#pickMap")
    page.wait_for_timeout(600)
    hint = page.locator("#maphint")
    assert hint.is_visible() and "your place" in hint.text_content().lower()
    drop_pin(page, 20, 10)
    page.wait_for_timeout(2500)
    z = page.evaluate("window.SMMAP.getZoom()")
    c = page.evaluate("window.SMMAP.getCenter()")
    assert z >= 8, f"zoomed in so the cross can be placed exactly (zoom {z})"
    assert abs(c["lng"] - 20) < 3 and abs(c["lat"] - 10) < 3


def test_invite_a_friend_from_the_sign_up_form_and_they_say_yes(page):
    open_site(page)
    page.fill("#sq", "Kyoto")
    page.click("#sfind")
    page.click("#results button")
    fill_signup(page, "Kei")
    assert not page.is_visible("#sfriendbox")
    page.click("text=A friend you invite")
    assert page.is_visible("#sfriendbox")
    page.click("#signupForm button.primary")
    page.wait_for_timeout(300)
    assert "friend" in page.text_content("#signmsg").lower(), "asks for the friend's details first"
    assert signed_up("Kei") == []
    page.fill("#sfname", "Rua Example")
    page.fill("#sfemail", "rua@example.com")
    page.fill("#sfnote", "Fancy it?")
    page.click("#signupForm button.primary")
    page.wait_for_function("document.getElementById('signmsg').textContent.includes('on its way to Rua')")
    assert page.get_attribute("#signmsg", "class") == "okbox", "the success message stands out in a hatched box"
    st = admin("state")
    [inv] = st["invites"]
    assert inv["friend email"] == "rua@example.com" and inv["note"] == "Fancy it?"
    mail = [m for m in st["mail"] if m["to"] == "rua@example.com"]
    assert len(mail) == 1 and "Kei has signed up to Sound Maps | Duets" in mail[0]["body"]
    assert signed_up("Kei")[0]["pair with"] == "friend"
    # the friend opens their invitation
    page.goto(f"http://127.0.0.1:{SITE}/alumni.html?i={inv['token']}")
    page.wait_for_selector("#friend:not([hidden])", timeout=30000)
    assert "has signed up to Sound" in page.text_content("#fwho")
    assert "Dyski residency" not in page.text_content("#fwho")
    assert not page.is_visible(".end"), "no alumni thank you box for a friend"
    assert page.input_value("#yname") == "Rua Example"
    page.fill("#fq", "Kyoto")
    page.click("#ffind")
    page.click("#fres button")
    page.fill("#yemail", "rua@example.com")
    page.check("#yadult")
    page.check("#yconsent")
    page.click("#fform button.primary")
    page.wait_for_url(re.compile(r".*score\.html\?t=.+"), timeout=30000)
    page.wait_for_selector("#sheet svg", timeout=60000)
    assert "Kyoto" in page.text_content("#scoreTitle")
    assert page.query_selector("#signupForm") is None and page.query_selector("#world") is None, "a page of its own, not the main site"
    assert page.is_visible("#submitForm") and page.is_visible("a.btn[href='./']")
    st = admin("state")
    assert len(st["pairs"]) == 1
    assert {st["pairs"][0]["first name"], st["pairs"][0]["second name"]} == {"Kei", "Rua Example"}
    assert st["invites"][0]["status"] == "paired"
    assert not page.errors


def test_saying_yes_is_not_held_up_by_a_busy_map_server(page):
    call("", {"action": "signup", "name": "Kei", "email": "kei@example.com", "place": "Kyoto", "lat": 35.01, "lon": 135.77, "collabs": 1, "consent": True, "adult": True,
              "choice": "friend", "friendName": "Rua", "friendEmail": "rua@example.com"})
    [inv] = admin("state")["invites"]
    page.goto(f"http://127.0.0.1:{SITE}/alumni.html?i={inv['token']}")
    page.wait_for_selector("#friend:not([hidden])", timeout=30000)
    OVERPASS["hang"] = {"overpass-api.de", "overpass.private.coffee", "maps.mail.ru", "overpass.kumi.systems"}
    page.fill("#fq", "Kyoto")
    page.click("#ffind")
    page.click("#fres button")
    page.fill("#yemail", "rua@example.com")
    page.check("#yadult")
    page.check("#yconsent")
    page.click("#fform button.primary")
    page.wait_for_url(re.compile(r".*\?t=.+"), timeout=15000)


def test_a_pair_can_download_their_score_as_a_png(page):
    pairs = two_who_want_two_and_a_third()
    open_score(page, pairs[0]["token"])
    page.wait_for_selector("#sheet svg", timeout=60000)
    assert page.is_visible("#downloadPng")
    with page.expect_download() as d:
        page.click("#downloadPng")
    path = d.value.path()
    assert d.value.suggested_filename.endswith(".png")
    data = open(path, "rb").read()
    import os, shutil
    if os.environ.get("KEEP_PNG"): shutil.copy(path, os.environ["KEEP_PNG"])
    assert data[:8] == b"\x89PNG\r\n\x1a\n", "a real PNG"
    import struct
    w, h = struct.unpack(">II", data[16:24])
    assert w >= 3000 and abs(w / h - 1000 / 707) < 0.01, f"print sized, same shape as the score: {w}x{h}"
    assert len(data) > 50000, "not blank"
    with page.expect_download() as d2:
        page.click("#downloadSvg")
    assert d2.value.suggested_filename.endswith(".svg")
    assert not page.errors


def test_anything_marked_hidden_stays_hidden_on_every_page(page):
    for path in ["/", "/alumni.html?a=nobody", "/score.html?t=nothing"]:
        page.goto(f"http://127.0.0.1:{SITE}{path}")
        page.wait_for_timeout(800)
        shown = page.evaluate("""[...document.querySelectorAll('[hidden]')]
            .filter(e => getComputedStyle(e).display !== 'none').map(e => e.id || e.className || e.tagName)""")
        assert shown == [], f"{path}: hidden but showing {shown}"


def test_choosing_your_place_shows_a_preview_of_your_score(page):
    open_site(page)
    page.fill("#sname", "Kei Tanaka")
    page.fill("#sq", "Kyoto")
    page.click("#sfind")
    page.click("#results button")
    page.wait_for_selector("#spreview svg", timeout=30000)
    text = page.inner_text("#spreview")
    assert "Kyoto with Cornwall" in text and "4 January" in text
    svg = page.inner_html("#spreview")
    assert "Kyoto" in svg and "Cornwall" in svg and "Kei" in svg
    # their map is saved straight away, so their real score opens quickly once they're paired
    for _ in range(40):
        if "35.020,495.760.json" in admin("state")["files"]:
            break
        page.wait_for_timeout(250)
    assert "35.020,495.760.json" in admin("state")["files"]
    # signing up clears the preview with the rest of the form
    fill_signup(page, "Kei")
    page.click("#signupForm button.primary")
    page.wait_for_function("document.getElementById('signmsg').textContent.includes('signed up')")
    assert page.is_hidden("#spreview")
