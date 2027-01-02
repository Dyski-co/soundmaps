/* Pairing questions, leaving, the check in and the 4 January send, run against the real Code.gs */
const test = require('node:test');
const assert = require('node:assert/strict');
const { make } = require('./gas');

const PLACES = {
  penzance: { place: 'Penzance', lat: 50.1188, lon: -5.5376 },
  kyoto: { place: 'Kyoto', lat: 35.0116, lon: 135.7681 },
  lagos: { place: 'Lagos', lat: 6.5244, lon: 3.3792 },
  bogota: { place: 'Bogotá', lat: 4.711, lon: -74.0721 },
  hanoi: { place: 'Hanoi', lat: 21.0278, lon: 105.8342 },
  cardiff: { place: 'Cardiff', lat: 51.4816, lon: -3.1791 }
};
const NAMES = Object.keys(PLACES);

function world(now = '2026-12-14T10:00:00Z') {
  const t = make({ now });
  if (now >= '2027-01-01') t.setSetting('signups close date', '2027-12-31');
  t.signupAs = (name, where, extra = {}) => {
    const r = t.signup(Object.assign({ name, email: name.toLowerCase() + '@example.com' }, PLACES[where], extra));
    assert.equal(r.error, undefined, r.error);
    return Object.assign(t.rows('People').find(p => p.email === name.toLowerCase() + '@example.com'), { _reply: r });
  };
  t.person = name => t.rows('People').find(p => p.name === name);
  t.pairs = () => t.rows('Pairs');
  t.pairNow = () => { t.ui.answer = 'YES'; t.g('pairEveryoneWaiting')(); t.g('approveProposedPairs')(); t.g('sendScoresBatch')(); };
  return t;
}

/* ---------- the pairing questions ---------- */

test('before the mailing, a sign up is not asked the questions on the thank you screen (they come in the mailing)', () => {
  const t = world();
  const ana = t.signupAs('Ana', 'penzance');
  assert.equal(ana._reply.key, undefined);
  assert.ok(t.person('Ana').key, 'but they have a key for the mailing');
  assert.ok(!/questions/.test(t.mailTo('ana@example.com')[0].body));
});

test('once the mailing has started, a new sign up gets a personal key back, for the questions on the thank you screen', () => {
  const t = world();
  t.g('startQuestionsMailing')();
  const ana = t.signupAs('Ana', 'penzance');
  assert.ok(ana._reply.key && ana._reply.key.length >= 20);
  assert.equal(t.person('Ana').key, ana._reply.key);
});

test('signing up again with someone else\'s email never gives away their key', () => {
  const t = world();
  t.signupAs('Ana', 'penzance');
  const again = t.signup(Object.assign({ name: 'Mallory', email: 'ana@example.com' }, PLACES.kyoto));
  assert.equal(again.key, undefined);
});

test('the questions page reads and saves answers with the key alone', () => {
  const t = world();
  const ana = t.signupAs('Ana', 'penzance');
  const me = t.get({ action: 'me', k: t.person('Ana').key });
  assert.equal(me.name, 'Ana');
  assert.equal(me.answered, false);
  const r = t.post({ action: 'answers', k: t.person('Ana').key, experience: ['I make it regularly, alongside other work', 'I release, perform or exhibit my work'], makes: ['Field recording and found sound', 'Composition and scores', 'Instruments, voice and songs'],
    partner: 'Surprise me', makesOther: 'Hydrophones', try: 'Tape loops', note: 'Second Duet: someone nearby please', research: true });
  assert.equal(r.ok, true);
  const p = t.person('Ana');
  assert.equal(p.experience, 'I make it regularly, alongside other work | I release, perform or exhibit my work');
  assert.equal(p.makes, 'Field recording and found sound | Composition and scores', 'two at most');
  assert.equal(p['partner type'], 'Surprise me');
  assert.equal(p['makes other'], 'Hydrophones');
  assert.equal(p.note, 'Second Duet: someone nearby please');
  assert.equal(p['research ok'], 'yes');
  assert.ok(p.answered);
  const back = t.get({ action: 'me', k: t.person('Ana').key });
  assert.equal(back.answered, true);
  assert.deepEqual(back.answers.makes, ['Field recording and found sound', 'Composition and scores']);
  /* options with commas inside them come back whole */
  t.post({ action: 'answers', k: t.person('Ana').key, experience: ["It's my job (performing, composing, session work, sound design)"], makes: ['Electronic music: synths, modular, production'] });
  const again = t.get({ action: 'me', k: t.person('Ana').key });
  assert.deepEqual(again.answers.experience, ["It's my job (performing, composing, session work, sound design)"]);
  assert.deepEqual(again.answers.makes, ['Electronic music: synths, modular, production']);
});

test('a wrong key is refused, and answers can only be from the lists', () => {
  const t = world();
  const ana = t.signupAs('Ana', 'penzance');
  assert.ok(t.get({ action: 'me', k: 'nope' }).error);
  assert.ok(t.post({ action: 'answers', k: 'nope', experience: 'A few years' }).error);
  t.post({ action: 'answers', k: t.person('Ana').key, experience: 'Wizard', makes: ['Instruments, voice and songs', 'Hacking'], partner: 'Anyone' });
  const p = t.person('Ana');
  assert.equal(p.experience, '');
  assert.equal(p.makes, 'Instruments, voice and songs');
  assert.equal(p['partner type'], '');
});

test('the mailing: everyone signed up gets one questions email with their own link, in batches, never twice', () => {
  const t = world();
  NAMES.forEach((w, i) => t.signupAs('P' + i, w));
  t.mail.length = 0;
  t.g('startQuestionsMailing')();
  t.g('sendQuestionsBatch')();
  const sent = t.mail.filter(m => m.to !== 'dion@dyski.co');
  assert.equal(sent.length, NAMES.length);
  NAMES.forEach((w, i) => {
    const p = t.person('P' + i);
    const m = t.mailTo(p.email)[0];
    assert.ok(m.body.indexOf('questions.html?k=' + p.key) >= 0, 'own questions link');
    assert.ok(m.body.indexOf('leave.html?k=' + p.key) >= 0, 'own leave link');
    assert.ok(p['questions sent']);
  });
  t.g('sendQuestionsBatch')();
  assert.equal(t.mail.filter(m => m.to !== 'dion@dyski.co').length, NAMES.length, 'nobody gets it twice');
});

test('someone already paired with a friend gets the version that says who they are paired with', () => {
  const t = world();
  const ana = t.signupAs('Ana', 'penzance');
  const ben = t.signupAs('Ben', 'kyoto');
  t.setActiveRows('People', [ana._row, ben._row]); t.ui.answer = 'YES'; t.g('pairSelected')();
  t.signupAs('Cai', 'lagos');
  t.mail.length = 0;
  t.g('startQuestionsMailing')(); t.g('sendQuestionsBatch')();
  const toAna = t.mailTo('ana@example.com')[0], toCai = t.mailTo('cai@example.com')[0];
  assert.ok(toAna.body.indexOf('Ben') >= 0, 'names the partner');
  assert.ok(toCai.body.indexOf('Ben') < 0);
  assert.notEqual(toAna.subject, '');
});

test('a sign up after the mailing has started answers on the thank you screen and is left out of the mailing', () => {
  const t = world();
  t.signupAs('Ana', 'penzance');
  t.g('startQuestionsMailing')(); t.g('sendQuestionsBatch')();
  t.mail.length = 0;
  const dee = t.signupAs('Dee', 'bogota');
  t.g('sendQuestionsBatch')();
  assert.equal(t.mailTo('dee@example.com').filter(m => /k=/.test(m.body) && !/signed up/i.test(m.subject)).length, 0);
  assert.ok(t.person('Dee')['questions sent']);
});

test('the reminder goes once, only to people who have not answered, on the reminder date', () => {
  const t = world();
  const ana = t.signupAs('Ana', 'penzance'); t.signupAs('Ben', 'kyoto');
  t.g('startQuestionsMailing')(); t.g('sendQuestionsBatch')();
  t.post({ action: 'answers', k: t.person('Ana').key, experience: 'I make it regularly, alongside other work' });
  t.setSetting('questions reminder', '2026-12-30');
  t.mail.length = 0;
  t.setNow('2026-12-29T10:00:00Z'); t.g('dailyCheck')();
  assert.equal(t.mail.filter(m => m.to !== 'dion@dyski.co').length, 0);
  t.setNow('2026-12-30T10:00:00Z'); t.g('dailyCheck')();
  t.setNow('2026-12-31T10:00:00Z'); t.g('dailyCheck')();
  assert.equal(t.mailTo('ben@example.com').length, 1);
  assert.equal(t.mailTo('ana@example.com').length, 0);
});

/* ---------- leaving ---------- */

test('leaving before 4 January takes someone out of the draw', () => {
  const t = world();
  const ana = t.signupAs('Ana', 'penzance');
  t.signupAs('Ben', 'kyoto'); t.signupAs('Cai', 'lagos');
  const r = t.post({ action: 'leave', k: t.person('Ana').key, note: 'Too busy' });
  assert.equal(r.ok, true);
  assert.equal(t.person('Ana').status, 'left');
  t.setNow('2027-01-04T09:00:00Z'); t.setSetting('signups close date', '2027-12-31');
  t.pairNow();
  assert.ok(!t.pairs().some(p => p['first name'] === 'Ana' || p['second name'] === 'Ana'));
  assert.ok(t.post({ action: 'leave', k: t.person('Ana').key }).ok, 'leaving twice is fine');
});

test('leaving after pairing ends the pair, and the partner is paired with someone new automatically', () => {
  const t = world('2027-01-04T09:00:00Z');
  ['Ana:penzance', 'Ben:kyoto', 'Cai:lagos', 'Dee:bogota'].forEach(s => { const [n, w] = s.split(':'); t.signupAs(n, w); });
  t.pairNow();
  const ana = t.person('Ana');
  const pa = t.pairs().find(p => p['first id'] === ana.id || p['second id'] === ana.id);
  const partnerId = pa['first id'] === ana.id ? pa['second id'] : pa['first id'];
  const other = t.pairs().find(p => p.id !== pa.id);
  const otherIds = [other['first id'], other['second id']];
  /* someone from the other pair leaves too, so there are two people to re-pair */
  const leaver2 = t.rows('People').find(p => p.id === otherIds[0]);
  t.post({ action: 'leave', k: ana.key });
  t.post({ action: 'leave', k: leaver2.key });
  assert.equal(t.pairs().find(p => p.id === pa.id).status, 'split');
  t.mail.length = 0;
  t.advanceDays(1); t.g('dailyCheck')();
  const fresh = t.pairs().filter(p => p.replaces && p.status === 'issued');
  assert.equal(fresh.length, 1, 'the two people left behind are paired together');
  const ids = [fresh[0]['first id'], fresh[0]['second id']].sort();
  assert.deepEqual(ids, [partnerId, otherIds[1]].sort());
  assert.ok(fresh[0].emailed, 'and emailed straight away');
  const partner = t.rows('People').find(p => p.id === partnerId);
  assert.equal(t.mailTo(partner.email).length, 1);
  assert.equal(partner['repair from'], '');
});

test('someone left behind with nobody to re-pair waits, and the summary says so', () => {
  const t = world('2027-01-04T09:00:00Z');
  ['Ana:penzance', 'Ben:kyoto'].forEach(s => { const [n, w] = s.split(':'); t.signupAs(n, w); });
  t.pairNow();
  t.post({ action: 'leave', k: t.person('Ana').key });
  t.mail.length = 0;
  t.advanceDays(1); t.g('dailyCheck')();
  assert.equal(t.mailTo('ben@example.com').length, 0);
  const summary = t.mailTo('dion@dyski.co').map(m => m.body).join('\n');
  assert.ok(/Ben/.test(summary) && /new partner/i.test(summary));
});

/* ---------- the check in ---------- */

test('one person says they have heard nothing: after 3 days the pair splits and they are re-paired with no approval needed', () => {
  const t = world('2027-01-04T09:00:00Z');
  ['Ana:penzance', 'Ben:kyoto', 'Cai:lagos', 'Dee:bogota'].forEach(s => { const [n, w] = s.split(':'); t.signupAs(n, w); });
  t.pairNow();
  t.advanceDays(7); t.g('dailyCheck')();
  const [p1, p2] = t.pairs();
  t.post({ action: 'checkin', t: p1.token, w: 'a', s: 'silent' });
  t.post({ action: 'checkin', t: p2.token, w: 'b', s: 'silent' });
  t.advanceDays(3); t.g('dailyCheck')();
  t.advanceDays(1); t.g('dailyCheck')();
  const fresh = t.pairs().filter(p => p.replaces);
  assert.equal(fresh.length, 1);
  assert.equal(fresh[0].status, 'issued');
  assert.ok(fresh[0].emailed);
});

test('nobody answers the check in: after 3 days the pair is closed, both are told, and they can still send a piece in', () => {
  const t = world('2027-01-04T09:00:00Z');
  ['Ana:penzance', 'Ben:kyoto'].forEach(s => { const [n, w] = s.split(':'); t.signupAs(n, w); });
  t.pairNow();
  t.advanceDays(7); t.g('dailyCheck')();
  t.mail.length = 0;
  t.advanceDays(3); t.g('dailyCheck')();
  const p = t.pairs()[0];
  assert.equal(p.status, 'closed');
  assert.equal(t.mailTo('ana@example.com').length, 1);
  assert.equal(t.mailTo('ben@example.com').length, 1);
  const r = t.post({ action: 'submit', t: p.token, who: 'a', title: 'Late but here', link: 'https://drive.google.com/x' });
  assert.equal(r.ok, true);
});

test('one person answers the check in: the pair is left alone', () => {
  const t = world('2027-01-04T09:00:00Z');
  ['Ana:penzance', 'Ben:kyoto'].forEach(s => { const [n, w] = s.split(':'); t.signupAs(n, w); });
  t.pairNow();
  t.advanceDays(7); t.g('dailyCheck')();
  t.post({ action: 'checkin', t: t.pairs()[0].token, w: 'a', s: 'ok' });
  t.advanceDays(5); t.g('dailyCheck')();
  assert.equal(t.pairs()[0].status, 'issued');
});

test('the check in page saves how often they have been in touch and a line on how it is going', () => {
  const t = world('2027-01-04T09:00:00Z');
  ['Ana:penzance', 'Ben:kyoto'].forEach(s => { const [n, w] = s.split(':'); t.signupAs(n, w); });
  t.pairNow();
  const p = t.pairs()[0];
  t.post({ action: 'checkin', t: p.token, w: 'a', s: 'ok' });
  t.post({ action: 'checkin', t: p.token, w: 'a', s: 'ok', contact: '3 to 5', helping: 'Swapping rough files early' });
  const q = t.pairs()[0];
  assert.ok(/^ok/.test(q['first check']));
  assert.equal(q['first contact'], '3 to 5');
  assert.equal(q['first note'], 'Swapping rough files early');
});

/* ---------- 4 January ---------- */

test('approving many pairs is quick, and the score emails go out in batches through the day, each pair once', () => {
  const t = world('2027-01-04T08:00:00Z');
  for (let i = 0; i < 120; i++) t.signupAs('N' + i, NAMES[i % NAMES.length]);
  t.ui.answer = 'YES';
  t.g('pairEveryoneWaiting')();
  t.mail.length = 0;
  t.g('approveProposedPairs')();
  assert.equal(t.pairs().filter(p => p.status === 'issued').length, 60);
  assert.ok(t.mail.filter(m => /score/i.test(m.subject)).length <= 2 * Number(t.g('SEND_BATCH_PAIRS')), 'first batch only');
  for (let i = 0; i < 5; i++) t.g('sendScoresBatch')();
  assert.equal(t.pairs().filter(p => !p.emailed).length, 0);
  const scores = t.mail.filter(m => /score/i.test(m.subject));
  assert.equal(scores.length, 120, 'two emails a pair, no doubles');
  assert.equal(t.triggers.filter(h => h === 'sendScoresBatch').length, 0, 'the batch trigger is gone once done');
  t.rows('People').forEach(p => assert.equal(Number(p.collabs), 1));
});

test('score emails carry each person\'s own leave link', () => {
  const t = world('2027-01-04T09:00:00Z');
  ['Ana:penzance', 'Ben:kyoto'].forEach(s => { const [n, w] = s.split(':'); t.signupAs(n, w); });
  t.pairNow();
  const ana = t.person('Ana');
  const m = t.mailTo('ana@example.com').find(x => /score/i.test(x.subject));
  assert.ok(m.body.indexOf('leave.html?k=' + ana.key) >= 0);
});

test('the mailing: paired people are told who with, and only those wanting a second Duet are asked the questions', () => {
  const t = world();
  const ana = t.signupAs('Ana', 'penzance', { collabs: 2 }), ben = t.signupAs('Ben', 'kyoto');
  t.setActiveRows('People', [ana._row, ben._row]); t.ui.answer = 'YES'; t.g('pairSelected')();
  t.mail.length = 0;
  t.g('startQuestionsMailing')(); t.g('sendQuestionsBatch')();
  const toAna = t.mailTo('ana@example.com')[0].body, toBen = t.mailTo('ben@example.com')[0].body;
  assert.ok(/already paired with Ben in Kyoto/.test(toAna));
  assert.ok(/You also chose a Duet with someone new/.test(toAna), 'Ana chose two');
  assert.ok(!/You also chose/.test(toBen) && /add a note/.test(toBen), 'Ben chose one: just the note');
  assert.ok(!/\{[a-z ]+\}/.test(toAna + toBen), 'no unfilled placeholders');
});

test('the mailing: someone whose friend has not said yes yet gets the invited version', () => {
  const t = world();
  t.signupAs('Ana', 'penzance', { choice: 'friend', friendName: 'Zed', friendEmail: 'zed@example.com' });
  t.signupAs('Cai', 'lagos');
  t.mail.length = 0;
  t.g('startQuestionsMailing')(); t.g('sendQuestionsBatch')();
  const toAna = t.mailTo('ana@example.com')[0].body;
  assert.ok(/inviting Zed/.test(toAna), toAna);
  assert.ok(/won't pair you with anyone else while you wait for Zed/.test(toAna));
  assert.ok(!/\{[a-z ]+\}/.test(toAna));
  assert.ok(!/inviting/.test(t.mailTo('cai@example.com')[0].body));
});

test('the mailing: one address that cannot be sent to never stops the rest', () => {
  const t = world();
  t.signupAs('Ana', 'penzance'); t.signupAs('Ben', 'kyoto'); t.signupAs('Cai', 'lagos');
  const ben = t.person('Ben');
  const sh = t.sheets.People, col = sh.data[0].indexOf('email');
  sh.data[ben._row - 1][col] = 'invalid@example.com';
  t.mail.length = 0;
  t.g('startQuestionsMailing')(); t.g('sendQuestionsBatch')();
  assert.equal(t.mailTo('ana@example.com').length, 1);
  assert.equal(t.mailTo('cai@example.com').length, 1);
  assert.ok(/^failed/.test(t.person('Ben')['questions sent']));
  const done = t.mailTo('dion@dyski.co').map(m => m.body).join('\n');
  assert.ok(/could not be sent[\s\S]*Ben/.test(done));
  t.g('sendQuestionsBatch')();
  assert.equal(t.mailTo('dion@dyski.co').length, 1, 'the "done" email goes once');
});

test('no participant email says a pairing can be good, or that someone might not work well with anyone', () => {
  const t = world();
  const all = '';
  const code = require('fs').readFileSync(require('path').join(__dirname, '..', 'apps-script', 'Code.gs'), 'utf8');
  const emails = code.slice(code.indexOf('const DEFAULT_EMAILS'), code.indexOf('];', code.indexOf('const DEFAULT_EMAILS')));
  assert.ok(!/work well with|good pair|pair you well/i.test(emails + all));
});

test('people in China are told they can reply with their answers, as the page may not open there', () => {
  const t = world();
  t.geo = (la, lo) => (la > 30 && lo > 100 && lo < 125 ? 'China' : 'Somewhere');
  t.signup({ name: 'Mei', email: 'mei@example.com', place: 'Lanzhou', lat: 36.06, lon: 103.83 });
  t.signupAs('Ana', 'penzance');
  t.mail.length = 0;
  t.g('startQuestionsMailing')(); t.g('sendQuestionsBatch')();
  const mei = t.mailTo('mei@example.com')[0].body;
  assert.ok(/reply to this email with your answers/.test(mei));
  assert.ok(/1\. Which is closest[\s\S]*I'm new to it[\s\S]*2\. What do you mostly make[\s\S]*Field recording and found sound[\s\S]*3\. Thinking about[\s\S]*Surprise me[\s\S]*4\. What would you like to get out of your Duet/.test(mei), 'the questions are written out');
  const ana = t.mailTo('ana@example.com')[0].body;
  assert.ok(!/reply to this email with your answers/.test(ana) && !/\{china line\}/.test(ana));
});

test('max collabs 3: someone can invite a third friend once the earlier invitations are answered, and the third friend is paired', () => {
  const t = world();
  t.setSetting('max collabs', 3);
  t.signupAs('Ana', 'penzance', { collabs: 2, choice: 'friend', friendName: 'Ben', friendEmail: 'ben@example.com' });
  const inv1 = t.rows('Invites')[0];
  t.signup(Object.assign({ name: 'Ben', email: 'ben@example.com', invite: inv1.token }, PLACES.kyoto));
  /* a second invitation while the first is answered is fine; a third while one is still waiting is not */
  let r = t.signup(Object.assign({ name: 'Ana', email: 'ana@example.com', choice: 'friend', collabs: 2, friendName: 'Cai', friendEmail: 'cai@example.com' }, PLACES.penzance));
  assert.equal(r.invited, true); assert.ok(!r.again);
  r = t.signup(Object.assign({ name: 'Ana', email: 'ana@example.com', choice: 'friend', collabs: 2, friendName: 'Dee', friendEmail: 'dee@example.com' }, PLACES.penzance));
  assert.ok(r.again, 'one waiting invitation at a time');
  const inv2 = t.rows('Invites').find(x => x['friend email'] === 'cai@example.com');
  t.signup(Object.assign({ name: 'Cai', email: 'cai@example.com', invite: inv2.token }, PLACES.lagos));
  assert.equal(Number(t.person('Ana').collabs), 2);
  r = t.signup(Object.assign({ name: 'Ana', email: 'ana@example.com', choice: 'friend', collabs: 2, friendName: 'Dee', friendEmail: 'dee@example.com' }, PLACES.penzance));
  assert.ok(!r.again && !r.error, 'a third friend once the others have answered');
  const inv3 = t.rows('Invites').find(x => x['friend email'] === 'dee@example.com');
  t.signup(Object.assign({ name: 'Dee', email: 'dee@example.com', invite: inv3.token }, PLACES.bogota));
  assert.equal(Number(t.person('Ana').collabs), 3);
  assert.equal(t.rows('Invites').find(x => x.token === inv3.token).status, 'paired');
});

test('an invited friend can still say yes well after sign ups close, until the last pieces are due', () => {
  const t = world();
  t.signupAs('Ana', 'penzance', { choice: 'friend', friendName: 'Ben', friendEmail: 'ben@example.com' });
  const inv = t.rows('Invites')[0];
  t.setNow('2027-01-25T10:00:00Z');
  const r = t.signup(Object.assign({ name: 'Ben', email: 'ben@example.com', invite: inv.token }, PLACES.kyoto));
  assert.equal(r.error, undefined);
  assert.equal(t.rows('Invites')[0].status, 'paired');
  t.setNow('2027-02-06T10:00:00Z');
  t.signupAs; const late = t.signup(Object.assign({ name: 'Zed', email: 'zed@example.com', invite: 'nope' }, PLACES.lagos));
  assert.ok(late.error);
});

test('someone waiting on a friend is never put in the 4 January draw, unless they ask to be', () => {
  const t = world();
  t.signupAs('Ana', 'penzance', { choice: 'friend', friendName: 'Ben', friendEmail: 'ben@example.com' });
  ['Cai:lagos', 'Dee:bogota'].forEach(x => { const [n, w] = x.split(':'); t.signupAs(n, w); });
  t.setNow('2027-01-04T08:00:00Z'); t.setSetting('signups close date', '2027-12-31');
  t.pairNow();
  assert.ok(!t.pairs().some(p => p['first name'] === 'Ana' || p['second name'] === 'Ana'));
});

test('after the pairing day, people still waiting are paired automatically the next morning', () => {
  const t = world();
  ['Ana:penzance', 'Ben:kyoto', 'Cai:lagos'].forEach(x => { const [n, w] = x.split(':'); t.signupAs(n, w); });
  t.setNow('2027-01-04T08:00:00Z'); t.setSetting('signups close date', '2027-12-31');
  t.pairNow();
  const odd = t.rows('People').find(p => !Number(p.collabs));
  assert.ok(odd, 'one left over');
  /* someone whose friend never said yes chooses someone new on 8 January */
  t.setNow('2027-01-08T08:00:00Z');
  const p = t.signupAs('Dee', 'bogota');
  t.mail.length = 0;
  t.advanceDays(1); t.g('dailyCheck')();
  const fresh = t.pairs().filter(x => [x['first id'], x['second id']].includes(odd.id));
  assert.equal(fresh.length, 1);
  assert.ok([fresh[0]['first id'], fresh[0]['second id']].includes(t.person('Dee').id));
  assert.equal(Number(t.person('Dee').collabs), 1);
  assert.ok(fresh[0].emailed);
});

test('the late pairing never starts before you have approved the main draw', () => {
  const t = world();
  ['Ana:penzance', 'Ben:kyoto'].forEach(x => { const [n, w] = x.split(':'); t.signupAs(n, w); });
  t.setNow('2027-01-06T08:00:00Z'); t.setSetting('signups close date', '2027-12-31');
  t.g('dailyCheck')();
  assert.equal(t.pairs().filter(p => p.status === 'issued').length, 0);
});

/* ---------- friend pairs sort themselves out ---------- */

function friendPair(t) {
  t.signupAs('Ana', 'penzance', { choice: 'friend', friendName: 'Ben', friendEmail: 'ben@example.com' });
  const inv = t.rows('Invites')[0];
  t.signup(Object.assign({ name: 'Ben', email: 'ben@example.com', invite: inv.token }, PLACES.kyoto));
}

test('a pair made by inviting a friend gets no check in, and is never split or closed', () => {
  const t = world('2027-01-04T09:00:00Z');
  friendPair(t);
  ['Cai:lagos', 'Dee:bogota'].forEach(s => { const [n, w] = s.split(':'); t.signupAs(n, w); });
  t.pairNow();
  t.mail.length = 0;
  t.advanceDays(7); t.g('dailyCheck')();
  assert.equal(t.mail.filter(m => /How's it going/.test(m.subject) && /ana@|ben@/.test(m.to)).length, 0, 'no check in for the friend pair');
  assert.ok(t.mail.some(m => /How's it going/.test(m.subject) && /cai@/.test(m.to)), 'the draw pair still gets one');
  t.advanceDays(4); t.g('dailyCheck')();
  const fp = t.pairs().find(p => p['first name'] === 'Ana');
  assert.equal(fp.status, 'issued', 'never closed for not answering a check in it never got');
});

test('the mailing: a friend pair is not told about a check in; other pairs are', () => {
  const t = world();
  friendPair(t);
  const cai = t.signupAs('Cai', 'lagos'), dee = t.signupAs('Dee', 'bogota');
  t.setActiveRows('People', [cai._row, dee._row]); t.ui.answer = 'YES'; t.g('pairSelected')();
  t.mail.length = 0;
  t.g('startQuestionsMailing')(); t.g('sendQuestionsBatch')();
  const toAna = t.mailTo('ana@example.com')[0].body, toCai = t.mailTo('cai@example.com')[0].body;
  assert.ok(/already paired with Ben/.test(toAna));
  assert.ok(!/check in/.test(toAna), toAna);
  assert.ok(!/\n\n\n/.test(toAna), 'no empty gap where the line was');
  assert.ok(/We check in/.test(toCai));
});

test('the mailing: a friend pair who chose a second Duet is told the check in is for the new one', () => {
  const t = world();
  t.signupAs('Ana', 'penzance', { collabs: 2, choice: 'friend', friendName: 'Ben', friendEmail: 'ben@example.com' });
  t.signup(Object.assign({ name: 'Ben', email: 'ben@example.com', invite: t.rows('Invites')[0].token }, PLACES.kyoto));
  t.mail.length = 0;
  t.g('startQuestionsMailing')(); t.g('sendQuestionsBatch')();
  const toAna = t.mailTo('ana@example.com')[0].body;
  assert.ok(/We check in on your Duet with someone new/.test(toAna), toAna);
});

test('the mailing: waiting on a friend, one Duet: told they stay unpaired unless they click, with a link that puts them in the draw', () => {
  const t = world();
  t.signupAs('Ana', 'penzance', { choice: 'friend', friendName: 'Zed', friendEmail: 'zed@example.com' });
  t.mail.length = 0;
  t.g('startQuestionsMailing')(); t.g('sendQuestionsBatch')();
  const toAna = t.mailTo('ana@example.com')[0].body;
  assert.ok(/won't pair you with anyone else/.test(toAna), toAna);
  const n = (toAna.match(/\?n=([0-9a-f]{24})/) || [])[1];
  assert.ok(n, 'has the yes link');
  assert.equal(t.post({ action: 'newpartner', n }).ok, true);
  assert.equal(t.person('Ana')['pair with'], '');
});

test('the reminder never goes to someone waiting on a friend with one Duet (they are not being surprised with a partner)', () => {
  const t = world();
  t.signupAs('Ana', 'penzance', { choice: 'friend', friendName: 'Zed', friendEmail: 'zed@example.com' });
  t.signupAs('Ben', 'kyoto');
  t.g('startQuestionsMailing')(); t.g('sendQuestionsBatch')();
  t.setSetting('questions reminder', '2026-12-30');
  t.mail.length = 0;
  t.setNow('2026-12-30T10:00:00Z'); t.g('dailyCheck')();
  assert.equal(t.mailTo('ben@example.com').length, 1);
  assert.equal(t.mailTo('ana@example.com').length, 0);
});

test('the pairing questions emails never hint that a partner might go quiet (that is only in the check in and the paired page)', () => {
  const t = world();
  friendPair(t);
  const cai = t.signupAs('Cai', 'lagos'), dee = t.signupAs('Dee', 'bogota');
  t.setActiveRows('People', [cai._row, dee._row]); t.ui.answer = 'YES'; t.g('pairSelected')();
  t.signupAs('Eve', 'hanoi', { choice: 'friend', friendName: 'Zed', friendEmail: 'zed@example.com' });
  t.signupAs('Fay', 'cardiff', { collabs: 2, choice: 'friend', friendName: 'Yan', friendEmail: 'yan@example.com' });
  t.mail.length = 0;
  t.g('startQuestionsMailing')(); t.g('sendQuestionsBatch')();
  const sent = t.mail.filter(m => /works from here/.test(m.subject));
  assert.equal(sent.length, 6);
  sent.forEach(m => assert.ok(!/quiet/.test(m.body), m.to + ': ' + m.body));
  assert.ok(/Monday 11 January\nWe check in to see how it's going\./.test(t.mailTo('cai@example.com')[0].body));
});

/* ---------- the pairing questions emails are formatted ---------- */

test('the pairing questions emails go out formatted: bold labels, links as words, and a clean plain text copy', () => {
  const t = world();
  t.signupAs('Ana', 'penzance');
  t.g('startQuestionsMailing')(); t.g('sendQuestionsBatch')();
  const m = t.mailTo('ana@example.com').find(x => /works from here/.test(x.subject)), key = t.person('Ana').key;
  assert.ok(m.htmlBody, 'sent as formatted email');
  assert.ok(/<b>Now<\/b>/.test(m.htmlBody), m.htmlBody);
  assert.ok(/<b>Sunday 3 January<\/b>/.test(m.htmlBody));
  assert.ok(m.htmlBody.indexOf('<a href="https://soundmaps.dyski.co/questions.html?k=' + key + '">Answer the questions</a>') >= 0, m.htmlBody);
  assert.ok(m.htmlBody.indexOf('<a href="https://soundmaps.dyski.co/leave.html?k=' + key + '">') >= 0);
  assert.ok(!/\*\*|\]\(/.test(m.htmlBody), 'no markup left showing');
  assert.ok(!/\*\*|\]\(/.test(m.body), 'plain copy has no markup');
  assert.ok(m.body.indexOf('Answer the questions (https://soundmaps.dyski.co/questions.html?k=' + key + ')') >= 0, m.body);
  assert.ok(m.body.indexOf('soundmaps.dyski.co: ') < 0 && m.body.indexOf('(https://soundmaps.dyski.co/)') < 0, 'a link whose words are its address is written once');
});

test('the formatted versions for paired and invited people fill every line, with links as words', () => {
  const t = world();
  friendPair(t);
  const cai = t.signupAs('Cai', 'lagos'), dee = t.signupAs('Dee', 'bogota');
  t.setActiveRows('People', [cai._row, dee._row]); t.ui.answer = 'YES'; t.g('pairSelected')();
  t.signupAs('Eve', 'hanoi', { choice: 'friend', friendName: 'Zed', friendEmail: 'zed@example.com' });
  t.mail.length = 0;
  t.g('startQuestionsMailing')(); t.g('sendQuestionsBatch')();
  t.mail.filter(m => /works from here/.test(m.subject)).forEach(m => {
    assert.ok(m.htmlBody, m.to);
    assert.ok(!/\{[a-z ]+\}|\*\*|\]\(/.test(m.htmlBody + m.body), m.to + ': ' + m.body);
  });
  assert.ok(/<b>Monday 11 January<\/b>/.test(t.mailTo('cai@example.com')[0].htmlBody));
  assert.ok(/<a href="https:\/\/soundmaps\.dyski\.co\/\?n=[0-9a-f]{24}">/.test(t.mailTo('eve@example.com')[0].htmlBody));
});

test('formatted emails set no text colour, so they read in dark mode', () => {
  const t = world();
  t.signupAs('Ana', 'penzance');
  t.g('startQuestionsMailing')(); t.g('sendQuestionsBatch')();
  const m = t.mailTo('ana@example.com').find(x => /works from here/.test(x.subject));
  assert.ok(!/color\s*:/.test(m.htmlBody), m.htmlBody.slice(0, 200));
});

test('after the mailing, the sign up email offers the questions in words that fit whether or not they have answered', () => {
  const t = world();
  t.g('startQuestionsMailing')();
  t.signupAs('Ana', 'penzance');
  const m = t.mailTo('ana@example.com')[0], key = t.person('Ana').key;
  assert.ok(!/skipped/.test(m.body), m.body);
  assert.ok(m.body.indexOf("If you haven't answered the four quick questions yet, they help us find you a partner. You can answer them or change your answers here (https://soundmaps.dyski.co/questions.html?k=" + key + ').') >= 0, m.body);
  assert.ok(m.htmlBody, 'the sign up email is formatted');
  assert.ok(!/<b>/.test(m.htmlBody), 'no bold anywhere in the sign up email: ' + m.htmlBody);
  assert.ok(m.htmlBody.indexOf('<a href="https://soundmaps.dyski.co/archive.html">graphic scores archive</a>') >= 0, m.htmlBody);
  assert.ok(!/notes\.html/.test(m.htmlBody + m.body), 'no notes link yet');
  assert.ok(m.htmlBody.indexOf('<a href="https://soundmaps.dyski.co/questions.html?k=' + key + '">answer them or change your answers here</a>') >= 0);
  assert.ok(m.htmlBody.indexOf('<a href="https://soundmaps.dyski.co/leave.html?k=' + key + '">leave at any time</a>') >= 0);
  assert.ok(!/\*\*|\]\(|\{[a-z ]+\}/.test(m.htmlBody + m.body));
});

test('before the mailing, the formatted sign up email has no questions line and nothing left unfilled', () => {
  const t = world();
  t.signupAs('Ana', 'penzance');
  const m = t.mailTo('ana@example.com')[0];
  assert.ok(m.htmlBody && !/Four quick questions/.test(m.htmlBody));
  assert.ok(!/\*\*|\]\(|\{[a-z ]+\}|\n\n\n/.test(m.htmlBody + m.body), m.body);
});

/* ---------- a rush of people answering at once ---------- */

test('answers still save when the sheet is busy with other people (they never queue behind the lock)', () => {
  const t = world();
  t.signupAs('Ana', 'penzance');
  t.g('startQuestionsMailing')();
  t.lockBusy = true;
  const r = t.post({ action: 'answers', k: t.person('Ana').key, experience: 'I make it regularly, alongside other work', partner: 'Surprise me' });
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(t.person('Ana')['partner type'], 'Surprise me');
});

test('when the sheet is too busy, every other request gets a clear reply instead of an error page', () => {
  const t = world();
  t.lockBusy = true;
  const r = t.post(Object.assign({ action: 'signup', consent: true, adult: true, collabs: 1, name: 'Bo', email: 'bo@example.com' }, PLACES.kyoto));
  assert.ok(r.error && /busy/i.test(r.error), JSON.stringify(r));
});
