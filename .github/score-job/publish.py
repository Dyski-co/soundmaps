"""Publishes new and redrawn score images to the live Sound Maps site (Dyski-co/soundmaps), following the
dyski-site-publish rule: the public repo keeps exactly one commit, "Dyski website" by Dyski, and only
score images are added on top of what is already live (the `published` branch of this private repo),
so unfinished site work on main is never published by this job.

Needs PUBLIC_TOKEN: a GitHub key that can write to Dyski-co/soundmaps only.
"""
import os, re, subprocess, sys

PUBLIC = "github.com/Dyski-co/soundmaps"
SCORE = re.compile(r"^scores/(email/)?[^/]+\.png$")


def git(repo, *a, env=None, check=True):
    # actions/checkout leaves its own key in an extra header for every github.com address, which would win over
    # PUBLIC_TOKEN and be refused by the public repo; clear it for the public repo only (the private one still needs it)
    r = subprocess.run(["git", "-c", "http.https://github.com/Dyski-co/soundmaps.extraheader=", *a], cwd=repo, capture_output=True, text=True, env=env)
    if check and r.returncode:
        raise RuntimeError("git %s failed: %s" % (" ".join(a[:2]), r.stderr.strip()[:300]))
    return r.stdout.strip()


def score_files(names):
    return sorted(n for n in names if SCORE.match(n))


def build_tree(repo, live, new):
    """The tree to publish: what is live, plus score images that are new or redrawn on `new`. (tree, added)"""
    added = score_files(git(repo, "diff", "--name-only", "--diff-filter=AM", live, new).split("\n"))
    if not added:
        return None, []
    env = dict(os.environ, GIT_INDEX_FILE=os.path.join(repo, ".git", "publish-index"))
    git(repo, "read-tree", live, env=env)
    info = "".join("100644 %s\t%s\n" % (git(repo, "rev-parse", "%s:%s" % (new, f)), f) for f in added)
    subprocess.run(["git", "update-index", "--index-info"], cwd=repo, input=info, text=True, env=env, check=True)
    tree = git(repo, "write-tree", env=env)
    os.remove(env["GIT_INDEX_FILE"])
    return tree, added


def main(repo):
    token = os.environ.get("PUBLIC_TOKEN", "")
    if not token:
        print("No PUBLIC_TOKEN yet: scores are drawn but not published.")
        return []
    url = "https://x-access-token:%s@%s" % (token, PUBLIC)
    git(repo, "fetch", "-q", "--depth=1", "origin", "+main:refs/remotes/origin/main", "+published:refs/remotes/origin/published")
    git(repo, "fetch", "-q", "--depth=1", url, "+main:refs/remotes/public/main")
    if git(repo, "rev-parse", "public/main^{tree}") != git(repo, "rev-parse", "origin/published^{tree}"):
        sys.exit("The live site was changed outside the private repo. Not publishing over it; this needs a person.")
    tree, added = build_tree(repo, "origin/published", "origin/main")
    if not added:
        print("Nothing new to publish")
        return []
    who = dict(os.environ, GIT_AUTHOR_NAME="Dyski", GIT_AUTHOR_EMAIL="hello@dyski.co",
               GIT_COMMITTER_NAME="Dyski", GIT_COMMITTER_EMAIL="hello@dyski.co")
    snap = git(repo, "commit-tree", tree, "-m", "Dyski website", env=who)
    mark = git(repo, "commit-tree", tree, "-p", "origin/published", "-m", "New score images", env=who)
    git(repo, "push", "-q", "--force-with-lease=main:" + git(repo, "rev-parse", "public/main"), url, snap + ":refs/heads/main")
    git(repo, "push", "-q", "-f", "origin", mark + ":refs/heads/published")
    print("Published %d score images" % len(added))
    return added


if __name__ == "__main__":
    done = main(os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..")))
    if os.environ.get("GITHUB_OUTPUT"):
        open(os.environ["GITHUB_OUTPUT"], "a").write("published=%d\n" % len(done))
