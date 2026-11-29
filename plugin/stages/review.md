# Review

Dispatch `sidekik:reviewer` once per brief, all at the same time. Give it the brief's own commit (the one after
the base `next` prints), the build note with its "Done when" list, the prototype files,
`sidekik/briefs.md` and the index command. It returns a list, and you save it as
`sidekik/reviews/<NN>.md`.

Then:

- Decide the fix of each `- [bug]` at its cause, several findings with one cause as one
  fix; once it is made, change the line to `- [fixed]`. A finding you will not fix, or that is really a product decision, becomes
  `- [owner]`.
- Each fix gets a test that fails without it. Dispatch the reviewer once more only over
  a fix that changed the structure or touches money, personal data or security. That
  second look is the last: what it finds is fixed the same way, and nothing is reviewed
  again or can block.

Run `state.js mark <NN> reviewed`, then land the fixes.
