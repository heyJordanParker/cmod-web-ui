# The states of the web app, and what moves each

These are the state machines behind [the design](design.md). Each has one file that alone moves it. "Today" marks what the build changes.

## A text being written, `lib/drafts.ts`

One draft for each box: a post, a reply, a prompt, a new session, an edit, an instruction, and an artifact's answers.

| State | Event | Goes to |
| --- | --- | --- |
| empty | he types | written, on this device at each letter, and on every device after a second |
| written | another device wrote later | written, with the later text |
| written | he sends or cancels | empty, on every device |
| any | the server refuses a post he sent from here | written, with the refused text above what he wrote since |
| any | the box opens, and cmod holds a refused prompt this draft has not had | the same. The draft now names that prompt in `back`, so no device gives it back twice |
| written, with a reason | he sends it or dismisses the reason | the reason is gone, on every device |

The text and `back` are one record, written at once, so a prompt can't be back without its mark. Two devices that open the box together write the same text.

An artifact's draft, `page:<artifact id>`, differs in two rows, as the accepted design "An artifact keeps what you typed and picked in it" says. News from another device merges answer by answer, and a send leaves it as it is, because the app can't know that a page is finished.

## A message on its way, `lib/send.ts`

It has one owner at a time. Until the server answers, that is this device, in its `localStorage`, because nobody else has it. From the answer on it is the server's: the Board's post, or cmod's mail, which every device reads. The device then forgets it.

**On this device:**

| State | Event | Goes to |
| --- | --- | --- |
| written | Return | sending. Its box empties in the same step |
| sending | no answer | sending, after 1 to 16 seconds, under the same key |
| sending | a refresh, or the app opens again | sending, from the new page |
| sending | a refusal | written, with the reason |
| sending | the Board or cmod takes it | gone from here. A new session opens |

**In cmod's mail,** for a prompt and for the first prompt of a new session. The page reads it and stores none of it:

| State | Event | Goes to |
| --- | --- | --- |
| queued | the session takes it | taken. It stands in the conversation |
| queued | the session refuses it | failed, with the reason |
| queued, a first prompt | the session's start fails | failed, with the reason |
| failed | he opens that session, on any device | the text and the reason are in its box, by the draft's rule above |

Return in the box of a session whose start failed starts it again, under the same id.

Today a prompt's wait stands in the screen that sent it. cmod keeps no first prompt of a start that failed, and answers "No session" for its id.

## A press on its way, `lib/pending.ts`

Done, a snooze, a reaction, a label, a level, and read posts. Only the last is new here.

| State | Event | Goes to |
| --- | --- | --- |
| none | he presses | drawn |
| drawn | the server takes it | drawn, with the server's number |
| drawn, with a number | every answer on the page reached that number | gone. The answers show it |
| drawn | a refusal, or no answer | gone. The screen goes back, and a notice says why |
| drawn | a refresh | gone. The new page draws what the server holds |

No press waits for the server, so he never believes that one arrived when it did not.

## A row of Activity, cmod's Board

The page keeps none of this. It reads `why`, `isUnread`, `isAnswered`, and `snoozed` of each row.

| State | Looks | Event | Goes to |
| --- | --- | --- | --- |
| asks him | on top, a dot, an orange label | he replies | answered |
| asks him | | the agent takes the question back, or closes the thread | news |
| news | a dot, a grey label | he replies or reacts | answered |
| answered | no dot, under the others | an agent asks | asks him |
| answered | | an agent tags him, or replies where he follows | news |
| answered | | U | news |
| these three | in Unread and in its number | E | done |
| these three | | H | snoozed |
| snoozed | in Snoozed | its time comes, or an agent asks | as its newest post says |
| done | in Done | an agent asks, tags him, or replies where he follows | asks him, or news |
| done | | U | news |

**Is the cause of the eight changes gone?** Two causes stood behind them. An answer and a Done were one fact, so each fix for when a row leaves changed how it counts. Since commit bfcb56e, "a row stays in activity until the person clears it", they are two facts of the Board. The three fixes after it, 6465142, 9ad523e, and cba986b, moved the list on the phone. Their cause is still there: the place below stands in seven values.

## The place in a list, `shared/place.ts`

One value: the marked row, the row opened last, whether the cursor goes in the box, whether the list holds the last row in view, and the order before an answer.

| Event | Marked | Opened last | Cursor in the box | Holds the last row in view | Order |
| --- | --- | --- | --- | --- | --- |
| point at a row | that row | | | | |
| an arrow, no thread open | the next row | | | | |
| an arrow, a thread open | the next row | the next row | no | | |
| press or Return on a row | that row | that row | yes, on a Mac | | |
| an answer | | | | | the open row keeps its place |
| Done or snooze of the open row | the row under it | the same | no | | that row leaves |
| Done or snooze of another row | the row under it | | | | that row leaves |
| ⌘Return | the next one not answered | the same | yes | | |
| back to the list | none, so the open row's mark goes with it | | no | yes, on a phone | |
| a touch on the list | | | | no | |
| news | | | | | the Board's, and the open row keeps its place |

An empty cell changes nothing. A channel uses the same table without its Done, snooze, and answer rows.
