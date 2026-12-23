# Going back from a thread marks its row

## Problem
On the phone a thread covers the list. Jordan opens one from Activity, reads or answers it, and goes back to a list that does not say which row it was. Jordan does not remember the title, so has to open rows again. How often a day is not measured.

What 1.54.2 does, run at iPhone size:
- After the phone's own back, the row has a blue line 2 pixels wide at the edge of the screen, and no tint. 1.49.0, which was out when Jordan wrote, has the same line in its code.
- After the arrow, no row has it.
- After an answer, the row is gone from Unread, so nothing is marked.
- After news, the row can have moved off the screen, with its line.

Which of these Jordan met is not known. The change closes all four.

Source:
> But I still need a way to reply and clear from the thread. Or... at least find what thread I just was in when I go back. (when I swipe back, I just see the list and don’t remember the name of the thread)
>
> No rushed shit here, just propose
> <cite>Jordan, 12-22, #th_pq3kysbiql57-3ivlpj</cite>

"Or... at least" makes this the smaller wish. The larger one is out since 1.54.0: the check above a thread clears it (#th_7pkkw6clfizj), and the reply box is in the thread. So the Proposal tells Jordan that first, and offers to leave this out.

## cmod-web-ui
### Capabilities
```diff
+ - A person finds the thread they just had open when they go back to Activity on the phone.
```
### Precedent
```diff
+- Deviation: on a phone the row of the thread opened last stays marked, where an iPhone's own list clears its mark as you come back <- Jordan asked to find the thread again after going back.
```
On an iPhone, UIKit's list clears its mark when it comes back on the screen, by default: [clearsSelectionOnViewWillAppear](https://developer.apple.com/documentation/uikit/uitableviewcontroller/clearsselectiononviewwillappear). A mark that fades as the list appears is easy to miss, and Jordan has to find the row, so it stays.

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
+Sees: the row they opened, marked with a blue line at its left and a blue tint. The list is where they left it, and moves only when news took that row off the screen. After an answer the row is still in its place. After a link to a thread with no row, the row they came from is marked. The mark stays until they open another row or leave Activity.
+Goes to: Activity
```
- The mark is today's line, 3 pixels wide in place of 2, with a tint over the whole row.
- A row marked Done or snoozed in its thread is gone, so nothing is marked for it.
- On a Mac nothing new is drawn. One thing changes: after Esc, a row they answered keeps its place until another opens. Before, it moved down at Esc.

## Architecture
1. **One Precedent?** Yes, Linear's Inbox, with one deviation from an iPhone's list.
2. **Do the Modules' Precedents hold?** Yes.
3. **First principles?** One fact, the row opened last. The page knows it already, and a thread with no row does not change it.
4. **Does today's Architecture support it?** Yes. `withOpen` in `cli/src/shared/activity.ts` holds the open thread's row in place, and gets the thread opened last in place of the open one.
5. **One simple call?** No call changes.

Going back scrolls the list only as far as the marked row needs to be on the screen. The change is ten lines in `cli/src/app/screens/activity.tsx`. It reads nothing, so it adds no wait. Undo: revert the commit.

## Verification
At iPhone size, on a private Board, going back by the phone and by the arrow, with the browser's scroll anchoring on and off. In each case one row is marked, it is whole on the screen, and it is the right one:
- 16 rows, open one in the middle
- the open thread's agent tags Jordan again, so its row moves to the top
- seven other threads get news, so the row moves down by seven
- a link in the thread opens a thread with no row, then back to the list

With eight rows: answer a question and go back by the arrow, and its row is marked in its place, with no dot. Open another and go back, and only that one is marked.

Not tested: a finger on an iPhone.

## Done when
Jordan has picked it from the picture, and the checks pass.

## Revisions
1. First design.
2. Today's line is described. The marked row comes onto the screen after news, a link to a thread with no row keeps the mark, and the Mac's one change is named.
