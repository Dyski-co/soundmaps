/* Someone who asks for two pieces, alone and together with inviting a friend. node --test tests/ */
const test = require('node:test');
const assert = require('node:assert/strict');
const { make } = require('./gas');
const P = {
  penzance: { place: 'Penzance', lat: 50.1188, lon: -5.5376 }, kyoto: { place: 'Kyoto', lat: 35.0116, lon: 135.7681 },
  lagos: { place: 'Lagos', lat: 6.5244, lon: 3.3792 }, cardiff: { place: 'Cardiff', lat: 51.4816, lon: -3.1791 },
  bogota: { place: 'Bogotá', lat: 4.711, lon: -74.0721 }, oslo: { place: 'Oslo', lat: 59.91, lon: 10.75 }
};
function world(now) {
  const t = make({ now });
  t.join = (name, where, extra = {}) => { const r = t.signup(Object.assign({ name, email: name.toLowerCase() + '@example.com' }, P[where], extra)); assert.equal(r.error, undefined, r.error); return r; };
  t.person = n => t.rows('People').find(p => p.name === n);
  t.pairsOf = n => t.rows('Pairs').filter(r => r['first name'] === n || r['second name'] === n);
  t.monday = () => { t.ui.answer = 'YES'; t.g('pairEveryoneWaiting')(); t.g('approveProposedPairs')(); };
  return t;
}
const partners = (t, n) => t.pairsOf(n).map(r => r['first name'] === n ? r['second name'] : r['first name']).sort();

test('two pieces: two different partners, two separate scores, two score emails', () => {
  for (let run = 0; run < 60; run++) {
    const t = world('2026-12-02T10:00:00Z');
    t.join('Ana', 'penzance', { collabs: 2 }); ['Ben:kyoto', 'Cai:lagos', 'Dee:bogota', 'Eve:oslo'].forEach(s => t.join(s.split(':')[0], s.split(':')[1]));
    t.setNow('2027-01-04T09:00:00Z'); t.clearMail(); t.monday();
    const ps = t.pairsOf('Ana');
    assert.equal(ps.length, 2);
    assert.notEqual(ps[0].token, ps[1].token);
    assert.equal(new Set(partners(t, 'Ana')).size, 2);
    assert.equal(t.mailTo('ana@example.com').length, 2, 'one email per score');
  }
});

test('two pieces plus a friend: friend says yes, then Monday finds a second partner who is not the friend', () => {
  for (let run = 0; run < 20; run++) {
    const t = world('2026-12-02T10:00:00Z');
    t.join('Ana', 'penzance', { collabs: 2, choice: 'friend', friendName: 'Cleo', friendEmail: 'cleo@example.com' });
    const token = t.rows('Invites')[0].token;
    const yes = t.join('Cleo', 'cardiff', { invite: token });
    assert.equal(yes.paired, true);
    ['Ben:kyoto', 'Dee:bogota', 'Eve:oslo'].forEach(s => t.join(s.split(':')[0], s.split(':')[1]));
    t.setNow('2027-01-04T09:00:00Z'); t.monday();
    assert.equal(Number(t.person('Ana').collabs), 2);
    assert.equal(partners(t, 'Ana').filter(n => n === 'Cleo').length, 1);
    assert.equal(Number(t.person('Cleo').collabs), 1);
  }
});

test('two pieces plus a friend who never answers: after the wait and a yes from the inviter, two partners from the draw', () => {
  const t = world('2027-01-01T10:00:00Z');
  t.join('Ana', 'penzance', { collabs: 2, choice: 'friend', friendName: 'Cleo', friendEmail: 'cleo@example.com' });
  ['Ben:kyoto', 'Cai:lagos', 'Eve:oslo'].forEach(s => t.join(s.split(':')[0], s.split(':')[1]));
  t.setNow('2027-01-04T09:00:00Z'); t.monday();
  assert.equal(Number(t.person('Ana').collabs), 1, 'one partner now; the friend slot is held for 10 days');
  assert.notEqual(t.person('Ana').status, 'standby');
  t.setSetting('signups close date', '2027-03-01');
  t.join('Dee', 'bogota');
  t.advanceDays(11); t.g('friendWaitCheck')(); t.post({ action: 'newpartner', n: t.mail.filter(m => /Your invitation to Cleo/.test(m.subject)).pop().body.match(/\?n=([0-9a-f]+)/)[1] }); t.monday();
  assert.equal(Number(t.person('Ana').collabs), 2, 'friend never answered, so a second partner from the draw');
});

test('odd numbers: someone waiting on a friend sits out the draw, not someone with nobody else', () => {
  for (let run = 0; run < 30; run++) {
    const t = world('2027-01-01T10:00:00Z');
    t.join('Ana', 'penzance', { choice: 'friend', friendName: 'Cleo', friendEmail: 'cleo@example.com' });
    ['Ben:kyoto', 'Cai:lagos', 'Eve:oslo'].forEach(s => t.join(s.split(':')[0], s.split(':')[1]));
    t.setNow('2027-01-04T09:00:00Z'); t.monday();
    ['Ben', 'Cai', 'Eve'].forEach(n => assert.ok(Number(t.person(n).collabs) <= 1));
    assert.equal(Number(t.person('Ana').collabs), 0);
  }
});

test('two pieces plus a friend who says yes late: still gets the friend as one of the two', () => {
  const t = world('2026-12-30T10:00:00Z');
  t.join('Ana', 'penzance', { collabs: 2, choice: 'friend', friendName: 'Cleo', friendEmail: 'cleo@example.com' });
  const token = t.rows('Invites')[0].token;
  ['Ben:kyoto', 'Cai:lagos', 'Dee:bogota'].forEach(s => t.join(s.split(':')[0], s.split(':')[1]));
  t.setNow('2027-01-04T09:00:00Z'); t.monday();
  assert.equal(Number(t.person('Ana').collabs), 1, 'one partner from the draw on 4 January');
  const yes = t.join('Cleo', 'cardiff', { invite: token });
  assert.equal(yes.paired, true);
  assert.equal(Number(t.person('Ana').collabs), 2, 'and the friend as the second');
  t.advanceDays(7); t.monday();
  assert.equal(Number(t.person('Ana').collabs), 2, 'never more than two');
});
