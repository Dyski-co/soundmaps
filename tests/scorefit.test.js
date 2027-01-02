/* Every outreach place's title and names fit inside the score's side panel. node --test tests/ */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'score.js'), 'utf8');
const T = new Function('d3', src + ';return {textW, fitRuns, lineW};')({});
const TW = 258;   // side panel 290 wide, 16 in from each edge
const title = (a, b) => {
  let f = T.fitRuns([[a, 'A'], ['to', 'T'], [b, 'B']], TW, [20, 17], 1);
  if (f.squeeze) f = T.fitRuns([[a, 'A'], ['to', 'T'], [b, 'B', true]], TW, [18, 17, 16, 15, 14], 2);
  if (f.squeeze) f = T.fitRuns([[a, 'A'], ['to', 'T'], [b, 'B', true]], TW, [18, 17, 16, 15, 14, 13, 12], 3);
  return f;
};
const fits = f => !f.squeeze && f.lines.every(l => T.lineW(l, f.size) <= TW);

test('measured widths match the font (Kingston title drew 274 wide at 17 before)', () => {
  const w = T.textW('Kingston upon Thames to Cornwall', 17);
  assert.ok(w > 270 && w < 290, String(w));
});

test('the titles that broke now fit', () => {
  for (const p of ['Cambridge, Massachusetts', 'Annandale-on-Hudson, New York', 'Kingston upon Thames']) assert.ok(fits(title(p, 'Cornwall')), p);
  assert.equal(title('Volos', 'Cornwall').size, 20);
});

test('every outreach place fits: title and names', () => {
  const all = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'institutions.json'), 'utf8'));
  const bad = [];
  for (const it of all) {
    if (!fits(title(it.city, 'Cornwall'))) bad.push('title: ' + it.city);
    const n = String(it.name).replace(/\s*\([^)]*\)/g, '').trim(), who = [[n, 'A'], ['and', 'T'], ['Dyski', 'B']];
    let f = T.fitRuns(who, TW, [10, 9.5, 9, 8.5, 8], 1); if (f.squeeze) f = T.fitRuns(who, TW, [9, 8.5, 8, 7.5], 2);
    if (!fits(f)) bad.push('names: ' + n);
  }
  assert.deepEqual(bad, []);
});
