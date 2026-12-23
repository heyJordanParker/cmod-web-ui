# Activity shows one number

## Problem
Jordan reads the red number to know how much is left. It said 14 above an Unread list of 4, and at rest it said 9 where Unread held 16.

Source:
> the fukcing activity number is even wrong @cmod-web-ui
> <cite>Jordan, 12-23, #th_gkeq3w7z7wcz</cite>

## cmod-web-ui
### Capabilities
none
### Precedent
Linear's Inbox, which Activity copies, has one unread count for the sidebar and the list.
### API changes
none
### Depends on
No change.

## Overlaps
Whether a row leaves by itself is #th_rwzw72iygzy7's. The number follows the list, whatever that decides.

## UX changes
```diff
 UX.md, Activity
+## Look at the number on Activity
+Sees: how many rows Unread holds, in red. The browser tab and the app's icon show the same number.
+Goes to: stays
```
Right after an answer, the row of the open thread no longer says "Waits on you", and Done works on it at once.

## Architecture
1. **One Precedent?** Yes.
2. **Do the Modules' Precedents hold?** Yes.
3. **First principles?** One fact, which rows are unread. The number is worked out from it, once.
4. **Does today's Architecture support it?** Yes. `unreadCount` in `cli/src/shared/activity.ts` replaces `activityCounts`, which counted two things. `withOpen` takes the row as it is now and not as it was. `answered` in `cli/src/shared/early.ts` takes the question off at the press.

Undo: publish 1.53.0 again.

## Verification
Two answers in a row on Jordan's live rows, with sends blocked. The red number, the Unread tab, and the browser tab said 16, then 15, then 14, all three alike. 1.53.0 stayed at 8 beside a list of 19 and 18 rows.

## Done when
- The red number, the browser tab, and the app's icon each show how many rows Unread holds, also right after a reply.

## Revisions
1. The first design, built in 6b368af.
