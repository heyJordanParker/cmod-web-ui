# Every state the web app holds, and who changes it

This is the review behind [the design](design.md), of the code of 1.71.3. A fact with more than one owner is where a message came back, got lost, or a row jumped.

| Fact | Changed by today | After |
| --- | --- | --- |
| Lists, their numbers, the last changes | `held.ts` on the server, `lists.ts` in the page | stays. T3 Code's snapshot and sequence |
| Read posts | `pending.ts` for the marks, `readPosts` for the thread, `readHere` in the screen | `pending.ts` draws both. `readHere` goes |
| Kept answers | `kept.ts`, each on its own since 1.71.1 | stays |
| A text being written | `drafts.ts`, `useKeptState.ts` | `drafts.ts` |
| Files of a text | `files.ts` | stays |
| A message on its way | `send.ts`, `conversation.tsx`, `new.tsx` | `send.ts` |
| A press on its way | `pending.ts` | stays |
| The row, thread, and box he is in | the address, `focused`, `walkedTo` twice, `lastOpen`, `isFinding`, `before` | the address and `place.ts` |
| The post he reads | `held-post.ts` | stays |
| Which discussions are open | `held-post.ts` | stays |
| Who types or thinks | the server's events | stays |
| The version | `version.ts` | stays |
| What a thread needs of him | cmod's Board | stays. The page keeps no copy of the rule |
