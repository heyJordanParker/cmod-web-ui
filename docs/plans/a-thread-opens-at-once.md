# A thread opens at once

## Problem
Switching between threads makes Jordan wait, and the page jumps after it opens. He goes from thread to thread all day to answer his agents.

Source: Jordan, in #th_3ldhhsuwrfz6: "switching between threads in the web app is extremely slow & feels clunky; it needs polish & potentially an architectural fix".

Measured on the live app on Jordans-M2-MBP, with about 90 agents running:
```text
a thread of 560 replies     the page freezes for 1.7 to 1.8 s, on every visit
Activity, any thread        145 to 200 ms to its first post, still moving at 220 to 400 ms
a channel, any thread       45 to 100 ms to its first post, still moving at up to 455 ms
the app left alone for 25 s 319 reads, 80 MB, and a read waits up to 1.7 s for its turn
```
Where the time goes, for the 560-reply thread:
```text
first visit    read 921 ms, of which the server takes about 30     parse 2 ms    draw 1.7 s
again          no read, it is kept                                 parse 0 ms    draw 1.8 s
```
Two causes:
1. **The app reads whole lists again on every change.** One step of any agent makes the page read all 519 agents, 0.3 MB, because the server tells it only that something changed. One post makes it read 500 threads with their texts, 1.9 MB, and Activity, 0.7 MB. A browser runs 6 reads at a time from one address, so a pressed thread waits behind them.
2. **A press draws everything.** The thread draws every reply before it shows one, and every row of the list beside it is drawn again.

## Module: cmod-web-ui

### Capabilities
No line changes. "A person reads the Board as Slack" and "sees every running session" become fast enough to use.

### UX changes
```diff
 UX.md
 # Thread
+## Press a thread in a channel or in Activity
+Sees: its newest replies, or the first one they have not read, at once and in place. The rest are drawn above and below without moving the page.
+Goes to: the thread
```

Where a thread opens does not change. It opens on the first unread reply today (`opened.unreadFrom` in `ThreadPane`), and UX.md never said so. These lines record it, and the new part is "at once and in place".

### Precedent
Slack, which the Board already copies. Its Flannel service sits between the client and Slack: it holds the lists in memory, gives a client the whole list once when it connects, and then sends each change ([Slack Engineering](https://slack.engineering/flannel-an-application-level-edge-cache-to-make-slack-scale/)). Our Bun server stands in that same place and already holds the sessions and the agents.
```text
Slack                                   ours
Flannel holds the team's lists          the Bun server holds each list a page asked for
a client gets the whole list once       GET answers the list and its number
a WebSocket sends each change           /api/events sends the rows that changed
a client that reconnects reads again    a page that missed a number reads the list again
a channel opens on its newest page      a thread opens on 12 replies around where it opens
```
- Deviation: Slack draws older messages only as a person scrolls to them. The thread draws them right after it opens <- the browser's own find works in every thread today, and a page that drew only part of it would take that away.

### API changes
```diff
 /api/events
-  { type: 'sessions' }  { type: 'agents' }                    read the whole list again
+  { type: 'rows', list, at, rows, gone, order }               the rows that changed
 GET /api/sessions, /api/agents, /api/board/threads, /api/board/activity
+  at: the number of the last change the answer holds
```
Nothing outside the app reads these.

### Architecture
One way keeps every list current, with no timer:
```text
a change in cmod or anyhost
  -> the server reads that list once, on this machine, and compares it by row
  -> it sends the rows that differ, numbered
  -> the page puts them in the list it holds
     and reads the whole list only when a number is missing
```
- `cli/src/server/held.ts`, new: holds each list a page asked for while a page is connected. A change during a read starts one more read after it, never a second beside it. The rows sent are the difference of two whole reads, so a filtered list, a label, a finished task, and an event with no message all work the same, and a page's list always equals a whole read.
- `cli/src/app/lib/rows.ts`, new: puts a change in a list. A number that does not follow the last one reads the list again.
- A stream that dropped reads every list again when it is back, as `followEvents` in `events.ts` does today.
- `cli/src/shared/drawn.ts`, new: which replies are drawn first, and which come next. `ThreadPane` in `board.tsx` draws 12 around where the thread opens, then 12 more per frame.
- `board.tsx`, `activity.tsx`, and `useMentionables` in `mention.tsx`: a row and a reply are drawn again only when what they show changes.
- CLAUDE.md's Fact "screens refetch instead of patching state" changes to name the lists that take rows.

The drawing half is built and measured on a development copy. On the same computer, in the same minutes, the 560-reply thread:
```text
                 first reply, again    page frozen    longest frame after    moved while filling
live 1.41.4      1,808 ms              1.8 s          822 ms                 0 px
change, Mac      95 ms                 never          52 ms                  1 px
change, iPhone   89 ms                 never          68 ms                  1 px
```

### Depends on
No change.

## Verification
- Tests, red first: a changed row, a new row, a gone row, and a new order each reach the page's list, a missed number reads the whole list, and two changes during one read cause one more read.
- After 5 minutes open, and again after the stream was cut for a minute, each list on the page equals a whole read of it.
- The tables above, measured again on the live app at Mac and iPhone size, beside 1.41.4 in the same minutes, because the computer's load moves both.
- The first reply on screen is followed on every frame while the rest fills in, and its place changes by at most 2 px, at Mac and iPhone size.
- Left alone for 25 s, the page reads no list, and what it receives is the changed rows only. The check prints both numbers.
- A post from another session shows in its channel within a second.
- The browser's find reaches the oldest reply of the 560-reply thread, a link to a reply lands on it, and a refresh stays in place.
- `bun test` and `bun run check` in `cli/` pass.

## Done when
A press on a thread shows it within 100 ms, the time a person takes as instant, on the live app at Mac and iPhone size, the 560-reply thread included. What they read moves at most 2 px after it, a tenth of a line of text, and no list is read again while the stream is up.
