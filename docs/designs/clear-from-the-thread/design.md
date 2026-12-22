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

**3. A reply, a reaction, and a clear by hand each clear any row, a question too.** The grey Done and "Answer it first" go.

**4. No agent is lost by it.** A question he cleared without an answer stays in All as "Waits on you", and the agent keeps waiting. A reaction reaches the agent as his answer.

| He does | A tag or a reply, today | A question, today | Both, proposed |
| --- | --- | --- | --- |
| Replies | clears | clears | clears |
| Reacts | clears | nothing | clears, and the agent gets it |
| Done, by hand | clears | refused | clears, and it stays in All |

### His to decide
Whether a question may leave Unread without a written answer. Yes gives him point 3. No keeps the rule of today, and the check mark on such a thread says "Answer it first" when he presses it.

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
cmod's `cmod/Board`, for point 3: today it refuses Done on a question, and a reaction wakes no agent.

## Overlaps
cmod's Board owns when an item leaves the inbox. Point 3 changes two of its rules, so cmod builds that part after his answer. Points 1 and 2 are this app's alone.

## UX changes
```diff
 UX.md, Activity
+## Press the check mark above an open thread, on a phone
+Sees: the thread cleared, and the next one. After the last: "Nothing needs you."
+Goes to: the next thread
+
+## Go back from a thread
+Sees: the list where it stood, with that thread's row marked. After an answer it says "You replied" or "You reacted". It leaves when another thread opens, or by a swipe.
+Goes to: Activity
```

## Architecture

1. **One Precedent?** Linear's Inbox, with the two named deviations.
2. **Do the Modules' Precedents hold?** Yes.
3. **First principles?** One new fact, the last thread opened. The page keeps it, and the back arrow no longer empties it.
4. **Does today's Architecture support it?** Points 1 and 2, yes. Point 3 changes the Board's rule, so it is changed there and not around it.

- `cli/src/app/screens/activity.tsx`: keeps the last opened row through `withOpen`, which today keeps it only while the thread is open, and passes the button to the thread's bar.

Undo: publish the version before it again.

## Verification

In a headless browser at iPhone 15 size and 1440 px, with the inbox calls stubbed:

- answer a thread, then go back by the arrow and by the browser: its row is there, marked "You replied", and gone once another opens
- the check mark sends one `done`, and the next thread opens
- a Mac shows no new button

## Done when

- Jordan has picked the way from the pictures.
- On the phone, a thread opened from Activity is cleared with one press, with a reply or without.
- Back in the list, he finds the thread he just answered.

## Revisions

1. The first design.
2. Covers the thread he just answered, and how each row leaves. Names what is his to decide.
