#!/bin/bash
# Pushes apps-script/ to the live Sound Maps | Duets Apps Script and makes a new version of the same web app deployment,
# so the web address never changes. Run by .github/workflows/apps-script.yml after the tests pass.
#
# Safety: before pushing, it pulls the live script and checks it is exactly what was last deployed from here
# (LAST_DEPLOYED_DIR, taken from the script-deployed branch). If anyone edited the live script by hand, it stops
# and changes nothing, so their edit is never overwritten.
#
# Needs: SCRIPT_ID, DEPLOYMENT_ID, DESC, CLASPRC_JSON (the clasp login, as a repository secret),
#        LAST_DEPLOYED_DIR, DEPLOYED_FLAG (a file written once the deploy succeeds)
set -euo pipefail

if [ -z "${CLASPRC_JSON:-}" ]; then
  echo "::notice::No CLASPRC_JSON secret yet, so nothing was deployed. Add the secret to switch this on."
  exit 0
fi
: "${SCRIPT_ID:?}" "${DEPLOYMENT_ID:?}" "${DESC:?}" "${DEPLOYED_FLAG:?}"

if [ -z "${LAST_DEPLOYED_DIR:-}" ] || [ ! -f "$LAST_DEPLOYED_DIR/Code.gs" ]; then
  echo "::error::There is no record of the last deploy (the script-deployed branch), so the live script can't be checked. Nothing was changed."
  exit 1
fi

umask 077
printf '%s' "$CLASPRC_JSON" > "$HOME/.clasprc.json"

work=$(mktemp -d)
cfg="{\"scriptId\":\"$SCRIPT_ID\",\"rootDir\":\".\",\"fileExtension\":\"gs\"}"

# 1. what is live now
mkdir "$work/live"
printf '%s' "$cfg" > "$work/live/.clasp.json"
(cd "$work/live" && clasp pull >/dev/null)

same_json() { python3 -c 'import json,sys; sys.exit(0 if json.load(open(sys.argv[1])) == json.load(open(sys.argv[2])) else 1)' "$1" "$2"; }
if ! cmp -s "$work/live/Code.gs" "$LAST_DEPLOYED_DIR/Code.gs" || ! same_json "$work/live/appsscript.json" "$LAST_DEPLOYED_DIR/appsscript.json"; then
  echo "::error::The live script has been edited since the last deploy from GitHub, so nothing was pushed. Bring that edit into apps-script/ first."
  exit 1
fi

# 2. push the new code and make a new version of the same deployment
mkdir "$work/build"
cp apps-script/Code.gs apps-script/appsscript.json "$work/build/"
printf '%s' "$cfg" > "$work/build/.clasp.json"
(cd "$work/build" && clasp push -f && clasp deploy -i "$DEPLOYMENT_ID" -d "$DESC")

touch "$DEPLOYED_FLAG"
echo "Deployed: $DESC"
