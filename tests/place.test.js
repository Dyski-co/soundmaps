/* Place check: a pin that is nowhere near the place someone typed is put right, at sign up and once a day. node --test tests/ */
const test = require('node:test');
const assert = require('node:assert/strict');
const { make } = require('./gas');

const FLORENCE = [{ lat: 43.7696, lon: 11.2558, country: 'Italy' }, { lat: 34.7998, lon: -87.6773, country: 'United States' }];
const near = (a, b, km) => Math.abs(a - b) < km / 111;

function world() {
  const t = make({ now: '2026-12-10T10:00:00Z' });
  t.geo = () => 'Italy';
  t.geocode = q => (/florence/i.test(q) ? FLORENCE : []);
  t.person = name => t.rows('People').find(p => p.name === name);
  t.adminMail = () => t.mail.filter(m => m.to === 'dion@dyski.co');
  return t;
}
const sea = { lat: 40.983, lon: 13.123 };

test('numbers left in the place box with a town typed after them: the pin moves to the town before the confirmation email', () => {
  const t = world();
  const r = t.signup({ name: 'Cristina', email: 'cris@example.com', place: '40.983, 13.123 Florence', lat: sea.lat, lon: sea.lon });
  assert.equal(r.error, undefined, r.error);
  const p = t.person('Cristina');
  assert.equal(p.place, 'Florence');
  assert.ok(near(Number(p.lat), 43.77, 3) && near(Number(p.lon), 11.26, 3), 'moved to Florence, Italy, not Florence, Alabama: ' + p.lat + ',' + p.lon);
  assert.match(String(p.notes), /Place moved/);
  const conf = t.mailTo('cris@example.com')[0];
  assert.ok(conf, 'confirmation sent');
  assert.doesNotMatch(conf.body + (conf.htmlBody || ''), /40\.983/);
  assert.match(conf.body + (conf.htmlBody || ''), /Florence/);
  assert.equal(t.adminMail().filter(m => /place/i.test(m.subject)).length, 1, 'the admin is told what was moved');
});

test('an unnamed pin with only a town typed in (new sign up form): the pin moves to the town', () => {
  const t = world();
  t.signup({ name: 'Ana', email: 'ana@example.com', place: 'Florence', mapName: '', lat: sea.lat, lon: sea.lon });
  assert.ok(near(Number(t.person('Ana').lat), 43.77, 3));
});

test('a place name that came from the map itself is never second guessed', () => {
  const t = world();
  let asked = 0;
  t.geocode = q => { asked++; return FLORENCE; };
  t.signup({ name: 'Bo', email: 'bo@example.com', place: 'Fiesole', mapName: 'Fiesole', lat: 43.8, lon: 11.3 });
  assert.equal(asked, 0);
  assert.equal(t.person('Bo').place, 'Fiesole');
});

test('a typed name close to the pin keeps the pin, and stray numbers are tidied out of the name', () => {
  const t = world();
  t.signup({ name: 'Cy', email: 'cy@example.com', place: '43.700, 11.200 Florence', lat: 43.7, lon: 11.2 });
  const p = t.person('Cy');
  assert.equal(p.place, 'Florence');
  assert.ok(near(Number(p.lat), 43.7, 3));
  assert.doesNotMatch(String(p.notes || ''), /moved/i);
});

test('a far away typed region is never guessed at: the pin stays and the admin is told', () => {
  const t = world();
  t.geocode = () => [{ lat: 43.35, lon: 11.0, country: 'Italy', types: ['administrative_area_level_1', 'political'] }];
  t.signup({ name: 'Di', email: 'di@example.com', place: 'Tuscany', mapName: '', lat: sea.lat, lon: sea.lon });
  const p = t.person('Di');
  assert.ok(near(Number(p.lat), sea.lat, 3), 'not moved');
  assert.match(String(p.notes), /Place check/);
  assert.equal(t.adminMail().filter(m => /place/i.test(m.subject)).length, 1);
});

test('if the place search fails, the sign up still goes through untouched', () => {
  const t = world();
  t.geocode = () => { throw new Error('quota'); };
  const r = t.signup({ name: 'Ed', email: 'ed@example.com', place: '40.983, 13.123 Florence', lat: sea.lat, lon: sea.lon });
  assert.equal(r.error, undefined, r.error);
  assert.ok(t.person('Ed'));
  assert.equal(t.mailTo('ed@example.com').length, 1);
});

test('the daily place check fixes people already signed up, once, and leaves anyone already paired for the admin', () => {
  const t = world();
  t.geocode = () => [];                                  /* the search was down when they signed up */
  t.signup({ name: 'Fi', email: 'fi@example.com', place: '40.983, 13.123 Florence', lat: sea.lat, lon: sea.lon });
  t.signup({ name: 'Gu', email: 'gu@example.com', place: '40.983, 13.123 Florence', lat: sea.lat, lon: sea.lon });
  const gu = t.person('Gu');
  t.g('set_')('People', gu, 'status', 'paired');
  t.g('set_')('People', gu, 'pair id', 'x1');
  t.clearMail();
  t.geocode = q => (/florence/i.test(q) ? FLORENCE : []);
  t.g('placeCheck')();
  assert.ok(near(Number(t.person('Fi').lat), 43.77, 3), 'waiting person moved');
  assert.equal(t.person('Fi').place, 'Florence');
  assert.ok(near(Number(t.person('Gu').lat), sea.lat, 3), 'a paired person keeps their score');
  assert.match(String(t.person('Gu').notes), /Place check/);
  const first = t.adminMail();
  assert.equal(first.length, 1);
  assert.match(first[0].body, /Fi/);
  assert.match(first[0].body, /Gu/);
  t.clearMail();
  t.g('placeCheck')();
  assert.equal(t.adminMail().length, 0, 'nothing is reported twice');
});

test('the morning checks switch themselves on with the first sign up, once', () => {
  const t = world();
  t.signup({ name: 'Ha', email: 'ha@example.com', place: 'Fiesole', mapName: 'Fiesole', lat: 43.8, lon: 11.3 });
  t.signup({ name: 'Io', email: 'io@example.com', place: 'Fiesole', mapName: 'Fiesole', lat: 43.8, lon: 11.3 });
  assert.equal(t.triggers.filter(h => h === 'morningChecks').length, 1);
});

test('the daily place check tries again next time if the place search was down', () => {
  const t = world();
  t.geocode = () => [];
  t.signup({ name: 'Jo', email: 'jo@example.com', place: '40.983, 13.123 Florence', lat: sea.lat, lon: sea.lon });
  t.geocode = () => { throw new Error('down'); };
  t.g('placeCheck')();
  t.geocode = q => (/florence/i.test(q) ? FLORENCE : []);
  t.g('placeCheck')();
  assert.ok(near(Number(t.person('Jo').lat), 43.77, 3));
});

test('a town name shared with somewhere far away is looked up in the pin\'s own country first, so it is not flagged', () => {
  const t = world();
  t.geo = () => 'United Kingdom';
  t.geocode = q => (/^penryn, united kingdom$/i.test(q) ? [{ lat: 50.169, lon: -5.107, country: 'United Kingdom' }]
    : /^penryn$/i.test(q) ? [{ lat: 37.6, lon: -121.0, country: 'United States' }] : []);
  t.signup({ name: 'Ky', email: 'ky@example.com', place: 'Penryn', lat: 50.17, lon: -5.11 });
  t.clearMail();
  t.g('placeCheck')();
  assert.equal(t.adminMail().length, 0);
  assert.doesNotMatch(String(t.person('Ky').notes || ''), /Place check/);
});

test('a place that came from the map is never flagged, however far away the search finds a match', () => {
  const t = world();
  t.geocode = () => [{ lat: -33.4, lon: -70.6, country: 'Chile' }];
  t.signup({ name: 'Lu', email: 'lu@example.com', place: 'Camino', lat: 43.5, lon: -7.0 });
  t.clearMail();
  t.g('placeCheck')();
  assert.equal(t.adminMail().length, 0);
});

test('locations are kept to about 1 km (0.01 degrees), not 2 km', () => {
  const t = world();
  t.signup({ name: 'Mo', email: 'mo@example.com', place: 'Fiesole', mapName: 'Fiesole', lat: 43.8068, lon: 11.2931 });
  const p = t.person('Mo');
  assert.equal(Number(p.lat), 43.81);
  assert.equal(Number(p.lon), 11.29);
});
