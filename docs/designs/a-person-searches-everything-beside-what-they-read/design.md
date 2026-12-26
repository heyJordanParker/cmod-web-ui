# A person searches every post and every file beside what they read

## Request
> I also want an advanced search in a left pane that I can open if needed that works similarly to the vscode search.
> <cite>Jordan, 12-25</cite>

- **"left pane that I can open if needed"**: it opens on a key and closes again. He has since put it at the right, below.
- **"works similarly to the vscode search"**: one field, Match Case, Match Whole Word, "files to include", "files to exclude", letters found anywhere in a word, and each file with its lines under it. The pane stays open while each line opens beside it.

> All searhc needs to be fuzzy, EXTREMELY fast, and have excellent UX.
> <cite>Jordan, 12-25</cite>

- **"fuzzy"**: a word with a letter wrong finds what is close to it, by the rule cmod and the ⌘P menu use.
- **"EXTREMELY fast"**: results, with their lines, within 0.3 s of a typed letter.

He tried a prototype in the sidebar, and answered:

> It opens on the RIGHT in the f*cking MODAL we already have for posts, modeling the f*cking precedent.
>
> and I don't f*cking know what's on top. FOLLOW THE F*CKING PRECEDENT.
> <cite>Jordan, 12-26</cite>

- **"It opens on the RIGHT"**: the search opens at the right, as a thread does. Revision 2 took this for what a person opens from the search, which was wrong.
- **"what's on top"**: files by folder and name, as in VS Code. Posts stand under them, as in the ⌘P menu.

He used revision 2 in 1.79.0, and wrote under a picture of an open thread:

> THIS HSOULD BE ON THE RIGHT FUCKIHNG SIDE FOR FUCKS SAKE
>
> this thing here is as PANEL. The SERACH is also a PANEL. We need a proper, precedented PANEL system, not search overriding my menu.
> <cite>Jordan, 12-26</cite>

- **"this thing here is a PANEL"**: the thread at the right, with its title, its close button, and an edge to drag. The search becomes the same thing.
- **"a proper, precedented PANEL system"**: one part of the app that every pane is, at one place.
- **"not search overriding my menu"**: the channels and the sessions stay in view while he searches.

He used revision 5 in 1.80.0, where the file, the thread, and the search stood side by side:

> We can't stack 300 panes one next to the other. That's absurd UX.
>
> it should just overlap on top & act as a normal pane (& we should have a pane in the app as a concept)
> <cite>Jordan, 12-26</cite>

- **"overlap on top"**: the search lies over the open thread, at the same place.
- **"a pane in the app as a concept"**: whatever opens at the right is a pane, with the same bar, width, and rules.

## Related requests
none. The ⌘P menu, which he asked for in the same post, stays as it is.

## Problem
Jordan can't go through every place a word stands in. On 12-25 he looked for a repository he had linked, and found neither the post nor the file.

### Cause
1. He looks for all places of a word. The ⌘P menu goes to one place, and closes at the first pick.
2. Nothing in the app reads the text inside files.

**Root cause:** the app has one way to search, made for going to a place whose name is known. Nobody decided how a person goes through every place.
**Also causes:** nothing else, searched in every project's designs and on the Board.
**Proof:** in the released app, "slop lint" gives ten threads and no file. In the prototype it gives each file and each post, and the pane stays.
**Decided by:** the cmod-web-ui orchestrator.

## Why
He finds each place himself, in seconds, and reads them one after the other.

## Goal
none

## Current state
⌘P finds names, ten threads by their words, and conversations on its last row.

## Solution
The app gets the pane: one place at the right of every screen, where the thread and the search open. The newest lies over the one before, and closing it shows that one again. The search lists every file and every post that holds the words, with their lines.

## Ways
D gives each pane a tab, as T3 Code does. E puts them side by side, which 1.80.0 did. F lies them over each other at one place, as the sheet of a web framework such as Radix does.

| What has to hold | D | E | F |
|---|---|---|---|
| "ON THE RIGHT" | yes | yes | yes |
| "The search is also a panel" | yes | yes | yes |
| "not search overriding my menu" | yes | yes | yes |
| "We can't stack 300 panes one next to the other" | yes | no | yes |
| "it should just overlap on top" | no | no | yes |
| The results are still there after he read a post | yes | yes | yes |

Who searches what stays as in revision 2: cmod the posts, and the web server the files.

## User's perspective
He keeps the results in view while he reads each one. His menu stays as it was, and nothing he has goes. The pane does not hold conversations, which ⌘P searches on its last row as he decided on 12-26.

## UX
Jordan reads a thread, and remembers "slop lint" from somewhere. He presses ⇧⌘F. The search opens over the thread, with the cursor in its field. He types, and files come with their lines, then posts. He presses a line in a file, and it opens beside the search. Esc closes the file. He presses a post, and its thread comes over the search. He closes it, and the results stand where he left them.

Each change against 1.80.0, all asked for by Jordan:
- **One pane at a time is seen**, at one place and one width.
- **Closing a pane shows the one under it.**
- **A file lies over the menu and the list**, and no longer beside three things.
- **A narrow window and a phone** stand in [ux.md](ux.md).

## Architecture
```mermaid
flowchart TD
  A["Pane, new: the one place at the right, its width, and which pane is on top"] -->|"holds"| P["Search: the words and the narrowing, on this device"]
  A -->|"holds"| R
  P -->|"GET /api/search/places, new"| S["The web server's search"]
  M["The menu of cmd+P, as today"] -->|"as today"| S
  S -->|"threads by text, as today"| B["cmod/Board: owns the posts and their search"]
  S -->|"asks"| W["Files worker, new: owns the index of words in files"]
  W -->|"git ls-files, and the changed files"| G["The checkouts of this computer"]
  P -->|"opens"| R["The thread"]
  P -->|"opens, over the menu and the list"| F["The file preview at a line"]
```

The thread and the search each knew where they stand and how wide they are. `Pane` knows it now for both, and neither knows of the other. The next thing that opens at the right is one more `Pane`.

How the index is filled and asked stands in [index.md](index.md), and what each search took in [measured.md](measured.md). No check refuses an agent anything.

1. **One Precedent?** One for each of the two parts. The place at the right, its edge, and its kept width are T3 Code's right panel, the app's own Precedent. It has no tabs, because he wants what opens to lie on top. What stands in the search is VS Code's Search view, and [ux.md](ux.md) says where it differs.
2. **Do the Modules' Precedents hold?** Yes.
3. **First principles?** A person reads one thing at a time, and goes back to the one before. One place and an order hold both.
4. **Does today's Architecture support it?** Yes.
5. **One simple call for each action?** `/api/search/places` answers one kind, files or posts, from a place in the list on. The pane asks for both at once.

Decisions: none added. Data: `files.sqlite`, under 450 MB on his Mac, and the search's words and the pane's width in `localStorage`.

## cmod-web-ui, `cmod-web-ui`
### Capabilities
```diff
 - A person opens one address on this computer, or on their tailnet from any device, phone included, and runs every Claude Code session of every machine from it.
 - A person sees the sessions that need them pinned on top, and every other running session under its project, with a mark for working and for an unread reply. They move with the arrow keys, and mark a reply read or unread from its menu.
 - A person can see what each session does now, such as working, done, or needing them, and counts of that for each project.
 - A person can find the sessions they pinned, snoozed, settled, or deleted, each kind apart.
 - A person can see the subagents of a session under it, and open one.
 - A person can look at the sessions of one project, or of one worktree, alone.
 - A person can sign in to the web app once in each browser.
 - A person goes to any command, channel, thread, session, project, page, mod, or file with cmd+P or cmd+K, by its name.
 - A person finds words inside any post or conversation with cmd+P or cmd+K, also with a typo in them, and opens the place that holds them.
-- A person searches every post, and every file in the repositories of the computer the app runs on, from a panel on the right, narrows it, and opens each place beside it.
+- A person searches every post, and every file in the repositories of the computer the app runs on, from a pane on the right, narrows it, and opens each place from it.
 - A person runs a command with cmd+K, each argument picked in place, and several in one go.
 - A person reads a session's conversation back to its first turn, sends it a prompt, and stops its turn.
 - A person can read what a session ran, read, and edited, and what each call gave back.
 - A person can copy any message of a session, or a link to it.
 - A person links to any place in the web app, down to one message, and a refresh keeps them there.
 - A person answers what a session waits on, a permission or a question in its terminal, with one click on its choices.
 - A person starts a session as any agent a folder has, on any machine, with a prompt.
 - A person sees in the sidebar that a new version of the web app is ready, and takes it with one press.
 - A person can see on every screen that the page has stopped updating, and have it try again.
 - A person can read and answer everything else while one part of it can't be drawn.
 - A person gets a browser notification when a session starts to need them.
 - A person can get a browser notification when a snoozed thread comes back.
 - A person can pause every notification until a time they pick.
 - A person can set how much each channel notifies them.
 - A person sees the account pool's week, each account with its pace, refill, and actions, the weekly resets, and the cost by period, on one Usage page.
 - A person can add an account to the pool, and sign in to one again.
 - A person can use a reset an account has, and retry one the pool refused.
 - A person can read cost and tokens by account, model, agent type, project, worktree, or time.
 - A person can see what each day cost, split by project, worktree, model, agent type, or account.
 - A person can see how much of their input came from the cache.
 - A person can see how many requests each hour and each account had, and how many failed.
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
 - A person finds what they pick most and latest first in the @, /, and # menus and in cmd+P, on every device.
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
 - A person can read the whole message a quote of a person comes from, in place, and go to it.
 - A person reacts to a message, replies in its thread or right under it, marks it unread, or has it come back later.
 - A person forwards any post to agents and channels, with a message of their own.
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
```
### Precedent
T3 Code's web app. One line is added, and one stays:
```diff
+- Deviation: what opens at the right lies over what is open there, where T3 Code gives each a tab <- Jordan chose it, and closing one shows the one under it.
 - Deviation: the search pane copies VS Code's Search view, with posts under the files <- Jordan asked for it, and T3 Code has no search of texts.
```
### API
```diff
 - `cmod-web-ui serve`: the program cmod runs as the mod's service, serving the app at 127.0.0.1:47380 and https://macbook.tailac0786.ts.net.
 - `/sign-in/test+<name>`: signs a browser in as that test user of the Board, for an agent that tests the app.
 - `cmod/Opener`: opens a thread, channel, or project reference, an artifact full screen over the `session` it names, or a file of a Board post by its `attachment` id, in the app, as the link Claude Code and Herdr follow.
 - `cmod-web-ui/Files`: reads a file or a folder of its machine, from inside a git checkout, and that checkout's files, commits, and diffs, for the file preview of the app on another machine.
 - `cmod-web-ui/Address`: gives the tailnet address of its machine, or null when another app holds that address, for the links of the app on another machine.
```

No line changes. `/api/search/places` is a route of the app's own page.
### Depends on
cmod serve, anyhost, and oneclaude, for what [Module.md](../../../Module.md) says of each. No line changes.

## Related work
Decisions: none
Designs: [you-go-to-anything](../you-go-to-anything/design.md), whose search of posts and names this uses. [a-person-browses-a-repository](../a-person-browses-a-repository/design.md), whose file preview opens a result.
Other projects: cmod, whose search of posts answers typos and common words at once since 37.

## Overlaps
none. Posts are searched by cmod, and files by this app.

## Verification
- `bun test tests/search-files.test.ts` in `cli/`: a folder with a git checkout is indexed, and a word, a typo, a pattern, a changed file, and a deleted file each give the right places.
- `bun test tests/places.test.ts`: the lines of a text that hold the words, with their marks.
- `bun test tests/pane`: how wide the pane is, which one is on top, and that a refresh keeps it.
- A headless browser types "slop lint", opens a file at its line and a post, goes on with the arrow keys, and closes the pane. It does the same at the size of a phone.

## Done when
- ⇧⌘F opens the search at the right, on every screen, and the menu stays in view.
- "slop lint" and a press show a file at its line beside the search, and a post in its thread over it.
- Closing any pane shows the one under it as it was.
- Ten searches in a row answer within 0.3 s each on his Mac, for files and for posts, by the clock of the page.
- "breadgy" lists what holds "breadguy".

## Revisions
6. The pane is a part of the app, and panes lie over each other. Revision 5 put them side by side, which he refused.
5. [measured.md](measured.md) shows ten searches of posts under 0.3 s, and what each wait is made of. Revision 4 gave the times of a test user, whom cmod answers more slowly.
4. The window is shared as VS Code's is, a file no longer covers the open thread, and a search of posts does less work, as [measured.md](measured.md) says.
3. The search is a panel at the right, where revision 2 put it over his menu.
2. It shows how fast posts come, finds letters inside a word, and says which computer's files it holds.
1. The first.
