# The red number goes down as Jordan answers

## Problem
Jordan reads the red number to know how many agents wait on an answer. It said 14 above an Unread list of 4, because it went on counting the threads Jordan had just answered.

Source:
> the fukcing activity number is even wrong @cmod-web-ui
> <cite>Jordan, 12-23, #th_gkeq3w7z7wcz</cite>

## cmod-web-ui
### Capabilities
none
### Precedent
No change.
### API changes
none
### Depends on
No change.

## Overlaps
Whether a row leaves by itself is #th_rwzw72iygzy7's. The number does not depend on it: an answered row that stays no longer counts, as #th_nzhwynglckhm has it in the Board.

## UX changes
```diff
 UX.md, Activity
+## Look at the number on Activity
+Sees: how many threads wait on their answer, in red, and one less at the press of an answer. The browser tab and the app's icon show the same number. With none, how many rows Unread holds, in grey.
+Goes to: stays
```
This is what the number means since 1.44.0. UX.md had no line for it.

Right after an answer, the row of the open thread no longer says "Waits on you", and Done works on it at once.

## Architecture
1. **One Precedent?** Yes.
2. **Do the Modules' Precedents hold?** Yes.
3. **First principles?** One fact, which questions are still open. The number is worked out from it.
4. **Does today's Architecture support it?** Yes. `activityCounts` in `cli/src/shared/activity.ts` counts a question only while it is unread. `answered` in `cli/src/shared/early.ts` takes the question off at the press. `withOpen` shows the open thread's row as it is now, and not as it was.

Undo: publish 1.53.0 again.

## Verification
- **At the press,** on Jordan's live rows with sends blocked, at Mac size: 7, then 6, then 5, in the sidebar and the browser tab alike. 1.53.0 stayed at 8.
- **After a real answer,** on a private Board: 29, then 28, from what the server says once the Board has the reply.
- The app's icon takes the same count in the same line of code as the browser tab. A headless browser has no icon to read. The phone draws the same component.

## Done when
- The red number and the browser tab go down by one at the press of an answer, and stay there once the Board has it.

## Revisions
1. The first design, which made the number every row of Unread.
2. The number keeps the meaning Jordan approved. Checked with a real answer.
