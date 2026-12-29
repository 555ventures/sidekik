'use strict';
// The commands that read a project's marks and move it from approved to built to live.
// Marks live in the `marks` key; every older key is only read, so a rollback finds the project as it was.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { dir, readState, writeState, read, rootFrom, NO_SETUP } = require('./lib/store');

const plugin = path.join(__dirname, '..');
const version = JSON.parse(fs.readFileSync(path.join(plugin, '.claude-plugin', 'plugin.json'), 'utf8')).version;

const MARKS = ['approved', 'built', 'live'];
// Marks and project steps of the six-mark versions, named so that a leftover habit gets a clear answer.
const OLD_NAMES = ['prototyped', 'confirmed', 'noted', 'reviewed', 'done', 'briefed', 'stack', 'tidying', 'tidied', 'shipped'];

const has = (text, re) => text !== null && re.test(text);
const now = () => new Date().toISOString();

function readBriefs(root) {
  return (read(root, 'briefs.md') ?? '').split('\n')
    .map((line) => /^- (\d\d) ([a-z0-9-]+): (.+)$/.exec(line))
    .filter(Boolean)
    .map(([, nn, slug, sentence]) => ({ nn, slug, sentence }))
    .sort((a, b) => a.nn.localeCompare(b.nn));
}

// What the old keys say, in the new marks; a brief that was only prototyped has none.
const OLD_AS_NEW = { confirmed: 'approved', noted: 'approved', built: 'built', reviewed: 'built', done: 'built' };

// One entry per brief line, with its mark from the `marks` key or else read from the old keys.
function view(root, stored) {
  const { marks = {}, briefs = {}, shipped = [] } = stored ?? {};
  return readBriefs(root).map((b) => {
    const old = briefs[b.nn] === 'done' && shipped.includes(b.nn) ? 'live' : OLD_AS_NEW[briefs[b.nn]];
    return { ...b, mark: marks[b.nn] ?? old ?? null };
  });
}

const SEMICOLON = 'A check command cannot contain ";". Join the steps with && so that a failing step fails the whole check.';

function checkProblem(root, command) {
  if (!command) return 'No check command is set yet.';
  const run = spawnSync(command, { shell: true, cwd: root, encoding: 'utf8' });
  if (run.status === 0) return null;
  // Only the tail reaches the session; the full output is the check's own job to keep.
  const tail = `${run.stdout ?? ''}${run.stderr ?? ''}`.trimEnd().split('\n').slice(-30).join('\n');
  return `The check command "${command}" did not pass.${tail ? `\n${tail}` : ''}`;
}

const USAGE = 'Use one of: init [--existing "<cmd>"], next, mark <NN> approved|built, mark live [NN ...], mark restarted, set-check "<cmd>", or set-quick "<cmd>".';
const noBrief = (nn) => `There is no brief ${nn} in the briefs file.`;

// Writes only the keys given, so every other key keeps its value and its place; `entries` join the history.
function save(root, stored, keys, entries = []) {
  writeState(root, { ...stored, ...keys, ...(entries.length && { history: [...(stored.history ?? []), ...entries] }) });
}

function markOne(root, stored, nn, mark) {
  const brief = view(root, stored).find((b) => b.nn === nn);
  if (!brief) return noBrief(nn);
  if (brief.mark === 'live') return `Brief ${nn} is already live.`;
  const expected = MARKS[MARKS.indexOf(brief.mark) + 1];
  if (mark !== expected) return `Brief ${nn} can only be marked ${expected} next, not ${mark}.`;
  // The quick check stands in for the full one at built; the full one runs once, at live.
  const problem = mark === 'built' && checkProblem(root, stored.quick || stored.check);
  if (problem) return problem;
  save(root, stored, { marks: { ...stored.marks, [nn]: mark } }, [{ brief: nn, mark, at: now() }]);
  console.log(`Brief ${nn} is now marked ${mark}.`);
  return null;
}

function markLive(root, stored, named) {
  const briefs = view(root, stored);
  const nns = named.length ? named : briefs.filter((b) => b.mark === 'built').map((b) => b.nn);
  if (!nns.length) return 'There is no built brief waiting to go live.';
  for (const nn of nns) {
    const brief = briefs.find((b) => b.nn === nn);
    if (!brief) return noBrief(nn);
    if (brief.mark === 'live') return `Brief ${nn} is already live.`;
    if (brief.mark !== 'built') return `Brief ${nn} is not built, so it cannot go live.`;
    if (has(read(root, `reviews/${nn}.md`), /^- \[(bug|cut|rule)\]/m)) return `The review of brief ${nn} still has lines that are not fixed.`;
  }
  const problem = checkProblem(root, stored.check);
  if (problem) return problem;
  const at = now();
  save(root, stored, { marks: { ...stored.marks, ...Object.fromEntries(nns.map((nn) => [nn, 'live'])) } },
    nns.map((nn) => ({ brief: nn, mark: 'live', at })));
  console.log(`Now live: ${nns.join(', ')}.`);
  return null;
}

function markRestarted(root, stored) {
  if ('v' in stored) {
    console.log('This project is already restarted.');
    return null;
  }
  save(root, stored, { v: 1 }, [{ brief: null, mark: 'restarted', at: now() }]);
  console.log(`This project is restarted on sidekik ${version}.`);
  return null;
}

function mark(root, stored, [a, b, ...more]) {
  if (OLD_NAMES.includes(a) || OLD_NAMES.includes(b)) {
    return `"${OLD_NAMES.includes(a) ? a : b}" is not a mark in sidekik ${version}. The marks are approved, built and live. `
      + `Read ${path.join(plugin, 'commands', 'go.md')} again before you continue.`;
  }
  if (a === 'restarted') return markRestarted(root, stored);
  if (a === 'live') return markLive(root, stored, [b, ...more].filter(Boolean));
  if (!/^\d\d$/.test(a ?? '')) return `"${a}" is not a mark; the marks are approved, built and live.`;
  if (b === 'live') return markLive(root, stored, [a]);
  if (b === undefined) return USAGE;
  if (!MARKS.includes(b)) return `"${b}" is not a mark; the marks are approved, built and live.`;
  return markOne(root, stored, a, b);
}

// The review files that hold a `- [left]` line, each with its count, so the handoff need not carry the list.
function leftLines(root) {
  const reviews = path.join(dir(root), 'reviews');
  if (!fs.existsSync(reviews)) return [];
  return fs.readdirSync(reviews).filter((f) => f.endsWith('.md')).sort()
    .map((f) => [f, fs.readFileSync(path.join(reviews, f), 'utf8').match(/^- \[left\]/gm)?.length ?? 0])
    .filter(([, n]) => n);
}

function printNext(root, stored) {
  const left = leftLines(root);
  const briefs = view(root, stored);
  const list = (m) => briefs.filter((b) => b.mark === m);
  const none = (items) => items.join(', ') || 'none';
  const approved = list('approved').map((b) => {
    const note = `sidekik/build-notes/${b.nn}-${b.slug}.md`;
    return `  ${b.nn} ${b.slug}: ${b.sentence}${read(root, `build-notes/${b.nn}-${b.slug}.md`) === null ? '' : ` (note: ${note})`}`;
  });
  console.log([
    `sidekik ${version}. Guide: ${path.join(plugin, 'commands', 'go.md')}`,
    ...('v' in stored ? [] : [`Restart due: read ${path.join(plugin, 'refs', 'restart.md')} and do it before other work.`]),
    ...(approved.length ? ['Approved, to build:', ...approved] : ['Approved, to build: none']),
    `Built, not live: ${none(list('built').map((b) => `${b.nn} ${b.slug}`))}`,
    `Not started: ${none(list(null).map((b) => b.nn))}`,
    `Live: ${list('live').length}`,
    ...(left.length ? [`Known and left: ${left.reduce((sum, [, n]) => sum + n, 0)} lines marked "- [left]" in sidekik/reviews (${left.map(([f]) => f).join(', ')})`] : []),
    `Quick check: ${stored.quick || 'not set, so the full check runs at built'}`,
    `Full check: ${stored.check || 'not set'}`,
  ].join('\n'));
}

function main(root, [cmd, a, b, ...more]) {
  if (cmd === 'init') {
    const existing = a === '--existing' ? b ?? null : null;
    if (existing?.includes(';')) return SEMICOLON;
    if (readState(root)) console.log('This project already has sidekik set up, so nothing was changed.');
    else {
      writeState(root, { v: 1, check: existing, quick: null, marks: {}, history: [] });
      console.log('Sidekik is set up in this project.');
    }
    return null;
  }
  const stored = readState(root);
  if (!stored) return NO_SETUP;
  if (cmd === 'next') printNext(root, stored);
  else if ((cmd === 'set-check' || cmd === 'set-quick') && a) {
    if (a.includes(';')) return SEMICOLON;
    const key = cmd === 'set-check' ? 'check' : 'quick';
    save(root, stored, { [key]: a });
    console.log(`The ${key} command is now "${a}".`);
  } else if (cmd === 'mark' && a) return mark(root, stored, [a, b, ...more]);
  else {
    return USAGE;
  }
  return null;
}

if (require.main === module) {
  const { root, args } = rootFrom(process.argv);
  const problem = main(root, args);
  if (problem) {
    console.log(problem);
    process.exit(1);
  }
}

module.exports = { MARKS, view };
