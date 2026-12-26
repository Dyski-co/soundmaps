/* Matching on the answers to the pairing questions (agreed with Dion, 21 December 2026). node --test tests/ */
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const { make } = require('./gas');

const P = {
  penzance: { place: 'Penzance', lat: 50.1188, lon: -5.5376, country: 'United Kingdom' },
  cardiff: { place: 'Cardiff', lat: 51.4816, lon: -3.1791, country: 'United Kingdom' },
  leeds: { place: 'Leeds', lat: 53.8, lon: -1.55, country: 'United Kingdom' },
  lisbon: { place: 'Lisbon', lat: 38.72, lon: -9.14, country: 'Portugal' },
  oslo: { place: 'Oslo', lat: 59.91, lon: 10.75, country: 'Norway' },
  berlin: { place: 'Berlin', lat: 52.52, lon: 13.4, country: 'Germany' },
  lagos: { place: 'Lagos', lat: 6.5244, lon: 3.3792, country: 'Nigeria' },
  kyiv: { place: 'Kyiv', lat: 50.45, lon: 30.52, country: 'Ukraine' },
  moscow: { place: 'Moscow', lat: 55.75, lon: 37.62, country: 'Russia' },
  madrid: { place: 'Madrid', lat: 40.42, lon: -3.7, country: 'Spain' },
  rome: { place: 'Rome', lat: 41.9, lon: 12.5, country: 'Italy' }
};
const ELEC = 'Electronic music: synths, modular, production', SONG = 'Instruments, voice and songs',
  FIELD = 'Field recording and found sound', IMPROV = 'Improvisation and experimental music';
const NEW = "I'm new to it and finding my way", ALONG = 'I make it regularly, alongside other work',
  JOB = "It's my job (performing, composing, session work, sound design)", RESEARCH = 'I research or teach it (at a university or similar)';
const SIMILAR = 'Someone who makes similar things to me', DIFFERENT = 'Someone who makes different things from me';
const CODES = ['TestCode01', 'TestCode02', 'TestCode03', 'TestCode04'];
const fp = c => crypto.createHash('sha256').update('id|' + c).digest('hex').slice(0, 16);

function world() {
  const t = make({ now: '2026-12-20T10:00:00Z' });
  CODES.forEach(c => t.g('ALUMNI_IDS').push(fp(c)));
  t.geo = (la, lo) => (Object.values(P).find(p => p.lat === la && p.lon === lo) || {}).country;
  t.g('ensureColumns_')('People', t.g('ANSWER_COLUMNS'));
  t.person = n => t.rows('People').find(p => p.name === n);
  /* sign up, then answer the questions: a = { experience, makes, partner, rule } */
  t.join = (name, where, a = {}, extra = {}) => {
    const loc = Object.assign({}, P[where]); delete loc.country;
    const r = t.signup(Object.assign({ name, email: name.toLowerCase() + '@example.com' }, loc, extra));
    assert.equal(r.error, undefined, r.error);
    const set = (h, v) => t.g('set_')('People', t.person(name), h, v);
    set('country', P[where].country);
    if (a.experience) set('experience', [].concat(a.experience).join(' | '));
    if (a.makes) set('makes', [].concat(a.makes).join(' | '));
    if (a.partner) set('partner type', a.partner);
    if (a.rule) set('pair rule', a.rule);
  };
  t.propose = () => { t.sheets.Pairs.data.length = 1; t.setNow('2027-01-04T09:00:00Z'); t.ui.answer = 'YES'; t.g('pairEveryoneWaiting')(); t.setNow('2026-12-20T10:00:00Z'); };
  t.pairs = () => t.rows('Pairs').map(r => [r['first name'], r['second name']].sort().join('+'));
  t.partnersOf = n => t.rows('Pairs').filter(r => r['first name'] === n || r['second name'] === n).map(r => r['first name'] === n ? r['second name'] : r['first name']);
  return t;
}
const RUNS = 30;

test('someone who wants a similar partner gets someone who shares a kind of making', () => {
  const t = world();
  t.join('Ana', 'penzance', { makes: ELEC, partner: SIMILAR });
  t.join('Ben', 'lisbon', { makes: [FIELD, ELEC] });
  t.join('Cai', 'oslo', { makes: FIELD }); t.join('Dee', 'berlin', { makes: SONG });
  for (let i = 0; i < RUNS; i++) { t.propose(); assert.deepEqual(t.partnersOf('Ana'), ['Ben'], t.pairs().join(', ')); }
});

test('someone who wants a different partner never gets someone who shares a kind of making, when there is a choice', () => {
  const t = world();
  t.join('Ana', 'penzance', { makes: ELEC, partner: DIFFERENT });
  t.join('Ben', 'lisbon', { makes: ELEC }); t.join('Cai', 'oslo', { makes: FIELD }); t.join('Dee', 'berlin', { makes: SONG });
  for (let i = 0; i < RUNS; i++) { t.propose(); assert.notDeepEqual(t.partnersOf('Ana'), ['Ben'], t.pairs().join(', ')); }
});

test('the partner\'s wish counts too: a surprise person is not given to someone who wants a different maker of the same kind', () => {
  const t = world();
  t.join('Ana', 'penzance', { makes: ELEC });
  t.join('Ben', 'lisbon', { makes: ELEC, partner: DIFFERENT }); t.join('Cai', 'oslo', { makes: FIELD }); t.join('Dee', 'berlin', { makes: FIELD });
  for (let i = 0; i < RUNS; i++) { t.propose(); assert.notDeepEqual(t.partnersOf('Ana'), ['Ben']); }
});

test('no big gaps: someone new to it is never paired with someone whose job it is or who researches or teaches it', () => {
  const t = world();
  t.join('Ana', 'penzance', { experience: NEW });
  t.join('Ben', 'lisbon', { experience: JOB }); t.join('Cai', 'oslo', { experience: RESEARCH }); t.join('Dee', 'berlin', { experience: ALONG });
  for (let i = 0; i < RUNS; i++) { t.propose(); assert.deepEqual(t.partnersOf('Ana'), ['Dee'], t.pairs().join(', ')); }
});

test('different countries where possible', () => {
  const t = world();
  t.join('Ana', 'penzance'); t.join('Ben', 'cardiff'); t.join('Cai', 'lisbon'); t.join('Dee', 'madrid');
  for (let i = 0; i < RUNS; i++) { t.propose(); t.pairs().forEach(p => assert.ok(p !== 'Ana+Ben' && p !== 'Cai+Dee', p)); }
});

test('Russia and Ukraine are never proposed together, even with nobody else; unless both have asked', () => {
  const t = world();
  t.join('Ana', 'kyiv'); t.join('Ben', 'moscow');
  t.propose(); assert.equal(t.rows('Pairs').length, 0);
  const u = world();
  u.join('Ana', 'kyiv', { rule: 'allow:Russia' }); u.join('Ben', 'moscow', { rule: 'allow:Ukraine' });
  u.propose(); assert.deepEqual(u.pairs(), ['Ana+Ben']);
});

test('the odd one is always someone who asked for two Duets: they get one now, and nobody who asked for one is left out', () => {
  for (let i = 0; i < RUNS; i++) {
    const t = world();
    t.join('Ana', 'penzance', {}, { collabs: 2 }); t.join('Eve', 'oslo', {}, { collabs: 2 });
    t.join('Ben', 'lisbon'); t.join('Cai', 'berlin'); t.join('Dee', 'lagos');
    t.propose();
    ['Ben', 'Cai', 'Dee'].forEach(n => assert.equal(t.partnersOf(n).length, 1, n + ': ' + t.pairs().join(', ')));
    assert.equal(t.partnersOf('Ana').length + t.partnersOf('Eve').length, 3, t.pairs().join(', '));
  }
});

test('with three people and one wanting two, the one wanting two takes both', () => {
  for (let i = 0; i < RUNS; i++) {
    const t = world();
    t.join('Ana', 'penzance', {}, { collabs: 2 }); t.join('Ben', 'lisbon'); t.join('Cai', 'berlin');
    t.propose();
    assert.equal(t.partnersOf('Ana').length, 2, t.pairs().join(', '));
  }
});

test('two Duets are contrasting: the two partners are not from the same country and the same kind of making', () => {
  for (let i = 0; i < RUNS; i++) {
    const t = world();
    t.join('Ana', 'penzance', {}, { collabs: 2 });
    t.join('Ben', 'berlin', { makes: ELEC }); t.join('Fay', 'berlin', { makes: ELEC });
    t.join('Dee', 'rome', { makes: IMPROV }); t.join('Gus', 'rome', { makes: IMPROV });
    t.propose();
    const two = t.partnersOf('Ana').sort().join('+');
    assert.ok(two !== 'Ben+Fay' && two !== 'Dee+Gus', two);
  }
});

test('all alumni are paired with alumni from a different residency, whether or not they asked', () => {
  const t = world();
  const res = t.ctx.__get('ALUMNI_RES');
  res[t.g('alumniId_')(CODES[0])] = 'aaa'; res[t.g('alumniId_')(CODES[1])] = 'bbb';
  t.join('Ana', 'penzance', {}, { alumni: CODES[0] }); t.join('Ben', 'lisbon', {}, { alumni: CODES[1] });
  t.join('Cai', 'oslo'); t.join('Dee', 'berlin');
  for (let i = 0; i < RUNS; i++) { t.propose(); assert.deepEqual(t.partnersOf('Ana'), ['Ben'], t.pairs().join(', ')); }
});

test('a rule from someone\'s note: not:electronic keeps electronic makers away', () => {
  const t = world();
  t.join('Ana', 'penzance', { rule: 'not:electronic' });
  t.join('Ben', 'lisbon', { makes: ELEC }); t.join('Cai', 'oslo', { makes: [ELEC, SONG] }); t.join('Dee', 'berlin', { makes: FIELD });
  for (let i = 0; i < RUNS; i++) { t.propose(); assert.deepEqual(t.partnersOf('Ana'), ['Dee']); }
});

test('a rule from someone\'s note: makes:voice finds a singer or songwriter', () => {
  const t = world();
  t.join('Ana', 'penzance', { rule: 'makes:songs' });
  t.join('Ben', 'lisbon', { makes: ELEC }); t.join('Cai', 'oslo', { makes: SONG }); t.join('Dee', 'berlin', { makes: FIELD });
  for (let i = 0; i < RUNS; i++) { t.propose(); assert.deepEqual(t.partnersOf('Ana'), ['Cai']); }
});

test('a rule from someone\'s note: people in the same group go together', () => {
  const t = world();
  t.join('Ana', 'penzance', { rule: 'group:late' }); t.join('Ben', 'lisbon');
  t.join('Cai', 'oslo', { rule: 'group:late' }); t.join('Dee', 'berlin');
  for (let i = 0; i < RUNS; i++) { t.propose(); assert.deepEqual(t.partnersOf('Ana'), ['Cai']); }
});

test('a rule from someone\'s note: level:pro wants someone who releases, performs, works in it or teaches it', () => {
  const t = world();
  t.join('Ana', 'penzance', { rule: 'level:pro' });
  t.join('Ben', 'lisbon', { experience: NEW }); t.join('Cai', 'oslo', { experience: ALONG }); t.join('Dee', 'berlin', { experience: JOB });
  for (let i = 0; i < RUNS; i++) { t.propose(); assert.deepEqual(t.partnersOf('Ana'), ['Dee']); }
});

test('a rule from someone\'s note: hold keeps them out of the draw, to pair by hand', () => {
  const t = world();
  t.join('Ana', 'penzance', { rule: 'hold' }); t.join('Ben', 'lisbon'); t.join('Cai', 'oslo');
  t.propose(); assert.equal(t.partnersOf('Ana').length, 0);
});

test('when a wish can\'t be met it is bent, and the pair says which, for Dion to check', () => {
  const t = world();
  t.join('Ana', 'penzance', { makes: ELEC, partner: SIMILAR }); t.join('Ben', 'lisbon', { makes: FIELD });
  t.propose();
  const p = t.rows('Pairs')[0];
  assert.match(String(p['match notes']), /Ana wanted someone similar/);
  const mail = t.mail.filter(m => /proposed pairs/.test(m.subject)).pop();
  assert.match(mail.body, /Ana wanted someone similar/);
});

test('a rule from someone\'s note: level:notnew only keeps out people who are new to it', () => {
  const t = world();
  t.join('Ana', 'penzance', { rule: 'level:notnew' });
  t.join('Ben', 'lisbon', { experience: NEW }); t.join('Cai', 'oslo', { experience: ALONG }); t.join('Dee', 'berlin', { experience: NEW });
  for (let i = 0; i < RUNS; i++) { t.propose(); assert.deepEqual(t.partnersOf('Ana'), ['Cai']); }
});
