# A person types in a stable app, and one fault stays where it is

## Request

> also please for FUCKS sake fix your FUCKIGN WEB UI. It's FUKCING FREEZING AND FUCKING CRASHING AS I FUCKING TYPE. REVIEW YOUR UFCKING IMPLCIT STATE MAHCINES & FUCKING SORT THEM OUT ARCHITECTURALLY. There are FUNDAMENTAL FUCKING FLAWS in how htis is rendered, bespoke & BULLSHIT fucking code that needs FIXING. ARCHITECTURE that needs fixing. Not fucking hacking. I need astable precedented app not a HACKED UP FUCKING PILE OF SHIT.
> <cite>Jordan, 12-25</cite>

- **Freezing, crashing:** the two faults are fixed and live since 1.71.6. Here, a letter reaches the box alone, and an error ends at the part it is in.
- **Implicit state machines:** [states.md](states.md) gives each state of the box one owner.
- **How this is rendered:** "What one letter runs", under Architecture.
- **Bespoke code:** the box gets the rules of Signal Desktop's, and the app gets the two parts of T3 Code it was copied without. Precedent names what stays our own.

## Related requests

[related.md](related.md) quotes them. This one decides the Precedent:

> it follows a *SYSTEM* precedent (not a cherry-picked one)
> <cite>Jordan, 12-21</cite>

## Problem

Jordan answers all his agents by typing here. On 12-25 a reply froze for good at its 57th letter, in each of 3 runs, and an address in brackets replaced the whole app with "Something went wrong!". The file of the message box was changed 34 times in eight days.

## Why

He types without watching the app, and a broken post or box costs him that part alone.

## Goal

none

## Current state

[measured.md](measured.md) holds the runs, on 1.72.1 with the live Board.

- **In a thread that rests,** a letter takes 17 ms at the median and 54 ms at worst.
- **In a thread of 144 replies that gets one each second,** the page stops for 55 to 245 ms at each, and letters take up to 207 ms.

A quote, an artifact's words, or a text from another device replaces the whole text of an open box, and puts the cursor at its end.

## Solution

The box copies Signal Desktop's: the editor alone holds the open text, saves it as the draft, and takes a change from outside as one edit. The app builds with the React Compiler and skips posts off the screen, as T3 Code does, so its own work no longer holds a letter. Every post, box, list, and screen stops its own error.

## User's perspective

- He types at the same speed in a resting thread and in one that agents post in.
- A text from his phone enters the open box on the Mac without moving his cursor.
- When something can't be drawn, he reads or writes it as plain text, and the rest of the app works.
- Every format, key, list, chip, and draft stays. He gives up nothing.

## UX

He types a reply, and a post in the thread can't be drawn. It shows as its plain text, and he goes on typing.

He opens a box whose draft the editor can't read. The draft stands in a plain text box, and Return sends it.

Both are new, and Jordan asked for neither, so they go to him. A screen's error is T3 Code's, with its two buttons.

[ux.md](ux.md) holds the four new sections of `UX.md`. Every other section stays.

## Architecture

```diff
 lib/drafts.ts                      stores every draft, as today
-  value ─> message-box.tsx ─> value   4 effects, 6 useState, 7 refs
+  lib/box.ts                       the editor of one draft: a letter goes out to
+                                   drafts.ts, an outside change comes in once
+  lib/known.ts                     the names, prepared once, and read by box.ts
+  components/suggestion-list.tsx   draws the list box.ts holds
~  components/message-box.tsx       the editor on the page, and its keys
+  components/stops-errors.tsx      around each part of a screen
+  checks/typing.ts                 types before a release
```

**The fault:** the box is a controlled React input around an editor that holds its own state. So each fact stands twice, effects copy one over the other, and React runs for each letter.

**Beside the box, two parts of T3 Code are missing here:** the React Compiler, and the CSS that leaves out what is off the screen. So each change of a thread makes React walk the whole page, and Chrome lay out every reply. Both together, tried on a copy of the app, made the usual stop 64 ms in place of 125.

**The rule:** what ends with the open box is the editor's state. What outlives it is `drafts.ts`. A letter goes one way, and an outside change goes the other, and neither comes back.

**What one letter runs:** one transaction of the editor, one write of the draft to this device, and the list, drawn after the letter. The composer draws again only when the text begins or stops being empty, or its files change. This is Tiptap's own rule for React.

**An outside change** replaces only the part of the text that differs, in one transaction, so the cursor keeps its place. While a phone's keyboard composes a word, it waits for the word's end, as in T3 Code.

**Names and thread titles** are prepared when they change, each once. Today the box makes the title of every thread anew when any session changes. For "cmod web", matching takes 0.13 ms in place of 4.26.

**An error** stops at the smallest of these: a block of a post, a post, a box, its list, a thread, a screen. The page sends it to its server, which writes it to the Log.

**A check before each release** types Jordan's posts into the app and refuses a slow or a broken one. [typing-check.md](typing-check.md) holds it.

### In infinity

The web app is part of infinity server there, and these files move as they are. `drafts.ts` writes to `workspace`, `known.ts` reads the Board's module, and every module's screens share the error screen. The check becomes a step of infinity's own release. Only the line that starts it is written twice.

### The five questions

1. **One Precedent?** One for each system: Signal Desktop for the box, T3 Code for the app around it. T3 Code's own box holds the text twice and guards the copies with flags, so it is not copied.
2. **Do the Modules' Precedents hold?** T3 Code's holds better than today, because its build comes too.
3. **First principles?** The draft and the names are stored. The document, the list, and the chips are worked out from them.
4. **Does today's Architecture support it?** `drafts.ts` does. `message-box.tsx` does not, so it changes.
5. **One simple call each?** `<MessageBox draft>` draws a box, and `drafts.change` writes from anywhere.

### Decision

`0007-the-editor-owns-an-open-text.md`: "A message box held its text in React and in its editor, and effects between them froze the page. The editor's state is the only owner of an open text, and everything outside enters it as one transaction. The box copies Signal Desktop. This rejects a controlled text, which T3 Code has, because each letter then draws the page around the box."

## cmod-web-ui, `~/Developer/cmod-web-ui`

### Capabilities
Every line stays. One is added:
```diff
+ - A person can read and answer everything else while one post, message box, or screen can't be drawn.
```

### Precedent
T3 Code, and every deviation in `Precedent.md`, stay. One is added:
```diff
+- Deviation: the message box copies Signal Desktop's: its editor alone holds the open text, and everything outside reaches it by a call <- a letter reaches the box alone, where T3 Code holds the text in React too.
```
[precedents.md](precedents.md) holds what each app does, where this one differs, and the parts that stay our own, each with Jordan's words for it.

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

1. The React Compiler, and posts off the screen left out.
2. `known.ts`: names and titles, prepared once.
3. `stops-errors.tsx` and the error screen.
4. `box.ts`, and all five places on `<MessageBox draft>`. The effects and copies go.
5. `checks/typing.ts` and `bun run release`.
6. The plain post and the plain box, pushed last.

## Verification

- `bun test tests/box.test.ts`: each row of states.md.
- `bun run check:typing`: his posts, over the live names.
- In a headless browser at Mac and iPhone size: every section of "Message box" in UX.md, in one of the five places, and one draft in each other.
- A post, a box, and a list made to throw: the rest is typed in and sent.

**The iPhone:** Jordan swipes one reply at the prototype's address before the release, because no agent has one. The builder replays an iPhone's input before that.

## Done when

- No letter of his posts takes over 100 ms, also while a reply comes in each second, and a release that breaks this is refused.
- `grep -c "setContent\|useRef<Live>" cli/src/app/components/message-box.tsx` prints 0.
- A post that throws shows as text, and he types and sends under it.

## Revisions

2. The app's own work no longer holds a letter, the box copies Signal Desktop, and the iPhone and infinity have their places. Refused in 1: a changing thread still held a letter, and the Precedent was a toolkit.
1. First.
