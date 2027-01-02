/* The Dyski mailing list moved from Mailchimp to Kit (Dec 2026). Sign ups who tick the box are added to Kit through the Kit API
   (KIT_API_KEY in Script Properties) and tagged "Sound Maps Duets". Kit's public form holds back server sign ups for a robot check, so the API is used. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { make } = require('./gas');

const API = 'https://api.kit.com/v4';
function kitReply(url, o) {
  o = o || {};
  if (url === API + '/tags' && (!o.method || o.method === 'get')) return { code: 200, body: JSON.stringify({ tags: [{ id: 5, name: 'Other' }, { id: 77, name: 'Sound Maps Duets' }], pagination: { has_next_page: false } }) };
  if (url === API + '/subscribers') return { code: 201, body: JSON.stringify({ subscriber: { id: 1 } }) };
  if (url === API + '/tags/77/subscribers') return { code: 201, body: JSON.stringify({ subscriber: { id: 1 } }) };
  return { code: 404, body: '{}' };
}
function kitWorld() {
  const t = make({ now: '2026-12-10T10:00:00Z' });
  t.ctx.PropertiesService.getScriptProperties().setProperty('KIT_API_KEY', 'kit_test');
  t.fetchReply = kitReply;
  return t;
}
const where = { place: 'Penzance', lat: 50.1188, lon: -5.5376 };

test('ticking the mailing list box adds the person to Kit with their first name, tagged Sound Maps Duets', () => {
  const t = kitWorld();
  const r = t.signup(Object.assign({ name: 'Ana Lopez', email: 'Ana@Example.com', list: true }, where));
  assert.equal(r.error, undefined, r.error);
  const add = t.fetches.filter(f => f.url === API + '/subscribers');
  assert.equal(add.length, 1);
  assert.equal(add[0].opts.method, 'post');
  assert.equal(add[0].opts.headers['X-Kit-Api-Key'], 'kit_test');
  assert.deepEqual(JSON.parse(add[0].opts.payload), { email_address: 'ana@example.com', first_name: 'Ana', state: 'active' });
  const tag = t.fetches.filter(f => f.url === API + '/tags/77/subscribers');
  assert.equal(tag.length, 1);
  assert.deepEqual(JSON.parse(tag[0].opts.payload), { email_address: 'ana@example.com' });
  assert.equal(t.rows('People').find(p => /ana@example\.com/i.test(p.email))['mailing list'], 'added');
});

test('with no Kit key saved yet nothing is sent and the sheet stays on yes', () => {
  const t = make({ now: '2026-12-10T10:00:00Z' });
  t.signup(Object.assign({ name: 'Eve', email: 'eve@example.com', list: true }, where));
  assert.equal(t.fetches.length, 0);
  assert.equal(t.rows('People').find(p => p.email === 'eve@example.com')['mailing list'], 'yes');
});

test('nothing is sent to Kit when the box is not ticked', () => {
  const t = make({ now: '2026-12-10T10:00:00Z' });
  t.signup(Object.assign({ name: 'Ben', email: 'ben@example.com' }, where));
  assert.equal(t.fetches.filter(f => /kit\.com|mailchimp/.test(f.url)).length, 0);
});

test('if Kit cannot take them, the sheet stays on yes so addMailingList can try again', () => {
  const t = kitWorld();
  t.fetchReply = () => ({ code: 500, body: 'error' });
  t.signup(Object.assign({ name: 'Cat', email: 'cat@example.com', list: true }, where));
  assert.equal(t.rows('People').find(p => p.email === 'cat@example.com')['mailing list'], 'yes');
  t.fetchReply = kitReply;
  t.g('addMailingList')();
  assert.equal(t.rows('People').find(p => p.email === 'cat@example.com')['mailing list'], 'added');
});

test('no Mailchimp left in the backend', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'apps-script', 'Code.gs'), 'utf8');
  assert.doesNotMatch(code, /mailchimp|MAILCHIMP/i);
});


test('the daily check adds anyone still waiting for the mailing list, so nobody waits for a person to notice', () => {
  const t = kitWorld();
  t.fetchReply = () => ({ code: 503, body: 'down' });
  t.signup(Object.assign({ name: 'Fay', email: 'fay@example.com', list: true }, where));
  assert.equal(t.rows('People').find(p => p.email === 'fay@example.com')['mailing list'], 'yes');
  t.fetchReply = kitReply;
  t.g('dailyCheck')();
  assert.equal(t.rows('People').find(p => p.email === 'fay@example.com')['mailing list'], 'added');
});
