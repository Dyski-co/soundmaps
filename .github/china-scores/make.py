"""China score pages for Sound Maps | Duets.

People in mainland China can't open their pair's score page (score.html loads the pair from Google and the maps
from services blocked there). For each pair listed in pairs.json, this draws the score from the live page in
GitHub Actions (outside China) and writes a plain page with no scripts at c/<page>.html, with the score at
c/<page>.png, so the person in China gets a link that works.

  python make.py add TOKEN [TOKEN ...]   add pairs by their score link token (the t= in score.html?t=...)
  python make.py draw                    draw every listed pair that has no page yet
  python make.py test TOKEN FOLDER       draw one pair into a scratch folder only, to check it works
"""
import html, json, os, re, secrets, sys

HERE = os.path.dirname(__file__)
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
PAIRS = os.path.join(HERE, "pairs.json")
SITE = "https://soundmaps.dyski.co/"
TOKEN = re.compile(r"^[A-Za-z0-9]{8,64}$")


def add(path, tokens):
    rows = json.load(open(path, encoding="utf-8"))
    have = {r["token"] for r in rows}
    n = 0
    for t in tokens:
        t = str(t).strip()
        if not TOKEN.match(t) or t in have:
            continue
        rows.append({"token": t, "page": secrets.token_hex(8)})
        have.add(t); n += 1
    with open(path, "w", encoding="utf-8") as f:
        json.dump(rows, f, indent=1)
        f.write("\n")
    return n


def page_html(meta, page):
    e = lambda s: html.escape(str(s or ""))
    a, b = meta["a"], meta["b"]
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>{e(a['place'])} to {e(b['place'])} · Sound Maps | Duets · Dyski</title>
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="stylesheet" href="/chrome.css">
<link rel="stylesheet" href="/css/style.css">
<style>
.zh{{font-family:"PingFang SC","Hiragino Sans GB","Microsoft YaHei","Noto Sans CJK SC",sans-serif;color:var(--mute);line-height:1.7}}
.cn{{max-width:1040px}}.cn p{{max-width:60ch}}.cn h2{{margin:44px 0 10px}}
.cn figure{{margin:22px 0 10px}}.cn figure img{{display:block;width:100%;height:auto;border:1px solid #ddd}}
.pa{{color:#2433d6}}.pb{{color:#e8660f}}
</style>
</head>
<body>
<div class="dyskiband"><div class="wrap dyskibar"><a class="brand" href="https://dyski.co/">Dyski</a></div></div>
<header class="wrap top"><a class="brand" href="/china.html">Sound Maps</a></header>
<main class="wrap cn">
  <p class="muted">Dyski · Sound Maps <span class="sep">|</span> Duets</p>
  <h1><span class="pa">{e(a['place'])}</span> to <span class="pb">{e(b['place'])}</span></h1>
  <p class="muted">{e(a['name'])} and {e(b['name'])}</p>
  <p>This is the score for your piece, drawn from maps of both your places. Only the two of you have this link.</p>
  <p class="zh" lang="zh-Hans">这是你们作品的乐谱，根据你们两地的地图绘制。只有你们两人有这个链接。</p>
  <figure><img src="{page}.png" alt="Your Sound Maps score, {e(a['place'])} and {e(b['place'])}"></figure>
  <p><a class="btn primary" href="{page}.png" download>Download score (PNG) <span lang="zh-Hans">下载乐谱</span></a></p>

  <h2>Working with it <span class="zh" lang="zh-Hans">如何使用</span></h2>
  <p>The score is a starting point, not a rule. Print it, cut it up, draw on it, collage it, add to it or ignore parts of it. If you change it, keep a photo.</p>
  <p class="zh" lang="zh-Hans">乐谱只是一个起点，而不是规则。你可以打印它、剪开它、在上面画画、拼贴、添加内容，或者忽略其中的一部分。如果你改动了它，请拍一张照片留存。</p>
  <p>Talk it through first: how do you each read it, and who does what? Then agree a rough plan, how you'll swap files and when you'd like to finish.</p>
  <p class="zh" lang="zh-Hans">先一起聊一聊：你们各自如何解读它，谁负责什么？然后商定一个大致的计划，包括如何交换文件，以及希望何时完成。</p>

  <h2>Send your piece <span class="zh" lang="zh-Hans">提交作品</span></h2>
  <p>When your piece is finished, email it to hello@dyski.co as a WAV file, with its title and how your names should appear. Agree these together first.</p>
  <p class="zh" lang="zh-Hans">作品完成后，请以 WAV 文件形式发送至 hello@dyski.co，并附上作品名称和署名方式。请两人事先商定。</p>
  <p class="muted">Questions: hello@dyski.co <span class="zh" lang="zh-Hans">如有问题，请写信至 hello@dyski.co</span></p>
</main>
<footer class="dfootband">
<div class="wrap dfoot">
  <p class="fbrand">Dyski</p>
  <p>Experimental residencies and workshops.</p>
  <p class="cic">Dyski Access CIC is a community interest company limited by guarantee, registered in England and Wales, company number 17090445.</p>
</div>
</footer>
</body>
</html>
"""


def read_meta(pg):
    """The two places and names from the open score page. Each person's line there also shows their email address,
    which must never reach these pages: the files are public. So only the name is read, and an email stops the page."""
    places = pg.locator("#scoreTitle > span").all_inner_texts()
    names = pg.locator("#scoreSub .person > span:first-child").all_inner_texts()
    if len(places) != 2 or len(names) != 2 or not all(t.strip() for t in places + names):
        raise ValueError("could not read both names and places")
    if any("@" in t for t in places + names):
        raise ValueError("an email address where a name or place should be")
    return {"a": {"place": places[0], "name": names[0]}, "b": {"place": places[1], "name": names[1]}}


def draw(root=ROOT, path=PAIRS):
    from playwright.sync_api import sync_playwright
    rows = json.load(open(path, encoding="utf-8"))
    todo = [r for r in rows if not os.path.exists(os.path.join(root, "c", r["page"] + ".png"))]
    if not todo:
        print("No new China score pages to draw")
        return []
    os.makedirs(os.path.join(root, "c"), exist_ok=True)
    done = []
    with sync_playwright() as p:
        b = p.chromium.launch()
        for r in todo:
            pg = b.new_page(viewport={"width": 1200, "height": 1000}, device_scale_factor=2)
            try:
                pg.goto(SITE + "score.html?t=" + r["token"], wait_until="networkidle", timeout=120000)
                pg.wait_for_selector("#mine:not([hidden]), #bad:not([hidden])", timeout=120000)
                if pg.locator("#bad:not([hidden])").count():
                    print("Link not valid for page", r["page"]); continue
                pg.wait_for_selector("#sheet svg", timeout=240000)
                pg.wait_for_timeout(1500)
                meta = read_meta(pg)
                pg.locator("#sheet svg").screenshot(path=os.path.join(root, "c", r["page"] + ".png"))
                with open(os.path.join(root, "c", r["page"] + ".html"), "w", encoding="utf-8") as f:
                    f.write(page_html(meta, r["page"]))
                done.append(r["page"]); print("Drew page", r["page"])
            except Exception as ex:
                print("Could not draw page", r["page"], str(ex)[:200])
            finally:
                pg.close()
        b.close()
    return done


if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "add":
        print("Added", add(PAIRS, sys.argv[2:]))
    elif len(sys.argv) > 3 and sys.argv[1] == "test":
        # draw one pair into a scratch folder to check the drawing works; nothing is kept or published
        out = os.path.abspath(sys.argv[3]); os.makedirs(out, exist_ok=True)
        f = os.path.join(out, "pairs.json"); json.dump([], open(f, "w")); add(f, [sys.argv[2]])
        for page in draw(out, f):
            h = open(os.path.join(out, "c", page + ".html"), encoding="utf-8").read()
            print("Check:", re.search(r"<h1>.*?</h1>", h).group(0), re.search(r'<p class="muted">[^<]* and [^<]*</p>', h).group(0),
                  os.path.getsize(os.path.join(out, "c", page + ".png")), "bytes")
    else:
        draw()
