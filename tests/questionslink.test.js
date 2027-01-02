/* The questions page, opened from an emailed link: extra characters after the link, and a busy or dropped connection. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path'), vm = require('vm');

const KEY = '0123456789abcdef0123456789abcdef';
const OPENED = { left: true, name: 'Example' };   /* the simplest answer the page can draw without a full browser */
const BAD = { error: 'This link is not working. Please use the whole link from your email.' };

/* opens the page's script with `replies`, one for each try: an object, 'drop' (no connection) or 'html' (not an answer) */
async function open(key, replies) {
  const asked = [], el = { innerHTML: '' };
  const window = { SOUNDMAPS: { API_URL: 'https://example.com/exec', CONTACT_EMAIL: 'hello@example.com' } };
  const fetch = async u => {
    asked.push(new URL(u).searchParams.get('k'));
    const r = replies[Math.min(asked.length, replies.length) - 1];
    if (r === 'drop') throw new TypeError('Failed to fetch');
    return { json: async () => { if (r === 'html') throw new SyntaxError('Unexpected token <'); return r; } };
  };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/questions.js'), 'utf8'),
    { window, URL, fetch, setTimeout: f => setImmediate(f), console });
  await window.DuetsQuestions.render(el, key);
  return { asked, html: el.innerHTML };
}

test('characters a mail app adds to the link are ignored', async () => {
  for (const extra of [').', ')', '.', '>', '%29.', ' ', '"', '&nbsp;']) {
    const r = await open(KEY + extra, [OPENED]);
    assert.deepStrictEqual(r.asked, [KEY], 'after the link: ' + extra);
  }
  assert.deepStrictEqual((await open('<' + KEY, [OPENED])).asked, [KEY]);
  assert.deepStrictEqual((await open(KEY.toUpperCase(), [OPENED])).asked, [KEY]);
});

test('a link cut short or a longer code is sent as it is, never guessed at', async () => {
  for (const k of [KEY.slice(0, 20), KEY + 'ab']) {
    const r = await open(k, [BAD]);
    assert.deepStrictEqual(r.asked, [k]);
    assert.match(r.html, /This link is not working/);
  }
});

test('a dropped connection or a busy moment is tried again, up to three times', async () => {
  for (const first of ['drop', 'html', { error: 'Service is busy, try again' }]) {
    const r = await open(KEY, [first, first, OPENED]);
    assert.strictEqual(r.asked.length, 3);
    assert.match(r.html, /left Sound Maps/);
  }
});

test('after three tries the page says so, with the address to write to', async () => {
  const r = await open(KEY, ['drop']);
  assert.strictEqual(r.asked.length, 3);
  assert.match(r.html, /Something went wrong\. Please try again\..*hello@example\.com/);
});

test('a link that is wrong is not tried again', async () => {
  assert.strictEqual((await open(KEY, [BAD])).asked.length, 1);
});
