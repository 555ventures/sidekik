'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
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

const FIXTURES = ['open-tidy', 'noted-with-notes', 'renumbered', 'stale-prototyped'];
const script = (name, root, ...args) => {
  const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'plugin', 'scripts', name), '--root', root, ...args], { encoding: 'utf8' });
  return { code: r.status, out: r.stdout };
};
const bytes = (root) => fs.readFileSync(path.join(root, 'sidekik', 'state.json'), 'utf8');

test('next and status never write the state file of any fixture', () => {
  for (const name of FIXTURES) {
    const root = copy(name);
    const before = bytes(root);
    assert.equal(script('state.js', root, 'next').code, 0, name);
    assert.equal(script('status.js', root).code, 0, name);
    assert.equal(bytes(root), before, name);
  }
});

test('new commands add keys and history entries and change no old key', () => {
  for (const name of FIXTURES) {
    const root = copy(name);
    const old = read(root);
    // A brief with no mark in the old file, or the first approved one where every brief has a mark.
    const brief = view(root, old).find((b) => b.mark === null) ?? view(root, old).find((b) => b.mark === 'approved');
    script('state.js', root, 'set-quick', 'true');
    if (brief.mark === null) assert.equal(script('state.js', root, 'mark', brief.nn, 'approved').code, 0, name);
    assert.equal(script('state.js', root, 'mark', brief.nn, 'built').code, 0, name);
    assert.equal(script('state.js', root, 'mark', 'restarted').code, 0, name);
    const now = read(root);
    for (const key of Object.keys(old).filter((k) => !['history', 'quick', 'v'].includes(k))) assert.deepEqual(now[key], old[key], `${name}: ${key}`);
    assert.deepEqual(now.history.slice(0, old.history.length), old.history, name);
    assert.equal(now.history.length, old.history.length + (brief.mark === null ? 3 : 2), name);
    assert.deepEqual(now.marks, { [brief.nn]: 'built' }, name);
    assert.equal(markOf(view(root, now), brief.nn), 'built', name);
  }
});

test('mark live on a fixture works through the old marks and leaves shipped and briefs alone', () => {
  const root = copy('noted-with-notes');
  const old = read(root);
  assert.equal(script('state.js', root, 'mark', 'live', '09').code, 0);
  const now = read(root);
  assert.equal(now.marks['09'], 'live');
  assert.deepEqual(now.shipped, old.shipped);
  assert.deepEqual(now.briefs, old.briefs);
});

test('next lists the eight approved briefs of noted-with-notes with their notes', () => {
  const out = script('state.js', copy('noted-with-notes'), 'next').out;
  const approved = out.split('\n').filter((l) => l.startsWith('  '));
  assert.equal(approved.length, 8);
  for (const nn of ['07', '08', '11', '12', '13', '14', '16', '17']) {
    assert.ok(approved.includes(`  ${nn} brief-${nn}: Placeholder brief ${nn}. (note: sidekik/build-notes/${nn}-brief-${nn}.md)`), nn);
  }
});

test('next asks for the restart until mark restarted, and not after', () => {
  for (const name of FIXTURES) {
    const root = copy(name);
    assert.match(script('state.js', root, 'next').out, /\nRestart due: read .*restart\.md and do it before other work\.\n/, name);
    script('state.js', root, 'mark', 'restarted');
    assert.doesNotMatch(script('state.js', root, 'next').out, /Restart due/, name);
  }
});
