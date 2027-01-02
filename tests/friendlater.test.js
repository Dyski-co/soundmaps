/* Inviting a friend after signing up, and asking the inviter before moving them into the draw. node --test tests/ */
const test = require('node:test');
const assert = require('node:assert/strict');
const { make } = require('./gas');

const P = {
  penzance: { place: 'Penzance', lat: 50.1188, lon: -5.5376 },
  kyoto: { place: 'Kyoto', lat: 35.0116, lon: 135.7681 },
  lagos: { place: 'Lagos', lat: 6.5244, lon: 3.3792 }
};

function world(now = '2026-12-10T10:00:00Z') {
  const t = make({ now });
  t.try = (name, where, extra = {}) => t.signup(Object.assign({ name, email: name.toLowerCase() + '@example.com' }, P[where], extra));
  t.join = (name, where, extra = {}) => { const r = t.try(name, where, extra); assert.equal(r.error, undefined, r.error); return r; };
  t.person = name => t.rows('People').find(p => p.name === name);
  t.inviteLater = (name, where, friend, extra = {}) => t.try(name, where, Object.assign({ choice: 'friend', friendName: friend, friendEmail: friend.toLowerCase() + '@example.com' }, extra));
  t.waiting = () => t.g('waitingToPair_')().map(p => p.name);
  return t;
}

test('someone already signed up can invite a friend from the sign up page with the same email', () => {
  const t = world();
  t.join('Cris', 'penzance');
  t.clearMail();
  const r = t.inviteLater('Cris', 'penzance', 'Dana');
  assert.equal(r.error, undefined, r.error);
  assert.equal(r.already, true);
  assert.equal(r.invited, true);
  assert.equal(t.mailTo('dana@example.com').length, 1, 'the friend is emailed');
  assert.equal(t.mailTo('cris@example.com').length, 0, 'no second sign up email');
  assert.equal(t.rows('People').length, 1, 'no second row');
  assert.equal(t.person('Cris')['pair with'], 'friend');
});

test('one piece means just the friend: they leave the 4 January draw', () => {
  const t = world();
  t.join('Cris', 'penzance');
  t.inviteLater('Cris', 'penzance', 'Dana', { collabs: 1 });
  assert.equal(Number(t.person('Cris').wants), 1);
  assert.ok(!t.waiting().includes('Cris'));
});

test('two pieces means the friend and someone new on 4 January', () => {
  const t = world();
  t.join('Cris', 'penzance');
  t.inviteLater('Cris', 'penzance', 'Dana', { collabs: 2 });
  assert.equal(Number(t.person('Cris').wants), 2);
  assert.ok(t.waiting().includes('Cris'), 'still in the draw for the other piece');
});

test('someone already paired who invites a friend keeps their duet and adds the friend', () => {
  const t = world();
  t.join('Cris', 'penzance'); t.join('Eli', 'kyoto');
  const cris = t.person('Cris');
  t.g('set_')('People', cris, 'status', 'paired');
  t.g('set_')('People', cris, 'collabs', 1);
  const r = t.inviteLater('Cris', 'penzance', 'Dana', { collabs: 1 });
  assert.equal(r.error, undefined, r.error);
  assert.equal(Number(t.person('Cris').wants), 2, 'room is made for the friend piece');
  assert.equal(t.mailTo('dana@example.com').length, 1);
});

test('an existing sign up can still only invite one friend', () => {
  const t = world();
  t.join('Cris', 'penzance');
  t.inviteLater('Cris', 'penzance', 'Dana');
  const again = t.inviteLater('Cris', 'penzance', 'Fay');
  assert.equal(again.error, undefined);
  assert.equal(again.again, true);
  assert.equal(t.mailTo('fay@example.com').length, 0);
});

test('after 10 days with no yes, the inviter is asked once whether to pair them with someone new', () => {
  const t = world();
  t.join('Ana', 'penzance', { choice: 'friend', friendName: 'Cleo', friendEmail: 'cleo@example.com' });
  t.clearMail();
  t.advanceDays(9);
  t.g('friendWaitCheck')();
  assert.equal(t.mailTo('ana@example.com').length, 0, 'not before 10 days');
  t.advanceDays(2);
  t.g('friendWaitCheck')();
  const mail = t.mailTo('ana@example.com');
  assert.equal(mail.length, 1);
  assert.match(mail[0].subject, /Your invitation to Cleo/);
  assert.match(mail[0].body, /Cleo hasn't said yes/);
  assert.match(mail[0].body, /\?n=[0-9a-f]+/);
  t.advanceDays(1);
  t.g('friendWaitCheck')();
  assert.equal(t.mailTo('ana@example.com').length, 1, 'asked once only');
  assert.ok(!t.waiting().includes('Ana'), 'nothing changes unless they click');
});

test('clicking yes puts the inviter into the draw, and the friend can still say yes later', () => {
  const t = world();
  t.join('Ana', 'penzance', { choice: 'friend', friendName: 'Cleo', friendEmail: 'cleo@example.com' });
  t.advanceDays(11);
  t.g('friendWaitCheck')();
  const link = t.mailTo('ana@example.com').pop().body.match(/\?n=([0-9a-f]+)/)[1];
  const r = t.post({ action: 'newpartner', n: link });
  assert.equal(r.ok, true);
  assert.ok(t.waiting().includes('Ana'));
  assert.equal(t.person('Ana')['pair with'], '');
  const again = t.post({ action: 'newpartner', n: link });
  assert.equal(again.ok, true, 'a second click is fine');
  assert.equal(t.post({ action: 'newpartner', n: 'nonsense' }).ok, undefined);
});

test('nobody is asked if the friend already said yes', () => {
  const t = world();
  t.join('Ana', 'penzance', { choice: 'friend', friendName: 'Cleo', friendEmail: 'cleo@example.com' });
  const token = t.rows('Invites')[0].token;
  t.join('Cleo', 'lagos', { invite: token });
  t.clearMail();
  t.advanceDays(11);
  t.g('friendWaitCheck')();
  assert.equal(t.mailTo('ana@example.com').length, 0);
});
