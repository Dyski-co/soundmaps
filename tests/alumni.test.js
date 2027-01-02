/* Dyski alumni: private links, the alumni draw and inviting a friend. node --test tests/ */
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const { make } = require('./gas');

const P = {
  penzance: { place: 'Penzance', lat: 50.1188, lon: -5.5376 },
  kyoto: { place: 'Kyoto', lat: 35.0116, lon: 135.7681 },
  lagos: { place: 'Lagos', lat: 6.5244, lon: 3.3792 },
  cardiff: { place: 'Cardiff', lat: 51.4816, lon: -3.1791 },
  bogota: { place: 'Bogotá', lat: 4.711, lon: -74.0721 },
  hanoi: { place: 'Hanoi', lat: 21.0278, lon: 105.8342 }
};
/* test codes only: real alumni codes never appear in this repo */
const CODES = ['TestCode01', 'TestCode02', 'TestCode03', 'TestCode04'];
const fp = c => crypto.createHash('sha256').update('id|' + c).digest('hex').slice(0, 16);

function world(now = '2026-12-01T10:00:00Z') {
  const t = make({ now });
  CODES.forEach(c => t.g('ALUMNI_IDS').push(fp(c)));
  t.join = (name, where, extra = {}) => {
    const r = t.signup(Object.assign({ name, email: name.toLowerCase() + '@example.com' }, P[where], extra));
    assert.equal(r.error, undefined, r.error);
    return r;
  };
  t.person = name => t.rows('People').find(p => p.name === name);
  t.pairNow = () => { t.ui.answer = 'YES'; t.g('pairEveryoneWaiting')(); t.g('approveProposedPairs')(); };
  return t;
}

test('a real alumni code is recognised and a made up one is not', () => {
  const t = world();
  t.join('Ana', 'penzance', { alumni: CODES[0], choice: 'alumni' });
  t.join('Ben', 'kyoto', { alumni: 'NotACode99', choice: 'alumni' });
  assert.equal(t.person('Ana').alumni, fp(CODES[0]));
  assert.equal(t.person('Ana')['pair with'], 'alumni');
  assert.equal(t.person('Ben').alumni, '');
  assert.equal(t.person('Ben')['pair with'], '');
});

test('inviting a friend sends one email, and saying yes pairs them straight away', () => {
  const t = world();
  const r = t.join('Ana', 'penzance', { alumni: CODES[0], choice: 'friend', friendName: 'Cleo', friendEmail: 'cleo@example.com', friendNote: 'Shall we?' });
  assert.equal(r.invited, true);
  const mail = t.mailTo('cleo@example.com');
  assert.equal(mail.length, 1);
  assert.equal(mail[0].replyTo, 'ana@example.com');
  assert.match(mail[0].name, /^Ana via Dyski$/);
  assert.ok(mail[0].body.includes('Ana wrote:\n\nShall we?'));
  assert.match(mail[0].subject, /Ana would like to make/);
  const token = t.rows('Invites')[0].token;
  assert.ok(mail[0].body.includes('alumni?i=' + token));
  const info = t.get({ action: 'inviteinfo', i: token });
  assert.equal(info.note, 'Shall we?');
  assert.equal(info.from, 'Ana'); assert.equal(info.place, 'Penzance');
  const yes = t.join('Cleo', 'lagos', { invite: token });
  assert.equal(yes.paired, true);
  assert.ok(yes.token);
  /* a new sign up is sent straight to their page with their own key, so it knows who they are */
  assert.equal(yes.key, t.rows('People').find(p => p.name === 'Cleo').key);
  const pairs = t.rows('Pairs');
  assert.equal(pairs.length, 1);
  assert.deepEqual([pairs[0]['first name'], pairs[0]['second name']], ['Ana', 'Cleo']);
  assert.equal(t.rows('Invites')[0].status, 'paired');
  /* both get their score email, and the friend gets no separate sign up email */
  assert.equal(t.mailTo('ana@example.com').filter(m => /score/i.test(m.subject)).length, 1);
  assert.equal(t.mailTo('cleo@example.com').length, 2);
});

test('an early pair starts its four weeks on the first pairing day', () => {
  const t = world();
  t.join('Ana', 'penzance', { alumni: CODES[0], choice: 'friend', friendName: 'Cleo', friendEmail: 'cleo@example.com' });
  t.join('Cleo', 'lagos', { invite: t.rows('Invites')[0].token });
  const pair = t.rows('Pairs')[0];
  const due = t.g('dueDate_')(pair);
  assert.ok(due > new Date('2027-01-31'), 'due ' + due.toISOString());
});

test('someone waiting for a friend is held out of the draw, then joins it after the wait', () => {
  const t = world('2027-01-04T09:00:00Z');
  t.setSetting('signups close date', '2027-12-31');
  t.join('Ana', 'penzance', { alumni: CODES[0], choice: 'friend', friendName: 'Cleo', friendEmail: 'cleo@example.com' });
  t.join('Ben', 'kyoto'); t.join('Dev', 'lagos');
  assert.deepEqual(t.g('waitingToPair_')().map(p => p.name).sort(), ['Ben', 'Dev']);
  t.advanceDays(11);
  t.g('friendWaitCheck')(); t.post({ action: 'newpartner', n: t.mail.filter(m => /Your invitation to Cleo/.test(m.subject)).pop().body.match(/\?n=([0-9a-f]+)/)[1] });
  assert.deepEqual(t.g('waitingToPair_')().map(p => p.name).sort(), ['Ana', 'Ben', 'Dev']);
});

test('alumni who ask for another alumnus are paired together first', () => {
  for (let run = 0; run < 5; run++) {
    const t = world('2027-01-04T09:00:00Z');
    t.setSetting('signups close date', '2027-12-31');
    t.join('Ana', 'penzance', { alumni: CODES[0], choice: 'alumni' });
    t.join('Ben', 'cardiff', { alumni: CODES[1], choice: 'alumni' });
    t.join('Dev', 'lagos'); t.join('Eli', 'bogota');
    t.pairNow();
    const pairs = t.rows('Pairs').map(r => [r['first name'], r['second name']].sort().join('+'));
    assert.ok(pairs.includes('Ana+Ben'), pairs.join(', '));
  }
});

test('an alumnus left without an alumni partner joins the main draw', () => {
  const t = world('2027-01-04T09:00:00Z');
  t.setSetting('signups close date', '2027-12-31');
  t.join('Ana', 'penzance', { alumni: CODES[0], choice: 'alumni' });
  t.join('Dev', 'lagos');
  t.pairNow();
  assert.equal(t.rows('Pairs').length, 1);
});

test('coming back to the page can send another invitation', () => {
  const t = world();
  t.join('Ana', 'penzance', { alumni: CODES[0], choice: 'open' });
  const r = t.post({ action: 'invite', alumni: CODES[0], email: 'ana@example.com', friendName: 'Fay', friendEmail: 'fay@example.com' });
  assert.equal(r.ok, true); assert.equal(r.invited, true);
  assert.equal(t.person('Ana')['pair with'], 'friend');
  const again = t.post({ action: 'invite', alumni: CODES[0], email: 'ana@example.com', friendName: 'Fay', friendEmail: 'fay@example.com' });
  assert.equal(again.again, true);
  assert.equal(t.mailTo('fay@example.com').length, 1);
  const bad = t.post({ action: 'invite', alumni: 'NotACode99', friendName: 'Gus', friendEmail: 'gus@example.com' });
  assert.ok(bad.error);
});

test('a used or broken invitation link does not pair anyone again', () => {
  const t = world();
  t.join('Ana', 'penzance', { alumni: CODES[0], choice: 'friend', friendName: 'Cleo', friendEmail: 'cleo@example.com' });
  const token = t.rows('Invites')[0].token;
  t.join('Cleo', 'lagos', { invite: token });
  const r = t.signup({ name: 'Zed', email: 'zed@example.com', ...P.hanoi, invite: token });
  assert.equal(r.error, undefined);
  assert.equal(t.rows('Pairs').length, 1);
  const broken = t.signup({ name: 'Yan', email: 'yan@example.com', ...P.hanoi, invite: 'nope' });
  assert.ok(broken.error);
});

test('an alumnus who asks for another alumnus is never paired straight away: they wait, get the sign up email, and are only proposed', () => {
  const t = world();
  const a = t.join('Ana', 'penzance', { alumni: CODES[0], choice: 'alumni' });
  const b = t.join('Bea', 'lagos', { alumni: CODES[1], choice: 'alumni' });
  assert.ok(!a.paired && !b.paired);
  assert.equal(t.rows('Pairs').length, 0, 'no pair is made on sign up');
  assert.equal(t.person('Bea').status, 'waiting');
  assert.equal(t.person('Bea')['pair with'], 'alumni', 'their choice is saved');
  assert.equal(t.mailTo('bea@example.com').filter(m => /score/i.test(m.subject)).length, 0);
  assert.equal(t.mailTo('bea@example.com').filter(m => /signed up/i.test(m.subject)).length, 1, 'the normal sign up email');
  /* coming back to the page and choosing again changes nothing either */
  const again = t.join('Bea', 'lagos', { alumni: CODES[1], choice: 'alumni' });
  assert.equal(again.already, true);
  assert.equal(t.rows('Pairs').length, 0);
});

test('alumni from the same residency are not proposed together', () => {
  const t = world();
  /* give the test codes residencies: 0 and 1 share one, 2 and 3 share another */
  const fp = c => t.g('alumniId_')(c);
  t.ctx.__get('ALUMNI_RES')[fp(CODES[0])] = 'aaa,bbb';
  t.ctx.__get('ALUMNI_RES')[fp(CODES[1])] = 'bbb';
  t.ctx.__get('ALUMNI_RES')[fp(CODES[2])] = 'ccc';
  t.ctx.__get('ALUMNI_RES')[fp(CODES[3])] = 'ccc,ddd';
  [['Ana', 'penzance'], ['Bea', 'lagos'], ['Cy', 'kyoto'], ['Dot', 'bogota']].forEach(([n, w], i) => t.join(n, w, { alumni: CODES[i], choice: 'alumni' }));
  for (let k = 0; k < 20; k++) {
    t.sheets.Pairs.data.length = 1;
    t.ui.answer = 'YES'; t.g('pairEveryoneWaiting')();
    const pairs = t.rows('Pairs');
    assert.equal(pairs.length, 2);
    pairs.forEach(p => {
      const names = [p['first name'], p['second name']].sort().join('+');
      assert.ok(names !== 'Ana+Bea' && names !== 'Cy+Dot', 'same residency proposed together: ' + names);
      assert.equal(p.status, 'proposed');
    });
  }
});
