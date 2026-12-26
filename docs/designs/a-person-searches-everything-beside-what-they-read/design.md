# A person searches every post and every file beside what they read

## Request
> I also want an advanced search in a left pane that I can open if needed that works similarly to the vscode search.
> <cite>Jordan, 12-25</cite>

- **"left pane that I can open if needed"**: VS Code's Search view takes the place of the side bar's list, and closes again. Here it takes the place of the channels.
- **"works similarly to the vscode search"**: one field, Match Case, Match Whole Word, "files to include", "files to exclude", letters found anywhere in a word, and each file with its lines under it. The pane stays open while each line opens beside it.

> All searhc needs to be fuzzy, EXTREMELY fast, and have excellent UX.
> <cite>Jordan, 12-25</cite>

- **"fuzzy"**: a word with a letter wrong finds what is close to it, by the rule cmod and the ⌘P menu use.
- **"EXTREMELY fast"**: results, with their lines, within 0.3 s of a typed letter.

He tried the prototype, and answered whether the search stands in the sidebar or beside it, and whether files or posts stand on top:

> It opens on the RIGHT in the f*cking MODAL we already have for posts, modeling the f*cking precedent.
>
> and I don't f*cking know what's on top. FOLLOW THE F*CKING PRECEDENT.
>
> OR FIND A BETTER UFCKING PRECEDENT.
>
> I'm not f*cking babysitting internal tools.
> <cite>Jordan, 12-26</cite>

- **"It opens on the RIGHT in the MODAL we already have for posts"**: what a person opens from the search stands at its right, in the panels the app has: a post in the thread's panel, a file in the file preview. VS Code does the same, with Search at the left.
- **"FOLLOW THE PRECEDENT"**: the order is VS Code's, by folder and file name. VS Code has no posts, so they stand under the files as the second root, as Posts stand under Files in the ⌘P menu he approved.
- **"I'm not babysitting internal tools"**: he is asked nothing more. Every choice left is made here.

## Related requests
none. The ⌘P menu, which he asked for in the same post, stays as it is.

## Problem
Jordan can't go through every place a word stands in. On 12-25 he looked for a repository he had linked, and found neither the post nor the file.

### Cause
1. He looks for all places of a word. The menu gives ten threads and closes at the first pick.
2. The menu is made to go to one place. No screen is made to go through many.
3. Nothing in the app reads the text inside files.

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
A search pane takes the place of the sidebar's list. It lists every file and every post that holds the words, with their lines, and opens each at its right.

## Ways
A keeps one index of files and posts in the web server. B is a third view of the sidebar over the same index. C is this design: cmod searches the posts, and the web server only the files.

| What has to hold | A | B | C |
|---|---|---|---|
| "a left pane that I can open if needed" | yes | yes | yes |
| "similarly to the vscode search" | yes | yes | yes |
| "It opens on the RIGHT" in the panels we have | no | yes | yes |
| "fuzzy" | yes | yes | yes |
| "EXTREMELY fast" | yes | yes | yes |
| One owner for the search of posts | no | no | yes |
| ⌘P, and the search over a channel, stay | yes | yes | yes |

- **A, at the right:** it puts a file over the whole screen, the pane included.
- **A and B, one owner:** both copy every post into a second index. cmod's own search now gives a page of posts with their lines in 0.07 to 0.35 s, so the copy has no use.

## User's perspective
He keeps the results in view while he reads each one. The sidebar comes back as it was, and nothing he has goes. The pane does not hold conversations, which ⌘P searches on its last row as he decided on 12-26.

## UX
Jordan remembers "slop lint" from somewhere. He presses ⇧⌘F. The channels give way to a field with the cursor in it. He types, and files come with their lines, then posts. He presses a line in a file, and it opens at the right of the pane, at that line. The down arrow and Return go to the next. A post opens in its thread, at the right. Esc empties the field, and Esc again brings the channels back.

Each change against today, all asked for by Jordan:
- **The pane.** From VS Code, in the sidebar, 220 to 480 px wide as the sidebar is. On a phone it fills the sidebar the menu button opens, and a pick closes it.
- **The icon beside Search in the sidebar, and ⇧⌘F.** VS Code's key. With text selected, the field holds that text, as in VS Code.
- **A file at a line.** The file preview scrolls to the line and marks it. While the pane is open, the preview starts at its right edge.

The pane's controls are VS Code's: Match Case, Match Whole Word, "…" for the files to include and exclude, and two roots that fold, "Files on MacBook" and Posts. No control goes or moves. The sections for `UX.md`, with what each press shows, stand in [ux.md](ux.md).

## Architecture
```mermaid
flowchart TD
  P["Search pane, new: holds the words and the narrowing, on this device"] -->|"GET /api/search/places, new"| S["The web server's search"]
  M["The menu of cmd+P, as today"] -->|"as today"| S
  S -->|"threads by text, as today"| B["cmod/Board: owns the posts and their search"]
  S -->|"asks"| W["Files worker, new: owns the index of words in files"]
  W -->|"git ls-files, and the changed files"| G["The checkouts of this computer"]
  P -->|"opens"| R["The thread's panel, and the file preview at a line"]
```

The app could go to a place and not go through places, because it never read a file's text. Now each text has one searcher: cmod for posts, and the worker for files. The worker stands apart from the server because one search of files takes the thread it runs on, and the server answers every page.

How the index is filled, kept fresh, and asked stands in [index.md](index.md). A search of files takes 1 to 75 ms of processor time.

- **Letters inside a word:** the index holds each word's letters in threes, so "review" finds `filePreview`.
- **Posts:** cmod gives 20 threads, and the server reads each whole for its lines. A page with every line took 65 to 347 ms in eight searches, with nothing kept. A page goes on over more threads until it is full, so Match Case or a channel leaves none nearly empty. The runs stand in [measured.md](measured.md).
- **No check refuses an agent anything.**

1. **One Precedent?** Yes, VS Code's Search view: place, key, field, toggles, words, order, and folding. It differs in three places. Posts are a second root, because he wants everything searched. Replace is out, because he asked for a search, and the app changes no file. Regular expressions are out, because he asked for fuzzy, and such a pattern takes each letter as typed.
2. **Do the Modules' Precedents hold?** Yes. T3 Code stays for the app, and the menu of ⌘P stays Raycast's.
3. **First principles?** Three facts: which files stand here, which words each holds, and which posts hold the words. Git owns the first, the worker works out the second, and cmod answers the third.
4. **Does today's Architecture support it?** Yes. The posts need no new part, and the files get the one they never had.
5. **One simple call for each action?** `/api/search/places` answers one kind, files or posts, from a place in the list on. The pane asks for both at once.

Decisions: none added. [0009](../../architecture/decisions/0009-a-search-goes-once-through-its-text.md) rejects a worker in the page, where Return would wait for it. This one is in the server, and no typed letter waits for it. Data: `files.sqlite`, under 450 MB on his Mac, and the pane's words in `localStorage`.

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
+- A person searches every post, and every file in the repositories of the computer the app runs on, from a pane on the left, narrows it, and opens each place at its right.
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
T3 Code's web app. One line is added:
```diff
+- Deviation: the search pane copies VS Code's Search view, with posts under the files <- Jordan asked for it, and T3 Code has no search of texts.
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
- `bun test tests/held-lines.test.ts`: the lines of a text that hold the words, with their marks.
- A headless browser types "slop lint", opens a file at its line and a post, goes on with the arrow keys, and closes the pane. It does the same at the size of a phone.

## Done when
- ⇧⌘F, "slop lint", and a press show a file at its line at the right of the pane, and a post in its thread.
- Ten searches in a row answer within 0.3 s each on his Mac, for files and for posts, by the clock of the page.
- "breadgy" lists what holds "breadguy".

## Revisions
2. It shows how fast posts come, finds letters inside a word, names what differs from VS Code, and says which computer's files it holds. Revision 1 showed no speed for posts with their lines, and left the rest open.
1. The first.
