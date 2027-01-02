"""Tests for deploy.sh, with a fake clasp on PATH. python3 -m pytest .github/apps-script -q"""
import json, os, subprocess, tempfile, pathlib, unittest

HERE = pathlib.Path(__file__).resolve().parent
REPO = HERE.parent.parent
CODE = (REPO / 'apps-script' / 'Code.gs').read_text()
MANIFEST = (REPO / 'apps-script' / 'appsscript.json').read_text()

FAKE = r'''#!/bin/bash
# fake clasp: "live" project lives in $FAKE_LIVE; every call is logged
echo "$@" >> "$FAKE_LOG"
case "$1" in
  pull) cp "$FAKE_LIVE"/Code.gs ./Code.gs; cp "$FAKE_LIVE"/appsscript.json ./appsscript.json ;;
  push) cp ./Code.gs "$FAKE_LIVE"/Code.gs; cp ./appsscript.json "$FAKE_LIVE"/appsscript.json ;;
  deploy) echo "Deployed $3 @99" ;;
esac
'''

class Deploy(unittest.TestCase):
    def run_deploy(self, live_code, last_code, secret='{"token":"x"}', manifest_live=MANIFEST):
        d = pathlib.Path(tempfile.mkdtemp())
        (d / 'bin').mkdir(); (d / 'live').mkdir(); (d / 'last').mkdir(); (d / 'home').mkdir()
        clasp = d / 'bin' / 'clasp'; clasp.write_text(FAKE); clasp.chmod(0o755)
        (d / 'live' / 'Code.gs').write_text(live_code); (d / 'live' / 'appsscript.json').write_text(manifest_live)
        if last_code is not None:
            (d / 'last' / 'Code.gs').write_text(last_code); (d / 'last' / 'appsscript.json').write_text(MANIFEST)
        env = dict(os.environ, PATH=str(d / 'bin') + ':' + os.environ['PATH'], HOME=str(d / 'home'),
                   FAKE_LIVE=str(d / 'live'), FAKE_LOG=str(d / 'log'), SCRIPT_ID='SID', DEPLOYMENT_ID='DEP',
                   CLASPRC_JSON=secret, LAST_DEPLOYED_DIR=str(d / 'last') if last_code is not None else '',
                   DESC='Test change', DEPLOYED_FLAG=str(d / 'flag'))
        r = subprocess.run(['bash', str(HERE / 'deploy.sh')], cwd=REPO, env=env, capture_output=True, text=True)
        log = (d / 'log').read_text() if (d / 'log').exists() else ''
        return r, log, d

    def test_deploys_when_live_matches_last_deployed(self):
        r, log, d = self.run_deploy(live_code='old code', last_code='old code')
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        self.assertIn('push -f', log)
        self.assertIn('deploy -i DEP -d Test change', log)
        self.assertEqual((d / 'live' / 'Code.gs').read_text(), CODE)
        self.assertTrue((d / 'flag').exists())
        self.assertEqual(json.loads((d / 'home' / '.clasprc.json').read_text()), {'token': 'x'})

    def test_refuses_when_live_was_edited_by_hand(self):
        r, log, d = self.run_deploy(live_code='someone edited this in the editor', last_code='old code')
        self.assertNotEqual(r.returncode, 0)
        self.assertNotIn('push', log)
        self.assertEqual((d / 'live' / 'Code.gs').read_text(), 'someone edited this in the editor')
        self.assertIn('edited', r.stdout + r.stderr)
        self.assertFalse((d / 'flag').exists())

    def test_refuses_when_manifest_changed_live(self):
        changed = json.dumps(dict(json.loads(MANIFEST), timeZone='America/New_York'))
        r, log, d = self.run_deploy(live_code='old code', last_code='old code', manifest_live=changed)
        self.assertNotEqual(r.returncode, 0)
        self.assertNotIn('push', log)

    def test_manifest_formatting_alone_is_not_a_change(self):
        reformatted = json.dumps(json.loads(MANIFEST))
        r, log, d = self.run_deploy(live_code='old code', last_code='old code', manifest_live=reformatted)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)

    def test_refuses_with_no_record_of_the_last_deploy(self):
        r, log, d = self.run_deploy(live_code='old code', last_code=None)
        self.assertNotEqual(r.returncode, 0)
        self.assertNotIn('push', log)

    def test_skips_quietly_until_the_login_secret_exists(self):
        r, log, d = self.run_deploy(live_code='old code', last_code='old code', secret='')
        self.assertEqual(r.returncode, 0)
        self.assertEqual(log, '')
        self.assertFalse((d / 'flag').exists())

if __name__ == '__main__':
    unittest.main()
