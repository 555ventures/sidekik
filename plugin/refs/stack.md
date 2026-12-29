# Stack: what the product is built on

The owner decides what shapes the product: the architecture, the framework, the main
libraries, the data design, the hosting, and any service that costs money or is hard to
leave. You research, propose and build what they chose. A new product needs this once,
after the heart of its prototype and its first features are approved and before the first
build. Later, the same
steps at a smaller size serve one new decision of that kind. Any other library is your
call, as the product's own code is.

Do not read the owner's other repositories to guess a stack: what fitted another product
is not a reason here, and they may be private to another client.

1. **Criteria.** One batch of questions before any research: the platforms now and later
   (web, native mobile, desktop), who else will call the backend, where the users are and
   how many, the budget per month, and who will maintain the code. A scout reads the
   development machine as it is (which databases, object stores and mail catchers already
   run, how env files and secrets are kept), only so that local services are reused. In
   the same batch, the list of decisions this product needs, each marked hard or easy to
   reverse.
2. **Research.** Per decision, scouts read current primary sources, dated: how products of
   this kind are built now and what changed in the last year, and each candidate's
   current documentation through Context7 (when the session lacks it, say so in one line
   and use the candidate's own site). Facts only; what no source settles stays marked
   "not confirmed".
3. **Proposal.** One page the owner sees whole on screen: the architecture as a picture
   (which parts exist, who calls whom, where data lives), two or three whole designs, the
   data design in short, and per decision first one plain sentence on what the choice
   means for the product and its users and what it costs to change later, then the
   options with their gain and loss, monthly cost and how hard each is to leave, your
   recommendation, the strongest argument against it and what fact would change it. On
   the same page, the questions only the owner can answer that the prototype does not
   show.
4. **The stop.** Each decision that is hard to reverse gets its own yes; the easy ones
   take one word for all. End your turn, and build nothing on these choices before the
   owner decides.
5. **Data design.** Write `sidekik/model.md` from the data design they approved. The
   skeleton's schema is built from it, and from then on the schema in the code is the
   truth.
6. **Before release.** Under `## Before release` in `sidekik/stack.md`, write what this
   product needs before real people use it: secrets and personal data kept safe, backups,
   knowing when it breaks, legal pages, platform or store rules, real wording and images,
   the brand mark and icons.
7. **Their steps.** Every step only a person can do (accounts, keys, billing) goes in one
   numbered list, given once, so the build never stops to wait for one. A secret never
   passes through the chat, a command argument or a committed file: a maker writes a small
   env utility now, in the product's own language and kept by the skeleton, that takes a
   key from a hidden prompt or stdin and puts it where that app and environment keep it
   (the env file step 1 found, or the host's secret store), keeps the example file in
   step, and reports every key the product needs as missing, present, or failing a cheap
   live test, never the value. Each step that needs a key tells the owner to run it; the
   report tells you which steps are done.
8. **Try the risky pieces.** Where a decision or an approved example depends on what an
   outside service can do, a maker runs a small real test against it before the skeleton,
   and you show the owner the result.
9. **Skeleton.** The smallest product that runs on the chosen stack and can be tried
   without going live, built from the working piece when the prototype has one. A product
   with screens gets its one design system here, from the prototype kit: the same tokens,
   and one shared component per kit piece, under the same name. Write the layout (which
   part owns what, and who calls whom), the commands and the traps of the chosen
   libraries (from the documentation read in step 2) into `CLAUDE.md`, briefly.

The skeleton has two commands. The full check carries the quality checks the stack has
tools for (tests, types, style rules, unused and duplicate code, no secrets); it runs
once, at going live. The quick command runs the types, the style rules and the tests of
what a change touched and finishes in a minute or two; it runs at every `built` mark, so
its speed is the owner's
wait. Run `state.js set-check "<full check>"` and `state.js set-quick "<quick command>"`.

`sidekik/stack.md` holds `## Picks` (each pick, its reason and its sources),
`## Your steps` and `## Before release`.
