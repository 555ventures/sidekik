'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const plugin = path.join(__dirname, '..', 'plugin');
const version = JSON.parse(fs.readFileSync(path.join(plugin, '.claude-plugin', 'plugin.json'), 'utf8')).version;
const GO = path.join(plugin, 'commands', 'go.md');
const BRIEFS = '- 01 booking-flow: Clients book in under a minute.\n- 02 reminders: Clients get a reminder the day before.\n';
const NO_ONE_BUILT = 'There is no built brief waiting to go live.';
const SEMI = 'A check command cannot contain ";". Join the steps with && so that a failing step fails the whole check.';

// A project with two briefs; `state` is the state file (null for none), `files` the other files under sidekik/.
// A check or quick command that is `ran:NAME` appends NAME to ran.log in the project, so a test can see what ran.
function project(state = {}, files = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'sidekik-state-'));
  const all = { 'briefs.md': BRIEFS, ...files };
  if (state) all['state.json'] = JSON.stringify(state, null, 2) + '\n';
  for (const [rel, text] of Object.entries(all)) {
    fs.mkdirSync(path.dirname(path.join(root, 'sidekik', rel)), { recursive: true });
    fs.writeFileSync(path.join(root, 'sidekik', rel), text);
  }
  const stateFile = path.join(root, 'sidekik', 'state.json');
  const run = (...args) => {
    const r = spawnSync(process.execPath, [path.join(plugin, 'scripts', 'state.js'), '--root', root, ...args], { encoding: 'utf8' });
    return { code: r.status, out: r.stdout };
  };
  const bytes = () => (fs.existsSync(stateFile) ? fs.readFileSync(stateFile, 'utf8') : null);
  const read = () => JSON.parse(bytes());
  const ran = () => (fs.existsSync(path.join(root, 'ran.log')) ? fs.readFileSync(path.join(root, 'ran.log'), 'utf8') : '');
  // A refusal exits 1, says why, and leaves the state file byte for byte as it was.
  const refused = (args, message) => {
    const before = bytes();
    const r = run(...args);
    assert.equal(r.code, 1, r.out);
    assert.equal(r.out, `${message}\n`);
    assert.equal(bytes(), before);
  };
  return { root, run, read, bytes, ran, refused };
}
const ran = (name) => `echo ${name} >> ran.log`;

test('init writes the fresh shape in order, and with --existing sets the check', () => {
  const p = project(null);
  assert.deepEqual(p.run('init'), { code: 0, out: 'Sidekik is set up in this project.\n' });
  assert.equal(p.bytes(), '{\n  "v": 1,\n  "check": null,\n  "quick": null,\n  "marks": {},\n  "history": []\n}\n');
  const q = project(null);
  q.run('init', '--existing', 'pnpm check');
  assert.equal(q.read().check, 'pnpm check');
  assert.deepEqual(Object.keys(q.read()), ['v', 'check', 'quick', 'marks', 'history']);
});

test('init on a set-up project changes nothing, and init --existing refuses a semicolon', () => {
  const p = project({ check: 'a' });
  const before = p.bytes();
  assert.deepEqual(p.run('init'), { code: 0, out: 'This project already has sidekik set up, so nothing was changed.\n' });
  assert.equal(p.bytes(), before);
  const q = project(null);
  assert.deepEqual(q.run('init', '--existing', 'a; b'), { code: 1, out: `${SEMI}\n` });
  assert.equal(q.bytes(), null);
});

test('every command but init needs the setup first', () => {
  const p = project(null);
  for (const args of [['next'], ['mark', '01', 'approved'], ['set-check', 'true']]) {
    assert.deepEqual(p.run(...args), { code: 1, out: 'This project has no sidekik setup yet; run init first.\n' }, args.join(' '));
  }
});

test('set-check and set-quick set only their own key, and refuse a semicolon', () => {
  const p = project({ v: 1, check: null, quick: null, marks: {}, history: [] });
  assert.deepEqual(p.run('set-check', 'pnpm check'), { code: 0, out: 'The check command is now "pnpm check".\n' });
  assert.deepEqual(p.run('set-quick', 'pnpm test:changed'), { code: 0, out: 'The quick command is now "pnpm test:changed".\n' });
  assert.deepEqual(p.read(), { v: 1, check: 'pnpm check', quick: 'pnpm test:changed', marks: {}, history: [] });
  p.refused(['set-check', 'a; b'], SEMI);
  p.refused(['set-quick', 'a; b'], SEMI);
});

test('mark approved writes the mark and one history entry', () => {
  const p = project({ v: 1, check: null, quick: null, marks: {}, history: [] });
  assert.deepEqual(p.run('mark', '02', 'approved'), { code: 0, out: 'Brief 02 is now marked approved.\n' });
  const { marks, history } = p.read();
  assert.deepEqual(marks, { '02': 'approved' });
  assert.equal(history.length, 1);
  assert.deepEqual({ ...history[0], at: null }, { brief: '02', mark: 'approved', at: null });
  assert.ok(!Number.isNaN(Date.parse(history[0].at)));
});

test('a mark for a brief with no line, or out of order, is refused and writes nothing', () => {
  const p = project({ v: 1, check: 'true', quick: null, marks: { '01': 'approved', '02': 'live' }, history: [] });
  p.refused(['mark', '09', 'approved'], 'There is no brief 09 in the briefs file.');
  p.refused(['mark', '01', 'approved'], 'Brief 01 can only be marked built next, not approved.');
  p.refused(['mark', '02', 'built'], 'Brief 02 is already live.');
  const fresh = project({ v: 1, check: 'true', quick: null, marks: {}, history: [] });
  fresh.refused(['mark', '01', 'built'], 'Brief 01 can only be marked approved next, not built.');
});

test('mark built runs the quick command, and the check when there is no quick command', () => {
  const marks = { '01': 'approved', '02': 'approved' };
  const both = project({ v: 1, check: ran('full'), quick: ran('quick'), marks, history: [] });
  assert.deepEqual(both.run('mark', '01', 'built'), { code: 0, out: 'Brief 01 is now marked built.\n' });
  assert.equal(both.ran(), 'quick\n');
  assert.equal(both.read().marks['01'], 'built');
  const only = project({ v: 1, check: ran('full'), quick: null, marks, history: [] });
  only.run('mark', '02', 'built');
  assert.equal(only.ran(), 'full\n');
});

test('mark built refuses when neither command is set, and shows the tail of a failing one', () => {
  const marks = { '01': 'approved' };
  project({ v: 1, check: null, quick: null, marks, history: [] }).refused(['mark', '01', 'built'], 'No check command is set yet.');
  const cmd = 'seq 1 40 && exit 1';
  const p = project({ v: 1, check: 'true', quick: cmd, marks, history: [] });
  const before = p.bytes();
  const r = p.run('mark', '01', 'built');
  assert.equal(r.code, 1);
  assert.equal(r.out, `The check command "${cmd}" did not pass.\n${Array.from({ length: 30 }, (_, i) => i + 11).join('\n')}\n`);
  assert.equal(p.bytes(), before);
});

test('mark live runs the full check once for all built briefs, never the quick one, and names them', () => {
  const p = project({ v: 1, check: ran('full'), quick: ran('quick'), marks: { '01': 'built', '02': 'built' }, history: [] });
  assert.deepEqual(p.run('mark', 'live'), { code: 0, out: 'Now live: 01, 02.\n' });
  assert.equal(p.ran(), 'full\n');
  const { marks, history } = p.read();
  assert.deepEqual(marks, { '01': 'live', '02': 'live' });
  assert.deepEqual(history.map((h) => [h.brief, h.mark]), [['01', 'live'], ['02', 'live']]);
});

test('mark live NN and mark NN live take one brief, and leave the others built', () => {
  const state = () => ({ v: 1, check: 'true', quick: null, marks: { '01': 'built', '02': 'built' }, history: [] });
  const a = project(state());
  assert.equal(a.run('mark', 'live', '02').out, 'Now live: 02.\n');
  assert.deepEqual(a.read().marks, { '01': 'built', '02': 'live' });
  const b = project(state());
  assert.equal(b.run('mark', '01', 'live').out, 'Now live: 01.\n');
  assert.deepEqual(b.read().marks, { '01': 'live', '02': 'built' });
});

test('mark live refuses what is not built, already live, unknown or empty', () => {
  const p = project({ v: 1, check: 'true', quick: null, marks: { '01': 'approved', '02': 'live' }, history: [] });
  p.refused(['mark', 'live', '01'], 'Brief 01 is not built, so it cannot go live.');
  p.refused(['mark', 'live', '02'], 'Brief 02 is already live.');
  p.refused(['mark', 'live', '07'], 'There is no brief 07 in the briefs file.');
  p.refused(['mark', 'live'], NO_ONE_BUILT);
});

test('mark live refuses on an open review line, but not on a missing review, an owner question or a line that was left', () => {
  const state = { v: 1, check: 'true', quick: null, marks: { '01': 'built' }, history: [] };
  for (const kind of ['bug', 'cut', 'rule']) {
    project(state, { 'reviews/01.md': `- [fixed] Rounding.\n- [${kind}] Total is off.\n` })
      .refused(['mark', 'live'], 'The review of brief 01 still has lines that are not fixed.');
  }
  assert.equal(project(state, { 'reviews/01.md': '- [left] Two month rules.\n' }).run('mark', 'live').code, 0);
  assert.equal(project(state, { 'reviews/01.md': '- [owner] Copy tone.\n' }).run('mark', 'live').code, 0);
  assert.equal(project(state).run('mark', 'live').code, 0);
});

test('mark live refuses when the full check fails or is not set, and marks nothing', () => {
  const marks = { '01': 'built' };
  project({ v: 1, check: null, quick: 'true', marks, history: [] }).refused(['mark', 'live'], 'No check command is set yet.');
  project({ v: 1, check: 'echo broken && exit 1', quick: 'true', marks, history: [] })
    .refused(['mark', 'live'], 'The check command "echo broken && exit 1" did not pass.\nbroken');
});

test('mark live does not write the old shipped key', () => {
  const p = project({ check: 'true', briefs: { '01': 'done' }, shipped: [], history: [] });
  p.run('mark', 'live');
  assert.deepEqual(p.read().shipped, []);
  assert.deepEqual(p.read().marks, { '01': 'live' });
});

test('mark restarted sets v once and says so the second time', () => {
  const p = project({ check: 'true', history: [] });
  assert.deepEqual(p.run('mark', 'restarted'), { code: 0, out: `This project is restarted on sidekik ${version}.\n` });
  const { v, history } = p.read();
  assert.equal(v, 1);
  assert.deepEqual(history.map((h) => [h.brief, h.mark]), [[null, 'restarted']]);
  const before = p.bytes();
  assert.deepEqual(p.run('mark', 'restarted'), { code: 0, out: 'This project is already restarted.\n' });
  assert.equal(p.bytes(), before);
});

test('a mark of the old versions is sent back to the guide, in place of the number or after it', () => {
  const p = project({ v: 1, check: 'true', quick: null, marks: {}, history: [] });
  for (const old of ['prototyped', 'confirmed', 'noted', 'reviewed', 'done']) {
    p.refused(['mark', '01', old], `"${old}" is not a mark in sidekik ${version}. The marks are approved, built and live. Read ${GO} again before you continue.`);
  }
  for (const old of ['briefed', 'stack', 'tidying', 'tidied', 'shipped']) {
    p.refused(['mark', old], `"${old}" is not a mark in sidekik ${version}. The marks are approved, built and live. Read ${GO} again before you continue.`);
  }
});

test('an unknown mark and an unknown command are refused with what is allowed', () => {
  const p = project({ v: 1, check: 'true', quick: null, marks: {}, history: [] });
  p.refused(['mark', '01', 'shiny'], '"shiny" is not a mark; the marks are approved, built and live.');
  p.refused(['mark', 'shiny'], '"shiny" is not a mark; the marks are approved, built and live.');
  const usage = 'Use one of: init [--existing "<cmd>"], next, mark <NN> approved|built, mark live [NN ...], mark restarted, set-check "<cmd>", or set-quick "<cmd>".';
  p.refused(['reopen', 'stack'], usage);
  p.refused(['mark', '01'], usage);
});

test('next prints the guide, the approved briefs with their notes, and the checks', () => {
  const briefs = [['05', 'tip-jar'], ['06', 'share-link'], ['07', 'new-book'], ['08', 'rename-book'], ['09', 'a'], ['10', 'b'], ['27', 'c']]
    .map(([nn, slug]) => `- ${nn} ${slug}: ${slug === 'new-book' ? 'Owners open a new book.' : slug === 'rename-book' ? 'Owners rename a book.' : 'X.'}\n`).join('');
  const p = project({ v: 1, check: 'pnpm check', quick: 'pnpm test:changed',
    marks: { '05': 'built', '06': 'built', '07': 'approved', '08': 'approved', '27': 'live' }, history: [] },
  { 'briefs.md': briefs, 'build-notes/07-new-book.md': 'Note.\n' });
  const before = p.bytes();
  assert.deepEqual(p.run('next'), { code: 0, out: `sidekik ${version}. Guide: ${GO}
Approved, to build:
  07 new-book: Owners open a new book. (note: sidekik/build-notes/07-new-book.md)
  08 rename-book: Owners rename a book.
Built, not live: 05 tip-jar, 06 share-link
Not started: 09, 10
Live: 1
Quick check: pnpm test:changed
Full check: pnpm check
` });
  assert.equal(p.bytes(), before);
});

test('next counts the known-and-left lines and names the review files that hold them', () => {
  const p = project({ v: 1, check: 'pnpm check', quick: null, marks: { '01': 'built' }, history: [] }, {
    'reviews/01.md': '- [fixed] A.\n- [left] The export is slow over 5,000 rows.\n  - [left] indented, so not a line of the list\n',
    'reviews/02-server.md': '- [left] B.\n- [left] C.\n',
    'reviews/03.md': '- [owner] Nothing left here.\n',
    'reviews/notes.txt': '- [left] not a review file\n',
  });
  assert.equal(p.run('next').out, `sidekik ${version}. Guide: ${GO}
Approved, to build: none
Built, not live: 01 booking-flow
Not started: 02
Live: 0
Known and left: 3 lines marked "- [left]" in sidekik/reviews (01.md, 02-server.md)
Quick check: not set, so the full check runs at built
Full check: pnpm check
`);
});

test('next with nothing in any list, no checks and no v says so and asks for the restart', () => {
  const p = project({ marks: {}, history: [] }, { 'briefs.md': '# Empty\n' });
  assert.equal(p.run('next').out, `sidekik ${version}. Guide: ${GO}
Restart due: read ${path.join(plugin, 'refs', 'restart.md')} and do it before other work.
Approved, to build: none
Built, not live: none
Not started: none
Live: 0
Quick check: not set, so the full check runs at built
Full check: not set
`);
});
