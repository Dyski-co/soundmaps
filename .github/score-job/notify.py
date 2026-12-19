"""Asks the outreach sheet to link any place whose score is now live. The sheet checks each image itself,
and also does this every hour on its own, so a slow site rebuild only delays it."""
import json, os, time, urllib.request

JOB = os.path.dirname(os.path.abspath(__file__))
cfg = os.path.join(JOB, "config.json")
c = json.load(open(cfg)) if os.path.exists(cfg) else {}
url = c.get("webapp")
if url:
    time.sleep(120)   # give GitHub Pages a moment to rebuild
    req = urllib.request.Request(url, data=json.dumps({"action": "check", "key": os.environ.get("SCORE_JOB_KEY", "")}).encode(), headers={"Content-Type": "text/plain"})
    try:
        print(urllib.request.urlopen(req, timeout=300).read().decode()[:200])
    except Exception as e:
        print("Sheet not told now; its hourly check will link the scores:", e)
