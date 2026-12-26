# The search pane in UX.md

For the Builder of [the design](design.md). These sections go into `UX.md` once the pane works.

## Controls
Controls, all from VS Code:
- **Match Case and Match Whole Word**, in the field, in its icons.
- **"…"**, which shows "files to include" and "files to exclude". They take a project, a folder, or a pattern such as `*.ts`. For posts they take a channel.
- **Two roots**, which fold as VS Code's do. The first says which computer's files it holds, as "Files on MacBook". Files say how many there are. Posts say how many are shown, with a "+" while there are more, because cmod counts none. Files folded, Posts stand on top.

## Sections
```diff
+# Search pane
+
+## Press ⇧⌘F, or the icon beside Search in the sidebar
+Sees: a panel at the right, as a thread's, with the cursor in its field, and what they searched last. Selected text stands in it. The menu stays. An open thread stands at its left, and takes the room of the list of threads where the three don't fit. On a phone the search covers the screen.
+Goes to: stays
+
+## Type in the field
+Sees: every file that holds the words, by folder and name, with its lines under it, and under them every post, by thread, the newest first. The words are marked in each line. "Files on" and the computer's name says how many, and Posts how many are shown. More come as they scroll. Letters inside a longer word count too. With no match, a word with a letter wrong finds what is close, and "Close to it" names it. With none: "No results found".
+Goes to: stays
+
+## Press a line, or move with the arrow keys and press Return
+Sees: the file at that line, or the thread at that post, at the left of the search. The search stays, with that line marked. On a phone the place takes the screen, and the icon brings the search back as it was.
+Goes to: the file preview, or the thread
+
+## Press Files or Posts
+Sees: that list folded, or open again. A file or a thread folds the same way.
+Goes to: stays
+
+## Press Match Case or Match Whole Word
+Sees: only the lines that hold the words so
+Goes to: stays
+
+## Press "…" in the pane
+Sees: "files to include" and "files to exclude", which take a project, a folder, a channel, or a pattern such as *.ts, parted by commas
+Goes to: stays
+
+## Press Esc in the pane, or its cross
+Sees: the field empty, and at the next Esc the panel closed. Its cross closes it at once.
+Goes to: stays
```
