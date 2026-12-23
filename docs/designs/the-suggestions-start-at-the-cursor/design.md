# The suggestions start at the cursor

## Problem

Jordan writes in a box at the bottom of the screen, and the @ and / lists open above it. The suggestion picked most stands at the far end from the cursor, on the phone and on the Mac.

Source:
> Also let’s reverse those still. Various popup menus that go on the bottom are reverse ordered so it makes sense. It makes sense with the suggestions which are also on pressing up.
> <cite>Jordan, 12-23, in #th_ujelebbd7wr4-3jmvpj</cite>

The cut-off list Jordan names after it is #th_3xp2u4wssfm6, released in 1.49.1.

## cmod-web-ui

### Capabilities
none. "A person finds what they pick most and latest first in the @ and / menus, on every device" stays as it is.

### Precedent
```diff
+- Deviation: a suggestion list above the cursor has its first suggestion at the bottom, where T3 Code keeps it on top <- Jordan asked for it, as popup menus at the bottom of a screen do.
```

### API changes
none

### Depends on
No change.

## Overlaps
none. Which suggestion is first stays with `choicesFor` and `skillChoices`, and this changes only where it is drawn.

## UX changes
```diff
 UX.md, Message box
 ## Type @ at the start, or after a space, a bracket, or a quote
-Sees: ... In each group, what they pick most and latest comes first.
+Sees: ... In each group, what they pick most and latest comes first. The first suggestion stands next to the cursor and is picked already: at the bottom of a list above the cursor, and on top of a list under it.

 ## Type / at the start, or after a space, ( or "
-Sees: ... then the rest A to Z. ...
+Sees: ... then the rest A to Z, in the same direction as the @ list. ...

+## Press the up or down arrow in the list
+Sees: the next row that way picked. In a list above the cursor, up goes from the first suggestion to the second.
+Goes to: stays
```

- **Groups** turn around too: Agents next to the cursor, then Projects, Channels, and Threads. Each group's name stays on top of its rows.
- **While they type**, a list above the cursor stays above it, so the order never turns around under their hand. Today a list that gets short enough jumps under the cursor.

## Architecture

1. **One Precedent?** Yes, T3 Code's composer, with the one deviation Jordan asked for.
2. **Do the Modules' Precedents hold?** Yes.
3. **First principles?** One fact, the order of the suggestions, stored once. The side the list opens on is worked out already, and it decides the direction.
4. **Does today's Architecture support it?** Yes.

- `cli/src/app/styles.css`: a list above the cursor lays its rows out with `column-reverse`. The browser then opens it scrolled to the bottom and keeps it there as the rows change.
- `cli/src/app/components/message-box.tsx`: the rows of a group stand in one element, the arrows follow the side, and the list keeps its side while they type.

A screen reader hears the suggestions in the order they rank, as today.

Undo: publish 1.52.1 again.

## Verification

Real keys in a headless browser, at 1440 px and at iPhone 15 size, in a thread, a channel, and a new session, for @ and for /:

- the first suggestion is picked, whole, and nearest the cursor as the list opens
- up goes to the second, down comes back, and down from the first goes to the last
- typing more, then deleting, keeps the first suggestion nearest the cursor
- Return puts in the suggestion that was picked
- with the message box at the top of the screen, the first suggestion is on top and down goes to the second

## Done when

- With the list above the message box, the first suggestion of @ and of / stands next to the cursor and is picked as the list opens, and up goes to the second.

## Revisions

1. The first design.
