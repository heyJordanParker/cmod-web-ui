# A file dropped anywhere lands in the box: Shaping

## Questions

1. Add, remove, refactor, or rewrite? Refactor: the drop moves from each box to the window, and each box's own drop handlers go.
2. Which one system Precedent? T3 Code, which `Precedent.md` names: its whole conversation column takes a file, under the overlay "Drop files to attach" (`WorkspaceFileDropOverlay` in `chat/TimelineOverlays.tsx`).
3. Which project builds the Capability? cmod-web-ui, in the page alone. No server change.

## Energy level

Small: one listener, one store, one overlay, and the frames.

## Requirements

| R | Requirement | Status | Source |
|---|-------------|--------|--------|
| R0 | A file dropped anywhere in the app lands in a message box, and the browser never opens it | Core goal | "drag & drop should work over the entire app; right now if I drop incorrectly, my browser opens the image" |
| R1 | The person sees which box takes the file before they let go | Must-have | Implied by R0: a drop beside a box must not land in a box they did not mean |
| R2 | A file dropped on a box lands where it fell, with its pill, its list row, and undo, as today | Must-have | UX.md, "Paste a file, or drop one on the box" |
| R3 | One way to take a dropped file | Must-have | One way, one name |

## Boundaries

- X1: No R without a quoted source, so no Capability nobody asked for.
- X2: No R for a case nobody ever hit.
- X3: The R list of the picked shape is frozen, and a change to it starts here.
- X4: The simplest shape that passes every R wins.
- X5: Every UX R passes the principle that only excellent UX ships.
- X6: The fit check names the Problem the request solves.
- X7: The agent picture picker keeps its own drop, because a picture there is no message.
- X8: Dragging a channel or a project to reorder it carries no file, and stays as it is.

## Shapes

### A: The window takes the file and hands it to one box (Slack's window drop)

| Part | Mechanism | Flag |
|------|-----------|:----:|
| A1 | A window listener for drags that carry `Files` cancels the browser's default, beside each box's own `onDropCapture`, which stays | |
| A2 | A store of boxes, each with its `add` and the name of where it posts | |
| A3 | The box under the pointer, else the box in the column under the pointer, else the one that last held the cursor | |
| A4 | An overlay "Drop to attach to #general" over the target's column | ⚠️ Slack's words are from memory, not seen |
| A5 | No box on screen: the files open a new message or a new session | |
| A6 | Frames take no pointer during a drag, and the artifact script cancels file drops | ⚠️ |

### B: The drop follows the pointer, with one window listener (T3 Code's column drop)

| Part | Mechanism | Flag |
|------|-----------|:----:|
| B1 | One window listener, in the capture phase, takes every drag that carries `Files` and cancels the browser's default. Each box's own `onDragOver`, `onDragLeave`, and `onDropCapture` go; `onPaste` stays. Inside `[data-takes-files]` (the picture picker) it does nothing | |
| B2 | Each composer card registers its `add(files, at)` | |
| B3 | The card under the pointer, else in the `data-drop-area` under the pointer the focused box or the last one, else outside every area the focused box, the top pane's, or the screen's. Only a box a person can see counts | |
| B4 | T3's overlay, "Drop files to attach", over the chosen area, and today's highlight on the card | |
| B5 | No box in view: the overlay says "Drop to start a new message" or "a new session", and the drop puts the files in that draft and opens it. A plain text box after an error takes them the same way | |
| B6 | Frames take no pointer during a drag, and the artifact script cancels file drops | ⚠️ |

## Fit check

Problem: a file dropped beside the message box opens in the browser, and the person leaves their thread.

| R | Requirement, in full | Status | CURRENT | A | B |
|---|----------------------|--------|:-------:|:-:|:-:|
| R0 | A file dropped anywhere in the app lands in a message box, and the browser never opens it | Core goal | ❌ | ✅ | ✅ |
| R1 | The person sees which box takes the file before they let go | Must-have | ❌ | ✅ | ✅ |
| R2 | A file dropped on a box lands where it fell, with its pill, its list row, and undo, as today | Must-have | ✅ | ✅ | ✅ |
| R3 | One way to take a dropped file | Must-have | ✅ | ❌ | ✅ |

Notes:
- CURRENT R0, R1: `useAttachments` in `cli/src/app/components/attach.tsx` gives its drop handlers only to the composer card, so the browser takes every other drop.
- A R3: the window listener and each box's `onDropCapture` both take files, so there are two ways.
- A window with no box, such as ⌘K or a zoomed picture, refuses the file in both shapes, so nothing opens and nothing lands behind it.

## Spike

Frames (A6, B6): a drag that enters the window straight over an artifact or a PDF preview never reaches the window. The design proves in Chrome and Safari that `pointer-events: none` on every frame during a drag lets the window take it.

## Pick

B. It passes every R, it copies the Precedent this app already names, with its words, and it leaves one way to take a file.
