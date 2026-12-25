# A person types in a stable app, and one fault stays where it is

## Request

> also please for FUCKS sake fix your FUCKIGN WEB UI. It's FUKCING FREEZING AND FUCKING CRASHING AS I FUCKING TYPE. REVIEW YOUR UFCKING IMPLCIT STATE MAHCINES & FUCKING SORT THEM OUT ARCHITECTURALLY. There are FUNDAMENTAL FUCKING FLAWS in how htis is rendered, bespoke & BULLSHIT fucking code that needs FIXING. ARCHITECTURE that needs fixing. Not fucking hacking. I need astable precedented app not a HACKED UP FUCKING PILE OF SHIT.
> <cite>Jordan, 12-25</cite>

> as long as it doesn't change my UX go nuts & own this
> that said, I don't want "something went wrong" & my app to fucking crash.
> An INPUT fucking field shouldn't crash the app.
> Make sure the architecture is in a shape that makes this sort of nonsense categorically impossible.
> Shape it, plan it with Jarvis & build it
> <cite>Jordan, 12-25</cite>

- **"doesn't change my UX":** while nothing fails, every pixel and key stays.
- **"I don't want 'something went wrong'":** no such screen is left.
- **"categorically impossible":** Architecture says why.
- **Implicit state machines:** [states.md](states.md).

## Related requests

[related.md](related.md) quotes them. This one decides the Precedent:

> it follows a *SYSTEM* precedent (not a cherry-picked one)
> <cite>Jordan, 12-21</cite>

## Problem

Jordan answers all his agents by typing here. On 12-25 a reply froze for good at its 57th letter, in each of 3 runs, and an address in brackets replaced the whole app with "Something went wrong!".

## Why

He types without watching the app, and a fault costs him the look of one part.

## Goal

none

## Current state

The two faults are fixed since 1.71.6, and since 1.72.3 a new reply no longer makes the page restyle and read itself again. A letter takes 17 ms at the median in a resting thread. Under a new reply each second, up to two of 140 letters wait over 100 ms. [measured.md](measured.md) holds the runs.

A quote, an artifact's words, or a text from another device replaces the whole text of an open box, and puts the cursor at its end. Any error while React draws replaces the whole app. The box is a controlled React input around an editor with its own state, so each fact stands twice and React runs for each letter.

## Solution

A typed letter runs no code that draws the app, so an error in it can't unmount the app. Work that grows with the Board or the text runs in a worker, so it can't hold a letter. And every part of a screen has a plain form of text and links, which stands in when the part fails.

## User's perspective

- He types on, whatever fails or runs long. Under a new reply each second, about one letter in 100 still waits, because the browser frees memory or the channel beside it draws its news.
- A text from his phone enters the open box on the Mac without moving his cursor.
- When a part can't be drawn, he reads or writes it as plain text, and everything else works.
- Every format, key, list, chip, and draft stays. He gives up nothing.

## UX

Nothing changes while the app works. In place of today's crash, he sees a post as its text, a message box as a plain text box, and a row as its title. [ux.md](ux.md) holds these sections.

## Architecture

```diff
 lib/drafts.ts                      stores every draft, as today
-  value ─> message-box.tsx ─> value   4 effects, 6 useState, 7 refs
+  lib/box.ts                       the editor of one draft, with no React in it
+  lib/names.worker.ts              the names and Skills: it finds the choices and the typed names
+  components/suggestion-list.tsx   draws the choices the worker answered
~  components/message-box.tsx       a place on the page for box.ts
+  components/part.tsx              a part of a screen, with its plain form
~  router.tsx                       every screen is a part
+  checks/typing.ts                 types before a release
```

**The rule:** what ends with the open box is the editor's state, and what outlives it is `drafts.ts`. A letter goes out, an outside change comes in, and neither comes back.

**Why a letter can't take the app down:** React unmounts the app only for an error thrown while it draws. A letter is one transaction of the editor and one write of the draft, in an event of the browser, and draws nothing of React but the Send button, a part of its own, as the text begins or ends. An error there ends that event, and the text stands.

**Why a letter can't be held:** the editor sends the words around the cursor to the worker, and draws. The answer opens the list or makes the chip, if the text is still the one it was asked for. A worker that takes over a second is ended and started again: the list stays away once, and he types on. The matcher that never came back on 12-25 would cost him one list.

**An outside change** replaces only the part of the text that differs, in one transaction, so the cursor keeps its place. While a phone's keyboard composes a word, it waits for the word's end, as in T3 Code.

**Why no post or screen can take the app down:** `Part` takes the plain form as a required value, so no part exists without one. The Markdown block, the post, the row, the box, and the sidebar are each drawn through it, and the router draws every screen in one, so a new screen has it with no line of its own. A plain form holds text and links alone, and reads nothing. When a new version of the data comes, the part is drawn as itself again. The page sends each error to its server, which writes it to the Log.

[typing-check.md](typing-check.md) holds the check before each release.

### In infinity
These files move as they are. `drafts.ts` writes to `workspace`, the worker reads the Board's module, and every module's screens are parts.

### The five questions

1. **One Precedent?** One for each system: Signal Desktop for the box and T3 Code for the app around it. T3 Code's own box holds the text twice, so it is not copied.
2. **Do the Modules' Precedents hold?** T3 Code's does.
3. **First principles?** The draft and the names are stored. The document, the list, and the chips are worked out from them.
4. **Does today's Architecture support it?** `drafts.ts` does. `message-box.tsx` does not, so it changes.
5. **One simple call each?** `<MessageBox draft>` draws a box, and `drafts.change` writes from anywhere.

### Decision

`0007-the-editor-owns-an-open-text.md`: "An error or a slow search in one typed letter took the app with it. The editor alone holds an open text and runs outside React, its searches run in a worker, and everything outside enters as one transaction. This rejects a controlled text, which T3 Code has."
`0008-every-part-has-a-plain-form.md`: "An error in one post took the whole app. Each part of a screen is drawn through `Part`, which requires its plain form of text and links. This rejects an error message, because a person needs what the part holds."

## cmod-web-ui, `~/Developer/cmod-web-ui`

### Capabilities
Every line stays. One is added:
```diff
+ - A person can read and answer everything else while one part of it can't be drawn.
```

### Precedent
T3 Code, and every deviation in `Precedent.md`, stay. Two are added, and the last one is so today:
```diff
+- Deviation: the message box copies Signal Desktop's: its editor alone holds the open text, and everything outside reaches it by a call <- a letter reaches the box alone, where T3 Code holds the text in React too.
+- Deviation: a thread draws all its posts, where T3 Code draws the rows near the screen <- a link and the browser's search reach each one.
```
[precedents.md](precedents.md) holds what each app does, and Jordan's words for each part that stays our own.

### API
Every call of `Module.md` stays: `cmod-web-ui serve`, `cmod/Opener`, `cmod-web-ui/Files`, `cmod-web-ui/Address`.

Inside the app:
```diff
- <MessageBox value onChange …>
+ <MessageBox draft placeholder audience …>   the box of one draft
+ <Part plain={…}>                            a part of a screen, and what stands in for it
~ drafts.change(key, next)                    also moves an open box
```

### Depends on
The Modules of `Module.md`.

## Related work

Decisions: [0005](../../architecture/decisions/0005-each-fact-has-one-owner.md) and [0001](../../architecture/decisions/0001-no-browser-test-suite.md) stay. The check types into one box before a release, and tests no screen.
Designs: [formatting](../a-message-is-formatted-as-it-is-written/design.md), [typed names](../a-typed-name-is-a-tag/design.md), and [the list on the box](../the-list-stands-on-the-box/design.md) stay.

## Overlaps

- **How a search matches and forgives typos:** the menu that goes to anything owns it. This design changes no result.

## Plan

1. `part.tsx`, the router, and the plain forms. "Something went wrong!" goes.
2. `names.worker.ts`: the choices and the typed names.
3. `box.ts`, and all five places on `<MessageBox draft>`. The effects and copies go.
4. `checks/typing.ts` and `bun run release`.

## Verification

[measured.md](measured.md) holds a trial of both claims in Chrome.

- `bun test tests/box.test.ts`: each row of states.md.
- `bun run check:typing`: his posts, over the live names.
- In a headless browser at Mac and iPhone size: every section of "Message box" in UX.md, in one of the five places, and one draft in each other.
- Each kind of part made to throw, and a letter's own code too: he types and sends beside it, and no screen says that something went wrong.
- A worker made to loop: every letter is drawn, and the list is back after a second.

**The iPhone:** [typing-check.md](typing-check.md) says how it is tried, because no agent has one.

## Done when

- In a resting thread, no letter of his posts takes the page over 100 ms of work. While a reply comes in each second, at most one in 50 does. A release that breaks this is refused.
- `grep -c "setContent\|useRef<Live>" cli/src/app/components/message-box.tsx` prints 0.
- `git grep -i "went wrong" cli/src/app` finds nothing, and neither does a page where every kind of part throws.

## Revisions

5. A letter runs outside React, its searches run in a worker, and no error screen is left, as Jordan asked.
3. The React Compiler and the posts left off the screen are gone.
2. The box copies Signal Desktop, and the iPhone and infinity have their places.
1. First.
