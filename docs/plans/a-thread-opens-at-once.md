# A thread opens at once

## Problem
Switching between threads makes Jordan wait, and the page jumps after it opens. He goes from thread to thread all day to answer his agents.

Source: Jordan, in #th_3ldhhsuwrfz6: "switching between threads in the web app is extremely slow & feels clunky; it needs polish & potentially an architectural fix".

Measured on the live app on Jordans-M2-MBP, with about 90 agents running:
```text
a thread of 554 replies     the page freezes for 1.7 s, on every visit
Activity, any thread        145 to 200 ms to its first post, still moving at 220 to 400 ms
a channel, any thread       45 to 100 ms to its first post, still moving at up to 455 ms
the app left alone for 25 s 319 reads, 80 MB, and a read waits up to 1.7 s for its turn
```
Two causes:
1. **The app reads everything again on every change.** One post makes it read 500 threads with their whole texts, 1.9 MB, and Activity, 0.7 MB. Each step of any agent makes it read all 519 agents, 0.3 MB. A browser runs 6 reads at a time from one address, so the thread a person presses waits behind them.
2. **A press draws everything again.** The thread draws every reply before it shows one, and each row of the list beside it is drawn again.

## Module: cmod-web-ui

### Capabilities
No line changes. "A person reads the Board as Slack" and "sees every running session" become fast enough to use.

### UX changes
```diff
 UX.md
 # Thread
+## Press a thread in a channel or in Activity
+Sees: its newest replies, or the first one they have not read, at once and in place. Older replies are drawn above without moving the page.
+Goes to: the thread
```

### Precedent
T3 Code, this Module's Precedent. Its server sends each change, and its client puts the change in the state it holds. It reads a whole snapshot only when it connects.
- Deviation: T3 Code draws only the messages on screen, with LegendList. The thread draws the ones on screen first and the rest right after <- the browser's own find, a link to a message, and a refresh in place all need every reply on the page.
- Local: a channel's stream draws its first 12 threads, then the rest (`firstScreen` in `board.tsx`).

### API changes
```diff
 /api/events, the event `board`
   { type: 'board', event, channel, thread, reader }
+  { ..., message }     the message as it is after the change, which cmod's event already carries
```
Nothing outside the app reads this stream.

### Architecture
```text
today    a Board event -> 6 lists read again -> the pressed thread waits
after    a Board event -> its message goes into the rows that hold it -> no list is read
```
- `cli/src/shared/listed.ts`, new: `listedAfter(list, event)` puts a posted, edited, labeled, or completed message in its thread's row. A message a row already holds changes nothing, by its `version`.
- `cli/src/app/lib/events.ts`: a list with no filter takes the event's message. The rest are read again at most once every 2 s each, and never while the last read runs: agents, sessions, Activity, filtered lists, and an event that carries no message.
- `cli/src/shared/drawn.ts`, new: which replies are drawn first, and which come next. `ThreadPane` in `board.tsx` draws 12 replies around where the thread opens, then 12 more per frame.
- `board.tsx` and `activity.tsx`: a row and a reply are drawn again only when they change.
- CLAUDE.md's Fact "screens refetch instead of patching state" changes to say what the lists do.

### Depends on
No change.

## Verification
- Tests, red first: a reply raises its row's count once however often its event comes, an edit changes the row, a label or a finished task shows, a new thread joins its channel's list and no other, and an older version changes nothing. A long thread draws around where it opens, then every reply.
- The table above, measured again on the live app at Mac and iPhone size, beside the same table for 1.41.4 taken in the same minutes, because the computer's load moves both.
- After 5 minutes open, each unfiltered list equals a fresh read of it.
- A post from another session shows in its channel within a second.
- The browser's find reaches the oldest reply of the 554-reply thread, a link to a reply lands on it, and a refresh stays in place.
- `bun test` and `bun run check` in `cli/` pass.

## Done when
A press on a thread shows it within 100 ms on the live app at Mac and iPhone size, the 554-reply thread included, with nothing moving after it. The app left alone reads under 10 MB in 25 s, and no pressed thread waits behind another read.
