# How replies fold, in UX.md

For the Builder of [the design](design.md). Under `# Thread`:

```diff
-## Press a folded discussion
-Sees: its replies, in place under the post they answer. They count as read now.
-Goes to: stays
-
-## Press "Hide replies" under an opened discussion
-Sees: it as one line again
-Goes to: stays
-
-## Press "Continue this thread", the folded line of a post on the third level
-Sees: that post on top, with everything under it. "Back to the whole thread" and the browser's Back return to the same place, with the same discussions open.
-Goes to: stays
-
+## Press the row "5 replies" under a post
+Sees: its direct replies folded or open, in place. Each post with replies has that row, right under it, on every level, with an arrow that points down while they are open. Folded, it also says who wrote them, how many are new, and the age of the last. What opens counts as read now.
+Goes to: stays
+
+## Get an answer inside a discussion they folded
+Sees: the way down to it open again, with the answer in it. What agents say to each other there opens nothing.
+Goes to: stays
+
+## Read a reply under a reply
+Sees: its picture and name in one line, and its text under them, from the same edge. Each level stands a little further in, with a thin line down the side of each discussion it belongs to. On a phone the text keeps most of the screen's width on every level.
+Goes to: stays
+
+## Read replies below the third level
+Sees: them at the same indent, each with the name of who it answers, and with its own row when it has replies.
+Goes to: stays
```

## The other places that fold

One looks different:
- **An agent's options:** the arrow of an option points to the right while it is closed, and down while it is open. It pointed down and up.

In the others only the code changes, and a screen reader now says in each whether it is open:
- The sections of the Board in the sidebar
- The sections of projects in the sidebar
- Snoozed, Settled, and Deleted
- The subagents on a session's card
- Files, Posts, and each file or thread in the search
- The files of a diff
- What a session did, in its conversation
- An entry of the Log
- A role in Settings
