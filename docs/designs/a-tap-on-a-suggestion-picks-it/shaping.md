# A tap on a suggestion picks it: Shaping

## Questions

1. Add, remove, refactor, or rewrite? Refactor: four controls keep the box's focus another way.
2. Which one system Precedent? T3 Code's composer menu (`ComposerCommandMenu.tsx`), which the message box copies. Its row prevents `mousedown` and picks on `click`.
3. Which project builds the Capability? cmod-web-ui. No line of `Capabilities.md` or `UX.md` changes: the work makes the box do what "Pick a row, with Return, Tab, or a click" says.

## Energy level

Small. Four handlers change.

## Requirements

| R | Requirement | Status | Source |
|---|-------------|--------|--------|
| R0 | Jordan taps a row of the @, /, or # list on his iPhone, and its chip lands in the box. | Core goal | Jordan: "In the tagging menus, I can't actually tap on items on mobile" |
| R1 | A click with a mouse picks a row too, in every browser. | Must-have | Jordan: "maybe it's desktop as well" |
| R2 | Every control over the box that hit the same cause takes a tap without losing the box's cursor. | Must-have | Jordan: "See what the scope of this actually is" |
| R3 | The keyboard stays up and the cursor stays in the box after the pick. | Must-have | UX.md: "with the cursor right after it" |

## Boundaries

- X1: No R without a quoted source.
- X2: No R for a case nobody hit.
- X3: The suggestion list, its rows, and its keys stay as they are.

## Shapes

- **A: each control prevents the press's `mousedown`, as T3 Code's row does.** The browser moves the focus in the default of `mousedown` in every engine, and Safari on the iPhone sends that `mousedown` after the tap whatever the pointerdown did.
- **B: the list stays open after the box loses the focus, until a press outside it, as T3 Code's list does.** The click then reaches the row, and `pick` gives the box its focus back.

## Fit check

| R | CURRENT | A | B |
|---|---|---|---|
| R0 | ❌ | ✅ | ✅ |
| R1 | ✅ | ✅ | ✅ |
| R2 | ❌ | ✅ | ❌ |
| R3 | ❌ | ✅ | ❌ |

- CURRENT fails R0, R2, R3: with the row's pointerdown handler kept from running, as Safari's own `mousedown` leaves it, a tap in headless Chrome as an iPhone gives `focusout` and `click:BODY`, no chip, and no cursor in the box.
- B fails R2 and R3: the box still loses the focus at the tap, so the iPhone drops its keyboard and raises it again, and the format row and Forward's list keep the fault.

Picked: A.
