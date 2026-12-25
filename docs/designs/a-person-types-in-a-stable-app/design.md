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

The page's own thread holds the editors and draws ready answers. Every reading of a text and every search runs in a worker, which the page ends when it takes over a second. A letter draws nothing of React. Each part of a screen has a plain form that shows everything it holds.

## User's perspective

- He types on, whatever fails or runs long. Under a new reply each second, about one letter in 100 still waits, because the browser frees memory or the channel beside it draws its news.
- A text from his phone enters the open box on the Mac without moving his cursor.
- When a part can't be drawn, he reads or writes it as plain text, and everything else works.
- Every format, key, list, chip, and draft stays. He gives up nothing.

## UX

Nothing changes while the app works. In place of today's crash, he sees a post as its text, a message box as a plain text box, and a list or a screen as the lines it holds, each a link where the row was one. [ux.md](ux.md) holds these sections.

## Architecture

```diff
 lib/drafts.ts                      stores every draft, as today
-  value ─> message-box.tsx ─> value   4 effects, 6 useState, 7 refs
+  lib/box.ts                       the editor of one draft, with no React in it
~  components/message-box.tsx       a place on the page for box.ts
+  components/suggestion-list.tsx   draws the choices the worker answered
+  reader/                          the worker: posts, titles, names, Skills, and what a send writes
-  lib/text.ts, shared/mentions.ts  read and searched on the page
+  lib/readings.ts                  asks the reader, keeps each answer, and ends a slow one
+  components/part.tsx              a part of a screen, with its plain form
~  router.tsx                       every screen is a part
+  checks/typing.ts                 types before a release
```

**One rule makes it hold:** the page imports nothing from `reader/`. `bun run check` checks the two folders as projects of their own, so an import across them doesn't compile. The next search somebody writes can't reach the page's thread.

**What a letter still runs:** one transaction of the editor, its input rules over the last 500 letters, which is Tiptap's own limit, and one walk over the box's nodes that writes the draft. None of them searches.

**Drawing a post:** the page draws the tree the reader answered, and keeps it by its text. A thread shows its outline until the trees are there, as it does for its posts today. A text that takes over a second is drawn as it was written.

**Send:** the box empties and the message goes into the list of `send.ts`, as today. The reader writes the references on its way out, so Return waits for no search.

**An error:** in a letter, the box becomes the plain box, with the text that stands on the screen. While React draws, `Part` draws the plain form, which it requires. [states.md](states.md) holds both, a draft that can't be stored, and Return before the reader has answered.

**An outside change** replaces only the part of the text that differs, in one transaction, so the cursor keeps its place. While a phone's keyboard composes a word, it waits for the word's end.

[typing-check.md](typing-check.md) holds the check before each release.

### In infinity
These files move as they are. `drafts.ts` writes to `workspace`, the reader reads the Board's module, and every module's screens are parts.

### The five questions

1. **One Precedent?** One for each system: VS Code for the box, what reads for it, and how both fail. T3 Code for the app around it, whose own box holds the text twice.
2. **Do the Modules' Precedents hold?** T3 Code's does.
3. **First principles?** The draft and the names are stored. The document, the list, and the chips are worked out from them.
4. **Does today's Architecture support it?** `drafts.ts` does. `message-box.tsx` does not, so it changes.
5. **One simple call each?** `<MessageBox draft>` draws a box, and `drafts.change` writes from anywhere.

### Decision

`0007-the-page-reads-no-text.md`: "A slow search or an error in one typed letter took the app with it. The editor alone holds an open text, outside React, and every reading of a text and every search runs in a worker the page can end, as in VS Code. This rejects a limit on each search, because the next search has none."
`0008-every-part-has-a-plain-form.md`: "An error in one post took the whole app. Each part of a screen is drawn through `Part`, which requires a plain form of every line it holds. This rejects an error message, because a person needs what the part holds."

## cmod-web-ui, `~/Developer/cmod-web-ui`

### Capabilities
Every line stays. One is added:
```diff
+ - A person can read and answer everything else while one part of it can't be drawn.
```

### Precedent
T3 Code, and every deviation in `Precedent.md`, stay. Two are added, and the last one is so today:
```diff
+- Deviation: the message box copies VS Code: its editor alone holds the open text, and a worker reads texts and finds names for it <- no text can hold or break his typing, where T3 Code does both on the page.
+- Deviation: a thread draws all its posts, where T3 Code draws the rows near the screen <- a link and the browser's search reach each one.
```
[precedents.md](precedents.md) holds what each app does, and Jordan's words for each part that stays our own.

### API
Every call of `Module.md` stays: `cmod-web-ui serve`, `cmod/Opener`, `cmod-web-ui/Files`, `cmod-web-ui/Address`.

Inside the app:
```diff
- <MessageBox value onChange …>
+ <MessageBox draft placeholder audience …>   the box of one draft
+ <Part plain={…}>                            a part of a screen, and every line it holds
+ readings.of(text)                           what the reader answered, or nothing yet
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
2. `reader/` and `readings.ts`: posts, titles, names, and what a send writes.
3. `box.ts`, and all five places on `<MessageBox draft>`. The effects and copies go.
4. `checks/typing.ts` and `bun run release`.

## Verification

[measured.md](measured.md) holds a trial of both claims in Chrome.

- `bun test tests/box.test.ts`: each row of states.md.
- `bun run check:typing`: his posts, over the live names.
- In a headless browser at Mac and iPhone size: every section of "Message box" in UX.md, in one of the five places, and one draft in each other.
- Each kind of part made to throw, and a letter's own code too: he types and sends beside it, and no screen says that something went wrong.
- A reader made slow, and one made to loop: every letter is drawn, "@jar" and Return picks Jarvis once it answers, and no half name is sent.
- A store made to refuse the draft: a reload asks first.

**The iPhone:** [typing-check.md](typing-check.md) says how it is tried, because no agent has one.

## Done when

- In a resting thread, no letter of his posts takes the page over 100 ms of work. While a reply comes in each second, at most one in 50 does. A release that breaks this is refused.
- An import of `reader/` in the page fails `bun run check`.
- A thread of 144 replies opens as fast as in 1.72.3.
- `git grep -i "went wrong" cli/src/app` finds nothing, and neither does a page where every kind of part throws.

## Revisions

6. Every reading of a text leaves the page's thread, and VS Code is the box's one Precedent. Refused in 5: only the search had left it, and Return could send half a name.
5. No error screen is left, as Jordan asked.
1 to 3. The box copied Signal Desktop, and a reply no longer holds a letter.
