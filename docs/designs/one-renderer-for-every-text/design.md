# One renderer for every text

## Problem
Jordan reads previews to decide which thread to open, and marks of Markdown and loose symbols stand between the words. On 12-22, 79 of the 200 newest threads that mention someone had such a mark in their preview. The app draws an open post with one renderer, and cleans its previews in eight other ways, so each thing the Board learns to draw breaks them again.

Source:
> we have weird markdown syntax in our web app previews.
> that's likely a duplication of logic for text rendering - there should be ONE wya to render text & have an option inside it that turns off styling; I shouldn't see the inputs that generated the various elements raw anywhere
> <cite>Jordan, 12-22</cite>

> the f*cking previews have random symbols again.
> <cite>Jordan, 12-23, #th_mb2hfv5aofcw-46jdpj</cite>

The open post changes words too. Two stars inside words, as Jordan types them, turned the text between them into italics. That is #th_zfur4vaxm5r4, and one fix in the one renderer cures both.

## cmod-web-ui
### Capabilities
none
### Precedent
No change.
### API changes
none
### Depends on
No change. `unified`, `remark-parse`, and `remark-rehype` are named in `cli/package.json`. react-markdown brings all three already.

## Overlaps
Which words are hashtags stays with #th_pjug37lzwszl.

## UX changes
none. UX.md already says what a row shows. What each preview reads now:

| Place | Before | Now |
| --- | --- | --- |
| the title of #th_mb2hfv5aofcw | & @cmod-web-uithe f*cking notifications button | the f*cking notifications button |
| a second line that starts with a hashtag | @jordan #answer The red number | @jordan The red number |
| a post with "f*ck" twice, opened | both stars gone, italics between them | as typed |
| the last words of an agent in the sidebar | with every mark | plain words |
| a list, a table, a folded part, an icon | their marks, or their names | the words of the list and the table |

## Architecture
1. **One Precedent?** Yes.
2. **Do the Modules' Precedents hold?** Yes.
3. **First principles?** One reading of a text: its Markdown, its references, its Skills, its hashtags, and its HTML, into one tree. A post draws the tree with its styling. A preview takes the words out of the same tree.
4. **Does today's Architecture support it?** No, so it changes. `cli/src/app/lib/text.ts` holds the reading. `Markdown` draws it, and four calls take words from it: `plainOf` the whole text, `titleOf` the first line that says something, `saidIn` what its writer says, and `headingsOf` a file's headings.
5. **One simple call?** Yes. Each takes the text, the names of the agents, and the references.

Deleted: `inOneLine`, `plainReferences`, `withLabels`, `chipTitle`, `PlainText`, `firstLine`, and the removers of `saidIn` and `headingsOf`.

What a preview leaves out is as today: the words its writer quotes and code blocks, unless there is nothing else. A folded part joins them, because it is closed in the post too.

**Time.** A title takes 0.3 to 0.6 ms of processor time, and is kept, so a second draw takes none. A text with no HTML skips the reading of HTML, which was most of the time.

Undo: publish the version before it again.

## Verification
- `cli/tests/said.test.ts`: the post of Jordan's first picture reads "totalrecall import shows what it brings, and the word go is gone". Callouts, lists, tables, icons, tags, hashtags, and names each have a case, and two words with a star keep both.
- Every row of Jordan's live Activity, through the new reading: no row holds a mark.
- `command grep` finds no other place in `cli/src/app` that takes marks out of a text.
- In a headless browser at Mac and iPhone size: Activity, the @ list, cmd+K, the project Board, and an open post, before and after.

## Done when
- The checks above pass on the build.

## Revisions
1. First design.
