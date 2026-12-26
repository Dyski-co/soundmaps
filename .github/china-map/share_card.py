"""Makes share.png, the picture people see when the Sound Maps | Duets page is shared, from the daily
picture of the live world map (images/china/map.png), so the thumbnail always shows today's sign ups.
Runs once a day in GitHub Actions straight after snap.py, never on Dion's Mac.
"""
import os, pathlib, sys

MAP = os.path.join("images", "china", "map.png")
OUT = "share.png"
SIZE = (1200, 630)
FONT = os.path.join("fonts", "u001-reg.woff2")


def page(map_url, font_url):
    w, h = SIZE
    return f"""<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{{font-family:U001;src:url("{font_url}") format("woff2")}}
html,body{{margin:0;width:{w}px;height:{h}px;overflow:hidden;background:#fff}}
.map{{position:absolute;inset:0;background:url("{map_url}") center/1340px auto no-repeat}}
.box{{position:absolute;left:57px;bottom:54px;width:592px;padding:24px 30px 28px;background:#fff;border:2px solid #111;font-family:U001,sans-serif;color:#111}}
.t{{font-size:44px;line-height:1.1;letter-spacing:.01em;display:flex;align-items:center}}
.bar{{display:inline-block;width:2px;height:44px;background:#bbb;margin:0 22px}}
.s{{font-size:18px;letter-spacing:.06em;margin-top:20px;color:#333}}
</style></head><body><div class="map"></div><div class="box">
<div class="t">Sound Maps<span class="bar"></span>Duets</div>
<div class="s">Two people, two places, one graphic score</div>
</div></body></html>"""


def main(root):
    from playwright.sync_api import sync_playwright
    html = page(pathlib.Path(root, MAP).as_uri(), pathlib.Path(root, FONT).as_uri())
    tmp = os.path.join(root, ".share-card.html")
    open(tmp, "w", encoding="utf-8").write(html)
    try:
        with sync_playwright() as p:
            b = p.chromium.launch()
            pg = b.new_page(viewport={"width": SIZE[0], "height": SIZE[1]}, device_scale_factor=1)
            pg.goto(pathlib.Path(tmp).as_uri(), wait_until="load")
            pg.evaluate("document.fonts.ready")
            pg.screenshot(path=os.path.join(root, OUT))
            b.close()
    finally:
        os.remove(tmp)


if __name__ == "__main__":
    main(os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..")))
    sys.exit(0)
