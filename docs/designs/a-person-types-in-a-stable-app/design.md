# A person types in a stable app, and one fault stays where it is

## Request

> also please for FUCKS sake fix your FUCKIGN WEB UI. It's FUKCING FREEZING AND FUCKING CRASHING AS I FUCKING TYPE. REVIEW YOUR UFCKING IMPLCIT STATE MAHCINES & FUCKING SORT THEM OUT ARCHITECTURALLY. There are FUNDAMENTAL FUCKING FLAWS in how htis is rendered, bespoke & BULLSHIT fucking code that needs FIXING. ARCHITECTURE that needs fixing. Not fucking hacking. I need astable precedented app not a HACKED UP FUCKING PILE OF SHIT.
> <cite>Jordan, 12-25</cite>

- **Freezing, crashing:** the two faults are fixed and live since 1.71.6. Here, a letter reaches the box alone, and an error ends at the part it is in.
- **Implicit state machines:** [states.md](states.md) gives each state of the box one owner.
- **How this is rendered:** "What one letter runs", under Architecture.
- **Bespoke code:** ProseMirror's own way takes its place. Precedent names each part that stays our own, with Jordan's words for it.

## Related requests

[related.md](related.md) quotes them. Three decide this design:

> we want to have a SYSTEM precednet
> <cite>Jordan, 12-21</cite>

> rendering should be independent from the sync taking time if it does
> <cite>Jordan, 12-21</cite>

> I need to be able to type in the web chat normally
> <cite>Jordan, 12-21</cite>

## Problem

Jordan answers all his agents by typing here. On 12-25 a reply froze for good at its 57th letter, in each of 3 runs, and an address in brackets replaced the whole app with "Something went wrong!". The file of the message box was changed 34 times in eight days.

## Why

He types without watching the app, and a broken post or box costs him that part alone.

## Goal

none

## Current state

A letter takes 17 ms at the median and 54 ms at worst, on 1.72.1, over the 2,915 names of the live Board, at a load of 66. 75% of that work is React drawing the composer again. The editor's own change is 10%.

A quote, an artifact's words, or a text from another device replaces the whole text of an open box, and puts the cursor at its end.

## Solution

The open box is one ProseMirror editor, and its state is the only place its text, its list, and its chips are held. Everything outside enters as one change of that state. Every post, box, list, and screen stops its own error.

## User's perspective

- A letter never waits for the thread, the names, or the network.
- A text from his phone enters the open box on the Mac without moving his cursor.
- When something can't be drawn, he reads or writes it as plain text, and the rest of the app works.
- Every format, key, list, chip, and draft stays. He gives up nothing.

## UX

He types a reply, and a post in the thread can't be drawn. It shows as its plain text, and he goes on typing.

He opens a box whose draft the editor can't read. The draft stands in a plain text box, and Return sends it.

Both are new, and Jordan asked for neither, so they go to him. The screen's error is T3 Code's: the same title and its two buttons, "Try again" and "Reload app".

[ux.md](ux.md) holds the four new sections of `UX.md`. Every other section stays.

## Architecture

```diff
 today                                         after
 lib/drafts.ts   every draft, stored           the same
-  value ─> message-box.tsx ─> value           lib/box.ts   the editor of one draft
-  4 effects write into the editor               letter ─> editor ─> drafts.ts
-  6 useState, 7 refs                            drafts.ts, changed elsewhere ─> one change
                                               lib/known.ts   the names, prepared once
-  ranked(): squashes 2,915 names a letter       names changed ─> one change
                                               components/suggestion-list.tsx
-  inside message-box.tsx                        draws the list the editor's state holds
                                               components/message-box.tsx
                                                 the editor on the page, and its keys
+                                              components/stops-errors.tsx
+                                              cli/checks/typing.ts
```

**The fault:** the box is built as a controlled React input around an editor that holds its own state. So each fact stands twice, and effects copy one over the other. React also runs for each letter, because the text is a prop.

**The rule:** what ends with the open box is the editor's state. What outlives it is `drafts.ts`. A letter goes one way, and an outside change goes the other, and neither comes back.

**What one letter runs:** one ProseMirror transaction, one write of the draft to this device, and the list, drawn after the letter. The composer draws again only when the text becomes empty or stops being empty, or its files change. This is Tiptap's own rule: isolate the editor, and read its state with `useEditorState`.

**An outside change** is the new text read into a document, and the part that differs replaced in one transaction. Five cases ran on the installed packages: the text came out the same, and the cursor kept its place. While a phone's keyboard composes a word, the change waits for the word's end, as T3 Code does.

**Names** are prepared when the directory changes. For "cmod web", matching takes 0.13 ms in place of 4.26.

**An error** stops at the smallest of these: a block of a post, a post, a box, its list, a thread, a screen. `stops-errors.tsx` is T3 Code's `RenderErrorBoundary`, and the router's `defaultErrorComponent` is its error screen. The page sends each error to its server, which writes it to the Log.

**The check before a release:** `bun run release` in `cli/` runs `checks/typing.ts`, then `cmod publish`. The check reads Jordan's posts and the names from the live Board, and writes nothing there. It runs each letter of each post through the box's own steps, then types the longest and the strangest ones in one headless browser. In one minute, it refuses a release whose letter takes over 100 ms or throws. Jordan met both on 1.71.5.

### The five questions

1. **One Precedent?** Yes, ProseMirror, through Tiptap. T3 Code's composer uses it too, but holds the text twice and guards the copies with flags, so its state is not copied.
2. **Do the Modules' Precedents hold?** Yes. T3 Code stays the app's.
3. **First principles?** The draft and the names are stored. The document, the list, and the chips are worked out from them.
4. **Does today's Architecture support it?** `drafts.ts` does. `message-box.tsx` does not, so it changes.
5. **One simple call each?** `<MessageBox draft>` draws a box, and `drafts.change` writes from anywhere.

### Decision

`0007-the-editor-owns-an-open-text.md`: "A message box held its text in React and in its editor, and effects between them froze the page. The editor's state is the only owner of an open text, and everything outside enters it as one transaction. This rejects a controlled text, which T3 Code has, because each letter then draws the page around the box."

## cmod-web-ui, `~/Developer/cmod-web-ui`

### Capabilities
Every line stays. One is added:
```diff
+ - A person can read and answer everything else while one post, message box, or screen can't be drawn.
```

### Precedent
T3 Code, and every deviation in `Precedent.md`, stay. One is added:
```diff
+- Deviation: the message box holds its text as ProseMirror's guide says, where T3 Code holds it in React too <- a letter reaches the box alone.
```
What stays our own in the box, each through an option Tiptap gives for it:
- **Names with spaces, and a cursor inside a name,** in `findSuggestionMatch` <- "put the cursor here @ja|r and press tab"
- **A chip edited letter by letter,** as a mark <- "IF I deleted any of the tag's actual symbols"
- **The order of the list,** in `items` <- "AGENTS which should be the most common & highest weight tag"
- **The place of the list,** in `render` <- "completely hide the input"

### API
Every call of `Module.md` stays: `cmod-web-ui serve`, `cmod/Opener`, `cmod-web-ui/Files`, `cmod-web-ui/Address`.

Inside the app:
```diff
- <MessageBox value onChange …>
+ <MessageBox draft placeholder audience …>   the box of one draft
~ drafts.change(key, next)                    also moves an open box
```

### Depends on
The Modules of `Module.md`.

## Related work

Decisions: [0005](../../architecture/decisions/0005-each-fact-has-one-owner.md) stays, and this one settles the open box. [0001](../../architecture/decisions/0001-no-browser-test-suite.md) stays: the check types into one box before a release, and tests no screen.
Designs: [each fact has one owner](../each-fact-has-one-owner/design.md) owns drafts and sent messages. [Formatting](../a-message-is-formatted-as-it-is-written/design.md), [typed names](../a-typed-name-is-a-tag/design.md), and [the list on the box](../the-list-stands-on-the-box/design.md) keep their UX.

## Overlaps

- **How a search matches and forgives typos:** the menu that goes to anything owns it. This design prepares the names, and changes no result.

## Plan

1. `known.ts`: the names, prepared once.
2. `stops-errors.tsx` and the error screen.
3. `box.ts`, and all five places on `<MessageBox draft>`. The effects and copies go.
4. `checks/typing.ts` and `bun run release`.
5. The plain post and the plain box, pushed last.

## Verification

- `bun test tests/box.test.ts`: each row of states.md.
- `bun run check:typing`: his posts, over the live names.
- In a headless browser at Mac and iPhone size: every section of "Message box" in UX.md, in one of the five places, and one draft in each other.
- A post, a box, and a list made to throw: the rest is typed in and sent.

A headless browser has no iPhone keyboard, so a swiped word is tried on a real iPhone.

## Done when

- No letter of his posts takes over 100 ms, and a release that breaks this is refused.
- `grep -c "setContent\|useRef<Live>" cli/src/app/components/message-box.tsx` prints 0.
- A post that throws shows as text, and he types and sends under it.

## Revisions

1. First.
