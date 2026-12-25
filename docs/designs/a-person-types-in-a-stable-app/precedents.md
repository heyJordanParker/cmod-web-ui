# What each app does, and where this one differs

For [the design](design.md).

## The box: Signal Desktop

Its box is `ts/components/CompositionInput.dom.tsx`, built on the editor Quill as ours is on ProseMirror.
- **The editor alone holds the open text.** The draft is read once, as the box opens. The code says that later changes come "through mutating the quill state directly instead of through props".
- **A letter goes out by one call,** and the draft is saved 100 ms later.
- **A change from outside comes in by a call:** `setContents` for an edit begun, `reset` after a send.
- **An error in one message stays there.** `Timeline.dom.tsx` puts an error boundary around each, which says "Couldn't display this message."

Two parts differ:
- **A draft from another device enters the open box** as one edit, because Signal syncs no drafts <- Jordan approved drafts on every device.
- **What can't be drawn shows as plain text,** as T3 Code's code blocks do <- he can still read it, and answer.

What stays our own in the box, each through an option Tiptap gives for it:
- **Names with spaces, and a cursor inside a name,** in `findSuggestionMatch` <- "put the cursor here @ja|r and press tab"
- **A chip edited letter by letter,** as a mark <- "IF I deleted any of the tag's actual symbols"
- **The order of the list,** in `items` <- "AGENTS which should be the most common & highest weight tag"
- **The place of the list,** in `render` <- "completely hide the input"

## The app around it: T3 Code

- **The React Compiler.** T3 Code builds with `react({ compiler: true })`, so its source keeps no value by hand. Ours has its `sidebar.tsx` without that build. So each change makes a new shared value at the top of the page, and React walks all of it, 86,000 parts in the measured thread.
- **`content-visibility`.** T3 Code sets it on the rows of its long lists, so the browser leaves out the layout of those off the screen. Our thread has it on no post.
- **`RenderErrorBoundary`,** and the error screen of its root route, with "Something went wrong.", "Try again", and "Reload app".
