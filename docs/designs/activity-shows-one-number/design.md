# The number beside Activity is red, and is the length of Unread

## Problem
Jordan looks at the red number beside Activity to know that something is there. In 1.53.0 it said 14 above an Unread list of 4. In 1.53.1 it turned grey once nothing waited on an answer, with a row still in Unread.

Source:
> the fukcing activity number is even wrong @cmod-web-ui
> <cite>Jordan, 12-23, #th_gkeq3w7z7wcz</cite>

> WHY THE F*CK IS THE RED GONE NEXT OT THE F*CKING ACTIVITY? I EXPLICITLY FUCKIGN SAID THAT ONE SHOULD FUCKIGN STAY?
> <cite>Jordan, 12-23, #th_gkeq3w7z7wcz-48rgpj</cite>

> make sure this is PRECEDENTED & sensible.
>
> ...
> <cite>Jordan, 12-23, #th_gkeq3w7z7wcz-48wfpj</cite>

> We have ONE fcuking red badge, next to the f*cking activity.
> <cite>Jordan, 12-23, #th_r5x3egun4icv</cite>

## cmod-web-ui
### Capabilities
none
### Precedent
Slack's Activity, which the Board already copies. Slack's help says: "By default, the Activity icon and Slack app icon (if enabled) will show a numbered badge for every unread notification." ([Triage notifications from the Activity tab](https://slack.com/help/articles/45573197224467-Triage-notifications-from-the-Activity-tab--legacy-)). One number, for everything unread, the same beside Activity and on the app's icon. A reaction adds nothing to it there, and adds no row here.

Two numbers in one place, one red for questions and one grey for the rest, is in neither Slack's help nor Linear's. It was mine, and it goes. Slack's page names no color. Red is Jordan's order.
### API changes
none
### Depends on
No change.

## Overlaps
Whether a row leaves by itself is #th_rwzw72iygzy7's. The number counts the rows Unread holds, whatever makes one leave.

## UX changes
```diff
 UX.md, Activity
 ## Look at the number on Activity
-Sees: how many threads wait on their answer, in red, and one less at the press of an answer. The browser tab and the app's icon show the same number. With none, how many rows Unread holds, in grey.
+Sees: how many rows Unread holds, in red, and one less as a row leaves Unread. The browser tab and the app's icon show the same number. With an empty Unread, no number.
 Goes to: stays
```
A row that waits on an answer still says so by its orange label, and stands on top.

## Architecture
1. **One Precedent?** Yes, Slack's Activity, named above.
2. **Do the Modules' Precedents hold?** Yes.
3. **First principles?** One fact, which rows are unread. The number is worked out from it.
4. **Does today's Architecture support it?** Yes. `unreadCount` in `cli/src/shared/activity.ts` takes the place of the two counts of `activityCounts`, for the sidebar, the browser tab, the icon, the Unread tab, and "Mark all as read".
5. **One simple call?** Yes, `unreadCount`.

The sensible part, on Jordan's live rows at #time:2026-12-23T10:47Z: 1.53.1 showed a red 1 above an Unread tab that said 5. With this design both say 5.

Undo: publish 1.53.1 again.

## Verification
On Jordan's live rows with sends blocked, at Mac and phone size: the red number, the browser tab, and the Unread tab say the same, and the number is red with no question open.

## Done when
- With one row in Unread and no question open, the number beside Activity is a red 1.
- The red number, the Unread tab, and the browser tab always say the same.

## Revisions
1. The number was every row of Unread.
2. The number was red for what waits on an answer, and grey for the rest.
3. The number is red and is every row of Unread, by Jordan's words on 1.53.1, and Slack's Activity is its Precedent.
