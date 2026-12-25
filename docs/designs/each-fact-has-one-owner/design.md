# What a person writes and sends is kept in one place until it arrives

## Request

> that was a bug; I had a message pre refresh that persisted despine me sending it
> <cite>Jordan, 12-25</cite>

One list of sent messages, `cli/src/app/lib/send.ts`. It is live for posts and replies, and this design brings prompts and new sessions into it.

> have our web agent review its implicit state machines & explicit state machines & design this cleanly; this has been VERY dodgy
> <cite>Jordan, 12-25</cite>

The review is [review.md](review.md). The design gives each fact one owner.

## Related requests

> review all implicit state machines in the web app too & make sure there's no bullshit & bespoke creative nonsense.
> <cite>Jordan, 12-22</cite>

> the web app freezes (there's something shitty & bespoke about the design & architecture; figure out what it is and fix it)
> <cite>Jordan, 12-25</cite>

## Problem

Jordan answers all his agents from this app. He can't trust that a text he wrote is kept, or that one he sent is gone. On 12-25 one reply went out twice and woke three agents each time, and half of another was lost. The box was changed on four days for the text it keeps, and Activity's rows at least eight times.

### Cause

A fact has several owners, and each fix taught one of them about another.

Two of these faults are still there. Both were run in headless Chrome on 1.71.3, behind a test server that stops every write:
- **A refused prompt is lost.** A prompt was sent to a session, the page was left, and the session refused the prompt. Back on the session, the box was empty and no reason stood there. The prompt lived in the state of the screen he left.
- **A new session starts twice.** The server lost its first answer. The text stayed in the box, and a second Return sent a second start with no key.

Where the fact has one owner, the fault is gone. On 1.71.2 a reply came back in its box after a lost answer, and after a refresh. With `send.ts` as its owner, both went out again under one key and the box stayed empty.

## Why

Jordan can send, refresh, close, and switch devices without checking what became of his words.

## Goal

none

## Current state

A reply and a new thread survive a refresh and a restart, and a prompt survives neither. Done pressed during a restart goes back with "Not done". An edit stays in the tab it was begun in.

## Solution

Every state of the page is one of four kinds, and each kind has one file that alone changes it:
1. **What the server said**, in `lib/lists.ts`.
2. **What he is writing**, in `lib/drafts.ts`.
3. **What he sent or pressed**, in `lib/pending.ts` and `lib/send.ts`.
4. **Where he is**, in the address and `shared/place.ts`.

What stands on screen is worked out from the four, and stored nowhere.

## User's perspective

- A refused prompt comes back with its reason, also after he left the session or refreshed.
- A new session starts once.
- A press during a restart of the server holds, and goes through once it is back.
- An edit he began on the Mac stands on the phone.
- Every screen, key, and mark stays, and he gives up nothing.

## UX

He sends a prompt, opens another session, and the first one refuses the prompt. He comes back to it. The prompt stands in the box with the reason over it, so he sends it again or changes it.

No control is added, moved, or removed. The prompt and the edit follow from his request. The press that holds during a restart is one he neither asked for nor approved.

```diff
  ## Send a session a prompt it refuses
- Sees: the reason in red above the box, and the text back in the box.
+ Sees: the reason in red above the box, and the text back in the box, also after they left the session or refreshed the page.
+ ## Press anything while the server does not answer
+ Sees: what it changed stay. It goes through once the server answers. After 10 seconds the notice says that cmod is reconnecting.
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
    drafts.ts: posts, replies, prompts      drafts.ts: these, edits, and instructions
-   useKeptState.ts: edits, instructions
  sent or pressed
    send.ts: posts and replies, stored      send.ts: these, prompts, and new sessions
-   conversation.tsx: `sent`, `refused`
-   new.tsx: its own request
    pending.ts: presses, in the page        pending.ts: the same, sent until answered
  where he is
    the address: view, thread, post         the address
-   activity.tsx: seven values              shared/place.ts: one value, one function
-   board.tsx: `walkedTo` again
```

**The rule:** one file alone changes each kind of fact. A component reads the four, says what the person did, and holds only what ends with it, such as an open menu.

**The review of every state the app holds stands in [review.md](review.md),** with who changes each today and after. Four of its 13 facts have several owners today: read posts, a text being written, a message on its way, and the place in a list. After it, each has one.

### A message

| State | Left by | Goes to |
| --- | --- | --- |
| written | Return | sending. The box empties in the same step |
| sending | no answer | sending, after 1 to 16 seconds, under the same key |
| sending | a refresh | sending, from the new page |
| sending | the server takes it | gone for a post. A prompt waits for its session |
| taken by cmod | the session takes it | gone |
| sending, or taken by cmod | a refusal | written, with the reason |

### The place in a list

`place(state, event)` is a pure function. The state is the marked row, the row left last, whether the cursor goes in the box, and the order of rows before the last answer. The events are point, step, open, answer, leave, back, touch, and news. Activity and a channel both use it, so a step works the same in both. `isStill` belongs to the motion of rows and stays with it.

### The five questions

1. **One Precedent?** Yes, T3 Code: its numbered snapshot, `threadCommandQueue.ts`, `composerDraftStore.ts`, and its phone app's outbox, `apps/mobile/src/state/thread-outbox-manager.ts`.
2. **Do the Modules' Precedents hold?** Yes. T3 Code is this app's Precedent already.
3. **First principles?** Four facts: what the server said, what he wrote, what he sent, and where he is.
4. **Does today's Architecture support it?** For posts, yes. For prompts and new sessions cmod has to know a repeated one, so cmod changes first.
5. **One simple call each?** Yes: `sendReply`, `startThread`, `sendPrompt`, `startSession`, and `change`. Each decides alone about waiting, storing, and giving back.

**What it costs:** a sent message adds one small write to `localStorage`. The suite takes 9 seconds today, and the new tests are of pure functions.

**Files:** `lib/useKeptState.ts` and `shared/refused.ts` go, and `shared/place.ts` comes. A text that an older version kept in a tab is read once into `drafts.ts`, so none is lost.

### Decision

`0005-each-fact-has-one-owner.md`: "The same text or row was held in several places, and each fix taught one about another, so messages came back and were lost. Everything the page holds is the server's answers, what is written, what is sent, or where the person is, and one file alone changes each kind. This rejects a component that keeps a copy of any of them, because the copy ends when its screen closes."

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
The Modules of `Module.md`, and in `cmod/Sessions` the key below.

## cmod, `~/Developer/cmod`

### Capabilities
```diff
+ - An app can send a prompt or start a session again after a lost answer, and it happens once.
```

### Precedent
Stripe's idempotency keys, which cmod's Board copies already.

### API
```diff
  board.post(channel, { id })     the same id posts once, as today
  board.reply(id, { id })         the same id posts once, as today
+ sessions.send(session, { id })  the same id is one mail, and answers its receipt
+ sessions.start({ id })          the same id is one session, and answers it
```
Every other call stays.

### Depends on
nothing new

## Related work

Decisions: none on these systems.
Designs:
- [Every press shows its result at once](../every-press-shows-at-once/design.md): it made `pending.ts` and the server's number. It took a press back when the server was away, and this design holds it in the open page.
- [Activity works like an inbox](../activity-works-like-an-inbox/design.md): the Board works out each row, and that stays.
- [Going back marks the row](../going-back-marks-the-row/design.md): its rules move into `place.ts` unchanged.

## Overlaps

- **A message on its way to a session:** `send.ts` owns it until cmod stored it, and cmod's mail from then on.

## Plan

1. cmod takes the two keys.
2. `send.ts` takes prompts and new sessions. A refused prompt comes back, and a session starts once.
3. `drafts.ts` takes edits and instructions. `pending.ts` takes read posts and waits for an answer.
4. `place.ts` replaces the values in Activity and the channel.

## Verification

- `bun test tests/outbox.test.ts`: a message of each of the four kinds is sent under one key until it is answered, and comes back once when it is refused.
- `bun test tests/place.test.ts`: each event from each state, with each rule `UX.md` gives for a row of Activity.
- In headless Chrome against a test server that drops, holds, or refuses an answer: a reply, a new thread, a prompt, a new session, and Done, each with a refresh in between.

## Done when

- A prompt refused while he is elsewhere stands in its box with the reason. Shown by the browser run above.
- Two Returns on a new session whose answer was lost start one session. Shown by the same run.
- `grep -rn "walkedTo\|useKeptState\|lastOpen" cli/src` finds nothing.
- A sent message never stands in his box again.

## Revisions

1. First.
