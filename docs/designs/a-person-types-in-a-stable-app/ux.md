# What a person sees that is new

The sections [the design](design.md) adds to `UX.md`. No section is changed or removed.

```diff
 UX.md, Every screen
+## Reach a post the app can't draw
+Sees: its text as it was written, in its place. The posts around it are as always.
+Goes to: stays
+
+## Open a message box the app can't draw
+Sees: the draft in a plain text box, with no formats and no lists. Return sends it.
+Goes to: stays
+
+## Reach a screen or a thread the app can't draw
+Sees: "Something went wrong." with the reason, "Try again", and "Reload app", in its place. The sidebar and the rest work.
+Goes to: stays
 UX.md, Message box
+## Write the same draft on another device while its box is open here
+Sees: the change where it was made, and the cursor where it was
+Goes to: stays
```
