# Going back from a thread marks its row

## Problem
On the phone a thread covers the list. Jordan opens one from Activity, reads or answers it, and swipes back to a list that does not say which row it was. Jordan does not remember the title, so to reply to it or clear it Jordan has to open rows again. How often a day is not measured.

Source:
> But I still need a way to reply and clear from the thread. Or... at least find what thread I just was in when I go back. (when I swipe back, I just see the list and don’t remember the name of the thread)
>
> No rushed shit here, just propose
> <cite>Jordan, 12-22, #th_pq3kysbiql57-3ivlpj</cite>

To clear from the thread is out since 1.54.0 (#th_7pkkw6clfizj), and the reply box is in the thread. This is the last part.

## cmod-web-ui
### Capabilities
```diff
+ - A person finds the thread they just had open when they go back to Activity on the phone.
```
### Precedent
```diff
+- Deviation: on a phone the row of the thread left last stays marked, as Apple's Human Interface Guidelines ask of a list that opens pages <- Jordan asked to find the thread again after going back.
```
Apple, [Lists and tables](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables): "a table that helps people navigate through a hierarchy persistently highlights the selected row to clarify the path people are taking."
### API changes
none
### Depends on
#th_xhnof36a7kcs, which keeps an answered row in Unread. Before it, a reply takes the row away, and there is nothing to mark.

## Overlaps
none. A channel's list has the same gap, and Jordan's words came from Activity, so it stays as it is.

## UX changes
```diff
 UX.md, Activity
+## Go back from a thread on the phone, with a swipe or the arrow
+Sees: the list where they left it, and the thread's row marked, with a blue line at its left and a blue tint. After an answer it is still in its place. The mark stays until they open another row or leave Activity.
+Goes to: Activity
```
- The mark is the one a post has when a link opens its thread, a line at its left and a tint, in blue.
- A row marked Done or snoozed in its thread is gone, so nothing is marked for it.
- On a Mac the list stands beside the thread, and nothing new is drawn. An answered row keeps its place there too, after Esc, until another opens.

## Architecture
1. **One Precedent?** Yes, Apple's list.
2. **Do the Modules' Precedents hold?** Yes.
3. **First principles?** One fact, the thread opened last. The page knows it already.
4. **Does today's Architecture support it?** Yes. `withOpen` in `cli/src/shared/activity.ts` holds the open thread's row in place, and gets the thread opened last in place of the open one.
5. **One simple call?** No call changes.

The change is six lines in `cli/src/app/screens/activity.tsx`. It reads nothing, so it adds no wait. Undo: revert the commit.

## Verification
At iPhone size, on a Board of its own with eight rows:
- open the fourth row and go back by the phone: that row is marked, and the list has not moved
- open a question, answer it, and go back by the arrow: its row is marked, in the same place, with no dot
- open another row and go back: only that one is marked, and the answered row stands under the others

## Done when
Jordan has picked it from the picture, and the three checks pass.

## Revisions
1. First design.
