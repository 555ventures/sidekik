# Restart: a project set up before sidekik 1.0

Do this once, when `next` prints `Restart due`. The project was run by an older sidekik
with ten stages and six marks, and it carries that weight: a long handoff, files of
mechanisms that no longer exist, and rules in `CLAUDE.md` that made every change slow.
The restart trims the notes and keeps the product. It changes no product code, and the
marks need nothing from you: the scripts read the old ones as they are.

The whole restart is one stop for the owner. First only read, and prepare one list. Show
it, end your turn, and change files after their yes.

## Prepare (read only)

- **`CLAUDE.md`.** Read the project's own. What stays: the facts about the product, the
  commands, the traps of its libraries, what the owner ruled about the product, and exact
  scripts for fragile operations (a deploy, a migration, a restore). What goes on the
  list for removal: the rules about process (what to check, prove or review at each
  step, lessons and their guards) and absolutes that give no reason.
- **Worktrees.** List the leftover git worktrees and branches of earlier agents, each
  with whether it holds work that is not merged.
- **Dead files.** `sidekik/lessons.md`, `sidekik/calls.md`, `sidekik/questions/`,
  `sidekik/decisions.md` and any `sidekik/handoff-history-*` belong to mechanisms that
  are gone. Search the product's code and scripts for each: one that something still
  reads stays.
- **Quick command.** Find the command that runs only the tests of what a change touched
  and finishes in a minute or two, or work out the one to add.

## The stop

Show the owner one list: the `CLAUDE.md` rules to remove, one line each, and the
worktrees to delete. Add in one line what else the restart does (a shorter handoff, the
dead files, the quick command) and that the tag `before-sidekik-1` takes all of it back.
End your turn.

## Apply (after their yes)

1. `git tag before-sidekik-1` and push the tag.
2. Apply the list as they approved it.
3. Remove the dead files that nothing reads. Leave alone `sidekik/prototype/`,
   `model.md`, `stack.md`, `reviews/`, `build-notes/`, `briefs.md` and `feedback.md`.
4. Rewrite `sidekik/handoff.md` to one screen: where things stand, what comes next, what
   waits for the owner. Checks and proofs that old handoff lines ask for are not run
   again; one still worth doing becomes a line under what comes next.
5. Run `state.js set-quick "<command>"`. The full check stays as it is and runs at going
   live.
6. Commit all of it as one commit, then run `state.js mark restarted`.

After that, `go.md` is the whole guide. Work an older session left half done carries on
from the marks: `next` lists what is approved and waiting to be built, with its old build
note where one exists, and what is built and not live.
