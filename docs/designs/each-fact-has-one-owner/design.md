# What a person writes and sends is kept in one place until it arrives

## Request

> that was a bug; I had a message pre refresh that persisted despine me sending it
> <cite>Jordan, 12-25</cite>

One list of sent messages, `cli/src/app/lib/send.ts`, live for posts and replies. This design brings prompts and new sessions into it.

> have our web agent review its implicit state machines & explicit state machines & design this cleanly; this has been VERY dodgy
> <cite>Jordan, 12-25</cite>

The review is [review.md](review.md), and the state machines are [states.md](states.md). The design gives each fact one owner.

## Related requests

> review all implicit state machines in the web app too & make sure there's no bullshit & bespoke creative nonsense.
> <cite>Jordan, 12-22</cite>

> ALLOW ARTIFACTS TO USE SOME SORT OF FUCKIGN STORAGE.
> <cite>Jordan, 12-25</cite>

> the web app freezes (there's something shitty & bespoke about the design & architecture; figure out what it is and fix it)
> <cite>Jordan, 12-25</cite>

## Problem

Jordan answers all his agents from this app. He can't trust that a text he wrote is kept, or that one he sent is gone. On 12-25 one reply went out twice and woke three agents each time, and he lost half of another and his votes in an artifact. The box was changed on four days for the text it keeps, and Activity's rows at least eight times.

### Cause

A fact has several owners, and each fix taught one of them about another.

1.71.3 still loses a refused prompt and starts a session twice. A reply, which has one owner by now, survives both faults. [review.md](review.md) holds the runs.

## Why

Jordan can send, refresh, and leave without checking what became of his words.

## Goal

none

## Current state

A reply and a new thread survive a refresh and a restart, and a prompt survives neither. An edit stays in the tab it was begun in.

## Solution

Every state of the page is one of four kinds, and one file alone changes each: what the server said, what he is writing, what he sent or pressed, and where he is. What stands on screen is worked out from the four, and stored nowhere.

## User's perspective

- A refused prompt comes back with its reason, also after he left the session or refreshed.
- A new session starts once. When its start fails later, the session he opened says why, with his first prompt in its box. Return starts it again.
- Both hold on every device: he sends from the iPhone, and the Mac gives the text back.
- A message sent while the server is away waits on that device alone, as in WhatsApp, and goes out when the app is open there again.
- An edit he began on the Mac stands on the phone.
- Every screen, key, and mark stays, and he gives up nothing.

## UX

He sends a prompt from his iPhone, and the session refuses it. When he opens that session on the Mac, the prompt stands in the box with the reason over it, so he sends it again or changes it.

No control is added, moved, or removed. A press during a restart goes back with its reason, as today.

```diff
  ## Send a session a prompt it refuses
- Sees: the reason in red above the box, and the text back in the box.
+ Sees: the reason in red above the box, and the text back in the box, on every device, until they send it or dismiss the reason.
  ## New session, press Return
- Sees: "Starting the session…", then its conversation. A refused start says why, and the text stays.
+ Sees: "Starting the session…", then its conversation. A refused start says why, and the text stays. One that fails later says why in that session, with the text in its box, and Return starts it again.
  ## Pick Edit message
- Sees: their post as text in a box.
+ Sees: their post as text in a box, with the same edit on every device until they save or cancel it.
```

## Architecture

```diff
  today                                   after
  server's answers
    lists.ts, numbered                      lists.ts
-   thread-acts.ts writes `unread` itself   pending.ts draws it, as every press
  written
    drafts.ts: posts, replies, prompts      drafts.ts: these, edits, instructions,
                                              and each artifact's answers
-   useKeptState.ts: edits, instructions
  sent or pressed
    send.ts: posts and replies, stored      send.ts: these, prompts, and new sessions,
                                              each until the server answers
-   conversation.tsx: `sent`, `refused`     cmod's mail, from its answer on
-   new.tsx: its own request
    pending.ts: presses, in the page        pending.ts: the same
  where he is
    the address: view, thread, post         the address
-   activity.tsx: seven values              shared/place.ts: one value, one function
-   board.tsx: `walkedTo` again
```

**The rule:** a component reads the four, says what the person did, and holds only what ends with it, such as an open menu.

**[review.md](review.md) lists every state the app holds.** Five of its 14 facts have several owners today, or none that lasts. After the build, each has one.

**[states.md](states.md) holds the five state machines,** each with every event: a text, a message, a press, a row of Activity, and the place in a list. A press is never held for the server, because it could vanish with the page. A row's states are the Board's. The place is one value, changed by one pure function.

### In one app

When crew takes the web app, these files move as they are. `drafts.ts` writes to its `workspace`, `send.ts` is the choice "an unsent post waits on your screen", and `sessions` takes cmod's part below.

### The five questions

1. **One Precedent?** Yes, T3 Code: `composerDraftStore.ts`, and its phone app's `thread-outbox-manager.ts`, which also forgets a message once the server has it.
2. **Do the Modules' Precedents hold?** Yes.
3. **First principles?** The four kinds under Solution.
4. **Does today's Architecture support it?** For posts and a new session here, yes. cmod has to know a repeated prompt and keep a first one, and anyhost a repeated start on another machine, so both change first.
5. **One simple call each?** Yes: `sendReply`, `startThread`, `sendPrompt`, `startSession`, and `change`.

**What it costs:** one write to `localStorage` for each message, and one read of a session's mail as its box opens, 0.07 seconds here.

**Files:** `lib/useKeptState.ts` goes, and `shared/place.ts` comes. `shared/refused.ts` holds the draft's rule for a refused prompt. A text an older version kept in a tab is read once into `drafts.ts`.

### Decision

`0005-each-fact-has-one-owner.md`: "The same text or row was held in several places, so messages came back and were lost. Everything the page holds is the server's answers, what is written, what is sent, or where the person is, and one file alone changes each kind. This rejects a component that keeps a copy, because the copy ends when its screen closes."

## cmod-web-ui, `~/Developer/cmod-web-ui`

### Capabilities
Every line stays. One is added:
```diff
+ - A person gets a message back when it is refused, wherever they are by then.
```

### Precedent
T3 Code, and every deviation in `Precedent.md`, stay.

### API
Every call of `Module.md` stays: `cmod-web-ui serve`, `cmod/Opener`, `cmod-web-ui/Files`, `cmod-web-ui/Address`.

### Depends on
The Modules of `Module.md`, with the calls below.

## cmod, `~/Developer/cmod`

### Capabilities
```diff
+ - An app can send a prompt again after a lost answer, and it arrives once.
+ - An app can read the first prompt of a session that did not start, with the reason.
```

### Precedent
Stripe's idempotency keys, which cmod's Board copies already.

### API
```diff
  board.post, board.reply({ id })  the same id posts once, as today
  sessions.start({ id })           the caller's id, or one cmod picks. A start whose
                                   id runs already answers that session, as today
+ sessions.send(session, { type, text, id })   the same id is one mail, and wakes nobody twice
~ sessions.start({ id, prompt })   the prompt is the session's first mail. A start that
                                   fails leaves it `failed` with the reason, the session
                                   still answers `get`, and its id can start again
  sessions.mail()                  every mail with its `state`, `text`, and `failure`, as today
```
Every other call stays.

### Depends on
nothing new

## anyhost, `~/Developer/anyhost`

### Capabilities
```diff
+ - An app can start a session on another machine again after a lost answer, and it starts once.
```

### Precedent
As cmod's `sessions.start`, which it calls.

### API
```diff
~ anyhost/Machines start(machine, folder, prompt, { agentType, id })   `id` as in `sessions.start`
```
Every other call stays.

### Depends on
nothing new

## Related work

Decisions: none on these systems.
Designs:
- "An artifact keeps what you typed and picked in it", in build: this design takes the artifact's draft as it is.
- cmod's "A start of a session answers with its id at once": so a start can fail after its answer.
- "One app runs your agents", with Jordan: see "In one app".
- [Every press shows its result at once](../every-press-shows-at-once/design.md) and [Activity works like an inbox](../activity-works-like-an-inbox/design.md): both stay.
- [Going back marks the row](../going-back-marks-the-row/design.md): its rules move into `place.ts` unchanged.

## Overlaps

- **A message on its way to a session:** `send.ts` owns it until cmod answers, and cmod's mail from then on. No device keeps a copy after that.

## Plan

1. cmod and anyhost take the ids, and cmod keeps a first prompt.
2. `send.ts` takes prompts and new sessions. A refused prompt comes back, and a session starts once.
3. `drafts.ts` takes edits and instructions. `pending.ts` takes read posts.
4. `place.ts` replaces the values in Activity and the channel.

## Verification

- `bun test tests/outbox.test.ts tests/place.test.ts`: each row of the message and the place in states.md.
- In two headless browsers with a profile each: one sends and closes, the other opens the session and has the text and the reason, once.
- In headless Chrome, against a server that drops, holds, or refuses an answer: a reply, a new thread, a prompt, and a new session, each with a refresh in between, and Done, which then shows what the server holds.

## Done when

- A prompt refused while he is elsewhere stands in its box with the reason, and a new session whose answer was lost starts once. The browser run shows both.
- `grep -rn "walkedTo\|useKeptState\|lastOpen" cli/src` finds nothing.
- A sent message never stands in his box again.

## Revisions

3. Once cmod has a message, cmod alone owns it, so every device gives a refused one back.
2. Artifacts, all five state machines, a late failed start, and crew are in it. The held press and the promise about a second device are out.
1. First.
