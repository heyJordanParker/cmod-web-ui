# The list stands on the box

## Problem

Jordan tags an agent in most posts, from the phone and the Mac. The list of suggestions hangs on the cursor, so where the cursor stands decides which way the list runs and which part of his message it covers.

Source:
> the fucking reverse order on the @ menu should either be reversed everywhere or only on fucking mobile. You literally did he one fucking permutation that is fucking stupid (only reverse on desktop)
>
> Also in certain positions they completely hide the input and a bunch more.
> <cite>Jordan, 12-23, in #th_pmaptl7glysl-4vulpj</cite>

He allows two orders, reversed everywhere or on the phone only. This takes the first, because it is also what he asked for before:
> Also let’s reverse those still. Various popup menus that go on the bottom are reverse ordered so it makes sense.
> <cite>Jordan, 12-23, in #th_ujelebbd7wr4-3jmvpj</cite>

## cmod-web-ui

### Capabilities
none. "A person finds what they pick most and latest first in the @, /, and # menus, on every device" stays as it is.

### Precedent
```diff
-- Deviation: a suggestion list above the cursor has its first suggestion at the bottom, where T3 Code keeps it on top
+- Deviation: the suggestion list above the message box has its first suggestion at the bottom, where T3 Code keeps it on top
+- Deviation: with too little room above the box, the suggestion list stands under it, where T3 Code slides it over the box <- Jordan reported lists that hide what he writes.
```

### API changes
none

### Depends on
No change.

## Overlaps
This replaces two rules: the first suggestion on top of a list under the cursor, from `the-suggestions-start-at-the-cursor`, which Jordan never asked for, and the list placed at the cursor, from `the-suggestion-list-fits-the-phone`. The cut-off top edge that design fixed stays fixed.

## UX changes

One list for @, /, and #, in every message box:

- **Place:** right above the whole box and as wide as it, as in T3 Code and Slack. It never covers the box.
- **Order:** the first suggestion is at the bottom, picked already. Up goes to the second. Nothing changes that.
- **Phone:** the box shows four lines while the list is open, and scrolls to the line being written. A box with a quote already works so.
- **Box at the top of the screen:** with room for fewer than three suggestions above it, the list stands under the box, in the same order.

UX.md holds the exact words, in the Message box section.

## Architecture

1. **One Precedent?** Yes. T3 Code hangs its list on the composer, in `ComposerCommandMenuLayer.tsx`. Ours hung on the cursor.
2. **Do the Modules' Precedents hold?** Yes, with the two deviations above.
3. **First principles?** The order no longer depends on the place, so the code that worked out a side, remembered it, and turned the arrow keys around is deleted.
4. **Does today's Architecture support it?** Yes. Each of the five boxes marks its frame with `data-message-card`, and the list measures that.

Undo: publish 1.57.0 again.

## Verification

The builder opened each box once with real keys, against the live Board with every write blocked. The list covered none of the box, with the first suggestion lowest and picked, and up went to the second:

| Box | Mac, 1440 px | Phone |
| --- | --- | --- |
| Thread, short and long message, cursor at the start and the end | yes | yes |
| New session, the same four | yes | yes |
| Reply under a post | yes | the same code as the thread's box |
| Room for fewer than three suggestions above the box | yes, the list is under it, first suggestion lowest | not opened |

A touch screen the size of an iPhone 15, with 400 px left by the keyboard, shows four suggestions over four lines of the message, with the cursor in view. No real iPhone has shown it.

## Done when

- In every message box, on the phone and the Mac, the first suggestion of @, /, and # is at the bottom of the list, wherever the cursor stands.
- An open list covers no part of the message box.

## Revisions

1. The first design.
