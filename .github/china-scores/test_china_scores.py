"""Tests for China score pages. Run with: python -m pytest .github/china-scores -q"""
import json, os, re, sys, tempfile

HERE = os.path.dirname(__file__)
sys.path.insert(0, HERE)
import make, publish_scores

META = {"a": {"name": "Hanzhong <Kang>", "place": "Lanzhou"}, "b": {"name": "Ana & Jo", "place": "Cornwall"}}


def test_pairs_file_is_a_list():
    assert isinstance(json.load(open(os.path.join(HERE, "pairs.json"))), list)


def test_add_gives_each_token_its_own_page_name_once():
    d = tempfile.mkdtemp(); f = os.path.join(d, "pairs.json")
    json.dump([], open(f, "w"))
    assert make.add(f, ["abcDEF123456", "zzzz99998888"]) == 2
    assert make.add(f, ["abcDEF123456"]) == 0
    rows = json.load(open(f))
    assert len(rows) == 2 and rows[0]["page"] != rows[1]["page"]
    for r in rows:
        assert re.fullmatch(r"[a-z0-9]{16}", r["page"])
        assert r["token"] not in r["page"]


def test_add_refuses_bad_tokens():
    d = tempfile.mkdtemp(); f = os.path.join(d, "pairs.json")
    json.dump([], open(f, "w"))
    assert make.add(f, ["bad token!", "x"]) == 0


def test_page_loads_nothing_that_is_blocked_in_china():
    html = make.page_html(META, "abc123").lower()
    assert "<script" not in html
    for b in ["google", "gstatic", "jsdelivr", "unpkg", "cdnjs", "cloudflare", "script.google", "openstreetmap.org/"]:
        assert b not in html, b


def test_page_shows_the_score_and_lets_them_download_it():
    html = make.page_html(META, "abc123")
    assert 'src="abc123.png"' in html
    assert 'href="abc123.png" download' in html
    assert "Lanzhou" in html and "Cornwall" in html


def test_page_escapes_names_and_is_private():
    html = make.page_html(META, "abc123")
    assert "Hanzhong &lt;Kang&gt;" in html and "Ana &amp; Jo" in html
    assert "noindex" in html


def test_page_has_no_dashes_in_its_words():
    text = re.sub(r"<[^>]+>", " ", make.page_html(META, "abc123"))
    assert "—" not in text and "–" not in text and " - " not in text


def test_page_says_how_to_send_the_piece():
    assert "hello@dyski.co" in make.page_html(META, "abc123")


def _open_score_page(pg, a, b):
    """the live page's own lines that write the title and the two people, run on made up people"""
    src = open(os.path.join(HERE, "..", "..", "js", "private.js"), encoding="utf-8").read().split("\n")
    i = next(n for n, l in enumerate(src) if '$("scoreTitle").innerHTML' in l)
    j = next(n for n, l in enumerate(src) if '$("scoreSub").innerHTML' in l)
    pg.set_content('<h1 id="scoreTitle"></h1><p id="scoreSub"></p>')
    pg.evaluate("""([code, p]) => { const $ = id => document.getElementById(id), PA = 'blue', PB = 'orange';
      const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'), colourOf = () => PA, nameOf = (p, w) => p[w].name;
      eval(code); }""", ["\n".join(src[i:j + 1]), {"a": a, "b": b}])


def test_names_are_read_from_the_score_page_and_emails_never_are():
    from playwright.sync_api import sync_playwright
    a = {"place": "Beijing", "name": "Made Up One", "email": "one@example.com"}
    b = {"place": "Port to Port", "name": "Ana and Jo", "email": "two@example.com"}
    with sync_playwright() as p:
        br = p.chromium.launch(); pg = br.new_page()
        _open_score_page(pg, a, b)
        meta = make.read_meta(pg)
        assert meta == {"a": {"place": "Beijing", "name": "Made Up One"}, "b": {"place": "Port to Port", "name": "Ana and Jo"}}
        assert "example.com" not in make.page_html(meta, "abc123")
        _open_score_page(pg, dict(a, name="one@example.com"), b)
        try:
            make.read_meta(pg); assert False, "an email as a name must stop the page"
        except ValueError:
            pass
        br.close()


def test_only_china_score_files_are_published():
    names = ["c/0123456789abcdef.png", "c/0123456789abcdef.html", "index.html", "scores/x.png", "c/../x.html", "c/a/b.png", ""]
    assert publish_scores.china_files(names) == ["c/0123456789abcdef.html", "c/0123456789abcdef.png"]
