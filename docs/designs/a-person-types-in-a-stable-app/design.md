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

While nothing fails, every pixel and key stays. No "something went wrong" is left. Architecture says why the faults can't come back, and [states.md](states.md) holds the states.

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

A change from outside replaces the whole text of an open box, and puts the cursor at its end. Any error while React draws replaces the whole app. The box is a controlled React input around an editor with its own state, so each fact stands twice and React runs for each letter.

## Solution

The editor alone holds the open text, outside React, so an error in a letter can't unmount the app. Every search over a text goes once through what it was given, and `bun run check` refuses one that could go on for good. Each part of a screen has a plain form that shows everything it holds.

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
+  components/suggestion-list.tsx   draws the list box.ts holds
+  shared/known.ts                  the names, prepared when they change, and matched at each letter
+  components/part.tsx              a part of a screen, with its plain form
~  router.tsx                       every screen is a part
+  shared/walk.ts                   goes once through the tree of a text
+  eslint.config.js                 refuses a search that could go on for good
+  checks/typing.ts                 types before a release
```

**Why a letter can't take the app down:** React unmounts the app only for an error thrown while it draws. A letter runs in an event of the browser, and draws nothing of React but the Send button, a part of its own. [measured.md](measured.md) holds the trial.

**Why a search ends:** the search that froze him called itself for each way to split his words. The code that reads his text may only go once through a list it was given, and `bun run check` refuses the rest there: a function that calls itself, a `while`, and a pattern that can go back over its text. It refuses the search of 12-25. [searches.md](searches.md) holds the rule, its files, and the one thing it does not reach: a library that reads Markdown or draws code. A text a library never finishes ends one page, once.

**An error:** in a letter, the box becomes the plain box, with the text that stands on the screen. While React draws, `Part` draws the plain form, which it requires. [states.md](states.md) holds both, a text that ends its page, a draft that can't be stored, and a change from outside. The page sends each error to its server, which writes it to the Log, and sends the first of its kind in a version to this project's agent, so Jordan never has to report it.

[typing-check.md](typing-check.md) holds the check before each release.

### In infinity
These files move as they are. `drafts.ts` writes to `workspace`, `known.ts` reads the Board's module, and every module's screens are parts.

### The five questions

1. **One Precedent?** One for each system: VS Code for the box, its limits, and how it fails. T3 Code for the app around it, whose own box holds the text twice.
2. **Do the Modules' Precedents hold?** T3 Code's does.
3. **First principles?** The draft and the names are stored. The document, the list, and the chips are worked out from them.
4. **Does today's Architecture support it?** `drafts.ts` does. `message-box.tsx` does not, so it changes.
5. **One simple call each?** `<MessageBox draft>` draws a box, and `drafts.change` writes from anywhere.

### Decision

`0007-the-editor-owns-an-open-text.md`: "A typed letter drew the page, so an error or a slow search in it took the app with it. The editor alone holds an open text, outside React, and everything outside enters as one transaction, as in VS Code. This rejects a controlled text, which T3 Code has."
`0009-a-search-goes-once-through-its-text.md`: "A search that called itself for each way to split a text froze the page. The code that reads a text only goes once through a list it was given, and `bun run check` refuses a function that calls itself, a `while`, and a pattern that goes back. This rejects a worker, because Return would wait for it."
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
+- Deviation: the message box copies VS Code: its editor alone holds the open text, and a name is matched over 128 letters <- his typing breaks nothing, where T3 Code holds the text in React too.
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
~ drafts.change(key, next)                    also moves an open box
```

### Depends on
The Modules of `Module.md`.

## Related work

Decisions: [0005](../../architecture/decisions/0005-each-fact-has-one-owner.md) and [0001](../../architecture/decisions/0001-no-browser-test-suite.md) stay. The check types into one box before a release, and tests no screen.
Designs: [formatting](../a-message-is-formatted-as-it-is-written/design.md), [typed names](../a-typed-name-is-a-tag/design.md), and [the list on the box](../the-list-stands-on-the-box/design.md) stay.

## Overlaps

- **How a search matches:** the menu that goes to anything owns it.

## Plan

1. `part.tsx`, the router, and the plain forms. "Something went wrong!" goes.
2. The rule of searches.md, the 37 places it refuses today, `walk.ts`, and `known.ts`.
3. `box.ts`, and all five places on `<MessageBox draft>`. The effects and copies go.
4. `checks/typing.ts` and `bun run release`.

## Verification

- `bun test tests/box.test.ts`: each row of states.md.
- `bun run check:typing`: his posts, over the live names.
- In a headless browser at Mac and iPhone size: every section of "Message box" in UX.md, in one of the five places, and one draft in each other.
- Each kind of part made to throw, and a letter's own code too: he types and sends beside it, and no screen says that something went wrong.
- The search of 12-25, put back: `bun run check` refuses it.
- A reading made to loop: the page is closed and opened, and the text stands as it was written.
- A store made to refuse the draft: a reload asks first.

**The iPhone:** [typing-check.md](typing-check.md) says how it is tried, because no agent has one.

## Done when

- In a resting thread, no letter of his posts takes the page over 100 ms of work. While a reply comes in each second, at most one in 50 does. A release that breaks this is refused.
- The search of 12-25 fails `bun run check`, and so does a pattern that can go back over its text.
- A thread of 144 replies opens as fast as in 1.72.3.
- `git grep -i "went wrong" cli/src/app` finds nothing, and neither does a page where every kind of part throws.

## Revisions

8. The check refuses the kind of search that froze him, which 7 let through, and a long file keeps its look.
6 and 7. Refused: with a worker, Return waited for an answer, and a new post had no look.
1 to 5. The box copied Signal Desktop, then only the search left the page.
