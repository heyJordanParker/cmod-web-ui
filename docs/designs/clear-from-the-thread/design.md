# Clear a thread from inside it, on the phone

## Problem

Jordan opens a thread on the phone to check it, and only then knows it can go. An open thread has no way to clear it there, and back in the list nothing says which row it was. A Mac has the E key for this, and a phone has no keys.

Source:
> Also propose a way for me to clear things by hand easily AFTER opening them (I need to check THEN clear)
> <cite>Jordan, 12-22, in #th_pq3kysbiql57-3ihdpj</cite>

> But I still need a way to reply and clear from the thread. Or... at least find what thread I just was in when I go back.
> <cite>Jordan, 12-22, in #th_pq3kysbiql57-3ivlpj</cite>

## cmod-web-ui

### Capabilities
```diff
+- A person clears a thread from inside it, on the phone as on a Mac.
+- A person finds the thread they just had open when they go back to Activity.
```

### Precedent
```diff
+- Deviation: an open thread on the phone has one Done button in its top bar, as Gmail has Archive above an open mail <- Jordan asked to check, then clear.
+- Deviation: the row of the thread just open stays marked in the list, as iOS lists keep the row a person comes back from <- Jordan asked to find it again.
```

### API changes
none

### Depends on
No change.

## Overlaps
cmod's Board owns when an item leaves the inbox. This changes none of its rules: a reply clears a row, a reaction clears any row but a question, and a new tag brings it back.

## UX changes
```diff
 UX.md, Activity
+## Press the check mark above an open thread, on a phone
+Sees: the thread cleared, and the next one. After the last: "Nothing needs you." On a question without an answer it is grey, and it works once you reply.
+Goes to: the next thread
+
+## Go back from a thread
+Sees: the list where it stood, with that thread's row marked until you open another one
+Goes to: Activity
```

1.45.0 had three buttons with words above an open thread, on every screen: Done, Snooze, and Unread. This is one icon among the bar's icons, on the phone alone, and only for a thread opened from Activity. The reply box does not change. Snooze and Unread stay in the row's menu.

### The other ways
- **A second button beside Reply, "Reply and clear".** It changes the reply box Jordan wants kept, and does nothing for a thread that needs no reply.
- **A swipe on the open thread.** A swipe from the edge already goes back.
- **Only the marked row.** He would still leave the thread to clear it.

## Architecture

1. **One Precedent?** No. Activity copies Linear's Inbox, and these are two named deviations from it.
2. **Do the Modules' Precedents hold?** Yes.
3. **First principles?** One fact: the last thread opened. The page has it as `focused`, and stores nothing new.
4. **Does today's Architecture support it?** Yes. `markDone` already clears a row and opens the next, for the E key.

- `cli/src/app/screens/activity.tsx`: passes the button to the open thread's bar, through the `buttons` it already takes, and marks the `focused` row on a touch screen, where today only a thin line shows it.

Undo: publish the version before it again.

## Verification

In a headless browser at iPhone 15 size and 1440 px, with the inbox calls stubbed:

- a press on the check mark sends one `done` for that thread, and the next thread opens
- on a question it is grey, and works after a reply
- back from a thread, its row is marked and in view
- a Mac shows no new button

## Done when

- Jordan has picked the way from the pictures.
- On the phone, a thread opened from Activity is cleared with one press, with a reply or without.
- Back in the list, the row of the thread just open is marked.

## Revisions

1. The first design.
