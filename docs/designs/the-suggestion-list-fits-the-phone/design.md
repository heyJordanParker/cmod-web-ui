# The suggestion list fits the phone

## Problem

Jordan types @ or / on his phone, and the top of the list is cut off. The first suggestion, the one he picks most, stands there.

Source:
> Also the suggestions picker on mobile is clipped at the top.
> <cite>Jordan, 12-22, in #th_ujelebbd7wr4-3i4vpj</cite>

This is a bug, reproduced at iPhone size with the view an iPhone's keyboard leaves. The keyboard moves the visible part of the page down by 430 px. In 1.49.0 the list starts at 351 px, so its first 79 px, with the first suggestion, are out of view.

- iOS makes the visible part smaller first, and then moves it. The list measures its room at the first and never hears of the second.
- The room also leaves out the list's own border and padding, 10 px, and the clock and notch of a phone that runs the app from its home screen.

## cmod-web-ui

### Capabilities
none

### Precedent
T3 Code, which the message box already copies, keeps the first suggestion on top. The order stays.

### API changes
none

### Depends on
No change.

## Overlaps
none

## UX changes
none. `UX.md` already says the list stands at the cursor.

## Architecture

1. **One Precedent?** Yes.
2. **Do the Modules' Precedents hold?** Yes.
3. **First principles?** The list may use exactly what is visible.
4. **Does today's Architecture support it?** Yes. The browser tells of the move with the `scroll` event of `visualViewport`.

- `cli/src/app/components/message-box.tsx`: `place` also runs on that event, and takes the list's frame and the safe area off the room.

Undo: publish 1.49.0 again.

## Verification

At iPhone 15 size, with a visible part of 420 px moved down by 430: the list's top and first row against the visible edge, in 1.49.0 and the new build. On a Mac, the list looks as it does today.

## Done when

- With the keyboard open, the @ and / lists show their first suggestion whole, and scroll to the last.

## Revisions

1. The first design.
