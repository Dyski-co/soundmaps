"""Publishes China score pages (c/<page>.html and c/<page>.png) to the live Sound Maps site, the same way the
China map and the score job publish: the public repo keeps exactly one commit, "Dyski website" by Dyski, and only
these files are added on top of what is already live (the `published` branch), so no other unfinished work is
ever published by this job. Needs PUBLIC_TOKEN, the same key the score job uses.
"""
import os, re, subprocess, sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "score-job"))
import publish  # the score job's publisher: only its git helper and checks are borrowed

CHINA = re.compile(r"^c/[a-z0-9]{16}\.(png|html)$")


def china_files(names):
    return sorted(n for n in names if CHINA.match(n))


def build_tree(repo, live, new):
    git = publish.git
    added = china_files(git(repo, "diff", "--name-only", "--diff-filter=AM", live, new).split("\n"))
    if not added:
        return None, []
    env = dict(os.environ, GIT_INDEX_FILE=os.path.join(repo, ".git", "china-scores-index"))
    git(repo, "read-tree", live, env=env)
    info = "".join("100644 %s\t%s\n" % (git(repo, "rev-parse", "%s:%s" % (new, f)), f) for f in added)
    subprocess.run(["git", "update-index", "--index-info"], cwd=repo, input=info, text=True, env=env, check=True)
    tree = git(repo, "write-tree", env=env)
    os.remove(env["GIT_INDEX_FILE"])
    return tree, added


def main(repo):
    git = publish.git
    token = os.environ.get("PUBLIC_TOKEN", "")
    if not token:
        print("No PUBLIC_TOKEN: China score pages made but not published.")
        return []
    url = "https://x-access-token:%s@%s" % (token, publish.PUBLIC)
    git(repo, "fetch", "-q", "--depth=1", "origin", "+main:refs/remotes/origin/main", "+published:refs/remotes/origin/published")
    git(repo, "fetch", "-q", "--depth=1", url, "+main:refs/remotes/public/main")
    if git(repo, "rev-parse", "public/main^{tree}") != git(repo, "rev-parse", "origin/published^{tree}"):
        sys.exit("The live site was changed outside the private repo. Not publishing over it; this needs a person.")
    tree, added = build_tree(repo, "origin/published", "origin/main")
    if not added:
        print("No new China score pages to publish")
        return []
    who = dict(os.environ, GIT_AUTHOR_NAME="Dyski", GIT_AUTHOR_EMAIL="hello@dyski.co",
               GIT_COMMITTER_NAME="Dyski", GIT_COMMITTER_EMAIL="hello@dyski.co")
    snap = git(repo, "commit-tree", tree, "-m", "Dyski website", env=who)
    mark = git(repo, "commit-tree", tree, "-p", "origin/published", "-m", "China score pages", env=who)
    git(repo, "push", "-q", "--force-with-lease=main:" + git(repo, "rev-parse", "public/main"), url, snap + ":refs/heads/main")
    git(repo, "push", "-q", "-f", "origin", mark + ":refs/heads/published")
    print("Published", ", ".join(added))
    return added


if __name__ == "__main__":
    main(os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..")))
