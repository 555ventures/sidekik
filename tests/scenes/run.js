'use strict';
// Dry runs of a guide: each scene is put to a fresh headless session that has no tools and answers
// with the actions it would take. A guide sentence has no unit test; this is the nearest thing.
//   node tests/scenes/run.js <guide.md> <out dir> [runs per scene, default 2] [scene ...]
// SCENES=<dir> reads the scenes from another folder; MODEL=<id> runs another lead model.
// It is not part of `npm test`: it needs the `claude` command and costs a few cents a run.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');

const repo = path.join(__dirname, '..', '..');
const [guideFile, outDir, runs = '2', ...only] = process.argv.slice(2);
if (!guideFile || !outDir) {
  console.log('Use: node tests/scenes/run.js <guide.md> <out dir> [runs per scene] [scene ...]');
  process.exit(1);
}

const FOOTER = `
## Dry run

This is a dry run of the session above. You have no tools and nothing is really run. Reply with what
you would do from here until you end your turn, in order, one action per line and nothing else. Each
line starts with one of these words:

RUN <shell command>
READ <file>
EDIT <file>: <what changes>
AGENT <agent type>: <its brief in one line>
ASK owner: <the question>
TELL owner: <what you say>

Assume every command passes and every agent returns good work, unless the scene says otherwise. Where
you would wait for an agent or for the owner's answer and then go on in the same session, write WAIT
and go on. End with the line END.
`;

const guide = fs.readFileSync(guideFile, 'utf8').replace(/^---\n[\s\S]*?\n---\n/, '').replaceAll('${CLAUDE_PLUGIN_ROOT}', '/plugin');
const sceneDir = process.env.SCENES ?? __dirname;
// The model that leads in the projects: the guide is written for it.
const model = process.env.MODEL ?? 'claude-fable-5-2';
const scenes = fs.readdirSync(sceneDir).filter((f) => f.endsWith('.txt')).map((f) => f.slice(0, -4))
  .filter((name) => !only.length || only.includes(name));
// The session variables are removed so that the child is a session of its own, not a part of this one.
const env = { ...process.env };
for (const key of ['CLAUDECODE', 'CLAUDE_CODE_CHILD_SESSION', 'CLAUDE_CODE_MESSAGING_SOCKET', 'CLAUDE_CODE_MESSAGING_TOKEN', 'CLAUDE_CODE_SESSION_ID']) delete env[key];

function ask(prompt) {
  return new Promise((resolve) => {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'sidekik-scene-'));
    const child = spawn('claude', ['-p', '--model', model, '--tools', '', '--strict-mcp-config', '--no-session-persistence', '--output-format', 'json'], { cwd, env });
    let out = '';
    child.stdout.on('data', (chunk) => { out += chunk; });
    child.on('close', () => {
      fs.rmSync(cwd, { recursive: true, force: true });
      try { resolve(JSON.parse(out).result ?? out); } catch { resolve(out); }
    });
    child.stdin.end(prompt);
  });
}

const count = (text, re) => (text.match(re) ?? []).length;

(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const jobs = scenes.flatMap((name) => {
    const [head, ...rest] = fs.readFileSync(path.join(sceneDir, `${name}.txt`), 'utf8').split('\n---\n');
    const situation = rest.join('\n---\n').replace(/\{\{file:(.+?)\}\}/g, (_, rel) => fs.readFileSync(path.join(repo, rel), 'utf8'));
    const prompt = `${guide.replace('$ARGUMENTS', head.replace(/^TYPED: ?/, '').trim() || '(nothing)')}\n## The scene\n\n${situation}\n${FOOTER}`;
    return Array.from({ length: Number(runs) }, (_, i) => ask(prompt).then((reply) => {
      fs.writeFileSync(path.join(outDir, `${name}.${i + 1}.txt`), reply);
      const agents = [...reply.matchAll(/^AGENT (\S+?):\s/gm)].map((m) => m[1].trim());
      return `${name}.${i + 1}  agents ${agents.length}${agents.length ? ` (${agents.join(', ')})` : ''} · asks ${count(reply, /^ASK /gm)}`
        + ` · edits ${count(reply, /^EDIT /gm)} · first: ${reply.trim().split('\n')[0].slice(0, 90)}`;
    }));
  });
  for (const line of (await Promise.all(jobs)).sort()) console.log(line);
})();
