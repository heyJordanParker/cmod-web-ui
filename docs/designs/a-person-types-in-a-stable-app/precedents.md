# What each app does, and where this one differs

For [the design](design.md).

## The box, its limits, and how it fails: VS Code

Read in `microsoft/vscode` on 12-25:
- **The editor alone holds the open text,** as a model with a version. Nothing around it holds a copy.
- **What can be suggested is gathered apart, once.** `completionModel.ts` then matches and ranks it on the page's own thread, at each letter.
- **Each match stops at a length.** `filters.ts` reads at most 128 letters of a word.
- **An error in a listener ends there,** in `errors.ts`, and the editor stays.

Two parts differ:
- A text of any length is drawn with its look, where `markdownRenderer.ts` cuts a small text, such as the box over a word, at 100,000 letters <- a post and a linked file are read whole.
- Nothing says that a part failed, where VS Code shows a notice <- "I don't want 'something went wrong'".

What stays our own in the box, each through an option Tiptap gives for it:
- **Names with spaces, and a cursor inside a name,** in `known.ts` <- "put the cursor here @ja|r and press tab"
- **A chip edited letter by letter,** as a mark <- "IF I deleted any of the tag's actual symbols"
- **The order of the list,** in `known.ts` <- "AGENTS which should be the most common & highest weight tag"
- **The place of the list,** in `render` <- "completely hide the input"

## The app around it: T3 Code

- **`RenderErrorBoundary`,** which draws a stand-in for one part. T3 Code's screen with "Something went wrong." is not copied <- "I don't want 'something went wrong'".

Two parts of T3 Code stay out. Its React Compiler changes when every screen draws, and no slow letter came from that. Its conversation draws only the rows near the screen, and ours draws all of them, so a link and the browser's own search reach every one. [measured.md](measured.md) holds both runs.
