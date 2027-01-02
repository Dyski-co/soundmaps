/* The graphic scores archive: every picture kept on our own site is a real file, with its source and licence. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const window = {};
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js/archive-data.js'), 'utf8'), { window });

test('every archive picture on our own site is a real file', () => {
  let own = 0;
  for (const s of window.SCORES) for (const src of [s.img && s.img.src, s.img && s.img.big, ...(s.more || []).map(m => m.src)]) {
    if (!src || /^https?:/.test(src)) continue;
    own++;
    assert.ok(fs.existsSync(path.join(ROOT, src)), s.title + ': ' + src);
  }
  assert.ok(own > 5);
});

test('every archive picture names its source page and licence', () => {
  for (const s of window.SCORES) if (s.img) assert.ok(s.img.page && s.img.lic, s.title);
});

test('the St Gall neumes picture is kept on our own site', () => {
  const s = window.SCORES.find(x => x.title === 'Neumes for the Christmas Mass');
  assert.match(s.img.src, /^images\/scores\//);
  assert.match(s.img.lic, /CC BY-NC 4\.0/);
});
