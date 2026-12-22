# The suggestion list fits the phone

## Problem

Jordan types @ or / on his phone, and the top of the list is cut off.

Source:
> Also the suggestions picker on mobile is clipped at the top.
> <cite>Jordan, 12-22, in #th_ujelebbd7wr4-3i4vpj</cite>

This is a bug. Its cause is one line: the list works out its room without its own frame, which is 10 px, and without the phone's clock.

Measured in 1.49.0 at iPhone 15 size, with the visible part of the page starting at 430 px, as the keyboard leaves it:

| Order | List starts at | First row starts at |
| --- | --- | --- |
| The keyboard is up, then he types @, as on his phone | 428 | 462 |
| The list is open, then the keyboard moves the page | 351, then 428 | 385, then 462 |

- **In a browser tab** the list's top edge is 2 px out of view, every time.
- **In the app opened from the home screen**, a clock that covers the page hides the first 59 px of the visible part, down to 489. The first row starts at 462, so it is behind the clock.

Which way Jordan opens the app is unknown, and no iPhone was tested: this Mac has no iPhone simulator. The fix holds for both.

## cmod-web-ui

### Capabilities
none

### Precedent
T3 Code, which the message box already copies. This changes only the room the list has, never its order.

### API changes
none

### Depends on
No change.

## Overlaps
#th_thxplgynzypi reverses the order of the list, and reads the same room. This holds in either order.

## UX changes
none. `UX.md` already says the list stands at the cursor.

## Architecture

1. **One Precedent?** Yes.
2. **Do the Modules' Precedents hold?** Yes.
3. **First principles?** The list may use exactly what is visible.
4. **Does today's Architecture support it?** Yes. The browser tells of the move with the `scroll` event of `visualViewport`.

- `cli/src/app/components/message-box.tsx`: the list starts below the visible part's top plus the clock's height, where the build Jarvis tried took the larger of the two. Its frame comes off the room. `place` also runs when the visible part moves.

Undo: publish 1.49.0 again.

## Verification

At iPhone 15 size, with a visible part of 420 px that starts at 430, in 1.49.0 and the new build:

- both orders of the table, for @ and for /
- each with no clock, and with a clock of 59 px

On a Mac, the list looks as it does today.

## Done when

- In all eight cases the list's whole frame stands in the visible part, below the clock, and it scrolls from its first row to its last.

## Revisions

1. The first design.
2. Measures the order Jordan types in, and adds the clock to the visible part's top. Says nothing of the order of the rows.
