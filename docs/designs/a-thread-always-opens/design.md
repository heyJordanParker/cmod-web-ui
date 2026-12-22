# A thread always opens

## Problem

Jordan opens threads on his phone to read and answer agents, and gets an empty screen "a lot of the time".

Source:
> But look into opening threads – it’s unreliable on my phone. I get an empty screen a lot of the time.
> <cite>Jordan, 12-22, in #th_2o3k6zspskxu-3hs2pj</cite>

This is a bug. The Capability he lost is "A person reads the Board as Slack".

**An ordinary opening is not slow.** The phone keeps what it read. With that cache, Activity reads 0.6 MB, and the server answers a thread in 27 ms at the median and 79 ms at worst, over 30 threads.

**The cache is dropped by nearly every second release.** A release that changes the shape of the server's answers drops it. That was 30 of the 65 releases since 12-20, and 21 of the 48 on 12-22, the day Jordan wrote. The next opening on the phone then starts empty: 12.5 MB in 48 reads, with nothing compressed. That is 2.8 MB of script, 2 MB of thread lists, and up to 1.5 MB for one thread. At 5 Mbit/s it is 20 seconds of data, and a thread he presses shares the line with it.

**While it waits, 1.49.0 draws nothing, in three places:**

| Case | 1.49.0 draws |
| --- | --- |
| A thread the channel lists, until its replies are read | Nothing under the thread's bar. The first post is there and hidden with `invisible`. |
| A thread already on the phone, until the unread marks are read. They only say where to open it. | Nothing. When that read fails, nothing for good. |
| A post with pictures, until each is loaded | An empty box with a thin border. A Proposal's pictures fill the whole phone. All 8 pictures of #th_2o3k6zspskxu are empty boxes at first, and again on every visit, because no picture is kept. |

**A read that never answers has no way out.** Nothing on the page starts it again. No such read was seen on his phone, and no check here can rule it out, so the page gives him the way out itself.

## cmod-web-ui

### Capabilities
none

### Precedent
Slack, which the Board copies, draws an outline until a thread and its pictures are there. Compression and `immutable` caching are plain HTTP.

### API changes
none

### Depends on
No change.

## Overlaps
#th_7pkkw6clfizj decides how a row leaves Activity. This design changes no rule of Activity.

## UX changes
```diff
 UX.md, Thread
+## Open a thread on a slow connection
+Sees: the outline of its posts, then the posts, with nothing to press. A picture shows its outline until it is there.
+Goes to: the thread
+
+## Wait 5 seconds for a thread, or open one whose read failed
+Sees: "Try again" under the outline, or under the reason it failed. A press reads the thread anew.
+Goes to: stays
```

## Architecture

1. **One Precedent?** Yes, Slack's outlines.
2. **Do the Modules' Precedents hold?** Yes.
3. **First principles?** Read less, wait for less, and show what is awaited.
4. **Does today's Architecture support it?** Yes. Hono, which serves the app, holds the compression, and `Loading` and the skeleton exist.

- `cli/src/server/app.ts`: every answer is compressed. The event stream is not, so each event still arrives at once.
- `cli/src/app/screens/thread.tsx`: `newIn` of the thread's own read says which post it opens at, and the read of the marks is deleted. `Loading` stands where the posts will be. A thread already on the page stays when a later read of it fails.
- `cli/src/app/components/rich.tsx`: a picture shows a skeleton until it is drawn.
- `cli/src/server/routes/board.ts`: a picture is kept on the phone, because an attachment's id never changes what it holds.
- `cli/src/app/screens/thread.tsx`: "Try again" cancels the read under way and starts another. The read he waits on is never cut by itself, so a slow thread still arrives.

`cli/src/app/lib/opening-time.ts` and its route, in the build Jarvis tried, are deleted. Nothing is left to learn from the phone after the release.

Undo: publish 1.49.0 again.

### Left out

- **A time limit that cuts a read by itself.** A slow thread could be cut and never arrive.
- **Counting the scroll from the end.** It touches every thread, and no Safari was tested.
- **Keeping the cache through a release that changes the answers.** The page would draw answers of a shape it cannot read.

## Verification

In a headless browser at 1440 px and iPhone 15 size, against 1.49.0 and the new build:

- the size of every read as Activity opens, with the cache dropped as a release drops it
- a thread pressed at once after that, over a line of 5 Mbit/s: when its outline and its posts show
- a thread whose read never answers: "Try again" shows, and a press brings its posts
- a thread whose marks' read fails
- the pictures of a Proposal over a line of 5 Mbit/s with 60 ms delay, on a first and a second visit
- `bun test`: an answer is compressed, and the event stream is not
- 20 presses on threads, timed, because #th_hvpfbglz4kgr set how fast a thread opens

## Done when

Each is shown before the release:

- After a dropped cache, opening Activity reads a quarter of what it does today.
- No thread and no picture is empty while it is awaited.
- A thread whose first read never answers shows its posts after one press.

## Revisions

1. The first design.
2. Adds the scroll of a long thread.
3. Rests on what is measured: the size of the reads, the hidden thread, and the empty pictures. Leaves out the time limit and the scroll, and measures on the phone instead.
4. Names how often the phone starts empty, and why. Adds "Try again". Deletes the log, and with it the check after the release.
