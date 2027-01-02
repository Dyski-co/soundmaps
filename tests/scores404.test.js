/* The 404 page sends a full size score address on to its email copy (the same picture). node --test tests/ */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

function visit(pathname) {
  const html = fs.readFileSync(path.join(__dirname, '..', '404.html'), 'utf8');
  const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  let went = null;
  vm.runInNewContext(script, { location: { pathname, search: '', replace: u => { went = u; } } });
  return went;
}

test('a full size score address goes to its email copy', () => {
  assert.equal(visit('/scores/test-place.png'), '/scores/email/test-place.png');
});

test('an email copy address that is missing does not go round in a loop', () => {
  assert.equal(visit('/scores/email/test-place.png'), null);
});

test('any other missing page just shows the not found page', () => {
  assert.equal(visit('/no-such-page'), null);
  assert.equal(visit('/images/test.png'), null);
});
