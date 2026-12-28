# One reader of a text: Shaping

## Questions

1. Add, remove, refactor, or rewrite? Refactor and remove: the box's own reader in `draft.ts` goes, and the box reads through `text.ts`.
2. Which one system Precedent? VS Code's Markdown, whose editor and preview both read with the one markdown-it instance its `markdown-language-features` extension holds. The app's message box already copies VS Code (Precedent.md).
3. Which project builds the Capability? cmod-web-ui. The Capability "A person can format a message while they write it" is its own, in `Capabilities.md`, and no line of it changes. No line of `UX.md` changes either: this work makes the box and the post agree with the lines that stand there.

## Energy level

Focused. The work moves one reader into the other, and changes what a person sees only where the box and the post disagree today.

## Requirements

| R | Requirement | Status | Source |
|---|-------------|--------|--------|
| R0 | Jordan writes messages in the box all day, and every post draws what his box showed, so no message of his needs a correction or a fix thread. Three such faults reached him since 2026-12-26 20:00Z. | Core goal | the thread's Problem line |
| R1 | Each rule of how a text reads (a new line, a star between letters, `<u>`, a quote inside a list, an address in brackets, and every rule after them) is written in one place, which the box and the post both follow. | Must-have | Jordan: "this smells like bespoke copies of the same code"; CLAUDE.md: "Every text is read once, by `cli/src/app/lib/text.ts`" |
| R2 | For each of the five cases, the text the box writes back from what it read is the text the post draws, proven by one test. | Must-have | the thread's Done when |
| R3 | The box keeps every format it draws today: headings, bold, italic, underline, strike, code, lists, quotes, links, chips, and file pills, and a table or a picture stays the lines it is written as. | Must-have | Capabilities.md: "A person can format a message while they write it, with headings, bold, italic, underlined, struck through, code, lists, quotes, and links."; UX.md "Type **bold**, ..." and "Paste a file" |
| R4 | A draft that opens again, on this device or another, holds the text that was written, letter for letter. | Must-have | UX.md: "Write the same draft on another device while its box is open here: the change where it was made" |
| R5 | A letter typed in the box costs no more than today, measured by `cli/checks/typing.ts` on Jordan's posts. | Must-have | Precedent.md: "the message box copies VS Code ... a person's typing breaks nothing" |

## Boundaries

- X1: No R without a quoted source, so no Capability nobody asked for.
- X2: No R for a case nobody ever hit.
- X3: The R list of the picked shape is frozen, and a change to it starts here.
- X4: The simplest shape that passes every R wins.
- X5: Every UX R passes the principle that only excellent UX ships.
- X6: The fit check names the Problem the request solves.
- X7: The message a post sends stays Markdown, as the Board stores it.
- X8: The editor (Tiptap) and its format bar stay as they are.

## Shapes

- **A: one Markdown tree, read in `text.ts`, drawn by the post and the box.** [shape-a.md](shape-a.md). The rules move into `remarkPlugins`, `markdownTreeOf` reads the mdast tree, and `docOf` in `draft.ts` walks that tree. `draft.ts` keeps its two conversions and loses its reader.
- **B: the box walks the post's hast tree.** [shape-b.md](shape-b.md). `docOf` walks the tree `text.ts` turns into HTML, by its source places. B as first given, the box reading the post's HTML, fails R4 by construction: 29 of 57 drafts change, because HTML keeps none of the source.

## Spike: the quote rule inside the reader (A5)

The flag on A5 asked whether the quote rule can run inside the one reader with every place counted in the raw text. [spike-a5/quotes.ts](spike-a5/quotes.ts) wraps the parser: it reads the text with `withQuotesEnded`'s blank lines, then moves every place after an added line back by one line and one letter. No node spans an added line, because a blank line ends every paragraph there. Over 2441 live posts:

- 107 posts hold such a quote, as A counted.
- All 2441 draw the same HTML as today's post, line ranges aside.
- Every text node's place points at its own words in the raw text, and its line counts in the raw text. So the post's line ranges count in the file as it is, and `lineDrawn` goes.

## Fit check

| R | A | B |
|---|---|---|
| R0 | ✅ | ✅ |
| R1 | ✅ | ✅ |
| R2 | ✅ | ✅ |
| R3 | ✅ | ✅ |
| R4 | ✅ | ✅ |
| R5 | ✅ | ✅ |

The Problem: the box and the post read a text with two readers, so a rule fixed in one stays broken in the other, and Jordan's posts come out unlike his box.

Both pass. A is picked by X4, because it has fewer parts. B walks the tree after `remark-rehype`, `rehype-raw`, and `rehype-sanitize` changed it, so beside the rule both share for words remark-breaks left without a place, it needs three repairs A has none of: parse5's repair of misnested `<u>` and an empty `<u></u>` stay text, a tight item has no `<p>`, and a task box is an `input`. A walks the mdast tree those steps start from, which `docOf` walks today, so its callers and most of its code stay. A also measured more: 2441 posts draw the same in the post and 2440 in the box, with the 2441st a fix, and 2338 come back letter for letter against 2337 today.

**Picked: A**, with A5 as the spike ran it.
