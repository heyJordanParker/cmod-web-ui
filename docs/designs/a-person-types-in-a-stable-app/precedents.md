# What each app does, and where this one differs

For [the design](design.md).

## The box, what reads for it, and how both fail: VS Code

Read in `microsoft/vscode` on 12-25:
- **The editor alone holds the open text,** as a model with a version. Nothing around it holds a copy.
- **What reads a text runs elsewhere.** Extensions run in a host of their own, so that "misbehaving extensions should not impact the user experience", and word suggestions in a worker.
- **An answer counts for one version.** `suggestModel.ts` drops one for an older text.
- **A slow answer is left behind.** `editorWorkerService.ts` races its worker against one second.
- **A crashed host starts again by itself,** in `nativeExtensionService.ts`, and the editor stays.

One part differs: VS Code says that its host crashed, and the plain form says nothing <- "I don't want 'something went wrong'".

What stays our own in the box, each through an option Tiptap gives for it:
- **Names with spaces, and a cursor inside a name,** in the reader <- "put the cursor here @ja|r and press tab"
- **A chip edited letter by letter,** as a mark <- "IF I deleted any of the tag's actual symbols"
- **The order of the list,** in the reader <- "AGENTS which should be the most common & highest weight tag"
- **The place of the list,** in `render` <- "completely hide the input"

## The app around it: T3 Code

- **`RenderErrorBoundary`,** which draws a stand-in for one part. T3 Code's screen with "Something went wrong." is not copied <- "I don't want 'something went wrong'".

Two parts of T3 Code stay out. Its React Compiler changes when every screen draws, and no slow letter came from that. Its conversation draws only the rows near the screen, and ours draws all of them, so a link and the browser's own search reach every one. [measured.md](measured.md) holds both runs.
