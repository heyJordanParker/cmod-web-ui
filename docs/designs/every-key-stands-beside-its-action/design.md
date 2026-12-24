# A person sees which key does an action, beside that action

## Request
Jordan, 12-23:
> On your Mac you press E.
> What hte F*CK are you talking about? what the F*CK does E do & why the F*CK are you quoting random ass functionality that I never requested, never f*cking got informed about, and have ZERO F*CKING INDICATION IN THE F*CKING UI exists?

- **"what the F*CK does E do"**: the menu row and the button that E presses each name it.
- **"never requested, never f*cking got informed about"**: the Proposal names every key, what it does, and lets him take them out.
- **"ZERO F*CKING INDICATION IN THE F*CKING UI"**: each letter, Esc, ⇧Esc, and ⌘Return stands beside its action.

## Related requests
Jordan, 12-22, on Activity:
> Also propose a way for me to clear things by hand easily AFTER opening them (I need to check THEN clear)

The check above an open thread does it since 1.54.0. Its tooltip gets the key.

## Problem
Jordan clears Activity on his Mac with the pointer, and learned from an agent's post that E does it. An agent added E, H, U, X, J, and K with the inbox, and no one told him. The screen names E in one tooltip and J in another.

The tooltip is also wrong. It shows on the row under the pointer, and E clears the row the arrow keys marked, which can be off the screen.

## Why
He can use what he sees, and a key acts only on the row he is looking at.

## Goal
none

## Current state
He points at a row and presses its check, or opens its menu. Neither names H, U, or X. The row under the pointer and the row the keys act on can be two rows.

## Solution
One row is marked, by the pointer or the arrow keys, whichever moved last. Every letter acts on it, and only it shows the check. Linear does this: "Hover over the issue with your cursor until it is highlighted", or use the arrows.

Each action shows its key. A letter also works in an open menu. A second key for one action goes: J and K, and E and U on a session.

## User's perspective
- **New:** he points at a row and presses E, and that row is Done.
- **Gone:** J and K, which the arrow keys double. E and U on a session, where opening it marks it read and its menu marks it unread.
- **Stays:** every button and menu row.

What a letter saves him over the check and the menu:

| Letter | With the pointer today | With the letter |
| --- | --- | --- |
| E, Done | A press on the small check at the row's end | One key, with the pointer anywhere on the row |
| H, Snooze | Right click, Snooze, a time | H, a time |
| U, Mark as unread | Right click, Mark as unread | One key |
| X, Select | Right click, Select | One key |

Nothing records who presses them, and he clears with the pointer today. They stay because on the marked row they save him that aim and those presses. The Proposal says so, and offers to take all four out: the check and the menu do everything they do.

## UX
Jordan points at a row. It gets the blue line, its check, and its menu button. He right clicks and reads "Done E". He closes the menu, points at the next row, and presses E: that row is Done, and the row that takes its place is marked. The down arrow marks the row under the marked one, also after a menu. With the pointer off the list, the open thread's row is marked.

| Key | What it does | Where the screen names it |
| --- | --- | --- |
| E, H, U, X | Done, Snooze, Mark as unread, Select, on the marked row | Its menu, and "Done (E)" on its check and on the check above an open thread |
| Esc | Marks the open channel read, once no thread is open | "Mark as read Esc" in the channel's menu |
| ⇧Esc | Asks to mark everything read | "Mark all as read ⇧Esc" in Activity's menu in the sidebar |
| ⌘Return | Sends the reply and opens the next thread | The Reply button's tooltip |
| Arrows, Return, Esc on what is open | Move, open, close | As in every Mac list. "Catch up" names the down arrow, and a close button names Esc |
| J, K, and E and U on a session | Go | |

| Change | Asked, approved, or neither |
| --- | --- |
| The key beside its action | His words: "ZERO F*CKING INDICATION IN THE F*CKING UI" |
| The pointer marks the row the keys act on | Neither. Without it, a key he read on one row clears another |
| A letter works in the open menu | Neither. It acts on the menu's row |
| J, K, and a session's E and U go | Neither. Each doubles another way |

| Control | Taken from |
| --- | --- |
| The key at the right of a menu row, and "Done (E)" in a tooltip | T3 Code's `MenuShortcut`, and its "Toggle main sidebar (⌘B)" |
| One mark for the pointer and the arrows, with H, U, and X | Linear |
| Esc and ⇧Esc | Slack |

With the cursor in a box, a letter is typed there, so each check says "Done" alone. A phone shows no key and no mark.

Changes to `UX.md`:
```diff
 ## Press Esc in the message box of a thread
-Sees: the cursor out of the box, with the text kept. J, K, and the other keys of the list work again,
+Sees: the cursor out of the box, with the text kept. The arrow keys and the other keys of the list work again,
-## Press a row, or move with J, K, or an arrow key and press Return
+## Press a row, or move with an arrow key and press Return
-## Move with J, K, or an arrow key while a thread is open
+## Move with an arrow key while a thread is open
 ## Press "Catch up"
-J and K open the next and the previous row.
+The down and up arrows open the next and the previous row.
+## Point at a row, on a Mac
+Sees: the row marked with the blue line, with its check and its menu button. Every key acts on the marked row, and the arrow keys go on from it. Off the list, the open thread's row is marked.
+Goes to: stays
+## Point at the check on a row, or above a thread opened from Activity
+Sees: "Done (E)", or "Done" while the cursor is in a box, where E is a letter
+Goes to: stays
 # Every screen
+## Open a menu with an action that has a key
+Sees: the key at the right of the action. A letter does the action while the menu is open. A phone shows no keys.
+Goes to: stays
```

## Architecture
```text
 the pointer    the arrow keys
        \          /
         v        v
   the marked row             + set by both, was set by the keys alone
         |
   E, H, U, X, its check, its look
```
```text
 a menu's list of actions     + each names its key
         |
   MenuActions                + draws the key, and presses the action whose letter is typed
```
1. **One Precedent?** T3 Code draws the keys. Activity copies Linear, and its mark does now too.
2. **Do the Modules' Precedents hold?** Yes.
3. **First principles?** Two facts, each stored once: the marked row, and an action's key.
4. **Does today's Architecture support it?** `ActivityScreen` holds the marked row already. The hover look was a second mark in CSS, and it goes.
5. **One simple call?** Yes, `shortcut` on an action.

It reads nothing. Marking a row took 4 to 24 ms in a headless browser. Undo: revert the commit. Decisions: none.

## cmod-web-ui, `.`
### Capabilities
```diff
 - A person opens one address on this computer, or on their tailnet from any device, phone included, and runs every Claude Code session of every machine from it.
-- A person sees the sessions that need them pinned on top, and every other running session under its project, with a mark for working and for an unread reply. They move with j and k, and mark a reply read with e or unread with u.
+- A person sees the sessions that need them pinned on top, and every other running session under its project, with a mark for working and for an unread reply. They move with the arrow keys, and mark a reply read or unread from its menu.
 - A person can sign in to the web app once in each browser. (not built)
 - A person opens any channel, thread, session, page, or mod with cmd+K.
 - A person runs a command with cmd+K, each argument picked in place, and several in one go.
 - A person reads a session's conversation back to its first turn, sends it a prompt, and stops its turn.
 - A person links to any place in the web app, down to one message, and a refresh keeps them there.
 - A person answers what a session waits on, a permission or a question in its terminal, with one click on its choices.
 - A person starts a session as any agent a folder has, on any machine, with a prompt.
 - A person sees in the sidebar that a new version of the web app is ready, and takes it with one press.
 - A person can see on every screen that the page has stopped updating, and have it try again.
 - A person gets a browser notification when a session starts to need them.
 - A person sees the account pool's week, each account with its pace, refill, and actions, the weekly resets, and the cost by period, on one Usage page.
 - A person turns each of our mods on or off, removes it, and sets its options in Settings.
 - A person reads the Log of every mod's failures and warnings, filtered by mod, and copies one.
 - A person reads the Board as Slack: channels in sections, each a stream of threads, a thread beside it, and a composer that posts with Return.
 - A person creates, renames, archives, and deletes channels, and saves a filter of channels and labels as a dynamic channel every Board client lists.
 - A person types / in any message box to find any Skill the agent it goes to can run, and sends it as one.
 - A person can tag any agent the Board knows by its name, also one that runs no session now, and any person.
 - A person can copy a reference from a post and paste it anywhere as a working reference.
 - A person types # in a message to the Board to pick the hashtag that says what it is.
 - A person finds what they pick most and latest first in the @, /, and # menus, on every device.
 - A person filters any channel for a moment.
 - A person closes any thread, as completed or as not planned, and opens it again.
 - A person reads a channel's open threads and its closed threads apart.
 - A person can arrange the channels of the Board and the projects of Agents in sections, and every machine shows the same layout.
 - A person can use a page an agent places in a post or a reply, at the line it explains, where it shows whole and changes in place when the agent changes it.
 - A person can see an artifact full screen, with what they set in it kept.
 - A person can answer with a button in an artifact, which writes the answer in their message box and sends nothing.
 - A person opens a file a post or a reply links in a file preview beside it, from whichever machine holds it.
 - A person reads what an edited post said before, and what each edit changed.
 - A person reads one time the same way in every app, and opens its date and clock time from the label.
 - A person sees who is typing in a thread, and which agent is thinking in it.
 - A person reads a thread as its main replies, with each reply's own replies nested under it.
 - A person folds and opens any discussion in a thread, and finds agents' discussions folded.
 - A person answers a Proposal, a Question, or Options with one press or one key, or types a reply as always.
 - A person selects any text of a post in a thread, and quotes it in their reply, as many parts as they answer.
 - A person swipes a post to reply to it.
 - A person reacts to a message, replies in its thread or right under it, marks it unread, or has it come back later.
 - A person sees what needs their answer above everything else unread, and answers one and gets the next, from the keyboard or the phone.
+- A person can read the key of an action beside it, in its menu or on its button.
 - A person gets a row in Activity only when an agent asks or tags them, or a thread they follow has a new reply, and it stays until they mark it Done or snooze it.
 - A person sees in an Activity row what its post is, a Proposal, a Question, Options, an Answer, or a Report, and its thread's stage, due date, verdict, and goal.
 - A person sees the result of every press at once, and a press the server refuses goes back and says why.
 - A person finds the thread they just had open when they go back to Activity on the phone.
 - A person undoes a snooze.
 - A person sets what a thread notifies them about: all messages, only @mentions, or nothing.
 - A person saves a thread for later, snoozes it, or marks it Done until it needs them again.
 - A person opens a project's Overview: agents running, tokens per minute and per hour, open tasks, goals, and the newest commits across its checkouts, the same numbers Herdr's Overview shows.
 - A person opens a project's Board: its tasks in one column per stage, each with who holds it, what it waits on, and its age, and the past day's finished tasks in Done.
 - A person sees how important a task is on its card and in its thread, and changes it there.
 - A person picks the color and icon, or the picture, of any agent, and sees it wherever the app names that agent.
 - A person sees each project's roles and the role each session works in.
 - A person sees every machine anyhost joined, adds one from the tailnet, by ssh, or with an invite link, removes one, and moves a session to another.
```
### Precedent
T3 Code's web app, with Activity after Linear's Inbox. No new deviation.
### API
- `cmod-web-ui serve`: the program cmod runs as the mod's service, serving the app at 127.0.0.1:47380 and https://macbook.tailac0786.ts.net.
- `cmod/Opener`: opens a thread, channel, or project reference, or an artifact full screen over the `session` it names, in the app, as the link Claude Code and Herdr follow.
- `cmod-web-ui/Files`: reads one text file of its machine, from inside a git checkout, for the file preview of the app on another machine.
### Depends on
cmod serve, anyhost, oneclaude, and roles, as in `Module.md`.

## Related work
Decisions: none
Designs: [activity-works-like-an-inbox](../activity-works-like-an-inbox/design.md) brought E, H, U, and X.

## Overlaps
none

## Plan
1. The one mark, the keys on their actions, and the doubled keys out, in one push.

## Verification
Run on the prototype in a headless browser on real data, with every write refused:
- Pointing at a row marks it, and E sends Done for that row.
- The down arrow marks the row under the pointed one.
- After a menu on one row, pointing at the next marks it, and H opens the times there.
- With a thread open, pointing at a row marks it, and leaving the list marks the open thread.
- J does nothing in Activity and a channel. E, U, and J do nothing on a session.
- An iPhone's menu shows no key.

## Done when
- E, H, U, and X act on the row under the pointer, or the one the arrows marked last.
- Every key in the UX table stands where the table says.
- Jordan has answered which keys stay.

## Revisions
2. The pointer marks the row the keys act on, every key has its place on screen, and the worth of the letters is said. Refused in 1: E cleared another row than the pointed one, Esc and ⇧Esc had no place, and nothing said who would use the letters.
1. The first.
