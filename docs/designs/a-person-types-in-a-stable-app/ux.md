# What a person sees that is new

The sections [the design](design.md) adds to `UX.md`. No section is changed or removed.

```diff
 UX.md, Every screen
+## Reach a part of a screen the app can't draw
+Sees: its plain form in its place: a post as the text its writer sent, a row as its title, a channel or an agent as its name. Links and the parts around it work as always, and nothing says that something went wrong.
+Goes to: stays
+
+## Open a message box the app can't draw
+Sees: the draft in a plain text box, with no formats and no lists. Return sends it.
+Goes to: stays
 UX.md, Message box
+## Write the same draft on another device while its box is open here
+Sees: the change where it was made, and the cursor where it was
+Goes to: stays
```
