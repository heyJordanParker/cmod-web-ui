# A row stays in Activity until you clear it, and the Board says why it is there

## Problem

Rows leave Jordan's Activity that he did not clear: after he replies and opens another thread, after he reacts, and when an agent closes the thread. He loses track of what he handled. Source, in #th_rwzw72iygzy7:

> Also why the F*CK do web activity inbox sessions automatically go away. IS THIS F*CKING MANUAL OR IS THIS F*CKING NOT MANUAL?
> I explicitly said this is fine as manual. WHY THE F*CK IS THIS IGNORED & THE OPPOSITE FUCKIGN BUILT? F*CKING MONKEY.
> <cite>Jordan, 12-23, #th_r5x3egun4icv</cite>

> So replies don’t auto clear. This is not a bad idea.
> <cite>Jordan, 12-22, #th_pq3kysbiql57-3ivlpj</cite>

The rule for it is written twice, in the Board and in the web app, so one change has to be made in both. The Board gets it in #th_nzhwynglckhm, and this design deletes the web app's copy.

The same copy hides replies from him. Jordan follows a thread he posted, and none of its replies reach Activity. The web app cannot tell that follow from an automatic one, so it hides both. It also reads every thread of his inbox to work out for itself why a row is there, which post put it there, and what it asks. cmod 33.13.0 says all of it now, so the same rule stands in two programs, and they can drift apart.

Source: #th_xhnof36a7kcs, from the Proposal Jordan approved in #th_a2fcilq7wtid-363lpj.

They agree today. I read his whole inbox both ways on 33.13.0, on 12-23:

| | The web app's own rule | cmod |
| --- | --- | --- |
| Rows that are not Done | 37 | 37 |
| Unread | 15 | 15, the same threads |
| Why, and the post a row opens at | | The same for all 168 rows both list |
| Done rows | 131 | 132. The one more is a thread that once tagged him |

So the switch itself moves no row he sees. For 12 of the 40 open rows cmod's time is not the time of the post shown, and the web app keeps the time of the post.

## cmod-web-ui

### Capabilities
```diff
-- A person gets a row in Activity only when an agent asks or tags them, or a thread they follow has a new reply, and it moves to Done when its thread closes.
+- A person gets a row in Activity only when an agent asks or tags them, or a thread they follow has a new reply, and it stays until they mark it Done or snooze it.
```
"A thread they follow has a new reply" becomes true for a thread he posted.

### Precedent
Linear's Inbox, as today. A notification there stays until the person deletes it. No deviation.

### API changes
The app's own `/api/board/activity` keeps its shape. No other program reads it.

### Depends on

- #th_nzhwynglckhm, accepted and in build at cmod: a row stays in Unread until his Done. What he answered before that release stays away, so he gets no old rows back.
- One more field of cmod's item, `isAnswered`: he replied or reacted after what reached him, and has not marked it unread since. The close of a thread does not set it, and "Mark as unread" takes it back, also on a row that comes back from Done. cmod's `isUnread` stays true after an answer, so it can not tell the two apart. Asked for in #th_nzhwynglckhm.
- #th_sqnfpbqteerx, built, for cmod 33.17.0: the Board says whether the person follows a thread, before any reply comes.

One change goes out before both, because #th_nzhwynglckhm waits for it: the web app stops marking a closed thread Done in Jordan's name. cmod still does that itself until its release, so he sees no change from it. The rest is built against cmod's branch and goes out after its release, and `.claude-plugin/plugin.json` asks for that release.

## Overlaps

- When a row leaves Unread is cmod's rule alone. The web app draws it.
- cmod's design `person-inbox` names the rules the web app deletes: `reachOf`, `askedIn`, `questionIn`, and `labelHashtags`.
- #th_a2fcilq7wtid says rows leave by themselves. Its text follows this design.
- #th_7pkkw6clfizj brought the Done check above a thread, which 1.54.0 has. Every row can be cleared since then.

## UX changes

```diff
 UX.md, Activity
 ## Press a row, or move with J, K, or an arrow key and press Return
-Sees: ... The row stays in its place and unread, however often it opens, until you reply, react to it, mark it Done, or snooze it.
+Sees: ... The row stays, however often it opens, until you mark it Done or snooze it.

+## Reply in a row's thread, or react to its post
+Sees: the row still there, as a row you have read: no dot, its title not bold, and its label grey. It keeps its place while its thread is open, and then stands under the rows you have not answered.
+Goes to: stays
+
+## Have an agent close a row's thread
+Sees: the row as it was, with its dot when you have not answered it. The label of a question turns grey, because nothing waits on you.
+Goes to: stays
+
 ## Press ⌘Return in the reply box
-Sees: the reply sent, and the next row's thread with the cursor in its box. After the last: "Nothing needs you."
+Sees: the reply sent, and the thread of the next row you have not answered, with the cursor in its box. After the last: the list, with "Nothing needs you." once no row is left in it.

 ## Press "Catch up"
-Sees: the first unread thread. J and K open the next and the previous one.
+Sees: the first thread you have not answered. J and K open the next and the previous row. Its number counts the rows you have not answered.

 ## Mark a row Done, with E, its menu, the check above its thread, or a swipe
+Sees: ... With its thread open, the row under it opens, or the first one left. After the last row: "Nothing needs you."

 ## Mark a row unread, with U or its menu
-Sees: the row back in Unread, after you replied
+Sees: the row back in Unread with its dot, after you answered it or marked it Done
```

- **The number beside Activity** is still the number of rows in Unread, so an answered row counts until he clears it.
- **Clearing many** is there today: a right click, or a long press on a phone, then Select all and Done.
- **Where each part comes from.** The look of an answered row is the one it has today while its thread stays open, and in All. What needs him stands on top, as he approved in #th_a2fcilq7wtid. ⌘Return leads to what is left to answer, as it does today, because an answered row is gone today. His order to keep the rows changes none of the three.
- The reply box does not change. A row is sorted by the time of the post it shows. A question in a post with no label shows no label.

## Architecture

1. **One Precedent?** Yes.
2. **Do the Modules' Precedents hold?** Yes.
3. **First principles?** The Board holds the threads and the person's acts, so it alone can say why a row is there, and only his Done or a snooze takes it out.
4. **Does today's Architecture support it?** Yes. The held list stays, and only what fills it changes.

Deleted:

- `cli/src/server/activity.ts`: the reading of every thread, what it remembers, and the half of `settleClosed` that moves a closed thread to Done. That half goes first, on its own.
- `reachOf`, `askedIn`, `mayReach`, and `isFollowed` in `cli/src/shared/activity.ts`, and `questionIn` in `blockers.ts`, with their tests. cmod has the rules and their tests.
- `labelHashtags`, once a test post shows that cmod sets the label itself.

Changed:

- `answered` in `cli/src/shared/early.ts`: a reply takes the question off the row at once, and the row stays. A reaction changes no row.
- `withOpen` in `cli/src/shared/activity.ts`: the open thread's row keeps its place when its reply sorts it lower, so J and K go on from there. A row he clears leaves at once.
- `unreadRows`: the rows he has not answered first, in today's order, then the answered ones, the newest first.
- `leave` in `cli/src/app/screens/activity.tsx`: after ⌘Return the next row he has not answered, and the list when none is left. After Done or a snooze the row under it, or the first one left, as today. Both end, because each press takes one row out of what it walks through.
- "Mark as unread" stands in the menu of an answered row and of a Done row, and U does the same. cmod 33.16.0 puts a Done row back.
- `cli/src/shared/board.ts`: the inbox item gains cmod's four fields, checked with zod.
- `cli/src/server/routes/board.ts`: reads the pages of a list and gives each item as a row. The label is the one on the post.
- `cli/src/app/screens/thread.tsx`: the question card opens the post of the thread's row in the All list, which holds the snoozed and the cleared rows too. So a question he snoozed or cleared without an answer keeps its link.
- "Following" is what the Board says of the thread itself, and not a reason of its row.
- `cli/src/server/live.ts`: a thread that closes is still read whole, so its dot goes and its channel turns grey. cmod does not do that.
- `cli/src/server/live.ts`: `inbox.changed` reads the held Activity and the read marks again, so a press in one page shows in another.

Undo: revert the commit, and publish the version before. cmod keeps every field the old version reads.

## Verification

On a Board of its own, never on Jordan's:

- the person posts a thread and follows it, an agent replies with no tag: a row in Unread. After an unfollow, the next reply gives none
- the person follows a thread whose replies are all older: the bell says Following at once, and Stop following works
- a thread with an unread reply is closed: its dot goes
- a question is snoozed, and one is cleared: "Go to the question" opens it in both
- a tag, a question by label, and a question by block, each followed by a reply, a reaction, and the close of its thread: the row stays in two open pages, and the number does not change. Done and a snooze take it out of both
- ⌘Return through three questions, and through two questions and two mentions: each thread opens once, and the last one goes to the list
- a mention with the label Answer, and one with no label: after a reply neither has a dot nor a bold title
- Done on the last row with answered rows above it opens the first of them, and Done on the only row says "Nothing needs you."
- U on an answered row, and on a Done row he had answered: the row has its dot and its bold title again, among the rows not answered
- an agent closes the thread of a row he never answered: the row keeps its dot, its bold title, and its place among the rows not answered
- a post with `#question` in its text carries the label

On Jordan's Board, reading only: both ways again before the switch, for every row, as in the table above, with the time each one is sorted by.

## Done when

- After a reply, a reaction, or the close of its thread, a row stays in Unread until Jordan marks it Done or snoozes it, on the Mac and on the phone.
- Jordan follows a thread he posted, an agent replies with no tag, and Unread shows a row for it. After an unfollow it shows none.
- `cli/src/server/activity.ts` is gone, and every row comes from the fields of the inbox item.
- A row marked Done or read in one open page changes in another by the event of the Board.

## Revisions

1. The first design.
2. The bell, the dot of a closed thread, the card of a snoozed question, the order, and a reaction keep what they do today. It waits for two parts of cmod.
3. A row stays until Jordan clears it, as he asked. #th_rwzw72iygzy7 joins this design, a reaction clears nothing, and the wait for #th_7pkkw6clfizj is gone.
4. An answered row looks read, ⌘Return and Catch up go only to rows not answered, what Done does on the last row is written, and a Done row can be marked unread.
5. A closed thread leaves its row as it was, "Mark as unread" brings back the dot, and the end of ⌘Return is "Nothing needs you." once the list is empty.
