# Spike: a file dragged in straight over a frame

Each drag in straight over a frame:

```text
Chromium's PDF viewer                 -> a new tab with the picture
the same, inside a page of ours       -> a new tab with the picture
a sandboxed frame, no script          -> a new tab with the picture
a sandboxed frame with the script     -> app: drag, drop f.png 183551 bytes
```

Each page filled the tab with one frame, and CDP's `Input.dispatchDragEvent` dragged a 183,551-byte picture in at its middle. The top page heard nothing in the first three. Only a frame whose own script cancels the drop keeps the app, and `postMessage` carries the `File` whole across the sandbox.

Revision 3 added one page: a PDF frame 24 px from the window's edge, whose top page sets the frame to take no pointer at `dragenter`. A drag in at that edge and then over the PDF reached the app (`enter`, `drop f.png:183551`), and Ardia opened no tab.

Revision 4 put the app around a PDF in Chromium's viewer, with a clear cover over it. Fresh, a drag in straight over the PDF reached the app (`dragenter`, `drop f.png`). After the pointer was on the PDF, which lifts the cover, and then left the window at its left, top, and bottom, the page heard `mouseleave`, the cover came back, and the same drag reached the app all three times. Ardia opened no tab. Without the cover coming back, the drag opened the picture in a new tab.
