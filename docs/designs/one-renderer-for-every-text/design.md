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
| a list, a table, a folded part, an icon | their marks, or their names | their words |
| "what the F*CK is a #result. I want REPORTS", the second line of #th_ahw2afwpu2qf-46p2pj | as typed | as typed |
| the title of #th_im33sewesq5b, which names five hashtags | three of them gone | all five |
| "The question for you", and the card over a link to a post | the post with its quotes and code, and some marks | the same words, with no marks |
| a session's name in cmd+K, a project's tabs, a notification | as stored | plain words, as in the sidebar |

## Architecture
1. **One Precedent?** Yes.
2. **Do the Modules' Precedents hold?** Yes.
3. **First principles?** One reading of a text: its Markdown, its references, its Skills, its hashtags, and its HTML, into one tree. A post draws the tree with its styling. A preview takes the words out of the same tree.
4. **Does today's Architecture support it?** No, so it changes. `cli/src/app/lib/text.ts` holds the reading. `Markdown` draws it, and five calls take words from it: `plainOf` the whole text, `wholeOf` a post without the agents it is sent to, `titleOf` the first line that says something, `saidIn` what its writer says, and `headingsOf` a file's headings.
5. **One simple call?** Yes. Each takes the text, the names of the agents, and the references.

Deleted: `inOneLine`, `plainReferences`, `withLabels`, `chipTitle`, `PlainText`, `firstLine`, and the removers of `saidIn` and `headingsOf`.

**What a preview leaves out** is as today: a row in Activity leaves out the words its writer quotes and code blocks, unless there is nothing else. `wholeOf` keeps them, for the question card and the card over a link, because the question can stand in a quote.

**A hashtag goes only where it labels the post,** which the row shows by itself: at the start of a line, and after the end of a sentence. Inside a sentence it is a word, and stays.

**Time.** Reading a post is most of the work, so a row reads the start of its post up to the end of a paragraph after 500 characters, and goes on only while that gives less than 250 characters of words. A text of only letters and the marks of a sentence is not read at all.

150 second lines still take about 230 ms of processor time the first time, on this Mac under load, where 1.54.0 takes 3. So a press on All, Saved, or Done draws the first 30 rows in its own frame, and the rest right after. Measured in a browser on Jordan's 186 rows, from the press to the drawn list:

| | 1.54.0 | This build |
| --- | --- | --- |
| Mac size | 132 to 159 ms | 72 to 89 ms |
| iPhone size | 181 to 241 ms | 113 to 192 ms |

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
2. A hashtag inside a sentence stays, the question card keeps its quote, a folded part keeps its words, every session name is read the same way, and a long list draws faster than before.
