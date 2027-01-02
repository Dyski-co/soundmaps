"""Score tidy for the Sound Maps site, run by a scheduled task.

Reads the outreach sheet (as the JSON that the Google Sheets connector returns for each tab)
and the scores folder, then:
  removes scores no one can use any more (every contact declined, or was never reached),
  puts back a removed score if a contact using it is live again,
  restores the sharp 1920 version for places where someone has engaged,
  trims the duplicate full size copy for places sent but not replied to (the site's 404 page sends that
  address on to the email copy, the very same picture), and puts it back once someone there engages,
  lists sent contacts whose score is missing.

    python3 cleanup.py ROOT TAB.json [TAB.json ...]        report only
    python3 cleanup.py ROOT TAB.json [TAB.json ...] --apply

ROOT is the private source repo. Prints a JSON summary.
"""
import json, os, re, subprocess, sys

SENT = {"Sent", "Interested", "Replied", "In conversation", "Already emailed"}
ENGAGED = {"Interested", "Replied", "In conversation"}
GONE = {"Do not contact", "Not interested", "Not accepting", "Bounced", "Skipped", "No route"}
SHARP = "254f5cae"   # commit holding every score at 1920 wide (9 Dec 2026)
CONTACT_TABS = ("UK and Europe", "Worldwide", "PhD students", "Music orgs")


def slug_of(url):
    m = re.search(r"scores/(?:email/)?([^/?#]+)\.png", url or "")
    return m.group(1) if m else None


def status_word(s):
    return (s or "").split(" (")[0].strip()


def uses(tabs):
    """{slug: [status, ...]} for every contact row that points at a score."""
    inst = tabs.get("Institutions", [])
    by_name = {}
    if inst:
        h = inst[0]
        for r in inst[1:]:
            r = r + [""] * len(h)
            s = slug_of(r[h.index("Score image (full size)")]) or slug_of(r[h.index("Score image")])
            if s:
                by_name.setdefault(r[0].strip().lower(), s)
    out = {}
    for t in CONTACT_TABS:
        rows = tabs.get(t)
        if not rows:
            continue
        h = rows[0]
        st = h.index("Status")
        sc = h.index("Score image") if "Score image" in h else None
        nm = h.index("Institution") if "Institution" in h else h.index("Organisation")
        for r in rows[1:]:
            r = r + [""] * len(h)
            s = (slug_of(r[sc]) if sc is not None else None) or by_name.get(r[nm].strip().lower())
            if s:
                out.setdefault(s, []).append(status_word(r[st]))
    return out


def plan(use, have, removed, same_as_email, trimmed=frozenset()):
    """have: slugs with a score file (either address); removed: slugs on the never redraw list;
    same_as_email: slugs whose full size file is the email copy; trimmed: slugs with only the email copy."""
    remove, restore, sharpen, missing, trim, untrim = [], [], [], [], [], []
    for s, ss in sorted(use.items()):
        live = [x for x in ss if x not in GONE]
        if s in have and not any(x in SENT for x in ss) and not live:
            remove.append(s)
        if s in removed and live:
            restore.append(s)          # someone using it is live again: let the score job draw it
        if s in have and s in same_as_email and any(x in ENGAGED for x in ss):
            sharpen.append(s)
        if s not in have and s not in removed and any(x in SENT for x in ss):
            missing.append(s)
        if s in same_as_email and any(x in SENT for x in ss) and not any(x in ENGAGED for x in ss):
            trim.append(s)             # unreplied: one copy is enough, the 404 page covers the full size address
        if s in trimmed and any(x in ENGAGED for x in ss):
            untrim.append(s)           # someone replied: the full size address gets a real file again
    return {"remove": remove, "restore": restore, "sharpen": sharpen, "missing": missing,
            "trim": trim, "untrim": untrim}


def load_tabs(paths):
    tabs = {}
    for p in paths:
        d = json.load(open(p))
        tabs[d["range"].split("!")[0].strip("'")] = d["values"]
    return tabs


def main(argv):
    apply = "--apply" in argv
    args = [a for a in argv if a != "--apply"]
    root, files = args[0], args[1:]
    sc = os.path.join(root, "scores")
    rfile = os.path.join(root, ".github", "score-job", "removed.json")
    removed = set(json.load(open(rfile))) if os.path.exists(rfile) else set()
    full = {f[:-4] for f in os.listdir(sc) if f.endswith(".png")}
    ed = os.path.join(sc, "email")
    email = {f[:-4] for f in os.listdir(ed) if f.endswith(".png")} if os.path.isdir(ed) else set()
    have, trimmed = full | email, email - full
    same = {s for s in full & email if
            open(os.path.join(sc, s + ".png"), "rb").read() == open(os.path.join(sc, "email", s + ".png"), "rb").read()}
    p = plan(uses(load_tabs(files)), have, removed, same, trimmed)
    if apply:
        for s in p["remove"]:
            for f in (os.path.join(sc, s + ".png"), os.path.join(sc, "email", s + ".png")):
                if os.path.exists(f):
                    os.remove(f)
        removed = (removed | set(p["remove"])) - set(p["restore"])
        json.dump(sorted(removed), open(rfile, "w"), indent=1)
        done = []
        for s in p["sharpen"]:
            r = subprocess.run(["git", "-C", root, "show", "%s:scores/%s.png" % (SHARP, s)], capture_output=True)
            if r.returncode == 0 and r.stdout:
                open(os.path.join(sc, s + ".png"), "wb").write(r.stdout)
                done.append(s)
        p["sharpen"] = done
        for s in p["trim"]:
            os.remove(os.path.join(sc, s + ".png"))
        for s in p["untrim"]:
            r = subprocess.run(["git", "-C", root, "show", "%s:scores/%s.png" % (SHARP, s)], capture_output=True)
            pic = r.stdout if r.returncode == 0 and r.stdout else open(os.path.join(sc, "email", s + ".png"), "rb").read()
            open(os.path.join(sc, s + ".png"), "wb").write(pic)
    print(json.dumps(p, indent=1))


if __name__ == "__main__":
    main(sys.argv[1:])
