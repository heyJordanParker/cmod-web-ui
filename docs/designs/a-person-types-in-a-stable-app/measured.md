# What a letter waits for, measured

The runs behind [the design](design.md), on 12-25 in headless Chrome, with every write refused.

## A resting thread

1.72.1, 124 letters, over the 2,915 names of the live Board, at a load of 66: 17 ms at the median, 54 ms at worst. React drawing the composer again was 75% of the work, and the editor's own change 10%.

## A thread that changes

A thread of 144 replies with a new one each second, and 140 letters typed at 9 a second. Work is the page's own processor time, so the Mac's load, 116 to 178, moves it less than a clock does.

| Build | Work in the run | Restyling in it | Letters over 100 ms of work |
| --- | --- | --- | --- |
| 1.72.2 | 3,809 to 4,620 ms | 1,035 to 1,440 ms | five or more |
| 1.72.3 | 1,805 to 2,199 ms | 98 to 127 ms | none to two |

**What held a letter, and is gone since 1.72.3:**
- Eight style rules made Chrome restyle all 20,000 elements when one was added. One new element cost 52 ms, and costs 0.4 ms.
- The page read the whole thread again, 670 KB, for one new reply. It gets that reply alone.
- The box made the title of every thread anew whenever a session changed. Each is made once.

**What is left:** the browser frees memory, 59 ms in one run, and the channel beside the thread draws its news.

**Tried and dropped:**
- **The React Compiler.** The app's own code ran a third less, and as many letters were slow. It changes when every screen draws, which this request does not need.
- **Leaving posts off the screen out of the layout.** With the eight rules gone, there is nothing left for it to save: layout is 32 ms of the whole run.
- **Drawing the thread later** with `useDeferredValue`. Letters took up to 194 ms.

## An outside change as one edit

On the installed `prosemirror-model`, by `findDiffStart` and `findDiffEnd`: a line added at the end, a word changed before the cursor, letters repeated, an item added to a list, and a text emptied. The text came out the same each time, and the cursor kept its place.

## Whether a letter can take the app down or hold it

On 12-25 in headless Chrome, with the installed React and Tiptap: a page of one React app, and an editor made with `new Editor` inside it.
- **An error thrown by a letter's own code:** the app stayed, the letter stayed, and the next words were typed.
- **A worker in an endless loop, started by a letter:** the four letters typed meanwhile were drawn, and the page's longest pause was 12 ms.
- **An error thrown while React draws, with nothing around it:** the whole page was empty. That is what `Part` is for.

## The patterns that can go back over a text

`eslint-plugin-regexp`, with `no-super-linear-backtracking` and `no-super-linear-move`, finds 25 in `cli/src` of 1.73.0, in 15 files. Run in Bun, whose engine is Safari's:
- The one that takes the spaces off a selected text, in `selected.ts`: 9 ms on 2,000 spaces, 540 ms on 4,000.
- The one that finds the space at a line's end, in `draft.ts`: 7 ms on 2,000, 769 ms on 4,000.
- The one that finds a link, in `mentions.ts`: 1 ms on 2,000 brackets, 4 ms on 4,000.
On 80,000 letters the run did not end within a minute. Nobody has hit one of them yet.

## The search that froze him, against the rule

The search of 12-25, `startsWords` in `mentions.ts` before 1.71.6, over words of one letter repeated:

| Letters typed | Steps before | Steps today |
| --- | --- | --- |
| 8 | 270 | 67 |
| 16 | 176,230 | 327 |
| 24 | over 50,000,000 | 779 |

So VS Code's 128 letters would not have ended it.

The check ran over that old file, over two functions that call each other, and over today's `draft.ts`, `text.ts`, `selected.ts`, and `mentions.ts`. It refused the old search in both places where it calls itself, and one of the two functions. Today's four files hold 37 places it refuses: 6 calls of a function by itself, 14 of one written further down, 5 loops, and 12 patterns. `answers.ts` and `fence-diff.ts` hold 3 more, all patterns.
