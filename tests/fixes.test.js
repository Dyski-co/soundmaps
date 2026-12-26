/* December fixes: alumni invitations have no cap, the yes page says the real reason, and writes never land on the wrong row. node --test tests/ */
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
const CODE = 'TestCode01';
const fp = c => crypto.createHash('sha256').update('id|' + c).digest('hex').slice(0, 16);

function world(now = '2026-12-04T10:00:00Z') {
  const t = make({ now });
  t.g('ALUMNI_IDS').push(fp(CODE));
  t.join = (name, where, extra = {}) => {
    const r = t.signup(Object.assign({ name, email: name.toLowerCase() + '@example.com' }, P[where], extra));
    assert.equal(r.error, undefined, r.error);
    return r;
  };
  t.person = name => t.rows('People').find(p => p.name === name);
  t.alumInvite = (email, friend) => {
    const r = t.post({ action: 'invite', alumni: CODE, email, friendName: friend, friendEmail: friend.toLowerCase() + '@example.com' });
    assert.equal(r.error, undefined, r.error);
    return t.rows('Invites').find(i => i['friend email'] === friend.toLowerCase() + '@example.com' && i.status === 'sent').token;
  };
  return t;
}

test('an alumnus already paired is still paired with every friend who says yes', () => {
  const t = world();
  t.join('Dan', 'penzance', { alumni: CODE, choice: 'friend', friendName: 'Don', friendEmail: 'don@example.com' });
  const first = t.rows('Invites')[0].token;
  assert.equal(t.join('Don', 'kyoto', { invite: first }).paired, true);
  assert.equal(Number(t.person('Dan').collabs), 1);
  /* a second and a third friend: no cap for alumni */
  for (const [friend, where] of [['Sam', 'lagos'], ['Kim', 'bogota']]) {
    const token = t.alumInvite('dan@example.com', friend);
    const yes = t.join(friend, where, { invite: token });
    assert.equal(yes.paired, true, friend + ' is paired with Dan');
    assert.ok(yes.token);
  }
  assert.equal(Number(t.person('Dan').collabs), 3);
  assert.equal(t.rows('Pairs').length, 3);
  assert.equal(t.rows('Invites').filter(i => i.status === 'paired').length, 3);
  t.rows('Invites').forEach(i => {
    const pair = t.rows('Pairs').find(p => p.id === i['pair id']);
    assert.ok(pair, 'each invitation points at its own pair');
    assert.deepEqual([pair['first id'], pair['second id']].sort(), [i['from id'], t.rows('People').find(p => p.email === i['friend email']).id].sort());
  });
});

test('extra friend pieces never pull an alumnus into the January draw', () => {
  const t = world();
  t.join('Dan', 'penzance', { alumni: CODE, choice: 'friend', friendName: 'Don', friendEmail: 'don@example.com' });
  t.join('Don', 'kyoto', { invite: t.rows('Invites')[0].token });
  t.join('Sam', 'lagos', { invite: t.alumInvite('dan@example.com', 'Sam') });
  const waiting = t.g('waitingToPair_')().map(p => p.name);
  assert.ok(!waiting.includes('Dan'), waiting.join(','));
});

test('someone who said yes once and is waiting in the draw can say yes to a new alumni invitation and be paired', () => {
  const t = world();
  t.join('Dan', 'penzance', { alumni: CODE, choice: 'friend', friendName: 'Don', friendEmail: 'don@example.com' });
  t.join('Don', 'kyoto', { invite: t.rows('Invites')[0].token });
  t.join('Sam', 'lagos');
  const yes = t.join('Sam', 'lagos', { invite: t.alumInvite('dan@example.com', 'Sam') });
  assert.equal(yes.paired, true);
  assert.equal(t.person('Sam').status, 'paired');
  assert.equal(t.rows('People').filter(p => p.name === 'Sam').length, 1);
});

test('a public sign up who already has a partner: their friend joins the draw, and is told why', () => {
  const t = world('2026-12-01T10:00:00Z');
  t.join('Ana', 'penzance', { choice: 'friend', friendName: 'Cleo', friendEmail: 'cleo@example.com' });
  const token = t.rows('Invites')[0].token;
  t.advanceDays(11);
  t.g('friendWaitCheck')(); t.post({ action: 'newpartner', n: t.mail.filter(m => /Your invitation to Cleo/.test(m.subject)).pop().body.match(/\?n=([0-9a-f]+)/)[1] });
  t.join('Ben', 'kyoto');
  t.ui.answer = 'YES'; t.g('pairEveryoneWaiting')(); t.g('approveProposedPairs')();
  const r = t.join('Cleo', 'lagos', { invite: token });
  assert.notEqual(r.paired, true);
  assert.equal(r.reason, 'full');
});

test('a link already answered says so', () => {
  const t = world();
  t.join('Ana', 'penzance', { choice: 'friend', friendName: 'Cleo', friendEmail: 'cleo@example.com' });
  const token = t.rows('Invites')[0].token;
  t.join('Cleo', 'lagos', { invite: token });
  const r = t.join('Dora', 'cardiff', { invite: token });
  assert.equal(r.reason, 'used');
});

test('a row removed from the sheet mid way never makes a write land on the next row', () => {
  const t = world();
  t.join('Tom', 'hanoi', { choice: 'friend', friendName: 'Tia', friendEmail: 'tia@example.com' });
  t.join('Ana', 'penzance', { choice: 'friend', friendName: 'Cleo', friendEmail: 'cleo@example.com' });
  t.join('Bo', 'kyoto', { choice: 'friend', friendName: 'Dora', friendEmail: 'dora@example.com' });
  const inv = t.rows('Invites').find(i => i['friend name'] === 'Cleo');
  t.join('Cleo', 'lagos');
  const cleo = t.person('Cleo');
  /* someone deletes Tom's invitation row by hand, after the script has read the sheet */
  t.sheets.Invites.deleteRow(2);
  const r = t.g('acceptInvite_')(inv, cleo);
  assert.equal(r.paired, true);
  const rows = t.rows('Invites');
  assert.equal(rows.find(i => i['friend name'] === 'Cleo').status, 'paired');
  assert.equal(rows.find(i => i['friend name'] === 'Dora').status, 'sent', "Dora's row is untouched");
  assert.equal(rows.find(i => i['friend name'] === 'Dora')['pair id'], '');
});

test('people writes find their row by id too', () => {
  const t = world();
  t.join('Ana', 'penzance');
  t.join('Ben', 'kyoto');
  t.join('Cai', 'lagos');
  const ben = t.person('Ben');
  t.sheets.People.deleteRow(2);
  t.g('set_')('People', ben, 'notes', 'hello');
  assert.equal(t.person('Ben').notes, 'hello');
  assert.equal(t.person('Cai').notes, '');
});

test('the invitation page never says "already been used" for a full inviter', () => {
  const js = require('fs').readFileSync(require('path').join(__dirname, '..', 'js', 'alumni.js'), 'utf8');
  assert.ok(/reason === "used"/.test(js), 'the page reads the reason');
  assert.ok(/reason === "full"/.test(js), 'the page has its own words for a full inviter');
});

/* ---------- pairing by hand closes the invitation between them ---------- */

test('pairing two people by hand marks an open invitation between them as paired', () => {
  const t = world('2026-12-01T10:00:00Z');
  t.join('Ana', 'penzance', { choice: 'friend', friendName: 'Cleo', friendEmail: 'cleo@example.com' });
  t.advanceDays(11);
  t.g('friendWaitCheck')(); t.post({ action: 'newpartner', n: t.mail.filter(m => /Your invitation to Cleo/.test(m.subject)).pop().body.match(/\?n=([0-9a-f]+)/)[1] });
  t.join('Ben', 'kyoto');
  t.ui.answer = 'YES'; t.g('pairEveryoneWaiting')(); t.g('approveProposedPairs')();
  const token = t.rows('Invites')[0].token;
  t.join('Cleo', 'lagos', { invite: token });
  assert.equal(t.rows('Invites')[0].status, 'joined the draw');
  const rows = t.rows('People');
  t.setActiveRows('People', [rows.find(p => p.name === 'Ana')._row, rows.find(p => p.name === 'Cleo')._row]);
  t.ui.answer = 'YES'; t.g('pairSelected')();
  const inv = t.rows('Invites')[0];
  const pair = t.rows('Pairs').find(p => [p['first name'], p['second name']].sort().join() === 'Ana,Cleo');
  assert.ok(pair);
  assert.equal(inv.status, 'paired');
  assert.equal(inv['pair id'], pair.id);
  assert.ok(inv.answered);
});

test('pairing by hand leaves invitations to other people alone', () => {
  const t = world();
  t.join('Ana', 'penzance', { choice: 'friend', friendName: 'Cleo', friendEmail: 'cleo@example.com' });
  t.join('Ben', 'kyoto');
  const rows = t.rows('People');
  t.setActiveRows('People', [rows.find(p => p.name === 'Ana')._row, rows.find(p => p.name === 'Ben')._row]);
  t.ui.answer = 'YES'; t.g('pairSelected')();
  assert.equal(t.rows('Invites')[0].status, 'sent');
});

/* ---------- the daily sheet check ---------- */

function healthy() {
  const t = world();
  t.join('Ana', 'penzance', { choice: 'friend', friendName: 'Cleo', friendEmail: 'cleo@example.com' });
  t.join('Cleo', 'lagos', { invite: t.rows('Invites')[0].token });
  t.join('Ben', 'kyoto');
  t.clearMail();
  return t;
}
const col = (t, tab, name) => t.sheets[tab].data[0].indexOf(name);

test('the sheet check finds nothing wrong in a healthy sheet, and sends no email', () => {
  const t = healthy();
  assert.equal(t.g('sheetProblems_')().length, 0);
  t.g('sheetCheck')();
  assert.equal(t.mail.length, 0);
});

test('the sheet check spots an invitation pointing at the wrong pair, and emails the admin', () => {
  const t = healthy();
  t.join('Dee', 'cardiff'); t.join('Eli', 'hanoi');
  const rows = t.rows('People');
  t.setActiveRows('People', [rows.find(p => p.name === 'Dee')._row, rows.find(p => p.name === 'Eli')._row]);
  t.ui.answer = 'YES'; t.g('pairSelected')();
  const other = t.rows('Pairs').find(p => p['first name'] === 'Dee' || p['second name'] === 'Dee').id;
  t.sheets.Invites.data[1][col(t, 'Invites', 'pair id')] = other;
  const found = t.g('sheetProblems_')();
  assert.equal(found.length, 1, found.join('\n'));
  assert.match(found[0], /Cleo/);
  t.clearMail();
  t.g('sheetCheck')();
  assert.equal(t.mail.length, 1);
  assert.equal(t.mail[0].to, 'dion@dyski.co');
  assert.match(t.mail[0].body, /Cleo/);
});

test('the sheet check spots a person missing a pair, or listing one they are not in', () => {
  const t = healthy();
  const ana = t.rows('People').findIndex(p => p.name === 'Ana') + 1;
  t.sheets.People.data[ana][col(t, 'People', 'pair id')] = '';
  const ben = t.rows('People').findIndex(p => p.name === 'Ben') + 1;
  t.sheets.People.data[ben][col(t, 'People', 'pair id')] = t.rows('Pairs')[0].id;
  const found = t.g('sheetProblems_')().join('\n');
  assert.match(found, /Ana/);
  assert.match(found, /Ben/);
});

test('the sheet check spots repeated ids', () => {
  const t = healthy();
  const rows = t.sheets.People.data;
  rows[3][0] = rows[2][0];
  assert.match(t.g('sheetProblems_')().join('\n'), /more than once/);
});

test('the sheet check can be switched on to run every morning', () => {
  const t = healthy();
  const made = [];
  t.ctx.ScriptApp.newTrigger = name => ({ timeBased: () => ({ everyDays: () => ({ atHour: () => ({ create() { made.push(name); } }) }), onWeekDay: () => ({ atHour: () => ({ create() { made.push(name); } }) }) }) });
  t.g('turnOnSheetCheck')();
  assert.ok(made.includes('sheetCheck'));
});
