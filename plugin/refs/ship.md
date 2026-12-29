# Ship: going live

Going live is the owner's decision, made after they have used the real product.

1. **Release readiness.** Go through `## Before release` in `sidekik/stack.md`, when
   there is one, and say plainly what is done and what is not. Fix or put to the owner
   any `- [bug]`, `- [cut]` or `- [rule]` still open in `sidekik/reviews/`: the `live` mark refuses while one is.
   Name the `- [left]` lines of what goes live, so that their yes covers them.
2. **A way to try it without going live**, through the way this project already releases:
   a preview address, a test build on a device, or an install to try. When it cannot be
   tried except on its real address, use the real address with real users kept out.
3. **The owner uses the real product.** Give them how to open it, what to try, what going
   live changes for real users and real data, and how it can be taken back. End your
   turn.
4. **After a clear yes,** take it live the same way: secrets through the env utility,
   health checked on the host's own address before any domain switch, the old version
   retired on the owner's yes, and confirm it is up by using it. An agent that touches
   production names the project, environment and service on every command, prints no
   value and deletes nothing.

Then run `state.js mark live <NN ...>` for the briefs their yes covered. It runs the full
check once, so run it before the release when the check is slow, and take the release
live only when the mark passed.
