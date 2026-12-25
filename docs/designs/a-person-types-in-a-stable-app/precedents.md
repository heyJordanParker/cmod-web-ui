# What each app does, and where this one differs

For [the design](design.md).

## The box: Signal Desktop

Its box is `ts/components/CompositionInput.dom.tsx`, built on the editor Quill as ours is on ProseMirror.
- **The editor alone holds the open text.** The draft is read once, as the box opens. The code says that later changes come "through mutating the quill state directly instead of through props".
- **A letter goes out by one call,** and the draft is saved 100 ms later.
- **A change from outside comes in by a call:** `setContents` for an edit begun, `reset` after a send.
- **An error in one message stays there.** `Timeline.dom.tsx` puts an error boundary around each, which says "Couldn't display this message."

These parts differ:
- **A draft from another device enters the open box** as one edit, because Signal syncs no drafts <- Jordan approved drafts on every device.
- **What can't be drawn shows as plain text,** as T3 Code's code blocks do <- he can still read it, and answer.

A third part differs: **the search for names runs in a worker,** as VS Code's language services do, where Signal searches on the page <- "categorically impossible".

What stays our own in the box, each through an option Tiptap gives for it:
- **Names with spaces, and a cursor inside a name,** in the worker <- "put the cursor here @ja|r and press tab"
- **A chip edited letter by letter,** as a mark <- "IF I deleted any of the tag's actual symbols"
- **The order of the list,** in the worker <- "AGENTS which should be the most common & highest weight tag"
- **The place of the list,** in `render` <- "completely hide the input"

## The app around it: T3 Code

- **`RenderErrorBoundary`,** which draws a stand-in for one part. T3 Code's screen with "Something went wrong." is not copied <- "I don't want 'something went wrong'".

Two parts of T3 Code stay out. Its React Compiler changes when every screen draws, and no slow letter came from that. Its conversation draws only the rows near the screen, and ours draws all of them, so a link and the browser's own search reach every one. [measured.md](measured.md) holds both runs.
