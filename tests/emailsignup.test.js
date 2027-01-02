/* Sign ups that arrive by email (the China page can't use the form). The inbox task writes the person's details as a
   People row with status "by email"; the script does the rest. node --test tests/ */
const test = require('node:test');
const assert = require('node:assert/strict');
const { make } = require('./gas');

const PLACES = { shanghai: [31.23, 121.47], yanjiao: [39.95, 116.81], tokyo: [35.68, 139.69] };
function world(now) {
  const t = make({ now: now || '2026-12-17T18:00:00Z' });
  t.geo = (la, lo) => (lo > 130 ? 'Japan' : lo > 100 ? 'China' : 'United Kingdom');
  t.geocode = q => { const k = Object.keys(PLACES).find(p => q.toLowerCase().includes(p)); return k ? [{ lat: PLACES[k][0], lon: PLACES[k][1], country: k === 'tokyo' ? 'Japan' : 'China' }] : []; };
  t.signup({ name: 'Ana', email: 'ana@example.com', place: 'Penzance', mapName: 'Penzance', lat: 50.12, lon: -5.53 });   /* someone ordinary, so later columns exist */
  t.g('ensureColumns_')('People', t.g('ANSWER_COLUMNS'));
  t.clearMail();
  t.add = o => {
    const row = Object.assign({ id: 'p1a2b3c', 'signed up': '2026-12-12 05:23', name: 'Mei Lin', email: 'mei@example.com', place: 'Shanghai', country: 'China', status: 'by email', '18 or over': 'yes', 'mailing list': 'yes' }, o);
    t.g('appendRow_')('People', row); return row.id;
  };
  t.run = () => t.get({ action: 'emailsignups' });
  t.person = id => t.rows('People').find(p => p.id === id);
  t.admin = () => t.mail.filter(m => m.to === 'dion@dyski.co');
  return t;
}

test('someone who signed up by email goes into the draw with everything a form sign up has', () => {
  const t = world(), id = t.add({});
  const r = t.run();
  assert.equal(r.added, 1, JSON.stringify(r));
  const p = t.person(id);
  assert.equal(p.status, 'waiting');
  assert.equal(p.lat, 31.23); assert.equal(p.lon, 121.47);
  assert.equal(p.country, 'China');
  assert.equal(Number(p.wants), 1); assert.equal(Number(p.collabs), 0);
  assert.match(String(p.key), /^[a-f0-9]{32}$/);
  assert.ok(p['questions sent'], 'so the 30 December reminder reaches them too');
  assert.ok(t.g('waitingToPair_')().some(x => x.id === id), 'in the 4 January draw');
});

test('they get one reply: you are on the list, the date, the four questions, and the Chinese below', () => {
  const t = world(); t.add({}); t.run(); t.run(); t.run();
  const m = t.mailTo('mei@example.com');
  assert.equal(m.length, 1, 'never sent twice');
  const b = m[0].body;
  assert.match(b, /Hello Mei Lin,/); assert.match(b, /from Shanghai/); assert.match(b, /You're on the list/); assert.match(b, /Monday 4 January/);
  ['1.', '2.', '3.', '4.'].forEach(n => assert.equal(b.split('\n' + n).length, 3, n + ' once in each language'));
  assert.match(b, /Machine translation:/); assert.match(b, /你好/);
  assert.doesNotMatch(b, /[{}]/, 'nothing left unfilled');
  assert.doesNotMatch(b, /[—–]/); assert.doesNotMatch(b, /google/i);
  assert.doesNotMatch(b, /any part of making/, 'no AI question when they already confirmed');
  assert.equal(m[0].replyTo, 'dion@dyski.co');
});

test('someone who did not mention AI is added, and asked to confirm in the same reply', () => {
  const t = world(), id = t.add({ notes: 'Signed up by email. AI not confirmed.' }); t.run();
  assert.equal(t.person(id).status, 'waiting');
  const b = t.mailTo('mei@example.com')[0].body;
  assert.match(b, /doesn't use AI in any part of making the piece/); assert.match(b, /AI。/);
});

test('someone who did not say they are 18 is asked once, and goes in when they say yes', () => {
  const t = world(), id = t.add({ '18 or over': '' }); t.run(); t.run();
  assert.equal(t.person(id).status, 'asked by email');
  assert.equal(t.mailTo('mei@example.com').length, 1);
  assert.match(t.mailTo('mei@example.com')[0].body, /18 or over/);
  assert.ok(!t.g('waitingToPair_')().some(x => x.id === id));
  t.g('set_')('People', t.person(id), '18 or over', 'yes'); t.g('set_')('People', t.person(id), 'status', 'by email'); t.run();
  assert.equal(t.person(id).status, 'waiting');
  assert.equal(t.mailTo('mei@example.com').length, 2);
});

test('someone already signed up is not added twice and gets no second email', () => {
  const t = world(), id = t.add({ email: 'ANA@example.com' }); t.run();
  assert.equal(t.person(id).status, 'removed');
  assert.match(t.person(id).notes, /already signed up/i);
  assert.equal(t.mailTo('ana@example.com').length + t.mailTo('ANA@example.com').length, 0);
  assert.equal(t.g('waitingToPair_')().length, 1);
});

test('the same person written twice in one go is only added once', () => {
  const t = world(); t.add({}); t.add({ id: 'p9z9z9z' }); t.run();
  assert.equal(t.rows('People').filter(p => p.status === 'waiting' && p.email === 'mei@example.com').length, 1);
  assert.equal(t.mailTo('mei@example.com').length, 1);
});

test('a place Maps cannot find uses the position given', () => {
  const t = world(), id = t.add({ place: 'Nowhere Lane', lat: 39.91, lon: 116.37 }); t.run();
  assert.equal(t.person(id).status, 'waiting'); assert.equal(t.person(id).lat, 39.91);
});

test('a place nobody can find is never guessed: Dion is told once, and the morning check keeps saying so', () => {
  const t = world(), id = t.add({ place: 'Qqqq' }); t.run(); t.run();
  assert.equal(t.person(id).status, 'check by hand');
  assert.equal(t.mailTo('mei@example.com').length, 0);
  assert.equal(t.admin().length, 1); assert.match(t.admin()[0].body, /Mei Lin/);
  assert.ok(t.g('sheetProblems_')().some(x => /Mei Lin/.test(x)));
});

test('a match in the wrong country is not used', () => {
  const t = world(), id = t.add({ place: 'Tokyo', country: 'China' }); t.run();
  assert.equal(t.person(id).status, 'check by hand');
});

test('a broken email address or a missing name goes to Dion, not into the draw', () => {
  const t = world(), a = t.add({ email: 'mei at example' }), b = t.add({ id: 'p2', name: '' }); t.run();
  assert.equal(t.person(a).status, 'check by hand'); assert.equal(t.person(b).status, 'check by hand');
});

test('an email sent before the close still counts if it is read after; one sent later does not', () => {
  const t = world('2027-01-04T08:30:00Z');
  const a = t.add({ 'signed up': '2027-01-03 21:00' }), b = t.add({ id: 'p2', email: 'late@example.com', 'signed up': '2027-01-04 08:00' }); t.run();
  assert.equal(t.person(a).status, 'waiting'); assert.equal(t.person(b).status, 'check by hand');
});

test('the mailing list box is passed on, and only when ticked', () => {
  const t = world(); t.ctx.PropertiesService.getScriptProperties().setProperty('KIT_API_KEY', 'k');
  t.add({}); t.add({ id: 'p2', email: 'no@example.com', 'mailing list': '' }); t.run();
  const posts = t.fetches.filter(f => /\/subscribers$/.test(f.url) && !/tags/.test(f.url)).map(f => f.opts.payload).join();
  assert.match(posts, /mei@example\.com/); assert.doesNotMatch(posts, /no@example\.com/);
});

test('one failed send never loses the person or stops the next one', () => {
  const t = world(), a = t.add({ email: 'invalid@example.com' }), b = t.add({ id: 'p2', email: 'ok@example.com' }); t.run();
  assert.equal(t.person(a).status, 'waiting'); assert.equal(t.person(b).status, 'waiting');
  assert.equal(t.mailTo('ok@example.com').length, 1);
  assert.ok(t.admin().some(m => /Mei Lin/.test(m.body) && /reply/i.test(m.body)));
});

test('it runs by itself every ten minutes, and only one timer is ever made', () => {
  const t = world(); t.run(); t.run(); t.signup({ name: 'Bo', email: 'bo@example.com', place: 'Penzance', mapName: 'Penzance', lat: 50.12, lon: -5.53 });
  assert.equal(t.triggers.filter(x => x === 'emailSignUps').length, 1);
});

test('the public address gives away no names or emails, and nothing happens while another job holds the lock', () => {
  const t = world(), id = t.add({});
  t.lockBusy = true; t.run(); assert.equal(t.person(id).status, 'by email'); t.lockBusy = false;
  assert.doesNotMatch(JSON.stringify(t.run()), /mei|example/i);
});

test('someone not finished yet is not on the public map', () => {
  const t = world(); t.add({ status: 'asked by email', lat: 31.2, lon: 121.4 });
  assert.equal(t.get({ action: 'map' }).people, 1);
});
