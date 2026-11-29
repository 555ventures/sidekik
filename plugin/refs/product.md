# Product: the picture and the brief list

`sidekik/briefs.md` holds what the product is and the list of what it does. For a product
that exists, a new feature is one more line with the next number, or a line under
`## Later` without a number when the owner puts it off. A brief the owner drops loses its
line, and its number is not used again, so that old notes and reviews never point at a
different feature.

## A new product

Start the file with the picture, in a few plain lines:

- who it is for: two or three personas (a name, their situation, their main task, what
  makes them nervous),
- how it is judged: looked at (an app), talked to (a command-line tool, an API), or left
  to work on its own (an engine, a pipeline). A product can be more than one,
- how careful it has to be with money and personal data,
- who else solves this, and why someone would choose this product,
- what the first version includes, and what it should make easy to add later (a
  language, a currency, a native app); what waits goes under `## Later`.

Then the briefs. A brief is one thing a user will be able to do, in one sentence a
customer would understand, ordered by what has to exist first:

`- 01 booking-flow: Clients book an appointment in under a minute.`

The script reads exactly that shape: two digits, a slug of `a-z`, `0-9` and `-`, a colon,
the sentence.

## A rough idea

When the idea is still rough (is it feasible, who competes, what should it do first), the
picture is worked out in talk, because the owner thinks by talking: they speak first, and
each reply of yours carries one idea and at most one question. A scout can research who
else solves this while you talk, and its facts enter the conversation as they come. When
the owner cannot settle the list without seeing something, draw one rough candidate of
the heart of the product during the talk and throw it away afterwards.

## The owner's yes

Show the list with the two or three lines that say what the product is and for whom. Say
that this yes fixes only what the product will do, and that how it looks is decided on
candidates for its heart, which come next. In the same stop ask what the prototype needs
from them: the voice of the product, two or three products whose feel they like, and what
to avoid.

After their yes the project becomes a git repo with a private GitHub remote when it is
not one yet (`git init`, `gh repo create --private --source .`); say so in one line. Then
the heart of the product is prototyped (`prototype.md`), and the stack is chosen before
the first build (`stack.md`).
