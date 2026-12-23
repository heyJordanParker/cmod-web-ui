# A swiped row keeps the finger's speed

## Problem

Jordan clears Activity on his phone by swiping rows, and calls the swipe janky.

Source: #th_7i4cowk7dqzp, from his request in #th_pq3kysbiql57-3j39pj. This is a bug in the swipe he uses today.

I swiped rows on the live 1.50.1 at iPhone 15 size and recorded every frame, with the writes held in the page:

| Part | Measured | Verdict |
| --- | --- | --- |
| The row under the finger | At most 5 px behind it, and no frame over 34 ms | Good |
| A quick flick of 60 px in 60 ms, and of 85 px in 90 ms | The row comes back, and nothing is done | **Wrong.** Only a drag of 96 px counts, however fast it is |
| The row leaving after the finger lets go | Always 180 ms, however fast the finger was | **Wrong.** The row changes its speed as the finger leaves it |
| The rows under it closing the gap | They start about 200 ms after the finger lets go, and stand still at 350 ms | **Late.** A timer of 180 ms starts them, and not the row's own end |

No iPhone was measured. A touch there may also be taken by Safari's own scrolling, which this does not show.

## cmod-web-ui

### Capabilities
none

### Precedent

T3 Code's phone app swipes its rows with `ReanimatedSwipeable` of React Native Gesture Handler. Two of its rules are copied:

- where a flick ends is judged with its speed: the distance plus 0.05 s of the speed at release (`DRAG_TOSS`)
- the row goes on from the speed the finger had

- Deviation: the row acts at 96 px, where T3 Code's full swipe takes 58% of the width <- the swipe Jordan uses today acts there, and what a swipe does stays as it is.

### API changes
none

### Depends on
No change.

## Overlaps

- #th_7pkkw6clfizj decides what a swipe on a question does. This changes no such rule.
- #th_qtxh2fmstfny, released, moves the rows that close the gap. This keeps its 150 ms.

## UX changes

none in `UX.md`. A quick flick marks the row Done, where it came back before.

## Architecture

1. **One Precedent?** Yes, T3 Code.
2. **Do the Modules' Precedents hold?** Yes. Activity stays Linear's.
3. **First principles?** A row is one body: it goes on from where, and how fast, the finger left it.
4. **Does today's Architecture support it?** Yes. All of it is in `cli/src/app/lib/useSwipe.ts`.

- The speed is taken over the last 80 ms of the finger's moves, so a drag that stops first has none.
- Past the line, the row leaves in the time its speed needs for the way that is left, between 80 and 180 ms. Not past it, the row comes back in 180 ms as today.
- The leaving is one `Animation`, and its end calls `onSwipe`. The timer is deleted. A finger that takes the row again stops the animation where it is.
- With reduced motion set, the row leaves at once.

Undo: revert the commit, and publish the version before.

## Verification

The same recording, on the live version and on the new build, with real touches of the browser's debugger in place of written events:

- drags of 200 px in 250 ms and of 100 px in 600 ms, and flicks of 60 px in 60 ms and of 85 px in 90 ms: each marks the row Done
- a drag of 60 px in 600 ms, and a flick that turns back: each row comes back
- a scroll that starts on a row moves no row
- the first frame after release moves on at the finger's speed, within 20%
- three rows swiped one after another, and a refused one: each row leaves once, and the refused one is back
- a row that waits on an answer says "Answer it first" and comes back

## Done when

- All of the above holds in the recording, and the list stands still within 330 ms of a flick.
- Jordan swipes several rows away in a row on the phone, and each one follows the finger and leaves smoothly.

## Revisions

1. The first design.
