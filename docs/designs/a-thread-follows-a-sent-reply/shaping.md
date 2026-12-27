# A thread follows a sent reply to its end: Shaping

## Cause

`keep` in `cli/src/app/lib/held-post.ts` decides on every `scroll` event where the person is, from the layout at the moment the event fires. A browser fires that event in the next frame, after the write to `scrollTop`. When the thread grows in between, by the server's post taking the place of the pending one, by Markdown or chips drawn, or by the box emptying, `keep` sees the thread off its end and holds the post at the top. `settle` then holds that post, so only the start of the reply shows above the box.

The decision behind it: the place a person reads is taken from every scroll, also from one the page made itself, and not from what the person did.

[spike.html](spike.html) shows it in Chrome. `grow(px)` writes the end, then adds `px` of content in a `setTimeout(0)`:

```text
grow 100: held post, gap 100 | scroll post gap 100 | settle post
grow 600: held post, gap 600 | scroll post gap 600 | settle post
```

## Requirements

- R0: Each reply sent from a thread's box stands whole at the thread's end, however the thread grows after the send.
- R1: A refresh, a link to a post, and posts arriving above the post being read keep the place as today.
- R2: The person's own scroll up lets go of the end at once, and their scroll back to it follows again.
- R3: A reply that misses the end reports why, with what moved the place.

## Shape B: only the person's own input lets go of the end

Copies T3 Code's `useTimelineFollow.ts` and `timelineViewport.ts`.

- B1: A follow state in `held-post.ts`, `following` or `released`, changed by one pure `transition(state, event)` over `navigated`, `followEnd`, `reachedEnd`, and `leftEnd`. `leftEnd` while following changes nothing.
- B2: A scroll counts as the person's only right after their wheel, key, scrollbar press, touch, or selection drag, by T3's `navigationReleasesFollow`. Only that scroll holds the post at the top. Reaching the end follows again. `keep` still writes the place for a refresh.
- B3: `toEnd` sends `followEnd`. `settle` stays.
- B4: The last ten changes of the follow state, with cause and time, go into the fault `b088184` reports.
- B5: `useAtEnd` in `components/direct-conversation.tsx` uses the same state, because its `keep` has the same fault.

## Shape A: a gesture window lets go of the end

- A1: `personScrolls` in `held-post.ts` marks "the person scrolls" from their wheel, touch, scrollbar press, scroll key, or selection drag until 150 ms pass with no scroll event.
- A2: `keep` changes `held` only while that mark stands. Every scroll still writes the place for a refresh.
- A3: `useAtEnd` in `components/direct-conversation.tsx` uses A1.
- A4: The report of `b088184`, with whether each change of `held` came from the person.

## Fit check

- R0: A yes, B yes. Neither lets a scroll the page made take `held` off the end.
- R1: A yes, B yes.
- R2: A yes, B yes.
- R3: A yes, B yes.

Both shapes meet every requirement. B wins because it copies T3 Code whole, with the follow state as one pure `transition` a test drives, where A keeps the state implicit in a 150 ms timer. Jordan asked for each implicit state machine to be reviewed, and B makes this one explicit.

## Pick

Shape B.
