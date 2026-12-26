# The search pane in UX.md

For the Builder of [the design](design.md). These sections go into `UX.md` once the pane works.

## Controls
Controls, all from VS Code:
- **Match Case and Match Whole Word**, in the field, in its icons.
- **"…"**, which shows "files to include" and "files to exclude". They take a project, a folder, or a pattern such as `*.ts`. For posts they take a channel.
- **Two roots**, which fold as VS Code's do. The first says which computer's files it holds, as "Files on MacBook". Files say how many there are. Posts say how many are shown, with a "+" while there are more, because cmod counts none. Files folded, Posts stand on top.

It differs from VS Code in three places. Posts are a second root, because Jordan wants everything searched. Replace is out, because the app changes no file. Regular expressions are out, because he asked for fuzzy, and such a pattern takes each letter as typed.

## Where things open
- **One place at the right.** The thread and the search are panes, and both open there. The newest lies on top.
- **Closing one shows the one under it**, with its text and its place kept. That holds for a second thread too: a post opened from the search leaves the thread he read before under both, and it comes back with its channel and its place.
- **One width.** He drags it once for every pane.
- **A file is a pane too, at the left**, over the menu and the list, as he asked for it on 12-21: "a pane overlaps the sidebar". He reads it beside the thread that links it, so it has its own place. It follows the same rules: the same bar, the same Esc, and closing it shows what it covered. A post opened from the search leaves it where it is.
- **On a phone** each covers the screen, and the arrow goes back to the one under it.

## Sections
```diff
+# Pane
+
+What opens over a screen: a thread or the search at the right, and a file at the left, over the menu and the list. Each has the same bar, and those at the right are as wide as they drag them.
+
+## Open a thread or the search while the other is open
+Sees: it over the other, at the same place. The other keeps its text, its place, and what was open in it.
+Goes to: stays
+
+## Open a post from the search while a thread lies under it
+Sees: the post's thread over the search. The thread they read before waits under both, and an open file stays at the left.
+Goes to: the thread
+
+## Close a pane, with its cross or Esc
+Sees: the one under it as they left it, or the screen when there is none. A thread that waited comes back with its channel, at the line they read. On a phone the arrow at the left closes it.
+Goes to: stays
+
+# Search pane
+
+## Press ⇧⌘F, or the icon beside Search in the sidebar
+Sees: a pane at the right, with the cursor in its field, and what they searched last. Selected text stands in it. An open thread lies under it, and the menu stays. On a phone the search covers the screen.
+Goes to: stays
+
+## Type in the field
+Sees: every file that holds the words, by folder and name, with its lines under it, and under them every post, by thread, the newest first. The words are marked in each line. "Files on" and the computer's name says how many, and Posts how many are shown. More come as they scroll. Letters inside a longer word count too. With no match, a word with a letter wrong finds what is close, and "Close to it" names it. With none: "No results found".
+Goes to: stays
+
+## Press a line, or move with the arrow keys and press Return
+Sees: the file at that line, over the menu and the list, with the search beside it and that line marked. A post opens in its thread, over the search. Closing the thread shows the search as it was.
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
+Sees: the field empty, and at the next Esc the pane closed. Its cross closes it at once.
+Goes to: stays
```
