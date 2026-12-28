# B: The box draws the post's hast tree, by its places

## The approach as given does not hold

The shape I was given reads the box from the post's HTML with ProseMirror's `DOMParser.fromSchema`, as `clipboard.ts` does for a paste, so `draft.ts` walks no tree at all. I ran it: `toHtml(treeOf(markdownOf(text)))`, parsed in happy-dom by the box's schema, then `written`. It changes 29 of the 57 drafts that `cli/tests/draft.test.ts` holds letter for letter. Today `docOf` changes 1 of them. Three of the five cases fail:

- `one\ntwo` comes back as `one two`. The box has no hard break, and `<br>` reads as a space.
- `- > a` comes back as `- \n> a`.
- `ask [me@example.com] now` comes back as `ask [[me@example.com](mailto:me@example.com)] now`.

The others show why it can't be fixed by more parse rules. HTML holds the drawing and none of the source. `a\*b`, `__init__`, `* a`, `### t ##`, `a\n---\nb`, a fence's `title="a.ts"`, blank lines, a table's pipes, `<details>`, a bare address, and an attachment link all draw the same as some other text, so a writer can't tell which text it was. R4 fails by construction.

ProseMirror's own Markdown reader, prosemirror-markdown, reads markdown-it's tokens rather than HTML for this reason.

The nearest shape that holds keeps the post's tree but reads it with its places. The post's hast tree keeps the mdast positions through remark-rehype, rehype-raw, and rehype-sanitize. I printed them for every element the box draws. So `draft.ts` walks the hast that `text.ts` makes, with no reader of its own, and takes every word from the source by its place.

I ported `docOf` to hast as a spike in `/tmp/th_co2vzkn7ej66/shape-b-spike/hast-draft.ts`:

- All 14 tests of `cli/tests/draft.test.ts` pass against it (`draft-hast.test.ts` beside it).
- 56 of the 57 drafts come back letter for letter. The one that changes, `* a\n* b` to `- a\n- b`, changes today too.
- 56 of the 57 draw as today. The one that differs, `<u>a <u>b</u> c</u>`, now draws as the post draws it.

## Parts

| Part | Mechanism | Flag |
|------|-----------|------|
| **B1** | **The star rule moves into the shared reader.** Today `markdownOf` in `cli/src/app/lib/text.ts` escapes each star between two letters as `\*`, and `draft.ts` copies the rule with its own `ownStar`. In B1, one function in `text.ts` swaps that star for U+E000, which has the same length, so every place stays the place in the text. `markdownOf` and the box both call it. A remark step in `remarkPlugins` turns U+E000 back into `*` in text, code, and link addresses. `remarkPlugins` runs in `treeOf`'s two readers and in `ReactMarkdown` alike. The spike checked that the drawing doesn't change: `no f*cking way, *no* f*cking`, code with `f*ck`, and `2*3*4` draw the same HTML as today. An address needs its percent-encoded form `%EE%80%80` handled too, which is why the step runs in remark, before remark-rehype encodes it. | |
| **B2** | **draft.ts loses its reader.** `reader`, `withPlaces`, `withUnderlines`, the `Underline` mdast type, `ownStar`, and draft.ts's own `treeOf` go. `passageOf` reads with `treeOf` of `text.ts`, after B1's star swap, on the box's raw text without the link rewrites of `markdownOf`, so the places are the text's own. `grep -rn "unified()" cli/src` then finds `text.ts` alone. `<u>` pairs by rehype-raw, as in the post. | |
| **B3** | **`docOf` walks the hast by its places.** This is `drawnPassage` and `linesOf` of `cli/src/app/lib/draft.ts`, moved from mdast types to tags: `p`, `h1`-`h6`, `ul`/`ol`/`li`, `blockquote`, `pre>code`, and `strong`/`em`/`del`/`code`/`u`/`a`. Anything else, a `table`, `details`, or `img` among them, stays its written lines. A format is drawn only when its source slice carries the sign `written` writes: `**`, `*`, `~~`, one backtick, `<u>…</u>`, or `[words](linkable)`. The hast drops facts the mdast had, and the spike handles each one: (1) remark-breaks takes the places off the words it splits, so a paragraph's and a tight list item's words come from their own lines, which `linesOf` already does; (2) gfm's email transform makes an `a` with no place, which stays its words (the cause of bf8f8eb, now with no `withPlaces`); (3) parse5 mends a misnested `<u>` into elements that overlap, so an element that starts before the walk's cursor stays words; (4) an empty `<u></u>` stays words; (5) a tight `li` has no `<p>`, and its task box is an `input` whose `checked` gives `[x] `; (6) a fence's language and meta come from its first line. `said`, `ownLines`, `isEditable`, `calloutMark`, and the passage for each quote's inside stay as today. | |
| **B4** | **A quote ends at a line that does not start with `>`, in the reader.** Today `withQuotesEnded` in `text.ts` rewrites the text before the post reads it: in `markdown.tsx`, `saidIn`, and `lineDrawn`. It inserts a line, so its places are not the box's, and the box doesn't follow it. `> a\nb` draws as a quote and a line in the post, and as two plain lines in the box, today and in the spike. In B4, `withQuotesEnded` becomes a remark transform in `remarkPlugins` that splits a lazy line out of its blockquote and keeps the places. `lineDrawn`, which maps a file's lines through the rewrite for the file preview, then maps nothing. | ⚠️ I can say what the transform does but haven't built it: splitting a lazy paragraph out of a blockquote in mdast, with correct positions, is unproven, and so is the change to `lineDrawn`. |
| **B5** | **The writer and every caller stay.** `written`, `writtenIn`, `isLinkable`, and `linkableOf` stay in `draft.ts`. None of these changes: `cli/src/app/lib/box.ts` (`docOf` with its `inlineOf` of `aroundPlaces` and `partsOf`), `clipboard.ts` (a paste of another app's HTML keeps `DOMParser`, then `written`), `named-link.ts`, `components/format-bar.tsx`, and `checks/letters.ts`. | |
| **B6** | **One test for the five cases.** A new `cli/tests/one-reader.test.ts` covers each case: new line, underline, star between letters, quote inside a list, and address in brackets. For each, `written(docOf(text))` is `text`, and the box's marks match the tags of the post's tree from `treeOf(markdownOf(text))`. The spike's `five.ts` runs this, with real chips and pills through `aroundPlaces` and `partsOf`. `cli/tests/draft.test.ts` stays as it is. | |

## Fit against R

**R0 passes.** The box and the post read through one tree, so the three faults Jordan hit can't come back from a second copy. Some texts still look different in the box and the post, as today, because the box shows written lines where it can't write a format back letter for letter. Examples: `__init__` is bold in the post and plain in the box; `[me@example.com]` is a link in the post; `- > a` is a list with a quote in the post.

**R1 passes with B4, and fails without it.** With B1 and B2, the new line, the star, `<u>`, the quote's place in a list, and gfm's addresses are each read once, in `text.ts`, and the box draws from that tree. What `draft.ts` keeps is a rule of the box's writer, which says what it can write back, and no rule of reading. Without B4, the rule that ends a quote at a line not starting with `>` stays in the post alone.

**R2 passes.** The spike's `five.ts` shows each of the five cases written back letter for letter. The box's formats match the post's: lines for `<br>`, underline for `<u>`, italic for `<em>` with the stars between letters kept, and the list with a quote and the bracketed address kept as their written lines.

**R3 passes.** The spike passes `draft.test.ts`'s tests for bold, italic, underline, strike, code, headings, nested and numbered lists, task boxes, quotes, links, and an address the box can't write back. Chips and pills come from `inlineOf` on source slices as today, and the spike drew `@dent` and `[a.png](attachment:1)` as a chip and a pill. A table and a picture stay their lines.

**R4 passes.** Every word comes from the text by its place, and B1 keeps the text's length. 56 of the 57 drafts come back letter for letter. `* a` comes back as `- a` today too, because `said` accepts any bullet. B leaves that as it is.

**R5 passes by construction, and `cli/checks/typing.ts` hasn't measured it.** A typed letter runs only `written`, which doesn't change. The reader runs as the box opens, on a paste, and on a change from outside. Its cost is about today's: on a 70-character reply, `treeOf` takes 0.39 to 0.48 ms against 0.34 to 0.55 ms for `docOf`, and on the 60 KB UX.md 32.6 ms against 29.4 ms. `treeOf` keeps its last 2,000 trees, so `enterNow`'s second read, of the text the box already holds, finds its tree there when that text was read before.
