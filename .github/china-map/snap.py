"""Takes a picture of the live Duets world map, with today's sign up and pair dots, for the China page.
The live page needs Google and jsDelivr, which people in China can't reach, so they see this picture instead.
Runs once a day in GitHub Actions (outside China), never on Dion's Mac.
"""
import os, sys

URL = "https://soundmaps.dyski.co/"
READY = "#mapcount:not([hidden])"  # shown only once the live dots have arrived from the sheet
OUT = os.path.join("images", "china", "map.png")


def main(root):
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={"width": 1400, "height": 1000}, device_scale_factor=2)
        pg.goto(URL, wait_until="networkidle", timeout=90000)
        pg.wait_for_selector(READY, timeout=90000)
        pg.wait_for_load_state("networkidle", timeout=60000)
        pg.wait_for_timeout(4000)  # let the map finish fitting and drawing the dots
        pg.add_style_tag(content=".zoom{display:none!important}")
        os.makedirs(os.path.join(root, "images", "china"), exist_ok=True)
        pg.locator("#worldbox").screenshot(path=os.path.join(root, OUT))
        b.close()


if __name__ == "__main__":
    main(os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..")))
    sys.exit(0)
