# sidekik

Build software with Claude the way a founder works with a partner who leads a small team.
You say what you want, Claude builds it with cheaper models doing the building, and you
judge the result by using it. The plugin is measured by one number: the time from your
yes to something you can try.

```
/plugin marketplace add 555ventures/sidekik
/plugin install sidekik@sidekik-tools
```

In any project folder, `/sidekik:go <an idea, a change, a bug>` starts the work and
`/sidekik:go` continues it. From a shell, `sidekik status` shows where things stand.
`/plugin marketplace update sidekik-tools` brings the newest version. The same marketplace
holds `style`, an optional plugin for outcome-first replies in plain English.

## How it works

A change takes one of three sizes, by what it touches:

- **Small** (inside a pattern the product has): made directly, its tests run, one line
  reported.
- **Feature**: shown as a prototype first only when it adds a new screen or flow. At your
  yes a maker builds it. You are told how to try it the moment it works, and one review
  runs while you use it.
- **Risky** (money, personal data, security, the irreversible): the rules are written
  down first with the cases that try them, a reviewer tries them on cases of its own
  before the build, each case gets a test, and the fixes after the review get one second
  look.

Claude Fable leads and judges, Sonnet builds, Opus reviews, Haiku reads in bulk. An agent
runs on the model its file names; a call that names another goes to your permission
prompt. Claude comes to you for what is built, a design you have to see, money and paid
services, anything that cannot be undone, and going live. `RULINGS.md` lists every
standing rule about how the plugin treats you, each with the sentence that undoes it.

## Contract (for whoever changes the plugin)

The whole guide is `plugin/commands/go.md`, with `plugin/refs/` read only when that work
comes up (`product`, `prototype`, `stack`, `ship`, and `restart` for a project set up
before 1.0). `/sidekik:learn` changes the plugin: it measures first, declines by default,
and a fix never adds a step. Code enforces three gates and two guards, and nothing else.

What the scripts read lives in `sidekik/` in the project:

```
sidekik/
  state.json     written only by scripts
  briefs.md      - 01 booking-flow: Clients book in under a minute.
  handoff.md     written again from blank at each stop: only what ends with the next session
  feedback.md    - [open] what happened  →  - [fixed] … or - [declined] …   (read by /sidekik:learn)
  reviews/01.md  - [bug], - [cut] or - [rule] text   becomes   - [fixed] text  or  - [owner] text;  - [left] text is known and left
  build-notes/01-booking-flow.md   the rules of a risky feature
  prototype/  model.md  stack.md   written by the guide; no script gate reads them
```

A brief line is `- NN slug: sentence`: two digits, a slug of `[a-z0-9-]+`. `state.json`:

```json
{ "v": 1, "check": "pnpm check", "quick": "pnpm test:changed",
  "marks": { "07": "built" },
  "history": [ { "brief": "07", "mark": "built", "at": "2026-11-29T10:20:00.000Z" } ] }
```

| mark | meaning | gate |
|---|---|---|
| `approved` | the owner's yes to what will be built | the brief line exists; it starts the clock |
| `built` | the owner can try it | the `quick` command exits 0 (`check` when no `quick` is set) |
| `live` | real users have it | each brief is `built`, no `- [bug]`, `- [cut]` or `- [rule]` line is left in its review file, and `check` exits 0, run once |

Marks go in that order. A refused command says why, exits 1 and writes nothing.

**Older state files.** New marks are written to `marks`; the keys of 0.x are read through
one function, `view()`, and never written, so 0.27.0 finds a project as it left it. A
brief's mark is `marks[NN]`, else from the old `briefs[NN]`: `confirmed` or `noted` reads
as `approved`; `built`, `reviewed` or `done` as `built`; `done` and listed in `shipped` as
`live`; none or `prototyped` as no mark. An id with no line in `briefs.md` is ignored. A
state file with no `v` key makes `next` print `Restart due`, until `mark restarted`.

`scripts/state.js` (CommonJS, Node 22+, no dependencies; every script takes
`--root <dir>`): `init [--existing "<check>"]`, `next`, `mark <NN> approved|built`,
`mark live [NN ...]`, `mark restarted`, `set-check "<cmd>"`, `set-quick "<cmd>"` (a
command with `;` is refused: join steps with `&&`). It exports `MARKS` and `view(root,
stored)`. `next` prints:

```
sidekik 1.0.0. Guide: /abs/plugin/commands/go.md
Restart due: read /abs/plugin/refs/restart.md and do it before other work.
Approved, to build:
  07 new-book: Owners open a new book. (note: sidekik/build-notes/07-new-book.md)
Built, not live: 05 tip-jar, 06 share-link
Not started: 09, 10
Live: 27
Known and left: 2 lines marked "- [left]" in sidekik/reviews (05.md)
Quick check: pnpm test:changed
Full check: pnpm check
```

`scripts/status.js` prints the owner's screen. Consecutive briefs that are live, built or
not started share a row; the last line is the median time from the first `approved` (or
old `confirmed`) entry in `history` to the first `built` entry, split at the restart. A
brief approved before the restart and built after it counts on neither side:

```
🙋 Waiting on you
   ├─ 1 review question on 02 drinks-separately
   └─ your sign-off to take 02, 05 live

🗺️ Split the bill
   ✅ 01 even-split         live
   🔨 02 drinks-separately  built, yours to try
   🛠️ 03 history            approved, to build
   ⬜ 04 share-link         not started
   🔨 05 tip-jar            built, yours to try

📈 Progress   4 of 5 approved · 3 of 5 built · 1 of 5 live
⏱️ Yes to built   6 h 2 min before the restart (24 briefs) · 38 min since (3 briefs)
```

The other scripts: `guard.js` is a PreToolUse hook that refuses Write and Edit on
`state.json` and sends an Agent call that names another model for a `sidekik:` agent to
the owner's permission prompt (or refuses it where no prompt shows). `install.js` runs at
session start and writes the `sidekik` shell command (`status`, `next`, `check`,
`state <...>`). `proto-check.js` (`sidekik check`) is a tool for makers of a prototype:
it fails on a class the kit css does not define, an own `<style>` block, an inline style
beyond position and size, a browser pop-up, anything loaded from `http`, and a dead local
link. `tests/scenes/run.js` puts each scene in `tests/scenes/` to a headless session and
prints what the lead would do; it is how a change to the guide is tested.
