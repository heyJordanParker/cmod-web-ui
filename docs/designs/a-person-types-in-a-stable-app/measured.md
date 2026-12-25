# What a letter waits for, measured

The runs behind [the design](design.md), on 12-25 in headless Chrome, with every write refused.

## A resting thread

1.72.1, 124 letters, over the 2,915 names of the live Board, at a load of 66: 17 ms at the median, 54 ms at worst. React drawing the composer again was 75% of the work, and the editor's own change 10%.

## A thread that changes

A thread of 144 replies with a new one each second, and 137 letters typed at 9 a second. A stop is a stretch over 50 ms in which the page answers nothing. The first one, as the page opens, is left out.

| Build | Load | Letters over 100 ms | Worst letter | Usual stop |
| --- | --- | --- | --- | --- |
| 1.72.1 | 123 | 6 | 156 ms | not read |
| 1.72.1 | 145 | 2 | 164 ms | not read |
| 1.72.1 | 118 | 6 | 166 ms | 124 ms |
| 1.72.1 | 119 | 3 | 207 ms | 120 ms |
| with the React Compiler | 109 | 8 | 277 ms | not read |
| with the React Compiler | 115 | 5 | 249 ms | not read |
| and posts off the screen left out | 116 | 3 | 192 ms | not read |
| and posts off the screen left out | 121 | 1 | 180 ms | 64 ms |

The compiler alone took the walk over the page away and left the layout, so the letters gained nothing until both were in.

**Tried and dropped:** drawing the thread later with `useDeferredValue`. Letters took up to 194 ms, because the layout that follows can't be put off.

**What is left in a stop:** the box making every thread's title anew and dispatching an empty change, which this design removes, and reading the whole thread again, 670 KB, for one new reply.

## An outside change as one edit

On the installed `prosemirror-model`, by `findDiffStart` and `findDiffEnd`: a line added at the end, a word changed before the cursor, letters repeated, an item added to a list, and a text emptied. The text came out the same each time, and the cursor kept its place.
