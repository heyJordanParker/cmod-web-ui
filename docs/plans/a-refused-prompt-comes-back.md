# A refused prompt comes back to the box

## Problem
A person writes to a running session, the box empties, and nothing arrives. `cmod/Sessions.send` answers `queued` before the session takes the prompt, and the web app empties the box on that answer. A session can refuse the prompt after it. From cmod 33.3.0 it does so for a prompt that opens with a slash and names no command, such as `/Users/me/notes.md is stale`. The person reads no reason, and their text is gone.

Source: hit in #th_2bgs3t5q3yq4, where four prompts were lost this way. It is a part of Jordan's ask in #th_z3wyn5dt44el that a Skill sent to an agent runs.

## Modules
- cmod-web-ui: no change to Module.md.
  - Capabilities: "A person reads a session's conversation back to its first turn, sends it a prompt, and stops its turn", unchanged.
  - Depends on: `cmod/Sessions`, whose `read(session, 'mail', { id })` and `Change` of part `mail` it starts to use.
Overlaps: none. cmod owns the delivery and the reason.

## Capability changes
none

## UX changes
```diff
 UX.md
+# Session
+
+## Send a prompt the session refuses
+Sees: the reason in red above the box, and the text back in the box when nothing new is typed there
+Goes to: stays
```
```text
today   the box empties, and nothing is said
after   session … has no command /Users, and a prompt that opens with / runs one.
        [ /Users/me/notes.md is stale                                     send ]
```

## Precedent
Slack: a message that could not be sent says so, and its text is kept to send again. No deviation in what the person gets.
- Local: the red line above this box, which already shows a failed `send`.

## Architecture
- `cli/src/server/routes/sessions.ts`: `GET /:id/mail/:mail` answers the one message through `callSession`, so a session of another machine is asked there. A zod schema keeps `deliveredAt` and `failure`.
- `cli/src/server/live.ts` and, for the sessions of other machines, `cli/src/server/devices.ts`: beside the listener of part `messages`, one of part `mail` tells the app `{ type: 'mail', session }`. `cli/src/app/lib/events.ts` turns it into an invalidation of that session's mail query.
- `cli/src/app/screens/conversation.tsx`: after a send, the box reads that message until it holds `deliveredAt` or `failure`. A `failure` shows in the red line, and the text returns to the box when the box is empty.

## Verification
- A test of the rule, red first: a failure gives the text back to an empty box, and leaves a box with new text as it is.
- Live on cmod 33.3.0, with a scratch session on this Mac: `/Users/me/notes.md is stale` shows the reason and returns. `/rank shortest first: kiwi, fig` runs the Skill and returns nothing. A plain prompt arrives, and the box stays empty. Mac size and iPhone 15 size.
- A session of another machine: the route answers its message, read only.
- `bun test` in `cli/` passes.

## Done when
No prompt a session refuses leaves the box without its reason and its text.
