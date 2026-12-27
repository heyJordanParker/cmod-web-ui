# A thread follows a sent reply to its end: Frame

## Source

> I didn't get the full scroll to the bottom after posting to a thread; sort it out

Jordan, in @th_wdwg3kfsiwbl, with a screenshot: his reply "one, what is "board-ship"? and since when do we have such a poorly named CLI?" stands as the last post above the message box, with its first paragraph in view and the rest of the reply under the box.

## Problem

Jordan answered a Proposal in its thread with a reply of several paragraphs, pressed Return, and saw only its first paragraph. To read what he sent, and what came after it, he had to scroll by hand. A spike shows the cause: the page lets go of the end when the thread grows between its own scroll to the end and the scroll event that follows it.

## Outcome

Each reply Jordan sends from a thread's box stands whole at the end of its thread, and a miss names its own cause.
