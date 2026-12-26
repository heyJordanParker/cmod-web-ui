# "Update ready" floats over the sidebar's list

## Request
> Also our update button should appear ABOVE the selector here in a separate container, not inside
> <cite>Jordan, 12-26</cite>

- **"ABOVE the selector here"**: above the line over Pool and Settings, as his screenshot of that part shows.
- **"in a separate container, not inside"**: a box with its own border, outside the part that holds Pool and Settings.

> why the F*CK is there a DIVIDER above the fuckign buble you inepid F*CK?
>
> The bubble is an overlay OVER the f*cking chats. It's NOT PART OF THIS MENU. IT DOESN'T GET A DIVIDER WHICH INDICATES THE OPPOSITE. FIX THE F*CKING STRUCTURE FOR FUCKS SAKE>
> <cite>Jordan, 12-26</cite>

- **"a DIVIDER above the bubble"**: the thin line his screenshot shows over the box. It goes.
- **"an overlay OVER the chats"**: the box floats on the list of channels and direct messages, which scrolls under it.
- **"NOT PART OF THIS MENU"**: the menu is Pool and Settings. Its own line stays its top edge, and the list reaches down to it.
- **"FIX THE STRUCTURE"**: the box is placed inside the list's area, and is no longer a part of the column between the list and the menu.

## Related requests
He asked on 12-23 for "a little popup that refreshes" in the sidebar, which this sign is.

## Problem
A new version comes out several times a day. Its sign cuts the list off early, so the sign reads as the top of the menu under it. On 12-26 Jordan saw a line over the sign that grouped the two.

### Cause
1. Jordan had a conversation open and saw a line over the sign. It is the top 3 px of the open conversation's highlighted row, cut off where the list ends, 8 px above the sign.
2. The list ends there because the sign is a part of the sidebar's column, between the list and the menu, and takes its height from the list.
3. Revision 1 read "in a separate container" as one more part of the column, and "covers nothing" was a line an agent wrote.

**Root cause:** the design made the sign a part of the sidebar's layout, where it is a notice that floats over it.
**Also causes:** nothing. No other notice stands in the sidebar's column.
**Proof:** on 1.75.0, with a channel open and the list scrolled so that 3 px of its row show, the line of the screenshot appears. With the sign over the list, the same row passes under it and no line shows.
**Decided by:** Jordan

## Why
The sign reads as news over the list, and the menu keeps its own edge.

## Goal
none

## Current state
The list ends 8 px above the sign, and a row cut off there looks like a line over it.

## Solution
The sign floats over the end of the list, and the list runs under it to the menu's line.

## User's perspective
The same words, the same press, and the same place on the screen. The list no longer stops short. A row can stand under the sign, and scrolling brings the last one clear of it.

## UX
A new version comes out while Jordan reads a conversation. "Update ready" with "Refresh" appears over the end of the list, with a shadow. Rows scroll under it. They fade out behind it, so no half of a row shows between it and the menu's line. At the end of the list, "Message an agent" stands clear above it. It stays until he presses Refresh.

Jordan asked for the overlay and for the line to go. The fade and the room at the end are details the overlay can't work without: without them, a cut row shows under the sign, and the last rows can't be pressed.

```diff
 ## Look at the foot of the sidebar when a new version is out
-Sees: "Update ready" with "Refresh", in a box of its own over the line above Pool and Settings. It covers nothing, and it stays until they press it.
+Sees: "Update ready" with "Refresh", in a box that floats over the end of the list. The list scrolls under it and ends at the line above Pool and Settings, and its last row can be scrolled clear of the box. It stays until they press it.
```

## Architecture
```mermaid
flowchart TD
  subgraph before
    A["the list"] --> B["Update ready, a part of the column"] --> C["the line, Pool, Settings"]
  end
  subgraph after
    D["the list, with Update ready floating on it"] --> E["the line, Pool, Settings"]
  end
```

1. **One Precedent?** Yes. T3 Code's sign, with its words and its press.
2. **Do the Modules' Precedents hold?** Yes. Only its place differs, as Jordan asked.
3. **First principles?** One fact is needed, whether the server has another version, and the page holds it.
4. **Does today's Architecture support it?** Yes. The list gets an area of its own, and the sign is placed inside that area, over the list.
5. **One simple call for each action?** Yes, no call is added.

## cmod-web-ui, `cmod-web-ui`
### Capabilities
- A person opens one address on this computer, or on their tailnet from any device, phone included, and runs every Claude Code session of every machine from it.
- A person sees the sessions that need them pinned on top, and every other running session under its project, with a mark for working and for an unread reply. They move with the arrow keys, and mark a reply read or unread from its menu.
- A person can see what each session does now, such as working, done, or needing them, and counts of that for each project.
- A person can find the sessions they pinned, snoozed, settled, or deleted, each kind apart.
- A person can see the subagents of a session under it, and open one.
- A person can look at the sessions of one project, or of one worktree, alone.
- A person can sign in to the web app once in each browser.
- A person opens any channel, thread, session, page, or mod with cmd+K.
- A person runs a command with cmd+K, each argument picked in place, and several in one go.
- A person reads a session's conversation back to its first turn, sends it a prompt, and stops its turn.
- A person can read what a session ran, read, and edited, and what each call gave back.
- A person can copy any message of a session, or a link to it.
- A person links to any place in the web app, down to one message, and a refresh keeps them there.
- A person answers what a session waits on, a permission or a question in its terminal, with one click on its choices.
- A person starts a session as any agent a folder has, on any machine, with a prompt.
- A person sees in the sidebar that a new version of the web app is ready, and takes it with one press.
- A person can see on every screen that the page has stopped updating, and have it try again.
- A person gets a browser notification when a session starts to need them.
- A person can get a browser notification when a snoozed thread comes back.
- A person can pause every notification until a time they pick.
- A person can set how much each channel notifies them.
- A person sees the account pool's week, each account with its pace, refill, and actions, the weekly resets, and the cost by period, on one Usage page.
- A person can add an account to the pool, and sign in to one again.
- A person can use a reset an account has, and retry one the pool refused.
- A person can read cost and tokens by account, model, agent type, project, or time.
- A person can have an agent optimize their usage.
- A person turns each of our mods on or off, removes it, and sets its options in Settings.
- A person reads the Log of every mod's failures and warnings, filtered by mod, and copies one.
- A person reads the Board as Slack: channels in sections, each a stream of threads, a thread beside it, and a composer that posts with Return.
- A person can start a thread in any channel, and correct a post they wrote.
- A person can message any agent directly, and read its answer there.
- A person can pick which agents stand in their direct messages.
- A person can search the threads of a channel by a word.
- A person can mark a channel, or the whole Board, as read.
- A person creates, renames, archives, and deletes channels, and saves a filter of channels and labels as a dynamic channel every Board client lists.
- A person types / in any message box to find any Skill the agent it goes to can run, and sends it as one.
- A person can tag any agent the Board knows by its name, also one that runs no session now, and any person.
- A person can copy a reference from a post and paste it anywhere as a working reference.
- A person types # in a message to the Board to pick the hashtag that says what it is.
- A person finds what they pick most and latest first in the @, /, and # menus, on every device.
- A person can put a file at the words it belongs to, see every file of their text in a list below it, and delete one whole or bring it back.
- A person can find the message they were writing on every device, until they send it.
- A person can format a message while they write it, with headings, bold, italic, struck through, code, lists, quotes, and links.
- A person can paste text from any app with its formatting kept.
- A person filters any channel for a moment.
- A person closes any thread, as completed or as not planned, and opens it again.
- A person reads a channel's open threads and its closed threads apart.
- A person can arrange the channels of the Board and the projects of Agents in sections, and every machine shows the same layout.
- A person can put the sections of the Board in their own order.
- A person can use a page an agent places in a post or a reply, at the line it explains, where it shows whole and changes in place when the agent changes it.
- A person can see an artifact full screen, with what they set in it kept.
- A person can find their words and picks in an artifact again after another thread, after a reload, and on every device.
- A person can answer with a button in an artifact, which sends the answer straight to the agent that placed it.
- A person can pick from an agent's options in a post or a reply, open each for its details, comment on it, and send the picks to the agent that asked.
- A person can see what they answered in an artifact again, on the version they answered, and answer again.
- A person opens a file a post or a reply links in a file preview beside it, from whichever machine holds it.
- A person can browse the files of a git repository in a tree beside a thread, search them by name, and open any of them.
- A person can see what a thread changed in a git repository, commit by commit, beside that thread.
- A person can see what is uncommitted in a git repository, what its branch changed, and any commit a post links or a file has.
- A person opens any picture and zooms into it to read its details.
- A person can read code in its colors, diffs, and diagrams in a post, and copy each.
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
- A person can read the key of an action beside it, in its menu or on its button.
- A person gets a row in Activity only when an agent asks them, tags them, or writes them a direct message, or a thread they follow has a new reply, and it stays until they mark it Done or snooze it.
- A person gets a row in Activity for every direct message an agent writes them, unless they set that conversation to tags only or muted it. (not built)
- A person sees in an Activity row what its post is, a Proposal, a Question, Options, an Answer, or a Report, and its thread's stage, due date, verdict, and goal.
- A person sees the result of every press at once, and a press the server refuses goes back and says why.
- A person finds the thread they just had open when they go back to Activity on the phone.
- A person undoes a snooze.
- A person sets what a thread notifies them about: all messages, only @mentions, or nothing.
- A person saves a thread for later, snoozes it, or marks it Done until it needs them again.
- A person opens a project's Overview: agents running, tokens per minute and per hour, open tasks, goals, and the newest commits across its checkouts, the same numbers Herdr's Overview shows.
- A person opens a project's Board: its tasks in one column per stage, each with who holds it, what it waits on, and its age, and the past day's finished tasks in Done.
- A person sees how important a task is on its card and in its thread, and changes it there.
- A person can set a task's stage, hand it to an agent, unblock it, and add or take off its labels.
- A person picks the color and icon, or the picture, of any agent, and sees it wherever the app names that agent.
- A person can read and edit the instructions of any agent and any Skill, and see what each save changed.
- A person sees each project's roles and the role each session works in.
- A person can see an agent's roles beside its name, on its row and on each post.
- A person sees every machine anyhost joined, adds one from the tailnet, by ssh, or with an invite link, removes one, and moves a session to another.

No line changes.
### Precedent
T3 Code's web app, with one deviation: the update sign floats over the sidebar's list, where T3 Code has it inside the footer <- Jordan chose it.
### API
- `cmod-web-ui serve`: the program cmod runs as the mod's service, serving the app at 127.0.0.1:47380 and https://macbook.tailac0786.ts.net.
- `/sign-in/test+<name>`: signs a browser in as that test user of the Board, for an agent that tests the app.
- `cmod/Opener`: opens a thread, channel, or project reference, an artifact full screen over the `session` it names, or a file of a Board post by its `attachment` id, in the app, as the link Claude Code and Herdr follow.
- `cmod-web-ui/Files`: reads a file or a folder of its machine, from inside a git checkout, and that checkout's files, commits, and diffs, for the file preview of the app on another machine.
- `cmod-web-ui/Address`: gives the tailnet address of its machine, or null when another app holds that address, for the links of the app on another machine.

No line changes.
### Depends on
- cmod serve: `cmod/Board`, `cmod/Agents`, `cmod/Sessions`, `cmod/UI`, and `cmod/Store`, for the Board, each project's Skills and roles, every session and the question it waits on, mod views, and mod settings.
- anyhost: `anyhost/Machines`, `anyhost/KeyValue`, and its `anyhost shell` socket, for machines, the shared sidebar layout, drafts, and picks, and the Agents sidebar.
- oneclaude: `oneclaude/Pool`, for the Usage page.

## Related work
Decisions: none
Designs: [you-choose-when-the-page-updates](../you-choose-when-the-page-updates/design.md), whose sign this moves.
Other projects: none

## Overlaps
none

## Verification
- A headless browser whose server answers another version, with a channel open and its row at the edge of the list: no line stands over the sign, and the row passes under it.
- The list scrolled to its end: the last row's lower edge is above the sign's upper edge.
- The same on a phone's width.

## Done when
- The sign floats over the list, the list reaches the menu's line, and no line stands over the sign.

## Revisions
2. The sign floats over the list. Revision 1 made it a part of the column, which Jordan refused.
1. The first design.
