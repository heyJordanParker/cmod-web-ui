# Every state the web app holds, and who changes it

This is the review behind [the design](design.md), of the code of 1.71.4. A fact with more than one owner is where a message came back, got lost, or a row jumped. What moves each state stands in [states.md](states.md).

| Fact | Changed by today | After |
| --- | --- | --- |
| Lists, their numbers, the last changes | `held.ts` on the server, `lists.ts` in the page | stays. T3 Code's snapshot and sequence |
| Read posts | `pending.ts` for the marks, `readPosts` for the thread, `readHere` in the screen | `pending.ts` draws both. `readHere` goes |
| Kept answers | `kept.ts`, each on its own since 1.71.1 | stays |
| A text being written | `drafts.ts`, `useKeptState.ts` | `drafts.ts` |
| What he entered in an artifact | the page's frame, so it is lost with its thread | `drafts.ts`, by its own accepted design |
| Files of a text | `files.ts` | stays |
| A message on its way | `send.ts`, `conversation.tsx`, `new.tsx` | `send.ts` |
| A press on its way | `pending.ts` | stays |
| The row, thread, and box he is in | the address, `focused`, `walkedTo` twice, `lastOpen`, `isFinding`, `before` | the address and `place.ts` |
| The post he reads | `held-post.ts` | stays |
| Which discussions are open | `held-post.ts` | stays |
| Who types or thinks | the server's events | stays |
| The version | `version.ts` | stays |
| What a thread needs of him | cmod's Board | stays. The page keeps no copy of the rule |

## The runs behind the cause

Two faults were run in headless Chrome on 1.71.3, behind a test server that stops every write:
- **A refused prompt is lost.** A prompt was sent to a session, the page was left, and the session refused the prompt. Back on the session, the box was empty and no reason stood there. The prompt lived in the state of the screen he left.
- **A new session starts twice.** The server lost its first answer. The text stayed in the box, and a second Return sent a second start with no key.

Where the fact has one owner, the fault is gone. On 1.71.2 a reply came back after a lost answer, and after a refresh. With `send.ts` as its owner, both went out again under one key and the box stayed empty.

## What cmod keeps of a message today

Read on 12-25 in cmod's own store on Jordan's Mac. All 46 prompts sent as Jordan from an app since 12-16 are there with their text. 13 were refused, each because it opened with `/` and no such command exists. All 13 are test messages in two test sessions, so the first page that gives refused prompts back gives none back in a session he works in. Session "permission probe five", whose program exited at its start, has no first prompt there, and cmod answers "No session" for its id.
