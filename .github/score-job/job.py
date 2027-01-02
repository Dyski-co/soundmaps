"""Score job for Sound Maps outreach. Runs every hour on GitHub (see .github/workflows/scores.yml).

Asks the outreach sheet's script (its web app, address in config.json) which places still need a score,
or reads places.json when run by hand. Then:

Draws each place in places.json in a headless browser with the site's own score code (draw.html), paired with
Cornwall, at the same size as every other score, makes the email size copy, and commits both to this private
repo. It never publishes: scores go live by the dyski-site-publish rule, adding only the new images.

Each batch is committed on top of a fresh copy of main (hard reset, then the new images copied back in), so a
run can never undo images that another run pushed in the meantime.
"""
import base64, io, json, os, random, shutil, subprocess, sys, tempfile, threading, time
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
JOB = os.path.dirname(os.path.abspath(__file__))
BATCH = 10


def sh(*a, check=True):
    print("+", " ".join(a), flush=True)
    return subprocess.run(a, cwd=ROOT, check=check, text=True, capture_output=True)


SLUG = __import__("re").compile(r"^[a-z0-9][a-z0-9-]*$")


def parse_queue(text):
    """The web app's reply as a list of places, dropping any without a safe slug or a position."""
    out = []
    for p in json.loads(text).get("places", []):
        try:
            lat, lon = float(p["lat"]), float(p["lon"])
        except (TypeError, ValueError, KeyError):
            continue
        slug = str(p.get("slug") or "")
        if SLUG.match(slug):
            out.append({"name": str(p.get("name") or ""), "city": str(p.get("city") or ""), "lat": lat, "lon": lon, "slug": slug})
    return out


def select_todo(queue, have, shard, shards):
    """Places not drawn yet, plus any marked "redraw" (a score drawn wrongly, drawn again at the same address)."""
    return [p for i, p in enumerate(queue) if i % shards == shard and (p["slug"] not in have or p.get("redraw"))]


def load_queue():
    cfg = os.path.join(JOB, "config.json")
    c = json.load(open(cfg)) if os.path.exists(cfg) else {}
    if c.get("webapp") and not os.environ.get("USE_PLACES_FILE"):
        import urllib.request, urllib.parse
        q = urllib.parse.urlencode({"action": "places", "key": os.environ.get("SCORE_JOB_KEY", "")})
        with urllib.request.urlopen(c["webapp"] + "?" + q, timeout=120) as r:
            queue = parse_queue(r.read().decode())
    else:
        queue = json.load(open(os.path.join(JOB, "places.json")))
    return queue + [dict(p, redraw=True) for p in load_redraw()]


def load_redraw():
    """redraw.json: scores drawn wrongly, to draw again at the same address. Each leaves the list once redrawn."""
    f = os.path.join(JOB, "redraw.json")
    return json.load(open(f)) if os.path.exists(f) else []


def drawn(root):
    """Places that have a score: the full size file, or only the email copy (trimmed by the tidy)."""
    out = set()
    for d in (os.path.join(root, "scores"), os.path.join(root, "scores", "email")):
        if os.path.isdir(d):
            out |= {f[:-4] for f in os.listdir(d) if f.endswith(".png")}
    return out


def load_removed():
    """removed.json: scores taken off the site for good (contacts who declined or were never reached). Never drawn again."""
    f = os.path.join(JOB, "removed.json")
    return set(json.load(open(f))) if os.path.exists(f) else set()


def clear_redrawn(slugs):
    f = os.path.join(JOB, "redraw.json")
    if os.path.exists(f):
        json.dump([p for p in load_redraw() if p["slug"] not in set(slugs)], open(f, "w"), ensure_ascii=False, indent=1)


def draw(queue):
    from playwright.sync_api import sync_playwright
    json.dump(queue, open(os.path.join(JOB, "queue.json"), "w"))
    try:
        with sync_playwright() as p:
            b = p.chromium.launch()
            pg = b.new_page()
            pg.on("console", lambda m: print("  page:", m.text[:200]) if m.type == "error" else None)
            pg.goto("http://127.0.0.1:8765/.github/score-job/draw.html")
            pg.wait_for_function("window.__done === true", timeout=(len(queue) * 180 + 120) * 1000)
            res = pg.evaluate("({out: window.__out, err: window.__err})")
            b.close()
    finally:
        os.remove(os.path.join(JOB, "queue.json"))
    return {k: base64.b64decode(v) for k, v in res["out"].items()}, res["err"]


def render(slug, png, into):
    """Writes the score at email size (1200 wide) to both its addresses, in a temp folder."""
    from PIL import Image
    im = Image.open(io.BytesIO(png)).convert("RGB")
    assert im.size == (3000, 2121), (slug, im.size)
    os.makedirs(os.path.join(into, "scores", "email"), exist_ok=True)
    pal = im.quantize(colors=256)   # the score's own colours, kept when made smaller
    email = os.path.join(into, "scores", "email", slug + ".png")
    im.resize((1200, 848), Image.LANCZOS).quantize(palette=pal, dither=Image.Dither.NONE).save(email, optimize=True)
    shutil.copyfile(email, os.path.join(into, "scores", slug + ".png"))   # same picture at the full size address, stored once
    return ["scores/%s.png" % slug, "scores/email/%s.png" % slug]


def push(tmp, files, places):
    for attempt in range(20):
        sh("git", "fetch", "-q", "--depth=1", "origin", "main")
        sh("git", "reset", "-q", "--hard", "origin/main")
        for f in files:
            shutil.copyfile(os.path.join(tmp, f), os.path.join(ROOT, f))
        data = os.path.join(ROOT, "data", "institutions.json")
        cur = json.load(open(data))
        have = {x["slug"] for x in cur}
        cur += [{"name": p["name"], "city": p["city"], "lat": p["lat"], "lon": p["lon"], "slug": p["slug"]}
                for p in places if p["slug"] not in have]
        json.dump(cur, open(data, "w"), ensure_ascii=False, indent=1)
        clear_redrawn([p["slug"] for p in places if p.get("redraw")])
        sh("git", "add", "--", *files, "data/institutions.json", ".github/score-job/redraw.json")
        sh("git", "commit", "-q", "-m", "New scores", check=False)
        r = sh("git", "push", "-q", "origin", "HEAD:main", check=False)
        if r.returncode == 0:
            return True
        print(r.stderr)
        time.sleep(random.uniform(5, 25))
    return False


def count():
    """Prints how many places still need drawing, for the workflow to decide whether to set up the browser."""
    have = drawn(ROOT) | load_removed()
    print(len(select_todo(load_queue(), have, 0, 1)))


def main():
    ThreadingHTTPServer.allow_reuse_address = True
    srv = ThreadingHTTPServer(("127.0.0.1", 8765), partial(SimpleHTTPRequestHandler, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()   # one local server for the whole run
    shard, shards = int(os.environ.get("SHARD", 0)), int(os.environ.get("SHARDS", 1))
    have0 = drawn(ROOT) | load_removed()
    mine = select_todo(load_queue(), have0, shard, shards)
    print("%d places to draw in this share" % len(mine), flush=True)
    drawn, failed = 0, []
    for start in range(0, len(mine), BATCH):
        sh("git", "fetch", "-q", "--depth=1", "origin", "main")
        sh("git", "reset", "-q", "--hard", "origin/main")
        have = drawn(ROOT) | load_removed()
        todo = select_todo(mine[start:start + BATCH], have, 0, 1)
        if not todo:
            continue
        try:
            out, err = draw(todo)
        except Exception as e:
            print("Batch failed:", e); failed += [p["slug"] for p in todo]; continue
        for slug, msg in err.items():
            print("Could not draw", slug, msg); failed.append(slug)
        tmp = tempfile.mkdtemp()
        files, done = [], []
        for p in todo:
            if p["slug"] in out:
                files += render(p["slug"], out[p["slug"]], tmp)
                done.append(p)
        if done and push(tmp, files, done):
            drawn += len(done)
        elif done:
            failed += [p["slug"] for p in done]
        print("Batch from %d: %d drawn so far, %d failed" % (start, drawn, len(failed)), flush=True)
    print("Finished: drew %d, failed %d %s" % (drawn, len(failed), failed))


if __name__ == "__main__":
    count() if sys.argv[1:] == ["count"] else main()
