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
Read at T3 Code c1336dd8. Three parts are copied:
- **`threadCommandQueue.ts`**: the list on screen is the server's list with the changes not yet confirmed put on top. A refused change is taken off. An accepted one stays until what the page holds has reached its number. The server has one number for everything it sends. Presses on one thread run in order.
- **`Sidebar.motion.ts`**: a row that leaves fades out, and the rows under it slide into its place, in 150 ms with ease-out.
- **`showThreadUndoNotice.ts`**: one notice, "Settled 3 threads", with Undo.

T3 Code's web app moves no screens. Its phone app does, with React Navigation, so the phone's screens copy that:
```diff
+- Deviation: on a phone a thread slides over its list as React Navigation's `forHorizontalIOS` does <- Jordan asked for screen motion copied from a good project, and T3 Code's phone app uses that library.
```
There the thread crosses the whole width, and the list moves 30% under a 10% shade. Both values are copied. Its spring is not: Jordan asked for about 30% faster than Apple.

Three parts of T3 Code are not copied:
- **It opens the next thread after the server accepts.** Ours opens it at the press, as today.
- **It keeps a settle made offline on the device, and sends it later.** Ours goes back after the request fails, with "Not done" and the reason. Nothing is kept that he could believe was sent.
- **One drag down its buttons settles a run of threads.** Select does that here.

### API changes
none in `Module.md`. Inside the app, every answer carries the server's number.

### Depends on
cmod's `cmod/Board`, for Undo of Done. Today nothing takes a Done back: `inboxMark` with `unread` changes only an item still in the inbox, on 33.12.2 and on `main`. cmod takes it, as one call that takes back the person's last Done on a thread, with the item as it was before it.

Until cmod has it, Done ships without Undo, and the notice does not show. Undo of a snooze needs nothing: `inboxSnooze` with `null` is there, and the app calls it.

## Overlaps
- #th_264feadsin7i: its motion is in this design, the screens and the items both.
- #th_kirvg5ntmqru: its checkbox is in this design, because it is the same row.
- #th_7pkkw6clfizj decides which rows may leave, and by which act. This design changes no such rule.

## UX changes
```diff
 UX.md, Activity
 ## Point at a row
-Sees: a checkbox, and its menu button in place of the unread dot
+Sees: Done and its menu button at the end of the title. The age and the unread dot stay, so the age still opens its card.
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
| A thread opens over the list on a phone, or the back arrow closes it | 240 ms on the app's drawer curve, from the first frame that has the posts: in from the right over the list, and back out the same way |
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
3. **First principles?** Two facts: what the server sent, and the changes on their way. What is on screen is worked out from both, and stored nowhere.
4. **Does today's Architecture support it?** No. Each held list counts its own changes, and everything else has no number. One number for the whole server replaces that, and is built first.

- `cli/src/server/number.ts`, new: one number that only goes up, for the whole server.
  - A read takes it before it asks cmod, and its answer carries it. So an answer numbered N holds every write numbered N or lower.
  - A write raises it once cmod has accepted, and answers with the new number. The program then reads again each held list that this write can change, and tells the page that the others hold it as they are. `cli/src/server/accepted.ts` picks the lists: marking posts read changes the read marks alone, an inbox act changes Activity and the marks, and a write to a thread changes the lists that hold the thread or filter by a label. Such a read starts after the raise, so it holds the write and carries its number, whatever arrived before it. A list of threads takes cmod 6 to 17 ms to answer, read on this Mac under a load of 190.
  - This covers every read alike: an open thread, the channels, the settings, and All, Saved, Snoozed, and Done.
- `cli/src/server/held.ts`: a held list still counts its own changes, so a page sees a missing one. Each change also carries the server's number its last read began at. A list whose rows did not change sends its number alone.
  - A list of threads also changes in place when a post, a reply, or a reaction arrives, with no read. Such a change carries the number the list already had, so it takes no early change off. The read after the write does.
- `cli/src/server/routes/board.ts`, `live.ts`: a post is known by a key the page makes, as a message is in T3 Code (`optimisticUserMessages.ts`).
  - The page sends the key with a new thread or a reply. cmod takes it as the post's `id` and gives it back as `key` on the post's event.
  - The program tells the page which post has that key before it sends the list's change. The answer to the post tells it too, for a page whose stream was lost.
- `cli/src/app/lib/pending.ts`, new: `change({ thread, apply, send })`. It holds the changes on their way, one queue for each thread.
  - Each query draws with the changes above its own number on top, and each change comes off query by query.
  - An early post draws nothing in a list that already holds the post with its key. So a new thread shows once, and with the replies the server counts, also when an agent answers before the write does.
  - Every other early change sets a state, as "Jordan's thumbs up is on" does. Drawn over a list that already has it, it changes nothing.
  - After an accept, `pending.ts` asks again for each open query that no stream keeps current.
  - A server that restarts begins above its last number, because the number starts at the clock's milliseconds.
- `cli/src/shared/early.ts`, new: what each press sets in each kind of answer, with no request in it, so `tests/early.test.ts` covers it. An answer that shows it already comes back as the same object.
- `cli/src/app/lib/lists.ts`: gives each list with those changes on top. `waiting`, `isSending`, and the 100 ms timer are deleted.
- `cli/src/app/lib/send.ts`: a pending post becomes one such change. `withReply`, `withoutReply`, `swappedReply`, and the three for threads are deleted.
- `cli/src/app/lib/row-motion.ts`, new: T3 Code's `Sidebar.motion.ts` without its drag and its sections.
- `cli/src/app/components/notice.tsx`, new: the one notice, on Base UI's toast, which the app has and T3 Code uses. It has the role `status`, because the app's keys stop while a dialog is open. It stands at the top right, as in T3 Code. On a phone it stands at the bottom, above the message box when there is one, because the tabs and the first row are at the top.
- `cli/src/app/screens/activity.tsx`, `board.tsx`: on a phone the list stays where it is under the thread, and both move as real elements. Nothing waits for a picture of the page, as the browser's view transitions do.

Undo: publish 1.49.1 again.

### The prototype

The branch `prototype/th_qtxh2fmstfny` holds Done, its motion, Undo, the select mode, and the phone's screens on the real rows. It keeps the leaving rows in the screen's own state, which the build replaces with `pending.ts`. In headless Chrome, with every inbox write held 5 seconds in the page:

| Press | Result |
| --- | --- |
| Done by a pointer | The row is gone after 11 to 18 ms, and 15 rows move |
| E ten times, with real keys | 10 rows leave, with no motion. ⌘Z brings all 10 back |
| A refused Done | The row is back, and a notice gives the reason |
| A swipe on a phone | The row is gone 200 ms after letting go |

The phone's screens, nine presses each on this Mac under a load of 146, the middle value, from the press:

| | 1.49.1 | Prototype |
| --- | --- | --- |
| A thread opens: its posts are drawn | 47 ms | 50 ms, moving in |
| It stands still | 47 ms | 329 ms |
| Back: the list is there | 22 ms | 27 ms, moving in |
| It stands still | 22 ms | 298 ms |

So the posts and the list show as soon as today, and the motion runs after that. The list takes a press while the thread still leaves. Revision 2 stood still after 386 ms, because the browser first took a picture of both screens.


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
- a phone with no network: the row goes, then comes back with "Not done"
- a thread's posts on a phone are drawn as soon as in 1.49.1, nine presses side by side
- a new thread whose list change, and an agent's reply, both arrive before the answer to the post: one row, with "1 reply", before the answer and after it
- the same for a reply in an open thread, and for a reaction in a channel's list
- after each of those is accepted, `pending.ts` holds no change, with no other event on the Board
- a reaction, a save seen in Saved, and a channel rename: an old answer that arrives late does not bring the old state back
- on a Board of its own: a snooze, then Undo after the Board took it
- `bun test`: `pending.ts` over accepted, refused, out of order, and a stream that was lost

## Done when

- With the server's answers held for 5 seconds, Done removes its row at once, and so does each write above.
- A refused press goes back and says why.
- Undo of a snooze brings the rows back. Undo of Done is a task of its own, so nothing here waits for cmod.
- No row holds space for a checkbox until one item is selected.
- Rows, posts, cards, and the phone's screens move as in the table.

## Revisions

1. The first design.
2. Adds the screens, from Jordan's own words, and what the prototype showed.
3. Undo of Done needs cmod. One number for every answer. The phone's screens copy React Navigation, and show the posts as soon as today. The age stays on a row he points at.
4. Corrects the name of the call that ends a snooze.
5. An accepted write reads the Board's lists again, so each early change comes off. A post is known by its key, so it shows once.
6. As built: `accepted.ts` picks the lists a write reads again, `early.ts` holds what each press sets, and the notice has its places. An open session reads each reply once, so a refused read is not sent again.
