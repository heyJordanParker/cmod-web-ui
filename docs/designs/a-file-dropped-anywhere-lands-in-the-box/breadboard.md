# A file dropped anywhere in the app lands in the message box: Breadboard

Detail B of shape B in `shaping.md`, for `design.md`.

| # | Place | Description |
| --- | --- | --- |
| P1 | The app | every screen with its sidebar and panes |
| P2 | A window | Forward with its box, or ⌘K and an open picture with none |
| P3 | A new message or session | the screen with the box the files open |

| # | Place | Component | UI affordance | Control | Wires Out | Returns To |
| --- | --- | --- | --- | --- | --- | --- |
| U1 | P1 | shell.tsx | DropOverlay, "Drop files to attach" | render | | |
| U2 | P1 | composer.tsx | the lit card | render | | |
| U3 | P1 | Composer | the pill and the list row | render | | |
| U4 | P1 | DropOverlay | "Drop to start a new message" or "a new session" | render | | |
| U5 | P2 | browser | the cursor that takes nothing | render | | |
| U6 | P3 | Composer | the new box with the files | render | | |

| # | Place | Component | Code affordance | Control | Wires Out | Returns To |
| --- | --- | --- | --- | --- | --- | --- |
| N1 | P1 | lib/drop.ts | `followDrops` dragover | observe | N2 | S1 |
| N2 | P1 | lib/drop.ts | pick | call | | N1 |
| N3 | P1 | lib/drop.ts | `followDrops` drop | observe | N4, N6 | |
| N4 | P1 | attach.tsx | `useAttachments` add | call | N5 | |
| N5 | P1 | box.ts | `put` | call | | U3 |
| N6 | P1 | lib/drop.ts | no box: navigate | call | S2 | P3 |
| N7 | P1, P3 | lib/drop.ts | `registerBox` | call | N4 | S1 |
| N8 | P1 | artifacts.ts | the frame's file drag | observe | N1 | |
| N9 | P1 | lib/drop.ts | dragleave out of the window, or dragend | observe | | S1 |

| # | Place | Store | Description |
| --- | --- | --- | --- |
| S1 | P1 | `useDrop` boxes, over | the boxes, and where a dragged file goes; U1, U2, U4, and the root's `data-dragging-files` read it |
| S2 | P1 | `useDrop` waiting | the files a new box takes once it registers |
