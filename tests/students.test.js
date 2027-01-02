/* Students are only paired with students in the draw (Dion, 1 January 2027). node --test tests/ */
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const { make } = require('./gas');

const CODES = ['TestCode01', 'TestCode02', 'TestCode03', 'TestCode04'];
const fp = c => crypto.createHash('sha256').update('id|' + c).digest('hex').slice(0, 16);
const COUNTRIES = ['Portugal', 'Norway', 'Germany', 'Nigeria', 'Spain', 'Italy', 'Canada', 'Mexico'];
const RUNS = 20;

function world() {
  const t = make({ now: '2026-12-20T10:00:00Z' });
  CODES.forEach(c => t.g('ALUMNI_IDS').push(fp(c)));
  t.g('ensureColumns_')('People', t.g('ANSWER_COLUMNS'));
  t.person = n => t.rows('People').find(p => p.name === n);
  let n = 0;
  t.join = (name, student, extra = {}, rule) => {
    n++;
    const r = t.signup(Object.assign({ name, email: name.toLowerCase() + '@example.com', place: 'Place ' + n, lat: 10 + n, lon: n, student: !!student }, extra));
    assert.equal(r.error, undefined, r.error);
    t.g('set_')('People', t.person(name), 'country', COUNTRIES[n % COUNTRIES.length]);
    if (rule) t.g('set_')('People', t.person(name), 'pair rule', rule);
  };
  t.propose = () => { t.sheets.Pairs.data.length = 1; t.setNow('2027-01-04T09:00:00Z'); t.ui.answer = 'YES'; t.ui.alerts.length = 0; t.g('pairEveryoneWaiting')(); t.setNow('2026-12-20T10:00:00Z'); };
  t.partnersOf = n => t.rows('Pairs').filter(r => r['first name'] === n || r['second name'] === n).map(r => r['first name'] === n ? r['second name'] : r['first name']);
  t.mixed = () => t.rows('Pairs').filter(r => (t.person(r['first name']).student === 'yes') !== (t.person(r['second name']).student === 'yes')).map(r => r['first name'] + '+' + r['second name']);
  return t;
}

test('students are only paired with students, and everyone else with people who are not', () => {
  const t = world();
  ['Ana', 'Ben', 'Cai', 'Dee'].forEach(n => t.join(n, true));
  ['Eve', 'Fay', 'Gus', 'Hal', 'Ivy', 'Jo'].forEach(n => t.join(n, false));
  for (let i = 0; i < RUNS; i++) { t.propose(); assert.deepEqual(t.mixed(), []); assert.equal(t.rows('Pairs').length, 5); }
});

test('with an odd number of students, one who asked for two takes both, so no student is left out', () => {
  const t = world();
  t.join('Ana', true, { collabs: 2 }); t.join('Ben', true); t.join('Cai', true);
  ['Eve', 'Fay', 'Gus'].forEach(n => t.join(n, false));
  t.join('Hal', false, { collabs: 2 }); t.join('Ivy', false);
  for (let i = 0; i < RUNS; i++) {
    t.propose();
    assert.deepEqual(t.mixed(), []);
    assert.deepEqual(t.partnersOf('Ana').sort(), ['Ben', 'Cai']);
    ['Eve', 'Fay', 'Gus', 'Hal', 'Ivy'].forEach(n => assert.ok(t.partnersOf(n).length >= 1, n + ' has a partner'));
  }
});

test('a student left over with nobody to double up waits, and Dion is told', () => {
  const t = world();
  ['Ana', 'Ben', 'Cai'].forEach(n => t.join(n, true));
  ['Eve', 'Fay'].forEach(n => t.join(n, false));
  t.propose();
  assert.deepEqual(t.mixed(), []);
  assert.equal(t.rows('Pairs').length, 2);
  assert.match(t.mail[t.mail.length - 1].body, /Without a partner this time: (Ana|Ben|Cai)/);
});

test('a student and someone who is not, put in the same group by hand, are still paired; the student\'s other piece is with a student', () => {
  const t = world();
  t.join('Ana', true, { collabs: 2 }, 'group:hand'); t.join('Eve', false, {}, 'group:hand');
  ['Ben', 'Cai', 'Dee'].forEach(n => t.join(n, true));
  ['Fay', 'Gus'].forEach(n => t.join(n, false));
  for (let i = 0; i < RUNS; i++) {
    t.propose();
    assert.deepEqual(t.partnersOf('Eve'), ['Ana']);
    const p = t.partnersOf('Ana');
    assert.equal(p.length, 2);
    assert.ok(p.every(n => n === 'Eve' || ['Ben', 'Cai', 'Dee'].includes(n)), p.join());
    assert.equal(t.mixed().length, 1);
    assert.equal(t.rows('Pairs').find(r => r['first name'] === 'Eve' || r['second name'] === 'Eve').wishes, 'met');
  }
});

test('an alumnus who is a student is paired with students, not with alumni who are not', () => {
  const t = world();
  t.join('Ana', true, { alumni: CODES[0] }); t.join('Ben', true);
  t.join('Eve', false, { alumni: CODES[1] }); t.join('Fay', false, { alumni: CODES[2] });
  for (let i = 0; i < RUNS; i++) { t.propose(); assert.deepEqual(t.partnersOf('Ana'), ['Ben']); assert.deepEqual(t.partnersOf('Eve'), ['Fay']); }
});

test('two people waiting on a friend: with an odd number exactly one of them sits out the first round', () => {
  const t = world();
  ['Ana', 'Ben'].forEach(n => t.join(n, false, { collabs: 2, choice: 'friend', friendName: 'Zed', friendEmail: n.toLowerCase() + 'friend@example.com' }));
  ['Cai', 'Dee', 'Eve'].forEach(n => t.join(n, false));
  for (let i = 0; i < RUNS; i++) { t.propose(); assert.equal(t.rows('Pairs').length, 2, 'two pairs from five people'); ['Cai', 'Dee', 'Eve'].forEach(n => assert.equal(t.partnersOf(n).length, 1, n)); }
});

test('new partners after the pairing day keep to the same rule', () => {
  const t = world();
  t.join('Ana', true); t.join('Eve', false);
  ['Ana', 'Eve'].forEach(n => t.g('set_')('People', t.person(n), 'repair from', 'xold'));
  const log = [];
  t.g('repairPool_')(log);
  assert.equal(t.rows('Pairs').length, 0);
  assert.equal(log.filter(x => /^Waiting for a new partner/.test(x)).length, 2);
  t.join('Ben', true); t.g('set_')('People', t.person('Ben'), 'repair from', 'xold');
  t.g('repairPool_')([]);
  assert.deepEqual(t.partnersOf('Ana'), ['Ben']);
});

test('Check proposed pairs turns a pair red when Dion swaps a student in with someone who is not', () => {
  const t = world();
  t.join('Ana', true); t.join('Ben', true); t.join('Eve', false); t.join('Fay', false);
  t.propose();
  const r = t.rows('Pairs').find(x => [x['first name'], x['second name']].includes('Ana'));
  t.g('set_')('Pairs', r, r['first name'] === 'Ana' ? 'second name' : 'first name', 'Eve');
  t.g('checkProposedPairs')();
  const after = t.rows('Pairs').find(x => x.id === r.id);
  assert.equal(after.wishes, 'not met');
  assert.match(after['match notes'], /Ana is a student and Eve isn't/);
});

test('it is a setting: with "students together" set to no, students and others are drawn together', () => {
  const t = world();
  t.setSetting('students together', 'no');
  t.join('Ana', true); t.join('Eve', false);
  t.propose();
  assert.deepEqual(t.partnersOf('Ana'), ['Eve']);
});
