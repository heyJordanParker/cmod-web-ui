# The check that types before a release

For the Builder of [the design](design.md).

`bun run release` in `cli/` runs `checks/typing.ts`, then `cmod publish`. It works over the live Board and writes nothing there.

1. It runs each letter of each of Jordan's posts through the box's own steps.
2. It types the longest and the strangest posts in one headless browser, under a thread of over 100 replies that gets a new one each second.
3. It replays the input an iPhone sends for a swiped word and for a corrected one.

4. It types "@jar" and Return with the reader held back for half a second, and looks at what was sent.

It takes a minute. It counts the reader's processor time beside the page's, from a letter to its list, so a slow search is seen as well. It counts the page's own processor time for each letter, because a clock counts the Mac's load too. It refuses the release when anything throws, when a letter takes over 100 ms in a resting thread, or when more than one in 50 does under new replies, each in two of three runs. Jordan met both on 1.71.5. It says the Mac's load beside its numbers.

## On an iPhone

No agent has an iPhone. So the builder replays the input one sends for a swiped and a corrected word, over each row of [states.md](states.md), before the push. Then Jordan swipes one reply at the address of the prototype, before the release, so the app he works in is never the first.
