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
 # Message box
+
+## Send a session a prompt it refuses
+Sees: the reason in red above the box, and the text back in the box. With new text already there, that text stays, and the reason carries "Copy message" for the refused one until it is dismissed.
+Goes to: stays
```
```text
today              the box empties, and nothing is said

box still empty    session … has no command /Users, and a prompt that opens with / runs one.
                   [ /Users/me/notes.md is stale                                     send ]

new text in it     session … has no command /Users, and a prompt that opens with / runs one.
                   Your new draft was kept.   Copy message   x
                   [ the new text                                                    send ]
```

## Precedent
T3 Code, `apps/web/src/components/chat/useComposerSend.ts`: a failed send puts its text back in an empty composer. When a new draft is there, the draft stays, and a notice that lasts until it is dismissed offers "Copy message".
- Deviation: the notice is the red line above the box, not a toast <- this app has no toast, and that line already shows a failed send.

## Architecture
- `cli/src/server/routes/sessions.ts`: `GET /:id/mail/:mail` answers the one message through `callSession`, so a session of another machine is asked there. A zod schema keeps `deliveredAt` and `failure`.
- `cli/src/server/live.ts` and, for the sessions of other machines, `cli/src/server/devices.ts`: beside the listener of part `messages`, one of part `mail` tells the app `{ type: 'mail', session }`. `cli/src/app/lib/events.ts` turns it into an invalidation of that session's mail query.
- `cli/src/app/screens/conversation.tsx`: after a send, the box reads that message until it holds `deliveredAt` or `failure`. A `failure` shows in the red line. The text returns to an empty box, and otherwise stays behind "Copy message" until the line is dismissed or the text is sent again.

## Verification
- A test of the rule, red first: a failure gives the text back to an empty box, and with new text it keeps both.
- Live on cmod 33.3.0, with a scratch session on this Mac, at Mac size and iPhone 15 size:
  - `/Users/me/notes.md is stale` shows the reason, and the text is back in the box.
  - The same prompt with new text typed before the failure: the new text stays, and "Copy message" copies the refused one.
  - `/rank shortest first: kiwi, fig` runs the Skill, and a plain prompt arrives. Neither shows a line.
- The first two again, in the browser at both sizes, with a scratch session of another machine that anyhost's owner starts and ends. They prove the mail `Change` through `devices.ts`.
- `bun test` in `cli/` passes.

## Done when
A prompt a session refuses always shows its reason, and its text is in the box or one press from it, for a session of this computer and of another, on Mac and phone.
