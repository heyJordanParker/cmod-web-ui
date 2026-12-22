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
Flannel applies each change it gets     the server applies each change it gets, for every
                                        list whose change says enough
a client gets the whole list once       GET answers the list and its number
a WebSocket sends each change           /api/events sends the rows that changed
a client that reconnects reads again    a page that missed a number reads the list again
a channel opens on its newest page      a thread opens on 12 replies around where it opens
```
- Deviation: Flannel never reads a list again. The server reads Activity and the filtered lists again when the Board changes <- only cmod decides what a filter or Activity holds, and its event does not say.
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
One way keeps every list on the page current, with no timer:
```text
a change in cmod or anyhost
  -> the server updates the list it holds
  -> it sends the rows that differ, numbered
  -> the page puts them in the list it holds
     and reads the whole list only when a number is missing
```
How the server learns each change, and what one costs on this Mac at a load of 175:
```text
list                     how often        how the server updates it          cost of one change
agents, 499 rows         up to 1 a second anyhost sends the changed rows,    8 ms in memory
                                          as it does today
sessions, 43 rows        3.5 a second     cmod sends the changed session,    under 1 ms in memory
                                          as it does today
every thread, 500 rows   1 in 5 seconds   the event carries the message      no read (one takes 120 ms)
one channel's threads    1 in 5 seconds   the event carries the message      no read
Activity                 1 in 3 seconds   one read of cmod                   46 ms
filtered lists           1 in 3 seconds   one read of cmod for each          19 ms
an agent is thinking     1 in 5 seconds   no list shows it                   nothing
```
A pressed thread does not wait behind those reads. 100 reads of one thread from cmod, in the same minute:
```text
                                              median
alone                                         23 ms, then 14 ms
beside Activity and 2 filtered lists,
read once a second, 3 times the real rate     38 ms
beside the every-thread list and Activity,
read without a pause, as the page asks today  93 ms
```
- `cli/src/server/held.ts`, new: holds each list a page asked for while a page is connected, and sends the rows that differ. A change during a read starts one more read after it, never a second beside it.
- `cli/src/shared/listed.ts`, new: puts an event's message in the row of its thread. A message the row already holds changes nothing, by its `version`. An event with no message, such as a deleted channel, reads the list once.
- `cli/src/app/lib/lists.ts`, new: puts a change in a list. A number that does not follow the last one reads the list again.
- A stream that dropped reads every list again when it is back, as `followEvents` in `events.ts` does today.
- `cli/src/shared/drawn.ts`, new: which replies are drawn first, and which come next. `ThreadPane` in `board.tsx` draws 14 around where the thread opens, then 12 more per frame.
- `cli/src/server/posts.ts` and `cli/src/app/lib/posts.ts`, new: name the posts a screen links in one request. Each link read its whole thread before, up to 30 reads for one open thread, and the next press waited up to 2.3 s behind them.
- `cli/src/app/lib/names.ts`, new: the names a post shows change only when a name does, so an agent's step redraws no post.
- `ActivityScreen` in `activity.tsx` reads its top 24 threads ahead, one after another, because cmod alone takes over 300 ms for some reads.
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
- Tests, red first: a reply raises its row's count once however often its event comes, an edit, a label, and a finished task change the row, a new thread joins its own channel's list and no other, and an older version changes nothing. A changed row, a new row, a gone row, and a new order each reach the page's list, a missed number reads the whole list, and two changes during one read cause one more read.
- After 5 minutes open, and again after the stream was cut for a minute, each list on the page equals a whole read of it.
- The tables above, measured again on the live app at Mac and iPhone size, beside 1.41.4 in the same minutes, because the computer's load moves both.
- The first reply on screen is followed on every frame while the rest fills in, and its place changes by at most 2 px, at Mac and iPhone size.
- 20 presses on 20 threads not opened before, on the live app while about 90 agents work, print each press's time and the time its read waited for its turn, beside 1.41.4 in the same minutes.
- Left alone for 25 s, the page reads no list, and what it receives is the changed rows only. The check prints both numbers.
- A post from another session shows in its channel within a second.
- The browser's find reaches the oldest reply of the 560-reply thread, a link to a reply lands on it, and a refresh stays in place.
- `bun test` and `bun run check` in `cli/` pass.

## Done when
On the live app at Mac and iPhone size, while about 90 agents work:
- A thread opened before shows within 100 ms, the time a person takes as instant, the 560-reply thread included.
- Each of 20 threads not opened before shows within 100 ms of cmod's answer, no read waits for its turn, the median press takes at most 100 ms, and none takes over 300 ms. At a load of 175, cmod alone took up to 171 ms for 95 of 100 reads of a thread, so no page can promise 100 ms for every one. The same presses take up to 1.2 s today.
- What they read moves at most 2 px after it, a tenth of a line of text.
- No list is read again by the page while the stream is up.
