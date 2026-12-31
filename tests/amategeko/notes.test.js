const test = require('node:test'), assert = require('node:assert/strict'), T = require('../../amategeko/data/academy.json');
test('the small notes of the drive: three languages, a few words, one for every event of the drive', () => {
  for (const [k, v] of Object.entries(T.short)) { assert.equal(v.length, 3, k); v.forEach((s) => assert.ok(s && s.length <= 54, k + ': ' + s)); }
  for (const k of Object.keys(T.train).filter((x) => x.startsWith('note.')).concat(Object.keys(T.ev))) assert.ok(T.short[k], k);
});
