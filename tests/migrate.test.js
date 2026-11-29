'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { view } = require('../plugin/scripts/state');

// A fixture copied to a temp folder, so a test may write there.
function copy(name) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), `sidekik-${name}-`));
  fs.cpSync(path.join(__dirname, 'fixtures', name), root, { recursive: true });
  return root;
}

const read = (root) => JSON.parse(fs.readFileSync(path.join(root, 'sidekik', 'state.json'), 'utf8'));
const counts = (briefs) => briefs.reduce((c, b) => ({ ...c, [b.mark]: (c[b.mark] ?? 0) + 1 }), {});
const markOf = (briefs, nn) => briefs.find((b) => b.nn === nn)?.mark;

test('open-tidy: 27 shipped briefs read as live, the briefs with no mark as none', () => {
  const root = copy('open-tidy');
  const briefs = view(root, read(root));
  assert.equal(briefs.length, 33);
  assert.deepEqual(counts(briefs), { live: 27, null: 6 });
  assert.equal(markOf(briefs, '01'), 'live');
  assert.equal(markOf(briefs, '13'), null);
});

test('noted-with-notes: ten done briefs not shipped read as built, eight noted ones as approved', () => {
  const root = copy('noted-with-notes');
  const briefs = view(root, read(root));
  assert.deepEqual(counts(briefs), { built: 10, approved: 8 });
  assert.equal(markOf(briefs, '09'), 'built');
  assert.equal(markOf(briefs, '07'), 'approved');
});

test('renumbered: a mark for an id with no brief line never appears', () => {
  const root = copy('renumbered');
  const stored = read(root);
  assert.ok(stored.briefs['01'], 'the fixture holds a mark for a brief the file no longer lists');
  const briefs = view(root, stored);
  assert.equal(briefs.length, 11);
  assert.equal(briefs.find((b) => b.nn === '01'), undefined);
  assert.deepEqual(counts(briefs), { approved: 4, built: 1, null: 6 });
  assert.equal(markOf(briefs, '21'), 'built');
  assert.equal(markOf(briefs, '23'), null);
});

test('stale-prototyped: prototyped marks give no mark at all', () => {
  const root = copy('stale-prototyped');
  const stored = read(root);
  assert.equal(stored.check, null);
  assert.ok(Object.values(stored.briefs).every((m) => m === 'prototyped'));
  const briefs = view(root, stored);
  assert.equal(briefs.length, 22);
  assert.deepEqual(counts(briefs), { null: 22 });
});

test('a state with none of the keys reads as no marks, and the marks key wins over an old mark', () => {
  const root = copy('stale-prototyped');
  assert.deepEqual(counts(view(root, {})), { null: 22 });
  assert.equal(markOf(view(root, { marks: { 30: 'live' }, briefs: { 30: 'noted' } }), '30'), 'live');
});
