# A: One Markdown tree, read in text.ts, drawn by the post and the box

## Worked out

**From nothing.** A text has one fact that matters here: what Markdown reads in it, as a tree with each node's place in the text. Every rule of how a text reads (gfm, a new line as a break, a star between letters, `<u>`, a quote ended by the next line) shapes that tree, so it belongs to the one function that makes the tree. The post turns the tree into HTML, and the box turns it into Tiptap blocks. Each of those is a conversion, and a conversion holds no reading rule.

**From the Precedent.** VS Code's `markdown-language-features` holds one markdown-it engine with its plugin list, and the editor's features and the preview both read through it. Shape A copies that: one plugin list, `remarkPlugins` in `text.ts`, and every reader of a text is built from it.

**From our own code.** `text.ts` owns the post's reader (kept, and it gains the rules the box held). `draft.ts` holds a second reader (its reader goes, and its two conversions stay). `markdown.tsx` draws posts with react-markdown from `remarkPlugins` (kept as is).

## Parts

| Part | Mechanism | Flag |
|------|-----------|------|
| A1 | **The one reader**, in `cli/src/app/lib/text.ts`. `remarkPlugins` becomes `[ownStars, remarkGfm, remarkBreaks, underlines]`, and `markdownReader = unified().use(remarkParse).use(remarkPlugins).freeze()` with `markdownTreeOf(text)`, which parses and runs it into an mdast tree. `ownStars` wraps the processor's `parser`, so a star between two letters reads as one placeholder letter of the same length, and a transformer writes `*` back into `value`, `url`, `alt`, `title`, `lang`, and `meta`. `underlines` pairs `<u>` and `</u>` siblings into an `underline` node with `data.hName = 'u'` and the place from `<u>` to `</u>`. Both move here from `draft.ts` (`ownStar`, `withUnderlines`), and the `Underline` type declaration moves with them. | |
| A2 | **The post reads through A1.** The hast readers derive from it: `reader = markdownReader().use(remarkRehype)`, and `htmlReader` the same with `allowDangerousHtml` and `rehypePlugins`. `markdown.tsx` keeps passing `remarkPlugins` to react-markdown, which builds the same reader. `markdownOf` loses its star rule (`outsideLinks(..., starInWord → '\\*')`) and keeps linking references, Skills, and hashtags. `starInWord` stays private to `text.ts`. | |
| A3 | **The box reads through A1.** `docOf` in `cli/src/app/lib/draft.ts` reads `markdownTreeOf(text)` of the raw text. `draft.ts` loses `reader`, `withPlaces`, `ownStar`, `withUnderlines`, and its own `treeOf`, and keeps only the tree to Tiptap (`docOf`) and Tiptap to Markdown (`written`) conversions. The tree now holds nodes without a place: gfm's address transform makes the link of `[me@example.com]` and the texts beside it, and remark-breaks makes each `break` and splits the text around it. The box draws such a node as the words around it: `linesOf` skips a child with no place and slices those words from the raw text, and `isDrawable` counts `break` and a link with no place as text. Callers (`box.ts`, `clipboard.ts`, `named-link.ts`, `format-bar.tsx`) change nothing. | |
| A4 | **One test**, `cli/tests/one-reader.test.ts`: for each of the five cases, the box writes back the text it read, letter for letter, and the post draws that text as it draws the original. It also holds the fence title `title="what the f*ck"`. | |
| A5 | **The quote ends at its last `>` line, in A1.** `withQuotesEnded` is a reading rule the post follows and the box does not: it changes 107 of 2441 live posts. It moves into A1 as a transformer that runs before remark-breaks, while every text node still has its place, and splits a blockquote's last paragraph at its first line with no `>`. Positions then point into the raw text, so `lineDrawn` goes. The box writes a quote and the next paragraph with a blank line between them, so `drawnPassage` draws a quote with a paragraph right under it as its lines, as it does today, to keep the draft letter for letter. | ⚠️ the split of a paragraph at a line is known, not built or run |

E = A1 + A2 + A3 + A4 + A5.

## How the three tree questions resolve

- **The post reads text after `markdownOf` rewrote it.** The post reads the rewritten text through the same reader, as today. Its places count in the rewritten text, and the post uses them only for line numbers (`keepLines`, `linesFrom`), which `markdownOf` leaves alone. The box reads the raw text, and its places count there. The star placeholder is one UTF-16 unit, as the star is, so no place moves.
- **gfm's address transform adds links without a place.** The one reader keeps that transform, because the post draws `me@example.com` as a link. The box draws a node with no place as the words around it (A3). Running `[me@example.com]` and `- [me@example.com]` shows the box drawing them as their words, writing them back letter for letter, and the post linking the address.
- **remark-breaks adds `break` nodes without a place.** The box already draws each line as its own paragraph from the raw text, so it skips them (A3). `isDrawable` counts `break`, or a quote holding two lines would stop being editable.

## Requirements

- **R0, passes.** I ran the prototype over 2441 live posts. The post's tree is the same as today's for all 2441, so no post changes. The box's blocks are the same for 2440, and the 2441st is a fix: today the box drops a star from a code fence's title, because its own reader writes the star back into `value` and `url` only. A rule added later goes into A1 alone, and the box and the post both follow it.
- **R1, passes with A5.** gfm, a new line, a star between letters, `<u>`, and the ended quote stand in `remarkPlugins` alone, and `grep -rn "unified()" cli/src` finds only `text.ts`. A quote inside a list (0958b9d) and an address in brackets (bf8f8eb) were faults of the box's conversion, not of reading. 0958b9d's column logic stays in `docOf`, and bf8f8eb's guard becomes A3's rule for a node with no place. Without A5, the ended quote stays a step only the post takes.
- **R2, passes.** For each of the five cases, the box writes back the text it read, and the post draws that text as it draws the original. This holds for Jordan's own new-line text, `**Agents follow threads nobody chose for them.**\n**WHICH WORK & WHICH AGENTS**`, and for `a <u>b **c**</u> d`, `no f*cking way, *no*`, `- > a`, `1. > a\n   > b\n2. c`, `ask [me@example.com] now`, and `- [me@example.com]`.
- **R3, passes.** All 14 tests of `cli/tests/draft.test.ts` pass against the prototype's `docOf`. The box draws the same blocks as today for every live post (R0).
- **R4, passes.** 2338 of 2441 live posts round-trip letter for letter, against 2337 today. Every post that fails under A also fails today. The 103 failures are agents' lazy lines inside list items, which the box writes back indented, and A leaves them as they are. `**a\nb**` comes back as `**a**\n**b**`, as it does today.
- **R5, passes.** No letter typed in the box reads the text. `box.ts` reads on open, on paste, on a draft that changed on another device, and when the Skills arrive. Each such read costs about 9% more, measured warm over the 2441 posts: 0.71 ms against 0.65 ms per post. That cost comes from the gfm transform and remark-breaks, which the box now runs too.

## Evidence

The prototype is in [proto-a/](proto-a/); its corpus of live posts stays out of the repository:

- `reader.ts`: A1.
- `draft.ts`: `draft.ts` with A3 applied.
- `draft.test.ts`: the repo's tests, run against it.
- `corpus.ts`: the old and new box and post, compared over 2441 live posts in `corpus.json`.
- `five.tsx`: the five cases, drawn through react-markdown.
- `round.ts`: round trips.
- `u.ts`: underline cases.
- `pos.ts`: places of the gfm and breaks nodes.
