'use strict';
// The owner's progress screen, derived from the same view() that state.js next prints from.
const path = require('path');
const { readState, read, rootFrom } = require('./lib/store');
const { MARKS, view } = require('./state');

// Each mark's icon and what the row says; a brief with no mark is not started.
const ROW = { live: ['✅', 'live'], built: ['🔨', 'built, yours to try'], approved: ['🛠️', 'approved, to build'], none: ['⬜', 'not started'] };
// Only these collapse into a run; an approved brief is being worked on and keeps its own row.
const RUNS = ['live', 'built', 'none'];

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const sign = (briefs) => briefs.map((b) => b.nn).join(', ');

// The median of whole minutes, as "38 min" or "5 h 34 min".
function medianSpan(minutes) {
  const sorted = [...minutes].sort((x, y) => x - y);
  const median = Math.floor((sorted[(sorted.length - 1) >> 1] + sorted[sorted.length >> 1]) / 2);
  return median < 60 ? `${median} min` : `${Math.floor(median / 60)} h ${median % 60} min`;
}

// The line on how long a brief takes from the owner's yes to built, split at the restart when there was one.
function timing(briefs, history) {
  const entries = history.filter((h) => !h.refused);
  const restart = entries.find((h) => h.mark === 'restarted')?.at;
  const times = briefs.flatMap((b) => {
    const yes = entries.find((h) => h.brief === b.nn && ['approved', 'confirmed'].includes(h.mark));
    const built = yes && entries.find((h) => h.brief === b.nn && h.mark === 'built' && h.at >= yes.at);
    // A yes given before the restart and built after it waited through the change, so it measures neither side.
    if (!built || (restart && yes.at < restart && built.at >= restart)) return [];
    return [{ minutes: Math.floor((new Date(built.at) - new Date(yes.at)) / 60000), before: restart && built.at < restart }];
  });
  if (!times.length) return null;
  const part = (list, when = '') => `${medianSpan(list.map((t) => t.minutes))}${when} (${plural(list.length, 'brief')})`;
  if (!restart) return `⏱️ Yes to built   ${part(times)}`;
  const before = times.filter((t) => t.before);
  const since = times.filter((t) => !t.before);
  const parts = [...(before.length ? [part(before, ' before the restart')] : []), since.length ? part(since, ' since') : 'none approved and built since'];
  return `⏱️ Yes to built   ${parts.join(' · ')}`;
}

function screen(root) {
  const stored = readState(root) ?? {};
  const briefs = view(root, stored);
  const name = (b) => `${b.nn} ${b.slug}`;
  const open = briefs.filter((b) => b.mark !== 'live');
  const questions = open.map((b) => [b, (read(root, `reviews/${b.nn}.md`) ?? '').match(/^- \[owner\]/gm)?.length ?? 0]).filter(([, n]) => n);
  const built = briefs.filter((b) => b.mark === 'built');
  const waiting = [
    ...questions.map(([b, n]) => `${plural(n, 'review question')} on ${name(b)}`),
    ...(built.length ? [`your sign-off to take ${sign(built)} live`] : []),
  ];
  const out = [];
  if (!waiting.length) out.push('🙋 Nothing is waiting on you.');
  else out.push('🙋 Waiting on you', ...waiting.map((line, i) => `   ${i === waiting.length - 1 ? '└─' : '├─'} ${line}`));
  if (!briefs.length) return [...out, '', '🗺️ No briefs yet.'].join('\n');

  // Consecutive briefs in the same collapsing state share one row.
  const rows = [];
  for (const b of briefs) {
    const k = b.mark ?? 'none';
    if (RUNS.includes(k) && rows[rows.length - 1]?.k === k) rows[rows.length - 1].members.push(b);
    else rows.push({ k, members: [b] });
  }
  const lines = rows.map(({ k, members }) => {
    const [icon, word] = ROW[k];
    if (members.length === 1) return [icon, name(members[0]), word];
    return [icon, `${members[0].nn}–${members[members.length - 1].nn}`, `${word} (${members.length} briefs)`];
  });
  const width = Math.max(...lines.map(([, label]) => label.length));
  const title = /^# (.+)$/m.exec(read(root, 'briefs.md') ?? '')?.[1] ?? path.basename(root);
  out.push('', `🗺️ ${title}`, ...lines.map(([icon, label, tail]) => `   ${icon} ${label.padEnd(width)}  ${tail}`));

  const reached = (mark) => `${briefs.filter((b) => MARKS.indexOf(b.mark) >= MARKS.indexOf(mark)).length} of ${briefs.length}`;
  out.push('', `📈 Progress   ${reached('approved')} approved · ${reached('built')} built · ${reached('live')} live`);
  const line = timing(briefs, stored.history ?? []);
  if (line) out.push(line);
  return out.join('\n');
}

if (require.main === module) console.log(screen(rootFrom(process.argv).root));
