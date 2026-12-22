# Every press shows its result at once

## Problem

Jordan clears his inbox all day. A press on Done leaves the row on screen until the server's change comes back over the event stream, on an idle Mac too. Most other writes wait the same way. Rows then vanish and appear with no motion, and each row is pushed in by a checkbox nobody sees.

Source, in the order he wrote it:
> settling an inbox item on desktop is absurdly slow right now; use the T3 code nightly (LATEST version, alwasy update shit before checking) as precedent with @cmod-web-ui to design a better UX.
>
> also the entire thing being offset by INVISIBLE checkboxes that I use once in a blue moon is absurd. this should be hidden behind a right click menu or something that allows me to select ONE item which then enters this select mode.
> <cite>Jordan, in #th_6eusnm22hjh2-3md0pj</cite>

> EVERYTHING needs to use optimistic updates and everything needs to be reviewed and made sure it does AND that it does so cleanly; review all implicit state machines in the web app too & make sure there's no bullshit & bespoke creative nonsense.
> <cite>Jordan, in #th_qtxh2fmstfny</cite>

> Also screens need proper animations and transitions (precedented and copied from a good project, not creative work)
> <cite>Jordan, in #th_2o3k6zspskxu-3hs2pj</cite>

> I don't want to review but make sure those are snappy & tight. I want 30% faster than Apple animations (ROUGHLY this isn't a hard rule). Also follow emil's skills on animation design.
> <cite>Jordan, in #th_f4f5nrzuzqij-3mf3pj</cite>

The rest of the first post, text selection with quotes and the labels, follows in #th_a4es4b7asxuu and #th_ezcnyamdwk62, in his order.

No press of Done was timed in 1.49.1: the wait is read from the code of `markDone`.

## cmod-web-ui

### Capabilities
```diff
+- A person sees the result of every press at once, and a press the server refuses goes back and says why.
+- A person undoes Done and a snooze.
```

### Precedent
```diff
+- Deviation: Activity's Done works as T3 Code's Settle, where the rest of Activity copies Linear's Inbox <- Jordan named T3 Code's nightly for it.
```
Read at T3 Code c1336dd8. Four parts are copied:
- **`threadCommandQueue.ts`**: the list on screen is the server's list with the changes not yet confirmed put on top. A refused change is taken off. An accepted one stays until the server's list has reached it. Presses on one thread run in order.
- **`Sidebar.motion.ts`**: a row that leaves fades out, and the rows under it slide into its place, in 150 ms with ease-out.
- **`showThreadUndoNotice.ts`**: one notice, "Settled 3 threads", with Undo.

- **`draftHeroTransition.ts`**: on a phone, one screen turns into the next through the browser's view transitions.

One part is not copied: T3 Code opens the next thread after the server accepts. Ours opens it at the press, as today.

### API changes
none in `Module.md`. Inside the app, a write answers with the number its lists have reached.

### Depends on
No change. Undo of Done is `inboxMark` with `unread`, which the Board has.

## Overlaps
- #th_264feadsin7i: its motion is in this design, the screens and the items both.
- #th_kirvg5ntmqru: its checkbox is in this design, because it is the same row.
- #th_7pkkw6clfizj decides which rows may leave, and by which act. This design changes no such rule.

## UX changes
```diff
 UX.md, Activity
 ## Point at a row
-Sees: a checkbox, and its menu button in place of the unread dot
+Sees: Done and its menu button in place of the row's age and unread dot
 Goes to: stays

 ## Mark a row Done, with E, its menu, or a swipe to the left on a phone
-Sees: the row leave, and with its thread open, the next one. [...]
+Sees: the row leave at the press, the rows under it close the gap, and "1 done" with Undo. With its thread open, the next one. [...]

+## Press Undo, or ⌘Z outside a text box
+Sees: the rows of the last Done or snooze back in their places
+Goes to: stays

+## Press anything the server refuses
+Sees: what it changed go back, and a notice with the reason
+Goes to: stays

-## Check a row, or pick Select in its menu, which a long press opens on a phone
-Sees: how many are selected, "Select all", and Done for all of them
+## Pick Select in a row's menu, by a right click, the three dots, or a long press on a phone
+Sees: that row selected and a checkbox on every row, how many are selected, "Select all", and Done for all of them. Esc, or clearing the last one, ends it and the checkboxes leave.
 Goes to: stays
```
Outside select mode a row starts at its picture, with no space held for a checkbox. X still selects the focused row, and starts select mode.

### Motion

| What | Motion |
| --- | --- |
| A row or a card leaves or arrives by a pointer or the server | T3 Code's: 150 ms, ease-out, fade and slide |
| The same by a key: E, H, ⌘Return | None. The row is gone in the next frame |
| A post or a reply arrives | A 150 ms fade, no slide, so nothing being read moves |
| A thread opens over the list on a phone, or the back arrow closes it | 240 ms on the app's drawer curve: it slides in from the right, and back out the same way |
| The phone's own back swipe | None of ours, because the phone moves the page itself |
| A thread opens beside the list on a Mac, or one thread gives way to the next | None. T3 Code's desktop panels have none by default, and the next thread is read at once |
| Swipe | Follows the finger, then the gap closes with the rows. The green strip goes with the row |
| Dialogs and sheets close | Their `ease-in` becomes ease-out, at 120 and 150 ms |

- Apple's default spring answers in 300 to 400 ms, so 30% off is 210 to 280 ms. The screens take 240 ms. Rows are faster, because they are used all day.
- Emil's rule is no motion on what a key does. Jordan also wants no row to vanish. So the key gets no motion, and the pointer, the swipe, and the server's own changes do.
- With reduced motion set, only the fades stay.

## Architecture

1. **One Precedent?** Yes for writes and row motion, T3 Code. The rest of Activity stays Linear's.
2. **Do the Modules' Precedents hold?** Yes. T3 Code is already this app's Precedent.
3. **First principles?** Two facts: the server's list, and the changes on their way. What is on screen is worked out from both, and stored nowhere.
4. **Does today's Architecture support it?** Half. The lists are numbered already, but a write does not say which number holds it. That is added first.

- `cli/src/server/held.ts`: a write's route waits until its lists are read again, and answers with their numbers.
- `cli/src/app/lib/pending.ts`, new: `change({ thread, apply, send })`. It holds the changes on their way, one queue for each thread.
- `cli/src/app/lib/lists.ts`: gives each list with those changes on top. `waiting`, `isSending`, and the 100 ms timer are deleted.
- `cli/src/app/lib/send.ts`: a pending post becomes one such change. `withReply`, `withoutReply`, `swappedReply`, and the three for threads are deleted.
- `cli/src/app/lib/row-motion.ts`, new: T3 Code's `Sidebar.motion.ts` without its drag and its sections.
- `cli/src/app/components/notice.tsx`, new: the one notice, on Base UI's toast, which the app has and T3 Code uses. It has the role `status`, because the app's keys stop while a dialog is open.
- `cli/src/app/screens/activity.tsx`, `board.tsx`: a thread that opens over a list passes the view transition to the router.

Undo: publish 1.49.1 again.

### The prototype

The branch `prototype/th_qtxh2fmstfny` holds Done, its motion, Undo, the select mode, and the phone's screens on the real rows. It keeps the leaving rows in the screen's own state, which the build replaces with `pending.ts`. In headless Chrome, with every inbox write held 5 seconds in the page:

| Press | Result |
| --- | --- |
| Done by a pointer | The row is gone after 11 to 18 ms, and 15 rows move |
| E ten times, with real keys | 10 rows leave, with no motion. ⌘Z brings all 10 back |
| A refused Done | The row is back, and a notice gives the reason |
| A swipe on a phone | The row is gone 200 ms after letting go |
| A thread opens on a phone, then back | It stands still 386 ms and 287 ms after the press |


### Every write

| Write | At the press | Refused |
| --- | --- | --- |
| Done, snooze, save, unsave, follow, unfollow, unread, read, mark all read | the row and its count change | they go back, with a notice |
| React, label, assign, unblock, cancel, edit a post | the post changes in its thread and its lists | the same, and an edit's text returns to its box |
| Reply, new thread, Approve | the post stands in place, as today | it goes, and its text returns to the box |
| Channel rename, archive, delete, a channel's level, pause | the sidebar or setting changes | it goes back, with a notice |
| Sidebar sections, project sections, project order | as today | it goes back, which it does not today |
| A mod's option, on, off, a session's role, its read mark | the control changes | it goes back, with a notice |
| Drafts, picks, typing | as today, on this device first | nothing to take back |

These cannot be drawn before the server answers, because only it knows the result. The pressed button shows that it works: a new channel, starting, moving, or stopping a session, answering its question, adding, inviting, or removing a machine, removing a mod, the Usage actions, saving a Skill or an agent file, and an upload.

### Every state machine

| Where | Holds | After this |
| --- | --- | --- |
| `lib/lists.ts` | the number of each list, the last 200 changes, those held back | the numbers and the last changes. Nothing is held back |
| `lib/send.ts`, `screens/conversation.tsx` | posts on their way, prompts sent and refused | in `pending.ts` |
| `lib/drafts.ts` | what is typed, and when it is written | stays, as T3 Code's `composerDraftStore` |
| `lib/typing.ts` | who types, until when | stays: the server's event with an end time |
| `lib/held-post.ts` | the post being read | stays: #th_hvpfbglz4kgr settled it, and no failure of it is open |
| `lib/useSwipe.ts` | one drag | stays, and hands the row to `pending.ts` when let go |
| `screens/thread.tsx` | what is open, edited, or answered | stays: each is one choice of the person |

## Verification

In a headless browser at 1440 px and iPhone 15 size, one at a time, with every write stubbed:

- each write of the first six rows, with its answer held 5 seconds: the result shows within 100 ms
- the same writes, refused: each goes back and names the reason
- Done on ten rows with E, as fast as keys go: ten rows leave, in order, and none returns
- a list change that arrives between a press and its answer: the row does not come back
- Done by a pointer and by E, recorded frame by frame: motion for the first, none for the second
- `bun test`: `pending.ts` over accepted, refused, out of order, and a stream that was lost

## Done when

- With the server's answers held for 5 seconds, Done removes its row at once, and so does each write above.
- A refused press goes back and says why.
- Undo brings the rows back.
- No row holds space for a checkbox until one item is selected.
- Rows, posts, cards, and the phone's screens move as in the table.

## Revisions

1. The first design.
2. Adds the screens, from Jordan's own words, and what the prototype showed.
