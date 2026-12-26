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
+Sees: its replies folded or open, in place. Each post with replies has that row, right under it, with an arrow that points down while they are open. Folded, it also says who wrote them, how many are new, and the age of the last. Opening a discussion opens all of it, and it counts as read now.
+Goes to: stays
+
+## Read replies below the third level
+Sees: them at the same indent, in one list, each with the name of who it answers. The row of the post on the third level folds them all.
+Goes to: stays
```
