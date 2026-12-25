# What a person sees that is new

The sections [the design](design.md) adds to `UX.md`. No section is changed or removed.

```diff
 UX.md, Every screen
+## Reach a part of a screen the app can't draw
+Sees: everything it holds as plain text, in its place: a post as its writer sent it, a channel as the title of each thread, a list as one line for each row. A line opens what its row opened. The parts around it work as always. Nothing says that something went wrong, and no part looks empty while it holds something.
+Goes to: stays
+
+## Open a message box the app can't draw
+Sees: the text in a plain text box, with no formats and no lists. Return sends it.
+Goes to: stays
 UX.md, Message box
+## Write the same draft on another device while its box is open here
+Sees: the change where it was made, and the cursor where it was
+Goes to: stays
```
