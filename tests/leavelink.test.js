/* The leave page, opened from an emailed link: extra characters after the link, and a busy or dropped connection. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path'), vm = require('vm');

const KEY = '0123456789abcdef0123456789abcdef';
const script = fs.readFileSync(path.join(__dirname, '../leave.html'), 'utf8').match(/<script>(\(function[\s\S]*?)<\/script>/)[1];

/* opens the page with `k`, presses Leave if the form is there, and answers each try from `replies` */
async function leave(k, replies) {
  const sent = [], els = {}, make = id => els[id] = els[id] || { innerHTML: '', textContent: '', value: '', addEventListener(t, f) { this.submit = f; } };
  make('lnote').value = 'Too busy';
  const fetch = async (u, o) => {
    sent.push(JSON.parse(o.body));
    const r = replies[Math.min(sent.length, replies.length) - 1];
    if (r === 'drop') throw new TypeError('Failed to fetch');
    return { json: async () => r };
  };
  const window = { SOUNDMAPS: { API_URL: 'https://example.com/exec' } };
  vm.runInNewContext(script, { window, document: { getElementById: make }, location: { search: '?k=' + k }, URLSearchParams, fetch, setTimeout: f => setImmediate(f) });
  if (make('lform').submit) await make('lform').submit({ preventDefault() {} });
  return { sent, box: make('leave').innerHTML, msg: make('lmsg').textContent };
}

test('characters a mail app adds to the link are ignored', async () => {
  for (const extra of [').', ')', '.', '%3E', '%20', '%29.']) {
    const r = await leave(KEY + extra, [{ ok: true }]);
    assert.strictEqual(r.sent.length, 1, 'after the link: ' + extra);
    assert.strictEqual(r.sent[0].k, KEY);
    assert.match(r.box, /You've left/);
  }
});

test('a link cut short or a longer code never leaves for anyone', async () => {
  for (const k of ['', KEY.slice(0, 20), KEY + 'ab']) {
    const r = await leave(k, [{ ok: true }]);
    assert.strictEqual(r.sent.length, 0);
    assert.match(r.box, /use the whole link/);
  }
});

test('a dropped connection is tried again', async () => {
  const r = await leave(KEY, ['drop', { error: 'Service is busy' }, { ok: true }]);
  assert.strictEqual(r.sent.length, 3);
  assert.deepStrictEqual(r.sent[2], { action: 'leave', k: KEY, note: 'Too busy' });
  assert.match(r.box, /You've left/);
});

test('after three tries the page says so', async () => {
  const r = await leave(KEY, ['drop']);
  assert.strictEqual(r.sent.length, 3);
  assert.match(r.msg, /Something went wrong\. Please try again/);
});

test('a refusal is shown, not tried again', async () => {
  const r = await leave(KEY, [{ error: 'This link is not working.' }]);
  assert.strictEqual(r.sent.length, 1);
  assert.match(r.msg, /This link is not working/);
});
