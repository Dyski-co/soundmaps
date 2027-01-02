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
  rome: { place: 'Rome', lat: 41.9, lon: 12.5, country: 'Italy' },
  boston: { place: 'Boston', lat: 42.36, lon: -71.06, country: 'United States' },
  chicago: { place: 'Chicago', lat: 41.88, lon: -87.63, country: 'United States' },
  toronto: { place: 'Toronto', lat: 43.65, lon: -79.38, country: 'Canada' },
  mexico: { place: 'Mexico City', lat: 19.43, lon: -99.13, country: 'Mexico' }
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

test('a rule from someone\'s note: from:Thailand|China asks for a partner in one of those countries', () => {
  const t = world();
  t.join('Ana', 'penzance', { rule: 'from:Norway|Nigeria' });
  t.join('Ben', 'lisbon'); t.join('Cai', 'oslo'); t.join('Dee', 'berlin');
  for (let i = 0; i < RUNS; i++) { t.propose(); assert.deepEqual(t.partnersOf('Ana'), ['Cai']); }
});

test('a rule from someone\'s note: north asks for a partner far north (55 degrees or more)', () => {
  const t = world();
  t.join('Ana', 'penzance', { rule: 'north' });
  t.join('Ben', 'lisbon'); t.join('Cai', 'oslo'); t.join('Dee', 'madrid');
  for (let i = 0; i < RUNS; i++) { t.propose(); assert.deepEqual(t.partnersOf('Ana'), ['Cai']); }
});

/* UK with UK, and US with US, are never proposed (agreed with Dion, 30 December 2026) */
const sameCountry = (t, c) => t.rows('Pairs').filter(r => r.status === 'proposed').filter(r => {
  const a = t.rows('People').find(p => p.id === r['first id']), b = t.rows('People').find(p => p.id === r['second id']);
  return a.country === c && b.country === c;
});

test('two people in the UK are never proposed together while anyone outside the UK is free', () => {
  const t = world();
  /* the two UK people make the same things and both want someone similar, which on its own would put them together */
  t.join('Uk0', 'penzance', { makes: ELEC, partner: SIMILAR }); t.join('Uk1', 'cardiff', { makes: ELEC, partner: SIMILAR });
  t.join('Ab0', 'lisbon', { makes: FIELD }); t.join('Ab1', 'oslo', { makes: SONG });
  for (let i = 0; i < RUNS; i++) { t.propose(); assert.equal(sameCountry(t, 'United Kingdom').length, 0, t.pairs().join(', ')); }
});

test('two people in the US are never proposed together while anyone outside the US is free', () => {
  const t = world();
  t.join('Us0', 'boston', { makes: ELEC, partner: SIMILAR }); t.join('Us1', 'chicago', { makes: ELEC, partner: SIMILAR });
  t.join('Ab0', 'toronto', { makes: FIELD }); t.join('Ab1', 'mexico', { makes: SONG });
  for (let i = 0; i < RUNS; i++) { t.propose(); assert.equal(sameCountry(t, 'United States').length, 0, t.pairs().join(', ')); }
});

test('in a big draw where half are in the UK, nobody in the UK is proposed with someone else in the UK', () => {
  const t = world();
  const uk = ['penzance', 'cardiff', 'leeds'], away = ['lisbon', 'oslo', 'berlin', 'madrid', 'rome', 'lagos', 'toronto', 'mexico'];
  const kinds = [ELEC, SONG, FIELD, IMPROV], wish = [SIMILAR, DIFFERENT, ''];
  for (let i = 0; i < 24; i++) t.join('Uk' + i, uk[i % 3], { makes: kinds[i % 4], partner: wish[i % 3], experience: [NEW, ALONG, JOB][i % 3] });
  for (let i = 0; i < 24; i++) t.join('Ab' + i, away[i % 8], { makes: kinds[(i + 1) % 4], partner: wish[(i + 1) % 3], experience: [ALONG, JOB, NEW][i % 3] });
  for (let i = 0; i < 10; i++) { t.propose(); assert.equal(sameCountry(t, 'United Kingdom').length, 0, t.pairs().join(', ')); }
});

test('two UK people who asked to be paired together (same group) still are', () => {
  const t = world();
  t.join('Ana', 'penzance', { rule: 'group:pals' }); t.join('Ben', 'cardiff', { rule: 'group:pals' });
  t.join('Cai', 'lisbon'); t.join('Dee', 'oslo');
  for (let i = 0; i < RUNS; i++) { t.propose(); assert.deepEqual(t.partnersOf('Ana'), ['Ben']); }
});

test('the countries kept apart are a setting, so it can be changed', () => {
  const t = world();
  t.g('setUp')(); const row = t.sheets.Settings.data.find(r => r[0] === 'keep apart countries'); assert.ok(row, 'setting missing'); row[1] = 'Portugal';
  t.g('fresh_')();
  t.join('P0', 'lisbon', { makes: ELEC, partner: SIMILAR }); t.join('P1', 'lisbon', { makes: ELEC, partner: SIMILAR });
  t.join('P2', 'oslo', { makes: FIELD }); t.join('P3', 'berlin', { makes: SONG });
  for (let i = 0; i < RUNS; i++) { t.propose(); assert.equal(sameCountry(t, 'Portugal').length, 0, t.pairs().join(', ')); }
});

/* Dion changing proposed pairs by hand before approving them */
const proposedWith = (t, name) => t.rows('Pairs').find(r => r.status === 'proposed' && (r['first name'] === name || r['second name'] === name));

test('Check proposed pairs: swapping a name in, it says who is now in two pairs and who is left without a partner', () => {
  const t = world();
  ['penzance', 'lisbon', 'oslo', 'berlin'].forEach((w, i) => t.join('N' + i, w));
  t.propose();
  const [r1, r2] = t.rows('Pairs');
  const out = r1['first name'], dup = r2['first name'];
  t.g('set_')('Pairs', r1, 'first name', dup);
  t.ui.alerts.length = 0;
  t.g('checkProposedPairs')();
  const msg = t.ui.alerts.join('\n');
  assert.match(msg, new RegExp(dup + ' is in 2 proposed pairs but asked for 1'));
  assert.match(msg, new RegExp(out + ' \\(.*\\) is no longer in any proposed pair'));
});

test('Check proposed pairs: a name that matches nobody is pointed out', () => {
  const t = world();
  ['penzance', 'lisbon'].forEach((w, i) => t.join('N' + i, w));
  t.propose();
  t.g('set_')('Pairs', t.rows('Pairs')[0], 'second name', 'Nobody Atall');
  t.ui.alerts.length = 0;
  t.g('checkProposedPairs')();
  assert.match(t.ui.alerts.join('\n'), /Nobody Atall/);
});

test('Check proposed pairs: with no changes it says all is well, and emails nobody', () => {
  const t = world();
  ['penzance', 'lisbon', 'oslo', 'berlin'].forEach((w, i) => t.join('N' + i, w));
  t.propose();
  const before = t.mail.length;
  t.ui.alerts.length = 0;
  t.g('checkProposedPairs')();
  assert.match(t.ui.alerts.join('\n'), /2 proposed pairs, and nothing to fix/);
  assert.equal(t.mail.length, before);
  assert.ok(t.rows('Pairs').every(r => r.status === 'proposed'));
});

test('Approve proposed pairs warns about a swap that leaves someone in two pairs, and No changes nothing', () => {
  const t = world();
  ['penzance', 'lisbon', 'oslo', 'berlin'].forEach((w, i) => t.join('N' + i, w));
  t.propose();
  const [r1, r2] = t.rows('Pairs');
  t.g('set_')('Pairs', r1, 'first name', r2['first name']);
  t.ui.alerts.length = 0; t.ui.answer = 'NO';
  t.g('approveProposedPairs')();
  assert.match(t.ui.alerts.join('\n'), /is in 2 proposed pairs but asked for 1/);
  assert.ok(t.rows('Pairs').every(r => r.status === 'proposed'));
});

test('the proposal email tells Dion how to change a pair and check it', () => {
  const t = world();
  ['penzance', 'lisbon'].forEach((w, i) => t.join('N' + i, w));
  t.propose();
  const mail = t.mail.filter(m => /proposed pairs/.test(m.subject)).pop();
  assert.match(mail.body, /Check proposed pairs/);
});

/* each proposed pair is coloured so Dion can see at a glance whose wishes were met (30 December 2026):
   green, everything both people asked for; amber, a wish from the questions only partly met; red, a request from their note not met */
const rowOf = (t, name) => { const i = t.sheets.Pairs.data.findIndex((r, n) => n > 0 && r.includes(name)); return i + 1; };
const wishes = (t, name) => proposedWith(t, name).wishes;
const colour = (t, name) => (t.sheets.Pairs.bg || {})[rowOf(t, name)];

test('a pair where everything both people asked for is met is green', () => {
  const t = world();
  t.join('Ana', 'penzance', { makes: ELEC, partner: SIMILAR }); t.join('Ben', 'lisbon', { makes: ELEC, partner: SIMILAR });
  t.propose();
  assert.equal(wishes(t, 'Ana'), 'met'); assert.equal(colour(t, 'Ana'), '#d9ead3');
});

test('a pair where a wish from the questions could not be met is amber, and says why', () => {
  const t = world();
  t.join('Ana', 'penzance', { makes: ELEC, partner: SIMILAR }); t.join('Ben', 'lisbon', { makes: FIELD });
  t.propose();
  assert.equal(wishes(t, 'Ana'), 'partly met'); assert.equal(colour(t, 'Ana'), '#fce5cd');
  assert.match(proposedWith(t, 'Ana')['match notes'], /Ana wanted someone similar/);
});

test('a partner who left "what do you make" blank makes a similar or different wish amber, as it can\'t be checked', () => {
  const t = world();
  t.join('Ana', 'penzance', { makes: ELEC, partner: SIMILAR }); t.join('Ben', 'lisbon');
  t.propose();
  assert.equal(wishes(t, 'Ana'), 'partly met');
  assert.match(proposedWith(t, 'Ana')['match notes'], /Ben didn't say what they make/);
});

test('a pair where a request from someone\'s note is not met is red', () => {
  const t = world();
  t.join('Ana', 'penzance', { rule: 'from:Nigeria' }); t.join('Ben', 'lisbon');
  t.propose();
  assert.equal(wishes(t, 'Ana'), 'not met'); assert.equal(colour(t, 'Ana'), '#f4cccc');
});

test('someone doing two Duets, one with a friend they asked for, is green for the other one too', () => {
  const t = world();
  t.join('Jim', 'boston', { rule: 'group:abq' }, { wants: 2 }); t.join('Kev', 'chicago', { rule: 'group:abq' });
  t.join('Cai', 'lisbon'); t.join('Dee', 'oslo'); t.join('Eve', 'berlin');
  t.g('set_')('People', t.person('Jim'), 'wants', 2);
  t.propose();
  const jim = t.rows('Pairs').filter(r => r['first name'] === 'Jim' || r['second name'] === 'Jim');
  assert.equal(jim.length, 2, t.pairs().join(', '));
  assert.ok(jim.every(r => r.wishes === 'met'), JSON.stringify(jim.map(r => [r['first name'], r['second name'], r['match notes']])));
});

test('Check proposed pairs colours a pair again after Dion changes a name in it', () => {
  const t = world();
  t.join('Ana', 'penzance', { makes: ELEC, partner: SIMILAR }); t.join('Ben', 'lisbon', { makes: ELEC });
  t.join('Cai', 'oslo', { makes: FIELD }); t.join('Dee', 'berlin', { makes: FIELD });
  t.propose();
  const r = proposedWith(t, 'Ana');
  assert.equal(r.wishes, 'met');
  const col = r['first name'] === 'Ana' ? 'second name' : 'first name';
  const other = t.rows('Pairs').find(x => x.id !== r.id && x.status === 'proposed');
  /* swap Ben for Cai, and Cai for Ben, so Ana now has someone who makes different things */
  const cai = 'Cai', ben = r[col];
  t.g('set_')('Pairs', r, col, cai);
  t.g('set_')('Pairs', other, other['first name'] === cai ? 'first name' : 'second name', ben);
  t.g('checkProposedPairs')();
  assert.equal(proposedWith(t, 'Ana').wishes, 'partly met');
  assert.equal(colour(t, 'Ana'), '#fce5cd');
});

test('the proposal email says how many pairs are green, amber and red', () => {
  const t = world();
  t.join('Ana', 'penzance', { makes: ELEC, partner: SIMILAR }); t.join('Ben', 'lisbon', { makes: FIELD });
  t.propose();
  const mail = t.mail.filter(m => /proposed pairs/.test(m.subject)).pop();
  assert.match(mail.body, /0 green.*1 amber.*0 red/s);
});

/* someone Dion is unsure will stay (30 December 2026): "doubtful" in their pair rule means they are only ever
   someone's second piece, so if they drop out their partner still has another Duet */
test('a doubtful person is only paired with someone who already has another partner', () => {
  const t = world();
  t.join('Dou', 'penzance', { rule: 'doubtful' });
  t.join('Two', 'lisbon'); t.join('One', 'oslo'); t.join('Uno', 'berlin'); t.join('Una', 'madrid');
  t.g('set_')('People', t.person('Two'), 'wants', 2);
  for (let i = 0; i < RUNS; i++) {
    t.propose();
    assert.deepEqual(t.partnersOf('Dou'), ['Two'], t.pairs().join(', '));
    assert.equal(t.partnersOf('Two').length, 2);
  }
});

test('two doubtful people are never paired with each other', () => {
  const t = world();
  t.join('Dou', 'penzance', { rule: 'doubtful' }); t.join('Dub', 'cardiff', { rule: 'doubtful' });
  t.join('Two', 'lisbon'); t.join('One', 'oslo');
  t.g('set_')('People', t.person('Two'), 'wants', 2);
  for (let i = 0; i < RUNS; i++) { t.propose(); assert.ok(!t.partnersOf('Dou').includes('Dub'), t.pairs().join(', ')); }
});

test('a doubtful person with nobody doing a second piece is left for Dion, not paired with a first piece', () => {
  const t = world();
  t.join('Dou', 'penzance', { rule: 'doubtful' }); t.join('One', 'oslo'); t.join('Uno', 'berlin');
  t.propose();
  assert.equal(t.partnersOf('Dou').length, 0, t.pairs().join(', '));
  const mail = t.mail.filter(m => /proposed pairs/.test(m.subject)).pop();
  assert.match(mail.body, /Dou/);
});

test('with an odd number, a doubtful person waits rather than someone who has no partner at all', () => {
  const t = world();
  t.join('Dou', 'penzance', { rule: 'doubtful' });
  t.join('Two', 'lisbon'); t.join('One', 'oslo'); t.join('Uno', 'berlin');
  t.g('set_')('People', t.person('Two'), 'wants', 2);
  for (let i = 0; i < RUNS; i++) {
    t.propose();
    ['One', 'Uno'].forEach(n => assert.ok(t.partnersOf(n).length >= 1, t.pairs().join(', ')));
    assert.ok(!t.partnersOf('Dou').some(n => n === 'One' || n === 'Uno'), t.pairs().join(', '));
  }
});
