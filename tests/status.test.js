'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

// A project whose sidekik/ holds `files`; `state` is written as state.json unless null.
function status(state, files = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'sidekik-status-'));
  const all = state ? { ...files, 'state.json': JSON.stringify(state) } : files;
  for (const [rel, text] of Object.entries(all)) {
    fs.mkdirSync(path.dirname(path.join(root, 'sidekik', rel)), { recursive: true });
    fs.writeFileSync(path.join(root, 'sidekik', rel), text);
  }
  const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'plugin', 'scripts', 'status.js'), '--root', root], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout);
  return { root, out: r.stdout };
}

const at = (time, brief, mark, extra) => ({ brief, mark, at: `2020-01-01T${time}:00.000Z`, ...extra });
const lines = (n, mark) => Array.from({ length: n }, (_, i) => [String(i + 1).padStart(2, '0'), mark]);
const briefsFile = (nns) => nns.map((nn) => `- ${nn} b${nn}: X.\n`).join('');

test('the screen shows what waits on the owner, the roadmap and the progress', () => {
  const { out } = status({
    v: 1, check: 'true', marks: { '01': 'live', '02': 'built', '03': 'approved', '05': 'built' },
    history: [at('10:00', '01', 'approved'), at('10:38', '01', 'built')],
  }, {
    'briefs.md': '# Split the bill\n\n- 01 even-split: Split evenly.\n- 02 drinks-separately: Drinks apart.\n'
      + '- 03 history: Past bills.\n- 04 share-link: Share a link.\n- 05 tip-jar: Add a tip.\n',
    'reviews/01.md': '- [owner] Already live.\n',
    'reviews/02.md': '- [fixed] Rounding.\n- [owner] Copy tone.\n',
  });
  assert.equal(out, `🙋 Waiting on you
   ├─ 1 review question on 02 drinks-separately
   └─ your sign-off to take 02, 05 live

🗺️ Split the bill
   ✅ 01 even-split         live
   🔨 02 drinks-separately  built, yours to try
   🛠️ 03 history            approved, to build
   ⬜ 04 share-link         not started
   🔨 05 tip-jar            built, yours to try

📈 Progress   4 of 5 approved · 3 of 5 built · 1 of 5 live
⏱️ Yes to built   38 min (1 brief)
`);
});

test('with no state file it still prints', () => {
  assert.equal(status(null).out, '🙋 Nothing is waiting on you.\n\n🗺️ No briefs yet.\n');
});

test('with nothing waiting the title falls back to the folder name, and no timing line shows without a yes and a built', () => {
  const { root, out } = status({ marks: { '01': 'approved' } }, { 'briefs.md': '- 01 a: One.\n- 02 bb: Two.\n' });
  assert.equal(out, `🙋 Nothing is waiting on you.

🗺️ ${path.basename(root)}
   🛠️ 01 a   approved, to build
   ⬜ 02 bb  not started

📈 Progress   1 of 2 approved · 0 of 2 built · 0 of 2 live
`);
});

test('runs of two or more live, built or not started briefs collapse, and approved briefs never do', () => {
  const marks = Object.fromEntries([...lines(3, 'live'), ...lines(5, 'built').slice(3), ['06', 'approved'], ['07', 'approved']]);
  const { out } = status({ marks }, { 'briefs.md': briefsFile(['01', '02', '03', '04', '05', '06', '07', '08', '09', '10']) });
  assert.ok(out.includes(`   ✅ 01–03   live (3 briefs)
   🔨 04–05   built, yours to try (2 briefs)
   🛠️ 06 b06  approved, to build
   🛠️ 07 b07  approved, to build
   ⬜ 08–10   not started (3 briefs)
`), out);
});

test('an old state file is shown through its old keys', () => {
  const { out } = status({ briefs: { '01': 'done', '02': 'done', '03': 'noted' }, shipped: ['01'] }, { 'briefs.md': briefsFile(['01', '02', '03']) });
  assert.match(out, /✅ 01 b01 {2}live\n {3}🔨 02 b02 {2}built, yours to try\n {3}🛠️ 03 b03 {2}approved, to build\n/);
  assert.match(out, /3 of 3 approved · 2 of 3 built · 1 of 3 live/);
});

test('review questions count per brief, in the tree with the sign-off last', () => {
  const { out } = status({ marks: { '01': 'approved', '02': 'approved' } }, {
    'briefs.md': briefsFile(['01', '02']),
    'reviews/01.md': '- [owner] One.\n- [owner] Two.\n',
    'reviews/02.md': '- [owner] Three.\n',
  });
  assert.ok(out.startsWith('🙋 Waiting on you\n   ├─ 2 review questions on 01 b01\n   └─ 1 review question on 02 b02\n'), out);
});

test('the timing line without a restart is one median over every brief with a yes and a built', () => {
  const { out } = status({ v: 1, marks: { '01': 'built', '02': 'built', '03': 'built' }, history: [
    at('10:00', '01', 'confirmed'), at('10:10', '01', 'built'),
    at('10:00', '02', 'approved'), at('15:34', '02', 'built', { refused: true }), at('15:34', '02', 'built'),
    at('09:00', '03', 'approved'), at('09:50', '03', 'built'),
  ] }, { 'briefs.md': briefsFile(['01', '02', '03']) });
  assert.match(out, /\n⏱️ Yes to built {3}50 min \(3 briefs\)\n$/);
});

test('the timing line splits at the restart, with none built since when nothing was built after it', () => {
  const marks = { '01': 'built', '02': 'built', '03': 'built' };
  const history = [
    at('08:00', '01', 'approved'), at('14:02', '01', 'built'), at('08:00', '02', 'approved'), at('14:02', '02', 'built'),
    at('15:00', null, 'restarted'), at('16:00', '03', 'approved'), at('16:38', '03', 'built'),
  ];
  const files = { 'briefs.md': briefsFile(['01', '02', '03']) };
  assert.match(status({ v: 1, marks, history }, files).out, /\n⏱️ Yes to built {3}6 h 2 min before the restart \(2 briefs\) · 38 min since \(1 brief\)\n$/);
  assert.match(status({ v: 1, marks, history: history.slice(0, 5) }, files).out, /\n⏱️ Yes to built {3}6 h 2 min before the restart \(2 briefs\) · none approved and built since\n$/);
  assert.match(status({ v: 1, marks: { '03': 'built' }, history: history.slice(4) }, files).out, /\n⏱️ Yes to built {3}38 min since \(1 brief\)\n$/);
});

test('a brief approved before the restart and built after it counts on neither side of the timing line', () => {
  const marks = { '01': 'built', '02': 'built', '03': 'built' };
  const history = [
    at('08:00', '01', 'approved'), at('09:00', '02', 'approved'), at('14:02', '01', 'built'),
    at('15:00', null, 'restarted'), at('16:00', '02', 'built'), at('16:00', '03', 'approved'), at('16:38', '03', 'built'),
  ];
  const files = { 'briefs.md': briefsFile(['01', '02', '03']) };
  assert.match(status({ v: 1, marks, history }, files).out, /\n⏱️ Yes to built {3}6 h 2 min before the restart \(1 brief\) · 38 min since \(1 brief\)\n$/);
  assert.match(status({ v: 1, marks, history: history.slice(0, 5) }, files).out, /\n⏱️ Yes to built {3}6 h 2 min before the restart \(1 brief\) · none approved and built since\n$/);
  assert.equal(status({ v: 1, marks, history: [history[1], history[3], history[4]] }, files).out.includes('⏱️'), false);
});
