# One reader of a text: Frame

## Source

> make sure our state machines & components are reused and clean too; this smells like bespoke copies of the same code
> <cite>Jordan, 12-26, in the thread on folding replies</cite>

The fifth daily review of cmod-web-ui found the copy behind three faults Jordan hit since 2026-12-26 20:00Z:

- His two lines joined into one in the post (fixed by 6d62c6a, which gave the post's reader `remark-breaks`).
- Underlining was gone until he asked for it back (fixed by aa8d9d0, which taught the box's reader `<u>`).
- A refused message lost its stars between two letters (fixed by cb45896, which taught the box's reader `starInWord`).

Two more fixes went into the box's reader alone since 2026-12-25: bf8f8eb (an address in brackets took the page down) and 0958b9d (a quote inside a list opened other than typed).

The thread's Done when:

> `text.ts` is the one reader of a text, for the post and the box alike, and `grep -rn "unified()" cli/src` finds it there alone. A test reads each of the five cases (new line, underline, star between letters, quote inside a list, address in brackets) and gets the same text back from the box that the post draws.

## Problem

Jordan writes a message in the box, and the post draws it by other rules than the box did. `cli/src/app/lib/draft.ts` has held its own `unified()` reader (remark-parse and remark-gfm, without remark-breaks) since e335132 of 2026-12-25, beside the one in `cli/src/app/lib/text.ts` that every post is drawn with. Each rule of how a text reads is kept twice, and each of the five fixes went into one copy.

## Outcome

A rule of how a text reads is written once, and the box and the post both follow it, so what Jordan sees in his box is what his post shows.
