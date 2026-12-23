# The app measures the swipe on Jordan's phone

## Problem

Jordan clears Activity on his phone by swiping rows, and calls the swipe janky. I cannot see what he sees, so every fix is a guess.

Source: #th_7i4cowk7dqzp, from his request in #th_pq3kysbiql57-3j39pj. This is a bug in the swipe he uses today.

I looked for the cause in a headless Chrome at iPhone 15 size, on the live 1.50.3. Real touches came from the browser's debugger, and every write was answered inside the page. Eight swipes at each processor speed:

| | Full speed | Half speed | A quarter |
| --- | --- | --- | --- |
| Longest frame while the finger moves | 29 ms | 46 ms | 126 ms |
| Longest frame after it lets go | 54 ms | 58 ms | 213 ms |
| The row is gone | 196 to 217 ms | 210 to 228 ms | 247 to 315 ms |
| The rows under it stand still | 312 to 365 ms | 327 to 383 ms | 366 to 463 ms |

<small>Full speed is four swipes.</small>

So the row follows the finger here, and it stalls only on a slow processor. I built a fix for that stall: the page drew, saved, and read nothing while a finger moved a row. At a quarter of the speed the longest frame stayed at 129 ms, and at half speed nothing got better. I took it out.

What this cannot show is Safari: whether it takes the touch for its own scrolling and cancels the swipe, how often it sends the finger's place, and how it draws the row.

## cmod-web-ui

### Capabilities
none

### Precedent
T3 Code, as today. The motion does not change: the row leaves in 180 ms and the gap closes in 150 ms, where T3 Code's phone app takes 220 ms and 180 ms.

### API changes
The app's own server gains `POST /api/swipes`. No other program calls it.

### Depends on
No change.

## Overlaps

- #th_7pkkw6clfizj decides what a swipe on a question does. This changes no such rule.

## UX changes
none. A swipe looks and does what it does today.

## Architecture

1. **One Precedent?** Yes.
2. **Do the Modules' Precedents hold?** Yes.
3. **First principles?** A fault on one phone is found on that phone.
4. **Does today's Architecture support it?** Yes.

- `cli/src/app/lib/useSwipe.ts` records each swipe that a finger makes: how far and how long it went, how many moves arrived, the longest frame during it and in the 600 ms after it, and whether it ended with the finger or was cancelled by the browser. It sends them once the rows stand still.
- A touch that Safari takes before the row moves is recorded too, with its direction.
- `cli/src/server/routes/swipes.ts` writes one line for each swipe into `swipes.jsonl` in the mod's own data folder. A line holds numbers and the browser's name, and no thread and no text.
- All of it is deleted by the commit that fixes the swipe.

Undo: revert the commit, and publish the version before.

## Verification

- The debugger's swipes again: each one writes one line, and its numbers match what the debugger recorded within a frame.
- A cancelled touch writes a line that says so.
- The table above again, with no number worse than today's by more than a frame.

## Done when

- Jordan's own swipes stand in the file, and they name which part is wrong: a cancelled touch, late moves, or long frames.
- The next revision fixes that part. #th_7i4cowk7dqzp stays open until his swipes are smooth in the same file.

## Revisions

1. The row keeps the finger's speed, and a flick clears it. Rejected: its cause was a guess, and a flick that clears is a UX change.
2. The app measures the swipe on his phone first. The speed and the flick are gone.
