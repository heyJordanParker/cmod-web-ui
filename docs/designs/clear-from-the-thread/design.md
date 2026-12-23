# Clear a thread from inside it, on the phone

## Problem

Jordan opens a thread on the phone to check it, and only then knows it can go. An open thread has no way to clear it there, and back in the list nothing says which row it was. A Mac has the E key for this, and a phone has no keys.

Source, whole, in the order he wrote it:
> on my phone I answer stuff and it doesn’t exit my activity feed. It should clear if I reply or react or clear it by hand. Fix that. Also propose a way for me to clear things by hand easily AFTER opening them (I need to check THEN clear)
> <cite>Jordan, 12-22, in #th_pq3kysbiql57-3ihdpj</cite>

> I found I can swipe things after I replied. So replies don’t auto clear. This is not a bad idea.
>
> But I still need a way to reply and clear from the thread. Or... at least find what thread I just was in when I go back. (when I swipe back, I just see the list and don’t remember the name of the thread)
>
> No rushed shit here, just propose
> <cite>Jordan, 12-22, in #th_pq3kysbiql57-3ivlpj</cite>

**What 1.49.1 does.** A reply takes the row out of Unread once he leaves the thread, so back in the list it is gone. When an agent tags him after his reply, the row is back: 12 of the 13 rows he had on 12-22 were. That is why some rows stayed for him to swipe. A question ignores a reaction, its Done is grey, and its swipe says "Answer it first".

## The proposal

**1. A thread he answered stays in the list, marked, until he clears it or opens another one.** Its row says "You replied" or "You reacted", with a check mark, no dot, and the color of the row he came from. So he finds the thread he was in, and can still swipe it.

**2. A check mark above an open thread clears it,** with a reply or without, and the next thread opens. It is on the phone only, because a Mac has E.

**3. A reply, a reaction, and a clear by hand each clear any row, a question too.** He asked for all three and named no exception. The grey Done and "Answer it first" go.

**4. Only a reply answers a question.** Jordan never said whether his reaction answers one, so this is new to him. A reaction or Done takes a question out of Unread and answers nothing. A thumbs up on a Proposal does not approve it. After either:
- its row says "Still waits on you", never "You reacted", and it stays in All that way until he replies
- its agent keeps waiting, and is told nothing
- any new tag in that thread brings it back to Unread, on top, also when the tag only brings news. It opens at the new post

The reason: a thumbs up names no choice. #th_t2pzmc4hizny gives him four replies to pick from, and #th_6zsttuuik6kv asks about two deletes that cannot be undone. An agent that took it as a yes would guess, and could delete on that guess. An answer in one press is what #th_5sj4mji65dsg builds, with the choices to press.

**5. The red number counts the questions in Unread, and no others.** So when Unread says "Nothing needs you.", the number is gone from the sidebar and from the app's icon. Today it counts every question that waits, and #th_a2fcilq7wtid said a question stays in Unread until he answers. Points 3 and 5 replace both.

| He does | A tag or a reply, today | A question, today | Both, proposed |
| --- | --- | --- | --- |
| Replies | clears | clears | clears |
| Reacts | clears | nothing | clears. A question stays open in All |
| Done, by hand | clears | refused | clears. A question stays open in All |

### The other ways
- **A second button beside Reply, "Reply and clear".** It changes the reply box he wants kept, and does nothing for a thread that needs no reply.
- **A swipe on the open thread.** A swipe from the edge already goes back.
- **Rows that stay until cleared by hand, even once he opened others.** Linear's Inbox does this. Unread would then hold what he has finished.

1.45.0 had three buttons with words above an open thread, on every screen: Done, Snooze, and Unread. This is one icon among the bar's icons, on the phone alone, for a thread opened from Activity.

## cmod-web-ui

### Capabilities
```diff
+- A person clears a thread from inside it, on the phone as on a Mac.
+- A person finds the thread they just had open when they go back to Activity.
+- A person clears a question from Unread without answering it, and finds it in All until they answer.
```

### Precedent
Activity copies Linear's Inbox, where handling an item marks it read and it stays until it is removed. Its docs say nothing of the phone app, so what an open item offers there is not known.
```diff
+- Deviation: an open thread on the phone has one Done button in its top bar <- Jordan asked to check, then clear.
+- Deviation: an answered row leaves once another thread opens, where Linear keeps it <- Jordan asked that a reply clears it, and to find the thread he was in.
```

### API changes
none

### Depends on
cmod's `cmod/Board`, for points 3 to 5. Its code on `main` refuses Done on a question, and keeps a question in Unread after a reaction. It would change two:
- Done on a question is taken, and the question stays open. cmod said yes.
- After Done, or any reaction, the item is read and still has `why: question`. A newer tag or question makes it unread. cmod said yes to a newer question. The newer tag is asked in the thread.

A reaction still answers nothing, as cmod's accepted design says.

## Overlaps
cmod's Board owns when an item leaves the inbox. Points 3 to 5 change two of its rules, so cmod builds that part once he has corrected this proposal. cmod confirms in the thread that it can hold them. Points 1 and 2 are this app's alone.

## UX changes
```diff
 UX.md, Activity
+## Press the check mark above an open thread, on a phone
+Sees: the thread cleared, and the next one. After the last: "Nothing needs you."
+Goes to: the next thread
+
+## Mark a question Done, or react in its thread
+Sees: its row leave Unread, and the red number go down. In All it says "Still waits on you" until you reply.
+Goes to: the next thread
+
+## Go back from a thread
+Sees: the list where it stood, with that thread's row marked. After an answer it says "You replied" or "You reacted", and with its question still open, "Still waits on you". It leaves when another thread opens, or by a swipe.
+Goes to: Activity

 ## Mark a row Done, with E, its menu, or a swipe to the left on a phone
-Sees: the row leave, and with its thread open, the next one. On a row that needs an answer, Done is grey, and the swipe says "Answer it first".
+Sees: the row leave, and with its thread open, the next one.
 Goes to: the next thread
```

## Architecture

1. **One Precedent?** Linear's Inbox, with the two named deviations.
2. **Do the Modules' Precedents hold?** Yes.
3. **First principles?** One new fact, the last thread opened. The page keeps it, and the back arrow no longer empties it.
4. **Does today's Architecture support it?** Points 1 and 2, yes. Point 3 changes the Board's rule, so it is changed there and not around it.

- `cli/src/app/screens/activity.tsx`: keeps the last opened row through `withOpen`, which today keeps it only while the thread is open, and passes the button to the thread's bar. `answerFirst` and the grey Done are deleted.
- `cli/src/shared/activity.ts`: `activityCounts` counts a question only while its row is unread.

Undo: publish the version before it again.

## Verification

In a headless browser at iPhone 15 size and 1440 px, with the inbox calls stubbed:

- answer a thread, then go back by the arrow and by the browser: its row is there, marked "You replied", and gone once another opens
- the same after a reaction in a thread with an open question, to the post that asks and to another: the row says "Still waits on you"
- the check mark sends one `done`, and the next thread opens
- a Mac shows no new button
- a question marked Done: gone from Unread, in All as "Still waits on you", and no red number
- on a Board of its own, never on Jordan's: after Done, and after a thumbs up on the question, its task is still blocked and its agent was not woken. A tag with news alone brings the row back. A reply makes the task ready and wakes the agent

## Done when

- Jordan has picked the way from the pictures.
- On the phone, a thread opened from Activity is cleared with one press, with a reply or without.
- Back in the list, he finds the thread he just answered.

## Revisions

1. The first design.
2. Covers the thread he just answered, and how each row leaves. Names what is his to decide.
3. Takes that choice out: he asked that a reply, a reaction, and a clear by hand each clear a row, so point 3 is what he gets.
4. Clearing a question no longer answers it, whatever he reacts to. Says what the red number counts, and lists the lines of `UX.md` that go.
5. A reaction to the post that asks answers it, from his words on the thumbs up. A question he put away says so on its row, and any new tag brings it back.
6. Only a reply answers a question. The words revision 5 quoted for the thumbs up were about agents, and a thumbs up cannot name a choice.
