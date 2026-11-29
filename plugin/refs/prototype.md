# Prototype: show it before it is built

A prototype is a set of concrete examples of the product in use, in the form the product
is judged by:

- looked at: screens to click, with sample data, at each width the product is used at,
- talked to: exchanges to read, each the exact input and the exact reply, with help and
  errors,
- works on its own: cases to check, each "given this, it does that" over sample data,
  with the hard cases.

It exists so the owner can say yes or no to something they can see, in minutes. So draw
only what that decision needs. A new product gets the heart of the product and its first
features. In a product that exists, only a feature that adds a new screen or flow gets
one. Load the frontend-design skill before you design an interface; if the session lacks
it, say so in one line and carry on.

## Where it lives

`sidekik/prototype/`, built so that a session with no memory can add to it:

- `kit/`: what every example shares. For screens: one stylesheet with the tokens and
  every shared class, and one small script. For an existing product the kit is what the
  product really uses.
- `sample/`: the people, figures and rows the examples draw from, so that no name or
  number is typed twice.
- `<area>/<example>`: the examples, grouped by the part of the product a user would name.
- `shots/`: candidates, screenshots and anything made to show the examples.
- `INDEX.md`: what this is, and its rules for whoever adds to it.

Makers check their own work with `sidekik check`, which finds what drifts when several
people draw at once (a class the kit lacks, an own `<style>` block, a dead link). It is
their tool; no mark waits on it.

## A new product: the heart first

For a new product, a scout first brings how the best current products of this kind look
and behave this year, with sources, because your memory is older than today.

Then draw the heart of the product as two or three candidates that really differ, one
maker each at the same time, under `shots/candidates/`. When the heart is a conversation
with a model, scripted exchanges cannot show it, so one candidate is a thin working piece
on the real model. The moment they exist, show them to the owner with one line on what
differs, and end your turn.

Their pick becomes the reference example, and the kit is made from it. A working piece
they picked is kept and becomes product code. Then makers draw the first features against
the kit, one maker per area. Each example shows what prose forgets: the empty state, the
loading state, the error, and every path that destroys or fails.

## The owner's look

Look at every example yourself first, in a browser at the narrowest and the widest width,
and fix what is broken. Then show the owner, in one stop, because they go through a
prototype in one go:

- flows they have not seen: one page or address that shows them in the order a user meets
  them, how to open it, and a few lines on what to try,
- a change to something they have seen: only the changed steps, before and after; a piece
  changed the same way in many places is shown once with its count,
- the one or two biggest problems you see, each with a fix,
- the questions only they can answer.

Ask for one yes for all, or changes by step, and end your turn. After their yes, run
`state.js mark <NN> approved` for each brief the yes covers. Approved examples are what
the maker builds from and what the reviewer compares the product with; their code does
not go into the product, except a working piece the owner picked.

A change to examples the owner approved is shown to them in your next reply as the
changed steps. One that overturns something they ruled is asked first.
