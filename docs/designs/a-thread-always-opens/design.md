# A thread always opens

## Problem

Jordan opens threads on his phone to read and answer agents, and gets an empty screen "a lot of the time".

Source:
> But look into opening threads – it’s unreliable on my phone. I get an empty screen a lot of the time.
> <cite>Jordan, 12-22, in #th_2o3k6zspskxu-3hs2pj</cite>

This is a bug. The Capability he lost is "A person reads the Board as Slack".

What the live 1.49.0 does, run at iPhone size with a read that is never answered, which is what a phone leaves behind when it cuts a page's connections:

| Case | 1.49.0 |
| --- | --- |
| The read of the thread hangs | Empty under the thread's bar, and still empty 11 seconds later |
| The page goes to the background and comes back | Still empty |
| The read of the unread marks fails | Empty for good, with the thread already on the phone |

A long thread has a second fault, with no read hanging. It opens at its newest reply, then draws the older ones above it. Each time, the page scrolls itself down by what it drew, so the reply stays in place. On eight threads of Activity at iPhone size, one took 32 such scrolls over 196,621 px while it opened. Safari paints a page in tiles around where it is scrolled, so each scroll can leave the screen blank until new tiles are painted.

Five causes:

1. A thread a channel lists is drawn from its first post, and hidden with `invisible` until its replies are read. Nothing shows in its place.
2. A thread waits for a second read, the unread marks, only to know which post to open at. The thread's own read holds that already.
3. A read has no time limit, so one on a dead connection is never asked again.
4. The event stream is not checked. The server pings every 15 seconds, and the page ignores it, so a dead stream looks alive and no change reaches the page.

5. The page counts its scroll from the top, so everything drawn above what he reads has to be scrolled away.

No iPhone was at hand. The first four are seen to end in the screen he describes, in Chrome. That iOS leaves reads hanging, and that Safari paints blank after the scrolls of the fifth, are likely and not seen.

## cmod-web-ui

### Capabilities
none

### Precedent
TanStack Query, which the app already uses, reads again on focus and reconnect. Slack, which the Board copies, draws an outline until a thread is there. Counting the scroll from the end is CSS's own `column-reverse`.

### API changes
none

### Depends on
No change.

## Overlaps
#th_4rv3gfzplf33 and #th_7pkkw6clfizj decide how a row leaves Activity. This design changes no rule of Activity.

## UX changes
```diff
 UX.md, Thread
+## Open a thread on a slow or cut connection
+Sees: the outline of its posts, then the posts, with nothing to press
+Goes to: the thread
```

## Architecture

1. **One Precedent?** Yes, TanStack Query's own reads.
2. **Do the Modules' Precedents hold?** Yes.
3. **First principles?** The page may assume nothing about a connection it has not heard from. A read ends in an answer or a new try.
4. **Does today's Architecture support it?** Yes. `Unanswered` is already retried 20 times, and `checkLists` already compares every kept list with the server's when the stream opens.

- `cli/src/app/screens/thread.tsx`: `newIn` of the thread's own read says which post it opens at, and the read of the marks is deleted. `Loading` stands where the posts will be until they are there. A thread already on the page stays when a later read of it fails.
- The thread's scroll box is `flex-col-reverse`, so it counts from the end and what is drawn above moves nothing. `cli/src/app/lib/held-post.ts` holds a place in it as before, and now scrolls once as a thread opens.
- `cli/src/app/lib/api.ts`: a read of the Board ends after 8 seconds as `Unanswered`. Reads answer in under 0.3 seconds with this Mac at a load of 200. Writes keep no limit, because the Board could take one twice.
- `cli/src/app/lib/events.ts`: `startOver` opens the stream again and asks every read under way again. It runs when a page hidden for 5 seconds or more is shown, and when a page in view hears no ping for 35 seconds. A thread with a reply on its way is left alone, so the reply never flickers.

Undo: publish 1.49.0 again.

## Verification

In a headless browser at 1440 px and iPhone 15 size, against 1.49.0 and the new build:

- a thread's read that never answers: the outline, then the posts with no press
- the same, with the page hidden for 5 seconds and shown again: the posts
- the marks' read failing: the posts
- every scroll the page makes by itself while eight threads open, counted in both
- a fold opened and hidden, a reply box opened and closed, a link six levels down, "Continue this thread" and back, a reply that arrives above, and a refresh: what is read stays in place
- 20 presses on threads, timed against 1.49.0, because #th_hvpfbglz4kgr set how fast a thread opens and that nothing jumps

## Done when

- No thread shows an empty screen: it shows its posts, their outline, or an error in words.
- A read that hangs is asked again without a press.
- A page that comes back from the background shows what changed meanwhile.
- Jordan opens threads on his phone and sees their posts.

## Revisions

1. The first design.
2. Adds the fifth cause, the page scrolling itself while a long thread draws.
