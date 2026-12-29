# Rulings

Every standing rule about how sidekik treats the owner: what it asks, when it stops, what
it decides alone. One line each, with the sentence the owner says to undo it. The log of
0.x, with the reasons in full, is `git show v0.27.0:PROPOSALS.md`.

## Standing

| Since | Ruling | Undo by saying |
|---|---|---|
| 2026-11-09 | The heart of a new product is shown as two or three candidates before anything else is drawn. | "draw one and go" |
| 2026-11-11 | A yes the lead can predict is a call: it decides, and tells the owner after. | "ask me before every decision" |
| 2026-11-11 | The owner looks at a prototype in one go: one yes for all, or changes by step. | "walk me through it step by step" |
| 2026-11-12 | A rough idea is worked out in talk: the owner first, one idea and one question a turn. | "write me the plan instead" |
| 2026-11-13 | The owner decides the stack: architecture, framework, main libraries, data design, and any service that costs money or is hard to leave. Each hard-to-reverse decision gets its own yes, and opens with one plain sentence. | "choose the stack yourself" |
| 2026-11-13 | The git repo and its private remote are made after the yes on the brief list, not before. | "make the repo at the start" |
| 2026-11-14 | The yes to go live is asked after the owner has used the real product. | "ship when the check passes" |
| 2026-11-15 | A working piece the owner picked from the candidates goes into the product. | "throw every candidate away" |
| 2026-11-17 | An agent runs on the model its file names. Another model needs the owner's yes, and the plugin's guard enforces it. | "use the model you judge best" |
| 2026-11-17 | A ruling about the product is written where it is built from; the later word wins. | "keep a log of my decisions" |
| 2026-11-18 | Something new to the product is checked against this year's practice first, and a library that solves it is preferred to own code. | "build it from what you know" |
| 2026-11-19 | More agents or tokens on the named models need no yes. What limits them is the owner's wait. | "ask before a large run" |
| 2026-11-20 | A session is one batch; a clear and a fresh `/sidekik:go` is preferred to a long session. | "keep going in one session" |
| 2026-11-27 | The owner works on the machine too: long runs go one at a time. | "use the whole machine" |
| 2026-11-27 | The plugin is judged by the time from the owner's yes to something they can try. | "judge it by bugs caught" |
| 2026-11-27 | A review ends after its second look. | "keep reviewing until clean" |
| 2026-11-29 | A small change inside a pattern the product has is made directly, with no brief. | "every visible change is a brief" |
| 2026-11-29 | The owner is told how to try a feature the moment it is built. One review runs beside their use. | "show me a feature only after its review" |
| 2026-11-29 | A prototype in an existing product only for a feature that adds a new screen or flow. | "prototype every feature" |
| 2026-11-29 | There is no scheduled clean-up. The lead says in one line when copies pile up and cleans up when asked. | "clean up every five features" |
| 2026-11-29 | Only a risky change (money, personal data, security, the irreversible) gets written rules with the cases that try them, a test per case and a second look. | "treat every feature as risky" |
| 2026-11-29 | The full check runs once, at going live. A built feature runs the quick command. | "run the full check on every feature" |
| 2026-12-06 | A product takes what its user clearly means and puts it right. It says no only where a mistake costs money, leaks data, breaks security or cannot be undone. | "refuse what the brief does not cover" |
| 2026-12-11 | The handoff holds only what ends with the next session. A fault the lead knows and leaves is a `- [left]` line in that feature's review, named to the owner before going live. | "keep everything in the handoff" |
| 2026-12-24 | A new design for one screen covers every screen that does the same job. The owner tries the first, and the rest follow in the same batch. | "change only the screen I named" |
| 2026-12-29 | A reviewer tries a risky feature's written rules on cases of its own before the maker starts. It adds about a minute to a risky build. | "build risky features without the note reader" |
| 2026-12-29 | A fact that a new change works out a second time is fixed when its review reports it, with a check that refuses the next copy where a type, a lint rule or a test can hold one. Older copies still wait for the owner's word. | "leave second copies until I ask" |
| 2026-11-29 | A project set up before 1.0 trims itself once: the owner approves one list of `CLAUDE.md` rules to remove. | (one time; the tag `before-sidekik-1` takes it back) |

## Reversed by 1.0 (approved with the plan, 2026-11-29)

| Was | Now | Undo by saying |
|---|---|---|
| Personas (walker agents) try a prototype before the owner sees it (2026-11-10). | The lead looks at it, then the owner does. | "walk the prototype with personas first" |
| Every owner-facing change is described at length in `PROPOSALS.md`. | One line here. | "write the reasons out again" |
| A project's session sends its feedback lines to the sidekik session by itself. | It writes `sidekik/feedback.md`; `/sidekik:learn` reads it when run. | "send feedback lines as they happen" |

## Not carried into 1.0 (the lead's call; say the line to bring one back)

| Was | Undo by saying |
|---|---|
| An edit that loosens a check (an allow list, a skipped test) is put to the owner first (2026-11-18). | "ask me before loosening a check" |
| The prototype speaks in four named voices: PM, expert, user, consultant (0.1). | "bring the four voices back" |
| A build note for every brief, and the marks `prototyped`, `noted`, `reviewed`, `done` (0.1). | "write a build note for every feature" |
| A new product's stack waits until the whole prototype is approved (0.1). Now: after the heart and the first features. | "prototype everything before the stack" |

## The number

Median time from the owner's yes to built, as `sidekik status` prints it.

| Project | Before the restart (2026-11-29) | Since |
|---|---|---|
| sumglass | 3 h 38 min (27 briefs) | |
| poolyst | 44 h 17 min (10 briefs) | |
| sumaro | 8 h 39 min (1 brief) | |
| praxtrade | no brief built | |

Across the four projects, two briefs were finished between 2026-11-19 and 2026-11-27.
