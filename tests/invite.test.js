/* Inviting a friend from the main sign up form, open to anyone. node --test tests/ */
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const { make } = require('./gas');

const P = {
  penzance: { place: 'Penzance', lat: 50.1188, lon: -5.5376 },
  kyoto: { place: 'Kyoto', lat: 35.0116, lon: 135.7681 },
  lagos: { place: 'Lagos', lat: 6.5244, lon: 3.3792 },
  cardiff: { place: 'Cardiff', lat: 51.4816, lon: -3.1791 },
  bogota: { place: 'Bogotá', lat: 4.711, lon: -74.0721 }
};
const CODE = 'TestCode01';
const fp = c => crypto.createHash('sha256').update('id|' + c).digest('hex').slice(0, 16);

function world(now = '2026-12-02T10:00:00Z') {
  const t = make({ now });
  t.g('ALUMNI_IDS').push(fp(CODE));
  t.try = (name, where, extra = {}) => t.signup(Object.assign({ name, email: name.toLowerCase().replace(/\W/g, '') + '@example.com' }, P[where], extra));
  t.join = (name, where, extra = {}) => { const r = t.try(name, where, extra); assert.equal(r.error, undefined, r.error); return r; };
  t.person = name => t.rows('People').find(p => p.name === name);
  t.invite = (name, where, friend, extra = {}) => t.try(name, where, Object.assign({ choice: 'friend', friendName: friend, friendEmail: friend.toLowerCase() + '@example.com' }, extra));
  return t;
}

test('anyone can invite a friend when they sign up: one email, in the public wording', () => {
  const t = world();
  const r = t.invite('Ana', 'penzance', 'Cleo', { friendNote: 'Shall we?' });
  assert.equal(r.error, undefined, r.error);
  assert.equal(r.invited, true);
  assert.equal(t.person('Ana')['pair with'], 'friend');
  const mail = t.mailTo('cleo@example.com');
  assert.equal(mail.length, 1);
  assert.match(mail[0].subject, /Ana would like to make/);
  assert.equal(mail[0].replyTo, 'ana@example.com');
  assert.ok(!/Dyski residency/.test(mail[0].body), 'public invitations do not say the inviter has been on a residency');
  assert.ok(mail[0].body.includes('Ana wrote:\n\nShall we?'));
  const token = t.rows('Invites')[0].token;
  assert.ok(mail[0].body.includes('alumni?i=' + token));
  assert.equal(t.mailTo('ana@example.com').length, 1, 'Ana gets her sign up email');
});

test('the friend saying yes pairs them straight away, and both get their score', () => {
  const t = world();
  t.invite('Ana', 'penzance', 'Cleo');
  const token = t.rows('Invites')[0].token;
  const info = t.get({ action: 'inviteinfo', i: token });
  assert.equal(info.from, 'Ana'); assert.equal(info.alumni, false);
  t.clearMail();
  const yes = t.join('Cleo', 'lagos', { invite: token });
  assert.equal(yes.paired, true); assert.ok(yes.token);
  assert.equal(t.rows('Pairs').length, 1);
  assert.equal(t.rows('Invites')[0].status, 'paired');
  assert.equal(t.person('Ana')['pair with'], '');
  assert.ok(t.mailTo('ana@example.com').some(m => /score/i.test(m.subject)));
  assert.ok(t.mailTo('cleo@example.com').some(m => /score/i.test(m.subject)));
  assert.equal(t.mailTo('cleo@example.com').filter(m => /signed up/i.test(m.subject)).length, 0, 'no separate sign up email');
  /* their time to make it still starts on the first pairing day */
  const due = t.g('dueDate_')(t.rows('Pairs')[0]);
  assert.ok(due >= new Date('2027-02-01T00:00:00Z'), 'due no earlier than 1 February: ' + due.toISOString());
});

test('only Dyski alumni can ask to be paired with another alum', () => {
  const t = world();
  t.join('Ana', 'penzance', { choice: 'alumni' });
  assert.equal(t.person('Ana')['pair with'], '');
});

test('one friend per person: signing up again does not send a second invitation', () => {
  const t = world();
  t.invite('Ana', 'penzance', 'Cleo');
  const again = t.invite('Ana', 'penzance', 'Dora');
  assert.equal(again.error, undefined);
  assert.equal(t.rows('Invites').length, 1);
  assert.equal(t.mailTo('dora@example.com').length, 0);
});

test('you cannot invite yourself', () => {
  const t = world();
  const r = t.try('Ana', 'penzance', { choice: 'friend', friendName: 'Me', friendEmail: 'ana@example.com' });
  assert.ok(r.error);
  assert.equal(t.rows('People').length, 0, 'nothing is saved when the invitation is refused');
});

test('a bad friend email is refused before anything is saved', () => {
  const t = world();
  const r = t.try('Ana', 'penzance', { choice: 'friend', friendName: 'Cleo', friendEmail: 'not an email' });
  assert.ok(r.error);
  assert.equal(t.rows('People').length, 0);
  assert.equal(t.mail.length, 0);
});

test('someone already waiting on another invitation cannot be invited again', () => {
  const t = world();
  t.invite('Ana', 'penzance', 'Cleo');
  const r = t.invite('Ben', 'kyoto', 'Cleo');
  assert.ok(r.error);
  assert.equal(t.person('Ben'), undefined, 'Ben is not saved, so he can choose again');
  assert.equal(t.mailTo('cleo@example.com').length, 1);
});

test('links are taken out of the note, and the note is kept short', () => {
  const t = world();
  t.invite('Ana', 'penzance', 'Cleo', { friendNote: 'Look at https://spam.example/buy and www.spam.com and spam.co.uk now ' + 'x'.repeat(600) });
  const note = t.rows('Invites')[0].note;
  assert.ok(!/https?:|www\.|spam\.com|spam\.co\.uk|spam\.example/i.test(note), note);
  assert.ok(note.length <= 300, 'note length ' + note.length);
  assert.ok(!/https?:|www\./i.test(t.mailTo('cleo@example.com')[0].body.split('To say yes')[0]));
});

test('names that carry a web address are refused when inviting', () => {
  const t = world();
  assert.ok(t.try('Win now at spam.com', 'penzance', { choice: 'friend', friendName: 'Cleo', friendEmail: 'cleo@example.com' }).error);
  assert.ok(t.try('Ana', 'penzance', { choice: 'friend', friendName: 'Visit www.spam.com', friendEmail: 'cleo@example.com' }).error);
  assert.equal(t.mail.length, 0);
});

test('invitations stop for the day once the daily limit is reached, without saving the person', () => {
  const t = world();
  t.setSetting('invites per day', '2');
  t.invite('Ana', 'penzance', 'Cleo');
  t.invite('Ben', 'kyoto', 'Dora');
  const r = t.invite('Cai', 'lagos', 'Eve');
  assert.ok(r.error && /today/i.test(r.error), r.error);
  assert.equal(t.person('Cai'), undefined);
  t.advanceDays(1.1);
  assert.equal(t.invite('Cai', 'lagos', 'Eve').error, undefined);
});

test('invitations close with sign ups, but a friend already invited can still say yes for a few days', () => {
  const t = world('2027-01-02T10:00:00Z');
  t.invite('Ana', 'penzance', 'Cleo');
  t.setNow('2027-01-05T10:00:00Z');
  assert.ok(t.invite('Ben', 'kyoto', 'Dora').error, 'no new sign ups after 3 January');
  const token = t.rows('Invites')[0].token;
  const yes = t.join('Cleo', 'lagos', { invite: token });
  assert.equal(yes.paired, true);
  t.setNow('2027-01-20T10:00:00Z');
  t.invite('Fay', 'bogota', 'Gus');
  assert.equal(t.rows('Invites').length, 1);
});

test('an inviter waits for their friend until they say they want someone new (asked after 10 days)', () => {
  const t = world('2027-01-01T10:00:00Z');
  t.invite('Ana', 'penzance', 'Cleo');
  const waiting = () => t.g('waitingToPair_')().map(p => p.name);
  assert.ok(!waiting().includes('Ana'));
  t.advanceDays(11);
  assert.ok(!waiting().includes('Ana'), 'still held: nobody is moved into the draw without being asked');
});

test('if the inviter has been paired by then, the friend joins the draw instead', () => {
  const t = world('2026-12-01T10:00:00Z');
  t.invite('Ana', 'penzance', 'Cleo');
  const token = t.rows('Invites')[0].token;
  t.advanceDays(11);
  t.g('friendWaitCheck')(); t.post({ action: 'newpartner', n: t.mail.filter(m => /Your invitation to Cleo/.test(m.subject)).pop().body.match(/\?n=([0-9a-f]+)/)[1] });
  t.join('Ben', 'kyoto');
  t.ui.answer = 'YES'; t.g('pairEveryoneWaiting')(); t.g('approveProposedPairs')();
  assert.equal(Number(t.person('Ana').collabs), 1);
  const yes = t.join('Cleo', 'lagos', { invite: token });
  assert.notEqual(yes.paired, true);
  assert.equal(t.person('Cleo').status, 'waiting');
  assert.equal(t.rows('Invites')[0].status, 'joined the draw');
});

test('someone already signed up can be invited, and saying yes pairs them', () => {
  const t = world();
  t.join('Ben', 'kyoto');
  t.invite('Ana', 'penzance', 'Ben');
  const token = t.rows('Invites')[0].token;
  const yes = t.join('Ben', 'kyoto', { invite: token });
  assert.equal(yes.paired, true);
  assert.equal(t.rows('People').length, 2);
});

test('the same link cannot be used twice', () => {
  const t = world();
  t.invite('Ana', 'penzance', 'Cleo');
  const token = t.rows('Invites')[0].token;
  t.join('Cleo', 'lagos', { invite: token });
  const twice = t.join('Dora', 'cardiff', { invite: token });
  assert.notEqual(twice.paired, true);
  assert.equal(t.rows('Pairs').length, 1);
});

test('alumni invitations keep their own wording and their own limits', () => {
  const t = world();
  t.join('Ana', 'penzance', { alumni: CODE, choice: 'friend', friendName: 'Cleo', friendEmail: 'cleo@example.com' });
  assert.match(t.mailTo('cleo@example.com')[0].body, /Dyski residency/);
  const info = t.get({ action: 'inviteinfo', i: t.rows('Invites')[0].token });
  assert.equal(info.alumni, true);
  const more = t.post({ action: 'invite', alumni: CODE, email: 'ana@example.com', friendName: 'Dora', friendEmail: 'dora@example.com' });
  assert.equal(more.error, undefined, more.error);
  assert.equal(t.mailTo('dora@example.com').length, 1);
});

test('invitations bold and link the project name, with no "whole month", and a clear last line', () => {
  const t = world();
  t.invite('Ana', 'penzance', 'Cleo');
  t.join('Bo', 'kyoto', { alumni: CODE, choice: 'friend', friendName: 'Dan', friendEmail: 'dan@example.com' });
  for (const m of [t.mailTo('cleo@example.com')[0], t.mailTo('dan@example.com')[0]]) {
    assert.ok(m.htmlBody, 'sent with an HTML version');
    assert.ok(m.htmlBody.includes('<b><a href="https://soundmaps.dyski.co/">Sound Maps | Duets</a></b>'), m.htmlBody.slice(0, 300));
    assert.ok(/<a href="https:\/\/soundmaps\.dyski\.co\/alumni\?i=\w+">/.test(m.htmlBody), 'the yes link is clickable');
    assert.ok(!/whole month/.test(m.body + m.htmlBody));
    assert.ok(/as little or as much time as you like/.test(m.body));
    assert.ok(/Reply to this email and it goes straight to them/.test(m.body), m.body);
    assert.ok(!/it will go to them/.test(m.body));
  }
});

test('setting up the sheet brings old email wording up to date, but leaves hand edits alone', () => {
  const t = world();
  const em = t.sheets.Emails.data;
  const old = t.g('PREVIOUS_EMAILS');
  const row = k => em.find(r => r[0] === k);
  row('signup')[3] = old.signup[0];
  row('friend invite')[3] = old['friend invite'][0];
  row('invite')[3] = 'My own words, edited by hand.';
  t.g('setUp')();
  assert.ok(!/whole month/.test(row('signup')[3]));
  assert.ok(!/whole month/.test(row('friend invite')[3]));
  assert.equal(row('invite')[3], 'My own words, edited by hand.');
});
