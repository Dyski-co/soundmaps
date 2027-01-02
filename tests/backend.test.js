/* Tests for apps-script/Code.gs, run against an in-memory sheet: node --test tests/ */
const test = require('node:test');
const assert = require('node:assert/strict');
const { make } = require('./gas');

const PLACES = {
  penzance: { place: 'Penzance', lat: 50.1188, lon: -5.5376 },
  kyoto: { place: 'Kyoto', lat: 35.0116, lon: 135.7681 },
  lagos: { place: 'Lagos', lat: 6.5244, lon: 3.3792 },
  bogota: { place: 'Bogotá', lat: 4.711, lon: -74.0721 },
  hanoi: { place: 'Hanoi', lat: 21.0278, lon: 105.8342 },
  cardiff: { place: 'Cardiff', lat: 51.4816, lon: -3.1791 },
  /* someone who dropped a pin on the map instead of searching: no town name came back, so the box holds the coordinates */
  pin: { place: '50.193, -5.584', lat: 50.19317, lon: -5.58412 }
};

function world(now = '2026-12-01T10:00:00Z') {
  const t = make({ now });
  /* sign ups close on 1 January; tests set later in the season keep the form open so they can sign people up */
  if (now >= '2027-01-01') t.setSetting('signups close date', '2027-12-31');
  t.signupAs = (name, where, extra = {}) => {
    const r = t.signup(Object.assign({ name, email: name.toLowerCase() + '@example.com' }, PLACES[where], extra));
    assert.equal(r.error, undefined, r.error);
    return t.rows('People').find(p => p.email === name.toLowerCase() + '@example.com');
  };
  t.pairNow = () => { t.ui.answer = 'YES'; t.g('pairEveryoneWaiting')(); t.g('approveProposedPairs')(); };
  t.pairs = () => t.rows('Pairs');
  t.person = name => t.rows('People').find(p => p.name === name);
  return t;
}

const key = (a, b) => [a, b].sort().join('|');

/* ---------- sign up ---------- */

test('sign up from search: stored rounded to about 1 km, with where they heard about it', () => {
  const t = world();
  const p = t.signupAs('Ana', 'penzance', { via: 'bathspa', collabs: 2 });
  assert.equal(p.status, 'waiting');
  assert.equal(p.lat, 50.12);
  assert.equal(p.lon, -5.54);
  assert.equal(p.wants, 2);
  assert.equal(p['heard via'], 'bathspa');
  assert.equal(t.mailTo('ana@example.com').length, 1);
});

test('sign up from a map pin keeps the pin, rounded', () => {
  const t = world();
  const p = t.signupAs('Pip', 'pin');
  assert.equal(p.lat, 50.19);
  assert.equal(p.lon, -5.58);
  assert.equal(p.place, '50.193, -5.584');
});

test('signing up twice while waiting does not add a second row', () => {
  const t = world();
  t.signupAs('Ana', 'penzance');
  const r = t.signup({ name: 'Ana', email: 'ANA@example.com', ...PLACES.penzance });
  assert.equal(r.already, true);
  assert.equal(t.rows('People').length, 1);
});

test('signing up again after being paired does not add a second row', () => {
  const t = world();
  t.signupAs('Ana', 'penzance'); t.signupAs('Ben', 'kyoto');
  t.pairNow();
  const r = t.signup({ name: 'Ana', email: 'ana@example.com', ...PLACES.penzance });
  assert.equal(r.already, true);
  assert.equal(t.rows('People').length, 2);
});

test('a new sign up shows on the public map straight away', () => {
  const t = world();
  t.signupAs('Ana', 'penzance');
  assert.equal(t.get({ action: 'map' }).dots.length, 1);
  t.signupAs('Ben', 'kyoto');
  assert.equal(t.get({ action: 'map' }).dots.length, 2);
});

test('a map pin place gets a map data key the backend accepts', () => {
  const t = world();
  const p = t.signupAs('Pip', 'pin');
  const k = `${(+p.lat).toFixed(3)},${(+p.lon + 360).toFixed(3)}`;   /* same as placeKey in js/placedata.js */
  const data = { dem: '0', f: [] };
  assert.deepEqual(t.post({ action: 'saveplace', key: k, data }), { ok: true });
  assert.deepEqual(t.get({ action: 'place', key: k }).data, data);
});

/* ---------- pairing ---------- */

test('four people who all want two pieces: everyone gets two different partners', () => {
  for (let run = 0; run < 25; run++) {
    const t = world();
    ['Ana:penzance', 'Ben:kyoto', 'Cai:lagos', 'Dee:bogota'].forEach(s => { const [n, w] = s.split(':'); t.signupAs(n, w, { collabs: 2 }); });
    t.pairNow();
    const pairs = t.pairs();
    assert.equal(pairs.length, 4);
    assert.equal(new Set(pairs.map(p => key(p['first id'], p['second id']))).size, 4, 'nobody paired with the same person twice');
    t.rows('People').forEach(p => assert.equal(Number(p.collabs), 2, p.name));
  }
});

test('only two people, both wanting two pieces: paired once, never twice with each other', () => {
  const t = world();
  t.signupAs('Ana', 'penzance', { collabs: 2 }); t.signupAs('Ben', 'kyoto', { collabs: 2 });
  t.pairNow();
  assert.equal(t.pairs().length, 1);
  t.pairNow();
  assert.equal(t.pairs().length, 1, 'not paired again with each other the next week');
});

test('three people, two of them wanting two pieces: nobody is left out', () => {
  for (let run = 0; run < 25; run++) {
    const t = world();
    t.signupAs('Ana', 'penzance', { collabs: 2 }); t.signupAs('Ben', 'kyoto', { collabs: 2 }); t.signupAs('Cai', 'lagos');
    t.pairNow();
    const pairs = t.pairs();
    assert.equal(pairs.length, 2, 'run ' + run);
    assert.equal(Number(t.person('Cai').collabs), 1);
    assert.equal(new Set(pairs.map(p => key(p['first id'], p['second id']))).size, 2);
    assert.equal(t.rows('People').filter(p => p.status === 'standby').length, 0);
  }
});

test('someone who wanted two but only got one is offered a second partner the next week', () => {
  for (let run = 0; run < 25; run++) {
  const t = world();
  t.signupAs('Ana', 'penzance', { collabs: 2 }); t.signupAs('Ben', 'kyoto', { collabs: 2 });
  t.pairNow();
  t.advanceDays(7);
  t.signupAs('Cai', 'lagos'); t.signupAs('Dee', 'bogota');
  t.pairNow();
  const pairs = t.pairs();
  assert.equal(pairs.length, 3, 'Ana and Ben each get a second partner from Cai and Dee');
  assert.equal(Number(t.person('Ana').collabs), 2);
  assert.equal(Number(t.person('Ben').collabs), 2);
  assert.equal(Number(t.person('Cai').collabs), 1);
  assert.equal(Number(t.person('Dee').collabs), 1);
  assert.equal(new Set(pairs.map(p => key(p['first id'], p['second id']))).size, 3);
  }
});

test('nobody is paired with themselves or beyond the most pieces allowed', () => {
  for (let run = 0; run < 25; run++) {
    const t = world();
    ['Ana:penzance', 'Ben:kyoto', 'Cai:lagos', 'Dee:bogota', 'Eve:hanoi'].forEach((s, i) => { const [n, w] = s.split(':'); t.signupAs(n, w, { collabs: i % 2 ? 2 : 1 }); });
    t.pairNow(); t.advanceDays(7); t.pairNow();
    t.pairs().forEach(p => assert.notEqual(p['first id'], p['second id']));
    t.rows('People').forEach(p => assert.ok(Number(p.collabs) <= Number(p.wants), p.name + ' has ' + p.collabs + ' but wanted ' + p.wants));
  }
});

test('each of two pairings gets its own score email, link and partner', () => {
  const t = world();
  ['Ana:penzance', 'Ben:kyoto', 'Cai:lagos', 'Dee:bogota'].forEach(s => { const [n, w] = s.split(':'); t.signupAs(n, w, { collabs: 2 }); });
  t.clearMail();
  t.pairNow();
  const ana = t.person('Ana'), mine = t.pairs().filter(p => p['first id'] === ana.id || p['second id'] === ana.id);
  assert.equal(mine.length, 2);
  const scoreMails = t.mailTo('ana@example.com').filter(m => /score/i.test(m.subject));
  assert.equal(scoreMails.length, 2);
  mine.forEach(pair => {
    const other = pair['first id'] === ana.id ? pair['second name'] : pair['first name'];
    const m = scoreMails.find(x => x.body.includes('?t=' + pair.token));
    assert.ok(m, 'a score email with this pair\'s link');
    assert.ok(m.body.includes(other), 'and the right partner');
  });
  assert.equal(String(ana['pair id']).split(',').length, 2);
});

/* ---------- the score page and the map ---------- */

test('a private score link returns both places, the deadline, and works for a map pin', () => {
  const t = world('2027-01-04T09:00:00Z');
  t.signupAs('Pip', 'pin'); t.signupAs('Ben', 'kyoto');
  t.pairNow();
  const pair = t.pairs()[0], r = t.get({ action: 'pair', t: pair.token });
  assert.equal(r.private, true);
  assert.deepEqual([r.a.place, r.b.place].sort(), ['50.193, -5.584', 'Kyoto'].sort());
  assert.ok(isFinite(r.a.lat) && isFinite(r.b.lon));
  assert.match(r.due, /February/);
  assert.equal(t.get({ action: 'pair', t: 'nonsense' }).error, 'This link is not valid');
});

test('the map: a line while working, still a line once sent in, then a published track', () => {
  const t = world();
  t.signupAs('Ana', 'penzance'); t.signupAs('Ben', 'kyoto');
  t.pairNow();
  const pair = t.pairs()[0];
  const map = () => { t.ctx.CacheService.getScriptCache().remove('mapsummary'); return t.get({ action: 'map' }); };
  assert.equal(map().lines.length, 1, 'working pair shows a faint line');
  assert.equal(t.post({ action: 'submit', t: pair.token, who: 'a', title: 'Granite and cedar', link: 'https://we.tl/x', own: true }).ok, true);
  assert.equal(map().lines.length, 1, 'line stays while the piece waits to be published');
  ['a', 'b'].forEach(w => t.post({ action: 'yes', t: pair.token, who: w, share: true }));
  t.g('set_')('Pairs', pair._row, 'bandcamp embed', '<iframe src="https://bandcamp.com/EmbeddedPlayer/album=1/track=2"></iframe>');
  t.setActive('Pairs', pair._row);
  t.g('publishSelected')();
  assert.equal(map().lines.length, 0, 'no faint line once it is a published track');
  const pub = t.get({ action: 'published' }).pairs;
  assert.equal(pub.length, 1);
  assert.equal(pub[0].track.title, 'Granite and cedar');
  assert.equal(t.get({ action: 'pair', id: pair.id }).track.title, 'Granite and cedar');
});

test('someone in two pairs is one dot with two lines', () => {
  const t = world();
  ['Ana:penzance', 'Ben:kyoto', 'Cai:lagos', 'Dee:bogota'].forEach(s => { const [n, w] = s.split(':'); t.signupAs(n, w, { collabs: 2 }); });
  t.pairNow();
  t.ctx.CacheService.getScriptCache().remove('mapsummary');
  const m = t.get({ action: 'map' });
  assert.equal(m.people, 4);
  assert.equal(m.dots.length, 4);
  assert.equal(m.lines.length, 4);
});

test('sending a piece in: one of them sends it, both get one "received" email, and it can\'t be sent twice', () => {
  const t = world();
  t.signupAs('Ana', 'penzance'); t.signupAs('Ben', 'kyoto');
  t.pairNow();
  const pair = t.pairs()[0];
  t.clearMail();
  assert.match(t.post({ action: 'submit', t: pair.token, title: 'One', link: 'https://we.tl/1' }).error, /who/i, 'the sender has to say who they are');
  assert.equal(t.post({ action: 'submit', t: pair.token, who: 'a', title: 'One', link: 'https://we.tl/1', own: true }).ok, true);
  const again = t.post({ action: 'submit', t: pair.token, who: 'b', title: 'One (final)', link: 'https://we.tl/2', own: true });
  assert.match(again.error, new RegExp('already in, sent by ' + pair['first name']));
  assert.match(again.error, /hello@dyski\.co/);
  assert.equal(t.mail.filter(m => /got your piece/.test(m.subject)).length, 2);
  const row = t.pairs()[0];
  assert.equal(row['track title'], 'One');
  assert.equal(row['sent by'], pair['first name']);
  assert.equal(row.status, 'submitted');
  const seen = t.get({ action: 'pair', t: pair.token });
  assert.equal(seen.submitted.title, 'One');
  assert.equal(seen.submitted.by, pair['first name']);
});

test('a quiet partner: the pair splits and the other person keeps their second pairing', () => {
  /* in January: a pair made before the first pairing day starts its weeks on that day */
  const t = world('2027-01-11T10:00:00Z');
  ['Ana:penzance', 'Ben:kyoto', 'Cai:lagos', 'Dee:bogota'].forEach(s => { const [n, w] = s.split(':'); t.signupAs(n, w, { collabs: 2 }); });
  t.pairNow();
  const ana = t.person('Ana');
  const [p1, p2] = t.pairs().filter(p => p['first id'] === ana.id || p['second id'] === ana.id);
  t.advanceDays(8); t.g('dailyCheck')();
  const who = p1['first id'] === ana.id ? 'a' : 'b';
  t.post({ action: 'checkin', t: p1.token, w: who, s: 'silent' });
  /* her other pair says it's working on it (since December 2026 a pair where nobody answers is closed) */
  t.post({ action: 'checkin', t: p2.token, w: 'a', s: 'ok' });
  t.advanceDays(4); t.g('dailyCheck')();
  const after = t.pairs();
  assert.equal(after.find(p => p.id === p1.id).status, 'split');
  assert.equal(after.find(p => p.id === p2.id).status, 'issued', 'her other piece is untouched');
  assert.equal(t.get({ action: 'pair', t: p1.token }).split, true);
});

test('a busy week: 31 people, a mix of one and two pieces, paired over three Mondays', () => {
  const names = Object.keys(PLACES).filter(k => k !== 'pin');
  for (let run = 0; run < 10; run++) {
    const t = world();
    for (let i = 0; i < 31; i++) t.signupAs('P' + i, names[i % names.length], { collabs: i % 3 === 0 ? 2 : 1 });
    for (let w = 0; w < 3; w++) { t.pairNow(); t.advanceDays(7); }
    const pairs = t.pairs(), people = t.rows('People');
    assert.equal(new Set(pairs.map(p => key(p['first id'], p['second id']))).size, pairs.length, 'no repeated pair');
    people.forEach(p => assert.ok(Number(p.collabs) <= Number(p.wants), p.name));
    const short = people.filter(p => Number(p.collabs) < Number(p.wants));
    assert.ok(short.length <= 1, 'at most one person still waiting, got ' + short.map(p => p.name + ' ' + p.collabs + '/' + p.wants).join(', '));
    people.forEach(p => assert.equal(String(p['pair id']).split(',').filter(Boolean).length, Number(p.collabs), p.name + ' pair ids match their count'));
  }
});

test('the map feed counts countries and dates each dot and line by the week, for the replay', () => {
  const t = world();
  const COUNTRY = { 50: 'United Kingdom', 35: 'Japan', 6: 'Nigeria' };
  t.geo = lat => COUNTRY[Math.floor(lat)];
  t.signupAs('Ada', 'penzance'); t.signupAs('Bo', 'kyoto'); t.signupAs('Cy', 'lagos'); t.signupAs('Di', 'pin');
  assert.equal(t.person('Ada').country, 'United Kingdom');
  t.ctx.CacheService.getScriptCache().remove('mapsummary');
  const m = t.get({ action: 'map' });
  assert.equal(m.people, 4);
  assert.equal(m.countries, 3);
  m.dots.forEach(d => {
    assert.equal(d.length, 5);
    assert.equal(new Date(d[2] * 864e5).getUTCDay(), 1, 'dates are rounded to the Monday of the week');
    assert.equal(d[3], 1, 'signed up this week, so it pulses');
  });
});

test('each dot on the map carries its place name for the hover label, and nothing else about the person', () => {
  const t = world();
  t.signupAs('Ada', 'penzance'); t.signupAs('Bo', 'kyoto');
  t.ctx.CacheService.getScriptCache().remove('mapsummary');
  const m = t.get({ action: 'map' });
  const names = m.dots.map(d => d[4]).sort();
  assert.deepEqual(names, [t.person('Bo').place, t.person('Ada').place].sort());
  assert.ok(!JSON.stringify(m.dots).includes('Ada') && !JSON.stringify(m.dots).includes('@'), 'no names or emails');
});

test('clicking a pair at work on the map gives its places for the score, but no names until it is published', () => {
  const t = world();
  t.signupAs('Ana', 'penzance'); t.signupAs('Ben', 'kyoto');
  t.pairNow();
  const pair = t.pairs()[0];
  t.ctx.CacheService.getScriptCache().remove('mapsummary');
  const line = t.get({ action: 'map' }).lines[0];
  assert.equal(line[5], pair.id, 'the line carries its pair id');
  const w = t.get({ action: 'working', id: pair.id });
  assert.equal(w.error, undefined, w.error);
  assert.deepEqual([w.a.place, w.b.place].sort(), ['Kyoto', 'Penzance']);
  assert.equal(w.a.name + w.b.name, '', 'no names while working');
  assert.equal(w.track, undefined);
  assert.ok(t.get({ action: 'working', id: 'nope' }).error);
});

test('sign up needs 18 or over, and records the mailing list choice', () => {
  const t = world();
  const no = t.signup(Object.assign({ name: 'Kid', email: 'kid@example.com', adult: false }, PLACES.penzance));
  assert.ok(no.error && /18/.test(no.error));
  assert.equal(t.rows('People').length, 0);
  t.signupAs('Ana', 'penzance', { list: true });
  t.signupAs('Ben', 'kyoto');
  assert.equal(t.person('Ana')['mailing list'], 'yes');
  assert.equal(t.person('Ben')['mailing list'], '');
  assert.equal(t.person('Ana')['18 or over'], 'yes');
});

test('automatic pairing happens once, on the pairing day only: proposes, never emails participants, and does nothing on later Mondays', () => {
  const t = world('2027-01-02T08:00:00Z');
  ['Ana:penzance', 'Ben:kyoto', 'Cai:lagos', 'Dee:bogota'].forEach(s => { const [n, w] = s.split(':'); t.signupAs(n, w); });
  t.clearMail();
  t.g('weeklyPairing')();
  assert.equal(t.pairs().length, 0, 'nothing before the pairing day');
  assert.equal(t.mail.length, 0);
  t.signupAs('Eve', 'hanoi'); t.signupAs('Fin', 'cardiff');
  t.setNow('2027-01-04T08:00:00Z');
  t.clearMail();
  t.g('weeklyPairing')();
  assert.equal(t.pairs().length, 3, 'six people make three proposed pairs, with nobody held back');
  assert.ok(t.pairs().every(p => p.status === 'proposed' && !p.emailed), 'nothing is issued or emailed before approval');
  assert.equal(t.mail.filter(m => m.to !== 'dion@dyski.co').length, 0, 'no participant is emailed');
  assert.ok(t.mailTo('dion@dyski.co').some(m => /3 proposed pairs/.test(m.subject)), 'the admin gets the list');
  t.g('weeklyPairing')();
  assert.equal(t.pairs().length, 3, 'running again does not propose the same people twice');
  t.ui.answer = 'YES'; t.g('approveProposedPairs')();
  assert.ok(t.pairs().every(p => p.status === 'issued' && p.emailed), 'every approved pair is emailed');
  assert.equal(t.mailTo('ana@example.com').filter(m => /score/.test(m.subject)).length, 1);
  t.signupAs('Gil', 'bogota'); t.signupAs('Hal', 'kyoto');
  t.setNow('2027-01-11T08:00:00Z');
  t.clearMail();
  t.g('weeklyPairing')();
  assert.equal(t.pairs().length, 3, 'no weekly pairing: the next Monday does nothing');
  assert.equal(t.mail.length, 0);
});

test('no open calls and no weekly wording in any email or setting', () => {
  const t = world('2026-12-01T08:00:00Z');
  const emails = t.rows('Emails'), settings = t.rows('Settings');
  assert.ok(!emails.some(r => r.email === 'call'), 'no call email');
  assert.ok(!settings.some(r => /^call|^calls$|christmas|min to pair|longest wait/.test(r.setting)), 'no call or weekly settings');
  const all = JSON.stringify(emails) + JSON.stringify(settings);
  assert.ok(!/open call for|monthly|\{call|this week|next Monday|every Monday|weekly/i.test(all), 'no weekly or call wording');
});

test('automatic pairing can be switched off in Settings', () => {
  const t = world('2027-01-11T08:00:00Z');
  ['Ana:penzance', 'Ben:kyoto', 'Cai:lagos', 'Dee:bogota', 'Eve:hanoi', 'Fin:cardiff'].forEach(s => { const [n, w] = s.split(':'); t.signupAs(n, w); });
  const st = t.rows('Settings').find(r => r.setting === 'automatic pairing');
  assert.ok(st, 'the setting exists');
  t.setSetting('automatic pairing', 'no');
  t.g('weeklyPairing')();
  assert.equal(t.pairs().length, 0);
});

test('pairing two selected people by hand, with their emails', () => {
  const t = world('2027-01-05T08:00:00Z');
  ['Ana:penzance', 'Ben:kyoto', 'Cai:lagos'].forEach(s => { const [n, w] = s.split(':'); t.signupAs(n, w); });
  const rows = t.rows('People');
  t.setActiveRows('People', [rows[0]._row]);
  t.g('pairSelected')();
  assert.match(t.ui.alerts.pop(), /exactly two/);
  assert.equal(t.pairs().length, 0);
  t.clearMail();
  t.setActiveRows('People', [rows[0]._row, rows[2]._row]);
  t.g('pairSelected')();
  assert.equal(t.pairs().length, 1);
  const p = t.pairs()[0];
  assert.deepEqual([p['first name'], p['second name']], ['Ana', 'Cai']);
  assert.ok(p.emailed, 'emails sent when you say yes');
  assert.equal(t.mailTo('ana@example.com').filter(m => /score/.test(m.subject)).length, 1);
  assert.equal(t.rows('People').find(r => r.name === 'Ben').status, 'waiting', 'Ben is still waiting');
  t.setActiveRows('People', [rows[0]._row, rows[2]._row]);
  t.g('pairSelected')();
  assert.ok(t.ui.alerts.some(a => /already been paired together/.test(a)));
});

test('daily summary says how many place maps are ready', () => {
  const t = world('2027-01-05T08:00:00Z');
  t.signupAs('Ana', 'penzance'); t.signupAs('Ben', 'kyoto');
  const ana = t.rows('People').find(r => r.name === 'Ana');
  t.files[Number(ana.lat).toFixed(3) + ',' + (Number(ana.lon) + 360).toFixed(3) + '.json'] = '{}';   /* 2 km key, as in js/placedata.js */
  t.clearMail();
  t.g('dailyCheck')();
  const m = t.mailTo('dion@dyski.co').find(x => /daily/.test(x.subject));
  assert.match(m.body, /Place maps ready: 1 of 2 \(still to draw: Ben/);
});

test('approval: a deleted proposed row is never emailed, and a swapped name is used', () => {
  const t = world('2027-01-04T08:00:00Z');
  ['Ana:penzance', 'Ben:kyoto', 'Cai:lagos', 'Dee:bogota', 'Eve:hanoi', 'Fin:cardiff'].forEach(s => { const [n, w] = s.split(':'); t.signupAs(n, w); });
  t.ui.answer = 'YES'; t.g('pairEveryoneWaiting')();
  assert.equal(t.pairs().length, 3);
  assert.ok(t.pairs().every(p => p.status === 'proposed'));
  t.clearMail();
  /* delete the first proposed row, and swap a name in the second */
  const sh = t.sheets.Pairs, head = sh.data[0];
  const second = t.pairs()[1], third = t.pairs()[2];
  const swapIn = third['first name'], swapOut = second['first name'];
  sh.data[2][head.indexOf('first name')] = swapIn;
  sh.data[3][head.indexOf('first name')] = swapOut;
  sh.deleteRow(2);
  t.g('approveProposedPairs')();
  const pairs = t.pairs();
  assert.equal(pairs.length, 2);
  assert.ok(pairs.every(p => p.status === 'issued' && p.emailed));
  assert.equal(pairs[0]['first name'], swapIn);
  assert.equal(pairs[0]['first id'], t.person(swapIn).id, 'the id follows the swapped name');
  const deleted = ['Ana', 'Ben', 'Cai', 'Dee', 'Eve', 'Fin'].filter(n => !pairs.some(p => p['first name'] === n || p['second name'] === n));
  assert.equal(deleted.length, 2);
  deleted.forEach(n => assert.equal(t.mailTo(n.toLowerCase() + '@example.com').filter(m => /score/.test(m.subject)).length, 0, n + ' was in the deleted row'));
});

test('a quiet partner: the two people left are paired together and emailed automatically (no approval since December 2026)', () => {
  const t = world('2027-01-04T08:00:00Z');
  ['Ana:penzance', 'Ben:kyoto', 'Cai:lagos', 'Dee:bogota'].forEach(s => { const [n, w] = s.split(':'); t.signupAs(n, w); });
  t.ui.answer = 'YES'; t.g('pairEveryoneWaiting')(); t.g('approveProposedPairs')();
  const [p1, p2] = t.pairs();
  t.post({ action: 'checkin', t: p1.token, w: 'a', s: 'silent' });
  t.post({ action: 'checkin', t: p2.token, w: 'a', s: 'silent' });
  t.advanceDays(8); t.g('dailyCheck')();
  t.advanceDays(4); t.clearMail(); t.g('dailyCheck')();
  const fresh = t.pairs().filter(p => p.replaces);
  assert.equal(fresh.length, 1, 'the two people left are paired together');
  assert.equal(fresh[0].status, 'issued');
  assert.equal(t.mail.filter(m => /new .*partner/i.test(m.subject)).length, 2);
});


/* ---------- the paired page: who is looking, one sender, and a yes from both (December 2026) ---------- */

test('each person\'s score email carries their own key, so the page knows who opened it', () => {
  const t = world();
  t.signupAs('Ana', 'penzance'); t.signupAs('Ben', 'kyoto');
  t.clearMail();
  t.pairNow();
  const pair = t.pairs()[0];
  ['Ana', 'Ben'].forEach(n => {
    const me = t.person(n), m = t.mailTo(n.toLowerCase() + '@example.com').find(x => x.body.includes('?t=' + pair.token));
    assert.ok(m, n + ' got the score email');
    assert.ok(m.body.includes('?t=' + pair.token + '&k=' + me.key), n + '\'s link has their own key');
  });
});

test('the pair page says who is looking when the key fits, gives both emails, and never gives out keys', () => {
  const t = world();
  t.signupAs('Ana', 'penzance'); t.signupAs('Ben', 'kyoto');
  t.pairNow();
  const pair = t.pairs()[0], first = t.rows('People').find(p => p.id === pair['first id']), second = t.rows('People').find(p => p.id === pair['second id']);
  assert.equal(t.get({ action: 'pair', t: pair.token, k: first.key }).me, 'a');
  assert.equal(t.get({ action: 'pair', t: pair.token, k: second.key }).me, 'b');
  const nobody = t.get({ action: 'pair', t: pair.token, k: 'wrong' });
  assert.equal(nobody.me, undefined);
  assert.equal(nobody.a.email, first.email); assert.equal(nobody.b.email, second.email);
  assert.ok(!JSON.stringify(nobody).includes(first.key) && !JSON.stringify(nobody).includes(second.key));
  /* the public view of a published pair never has emails */
  assert.equal(JSON.stringify(t.get({ action: 'pair', id: pair.id })).includes('@example.com'), false);
});

test('both say yes: each answer is kept on its own side, and the page shows who has said yes', () => {
  const t = world();
  t.signupAs('Ana', 'penzance'); t.signupAs('Ben', 'kyoto');
  t.pairNow();
  const pair = t.pairs()[0];
  assert.match(t.post({ action: 'yes', t: pair.token, who: 'a', share: true }).error, /piece is in/i, 'no yes before there is a piece');
  t.post({ action: 'submit', t: pair.token, who: 'b', title: 'Granite', link: 'https://we.tl/x', own: true });
  assert.match(t.post({ action: 'yes', t: pair.token, who: 'a' }).error, /tick/i, 'the yes box has to be ticked');
  assert.match(t.post({ action: 'yes', t: pair.token, who: 'x', share: true }).error, /who/i);
  t.clearMail();
  assert.equal(t.post({ action: 'yes', t: pair.token, who: 'a', share: true, words: 'It changed how I listen.', quote: true }).ok, true);
  let row = t.pairs()[0];
  assert.equal(row['first yes'], 'yes'); assert.equal(row['second yes'], '');
  assert.equal(row['first words'], 'It changed how I listen.'); assert.equal(row['first quote'], 'yes');
  assert.deepEqual(t.get({ action: 'pair', t: pair.token }).yes, { a: true, b: false });
  assert.match(t.mail.find(m => m.to === 'admin@example.com' || /said yes/.test(m.subject)).body, /waiting/i);
  t.post({ action: 'yes', t: pair.token, who: 'b', share: true });
  row = t.pairs()[0];
  assert.equal(row['second yes'], 'yes'); assert.equal(row['first words'], 'It changed how I listen.', 'the second answer does not overwrite the first');
  assert.deepEqual(t.get({ action: 'pair', t: pair.token }).yes, { a: true, b: true });
  /* the partner never sees the other's words */
  assert.equal(JSON.stringify(t.get({ action: 'pair', t: pair.token })).includes('changed how I listen'), false);
});

test('publishing asks first unless both have said yes', () => {
  const t = world();
  t.signupAs('Ana', 'penzance'); t.signupAs('Ben', 'kyoto');
  t.pairNow();
  const pair = t.pairs()[0];
  t.post({ action: 'submit', t: pair.token, who: 'a', title: 'Granite', link: 'https://we.tl/x', own: true });
  t.g('set_')('Pairs', pair._row, 'bandcamp embed', '<iframe src="https://bandcamp.com/EmbeddedPlayer/album=1/track=2"></iframe>');
  t.post({ action: 'yes', t: pair.token, who: 'a', share: true });
  t.setActive('Pairs', pair._row);
  t.ui.alerts.length = 0; t.ui.answer = 'NO';
  t.g('publishSelected')();
  assert.notEqual(t.pairs()[0].status, 'published');
  assert.ok(t.ui.alerts.some(a => /only .* has said yes/i.test(a)), t.ui.alerts.join(' | '));
  t.post({ action: 'yes', t: pair.token, who: 'b', share: true });
  t.ui.alerts.length = 0; t.ui.answer = 'NO';
  t.g('publishSelected')();
  assert.equal(t.pairs()[0].status, 'published', 'both said yes, so no question');
});

test('the pair page says whether there is a check in: friend pairs have none', () => {
  const t = world();
  t.signupAs('Ana', 'penzance'); t.signupAs('Ben', 'kyoto');
  t.pairNow();
  const pair = t.pairs()[0];
  assert.equal(t.get({ action: 'pair', t: pair.token }).checkin, true);
  t.g('ensureColumns_')('Invites', ['status', 'pair id']);
  t.g('appendRow_')('Invites', { status: 'paired', 'pair id': pair.id });
  assert.equal(t.get({ action: 'pair', t: pair.token }).checkin, false);
});

test('the key on the link decides who is sending or saying yes, so nobody can say yes for their partner', () => {
  const t = world();
  t.signupAs('Ana', 'penzance'); t.signupAs('Ben', 'kyoto');
  t.pairNow();
  const pair = t.pairs()[0], first = t.rows('People').find(p => p.id === pair['first id']), second = t.rows('People').find(p => p.id === pair['second id']);
  assert.match(t.post({ action: 'submit', t: pair.token, k: first.key, who: 'b', title: 'X', link: 'https://we.tl/x', own: true }).error, /own email/i);
  assert.equal(t.post({ action: 'submit', t: pair.token, k: first.key, title: 'X', link: 'https://we.tl/x', own: true }).ok, true, 'the key alone is enough');
  assert.equal(t.pairs()[0]['sent by'], pair['first name']);
  assert.match(t.post({ action: 'yes', t: pair.token, k: first.key, who: 'b', share: true }).error, /own email/i);
  assert.equal(t.post({ action: 'yes', t: pair.token, k: second.key, share: true }).ok, true);
  assert.equal(t.pairs()[0]['second yes'], 'yes'); assert.equal(t.pairs()[0]['first yes'], '');
});


test('Set up swaps the live email texts of December 2026 for the new ones, and leaves hand edits alone', () => {
  const t = world();
  const em = t.sheets.Emails, row = k => em.data.find(r => r[0] === k);
  const prev = t.g('PREVIOUS_EMAILS'), defs = t.g('DEFAULT_EMAILS');
  ['score', 'received', 'checkin', 'new partner', 'halfway', 'reminder', 'late', 'invite', 'friend invite'].forEach(k => { row(k)[3] = prev[k][0]; });
  row('late')[3] = 'Hand written by Dion';
  t.g('setUp')();
  ['score', 'received', 'checkin', 'new partner', 'halfway', 'reminder', 'invite', 'friend invite'].forEach(k => assert.equal(row(k)[3], defs.find(d => d[0] === k)[3], k));
  assert.equal(row('late')[3], 'Hand written by Dion');
  assert.match(row('received')[3], /say yes to sharing it/);
  assert.ok(!/notes\.html/.test(row('score')[3]));
});
