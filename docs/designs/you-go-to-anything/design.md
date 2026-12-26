# You go to anything with ⌘P, and find words inside posts, conversations, and repositories

## Request
> also @[jarvis] I need a cmd + P go to anything menu (raycast style & UX) in our web app with search. I should've been able to search for the repository URL & found it. I also want an advanced search in a left pane that I can open if needed that works similarly to the vscode search. All searhc needs to be fuzzy, EXTREMELY fast, and have excellent UX.
> <cite>Jordan, 12-25</cite>

- **"I need a cmd + P go to anything menu"**: ⌘P opens the menu ⌘K opens today, on every screen and from inside a message box. Of the places the app has, it lacks projects and files.
- **"(raycast style & UX)"**: Raycast's root search: one field, rows with an icon, a title, and grey facts, what is picked most and latest first, "Suggestions" before anything is typed, and a bar at the bottom that names what Return does.
- **"in our web app with search"**: the same field also searches the words inside posts and conversations.
- **"I should've been able to search for the repository URL & found it"**: the address he had posted gives the posts and conversations that hold it. The address of one of our own repositories gives its project.
- **"I also want an advanced search in a left pane"**: a second place, which gets its own design and uses this search.
- **"All searhc needs to be fuzzy"**: a word with a letter wrong still finds a name, a file, or a post.
- **"EXTREMELY fast, and have excellent UX"**: a name shows on the letter typed, with no request. Posts and conversations come as cmod answers, and move no drawn row.

## Related requests
> also I want our tagging search to be properly fuzzy
> <cite>Jordan, 12-19</cite>

> we need a tree/file viewer here that can open & preview files and show git diffs (separate work & thread)
> <cite>Jordan, 12-25</cite>

On Dent's command bar he wrote these, and they hold here too:
> the search is buggy – I see recent shit naming contacts but when I type those contacts by name I get nothing.
>
> DROPDOWNS DON'T HAVE LOADING STATES FOR FUCKS SAKE. TOOLTIPS DON'T HAVE F*CKING LOADING STATES. THIS NEEDS TO FEEL F*CKING FAST.
> <cite>Jordan, 12-22</cite>

> we need fuzzy searching & a search that searches more than ONE field, prioritized sensibly
> <cite>Jordan, 12-22</cite>

## Problem
Jordan wants to open something he remembers a part of. On 12-25 he looked for a repository he had posted the address of, found nothing, and asked an agent for it.

### Cause
1. The menu gave nothing for a part of what he remembered. cmod's own search finds that address in 3 threads in 0.2 seconds.
2. `useCommands` builds every row from the names in the page's lists, and nothing typed there leaves the page.

**Root cause:** the menu was designed on 12-22 as a list of commands with places added to it, so a row exists only when the page holds its name. No decision ever said how a person finds something by what it contains.
**Also causes:** a name with a typo finds nothing in the @ list either, because both use one matcher that knows no typo. I searched every project's designs and the Board.
**Proof:** the address in the menu gives nothing today. The same words sent to cmod's `threads` with `text` give the 3 threads.
**Decided by:** cmod-web-ui

## Why
He opens what he remembers a part of without asking an agent.

## Goal
none

## Current state
⌘K finds commands and places by name, with no typo allowed. ⌘P prints.

## Solution
⌘P and ⌘K open one menu. It finds names at once, then the posts and files that match, then the conversations.

## User's perspective
He presses ⌘P anywhere, types a part of a name or of what was said, and Return opens it. ⌘K, every command, and every place he reaches today stay. The browser's own menu still prints.

## UX
Jordan reads a thread and remembers a repository about slop. He presses ⌘P and types "breadgy", with a letter missing. No name matches, so "Posts" comes first: each row is a thread's title, channel, and age, with the line that holds "Breadguy" under it. That line tells him it is the right post. Return opens the thread there.

For a file he types "command-menu", and "Files" shows `command-menu.tsx` with its folder in grey. Return opens it in the file preview.

What changes against today, all of it asked for in the sentences above:
- ⌘P opens the menu.
- Projects and files are in it.
- "Posts" and "Conversations" stand under the names.
- "Suggestions" holds the five places he picks most and latest, before he types.
- A bar at the bottom names what Return does, such as "Open thread". A phone shows no bar, because its keyboard hides it.

Raycast has "Suggestions" over its other groups, and the bar. The line of text in a row is T3 Code's `ThreadSearchMatchExcerpt`, and the outline of a row while a search runs is this app's `Loading`.

At most 20 names, 10 posts, 5 files, and 10 conversations show. The picked row stays picked when a later group arrives. No control goes.

```diff
-## Press ⌘K, or Search in the sidebar
-Sees: a list of the commands on the open thread, then channels, sessions, threads, pages, and mods, narrowed as they type
+## Press ⌘P or ⌘K, or Search in the sidebar
+Sees: a field over the five places they pick most and latest, then the commands on the open thread, channels, sessions, projects, pages, and mods. A bar at the bottom names what Return does. ⌘P does this from a message box too.
 Goes to: the place they pick, or stays
+
+## Type in that field
+Sees: the names that match, at once and with the closest first, then "Posts" and "Files", then "Conversations". A post or a conversation shows the line that holds the words, with them in white. A word with a letter wrong finds what has no closer match. Until a group is there, its outline stands in its place, and no row above it moves.
+Goes to: stays
+
+## Pick a post, a conversation, or a file there
+Sees: the thread at that post, the session at that message, or the file in the file preview
+Goes to: the thread, the session, or the file preview
```

## Architecture
```mermaid
flowchart TD
  K["CommandMenu: the field and its rows"] --> N["useCommands: names the page holds"]
  K -->|new| S["GET /api/search: posts and files"]
  K -->|new| T["GET /api/search/conversations"]
  S --> B["cmod/Board threads, with text"]
  S --> F["fileNames, new: the files of each repository, held by the server"]
  T --> H["cmod/Sessions search"]
  N --> R["ranked: one matcher, now with typos"]
  F --> R
```

- **The boundary:** each thing is matched where it is held: names in the page, text in cmod, and the 74,694 file names on the server. Today the page is asked for things it does not hold.
- **Why two calls:** posts take 25 to 600 ms and conversations 0.2 to 16 seconds on this Mac now, so one call would hold the posts back.
- **The post to open:** cmod answers a search with threads and not with the post. The server reads the 10 threads and picks the newest post that holds the words. 12 threads took 570 ms on this Mac, at a load of 290.
- **Files:** `git ls-files` of the main checkout of each repository a session worked in, read again when that checkout's index changed. All of them took 10.8 seconds, so the server reads them in the background, and a search uses what it has.
- **Load:** a search leaves the page once he stops typing for 120 ms, and from two letters on. Nothing runs while the menu is closed.
- **Typos:** a word of four letters or more may have one letter wrong, and one of eight or more two. It is tried only when nothing closer matches.

1. **One Precedent?** Yes. T3 Code's palette: names, then messages with their line.
2. **Do the Modules' Precedents hold?** Yes. The order by picks is the one the @ list copies from Raycast already.
3. **First principles?** What exists, what it contains, and what he picks are each stored once.
4. **Does today's Architecture support it?** Yes. `cmod/Board` and `cmod/Sessions` search already, and the addresses for a post, a message, and a file exist.
5. **One simple call for each action?** Yes. Each call takes the words and answers places.

Data: the server holds file names in memory. No store and no Decision is added.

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
-- A person opens any channel, thread, session, page, or mod with cmd+K.
+- A person goes to any command, channel, thread, session, project, page, mod, or file with cmd+P or cmd+K, by its name.
+- A person finds words inside any post or conversation with cmd+P or cmd+K, also with a typo in them, and opens the place that holds them.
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
-- A person finds what they pick most and latest first in the @, /, and # menus, on every device.
+- A person finds what they pick most and latest first in the @, /, and # menus and in cmd+P, on every device.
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
 - A person can answer with a button in an artifact, which writes the answer in their message box and sends nothing.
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
```
### Precedent
T3 Code's web app. One deviation is added: the menu before typing and its order copy Raycast <- Jordan asked for "raycast style & UX".
### API
- `cmod-web-ui serve`: the program cmod runs as the mod's service, serving the app at 127.0.0.1:47380 and https://macbook.tailac0786.ts.net.
- `/sign-in/test+<name>`: signs a browser in as that test user of the Board, for an agent that tests the app.
- `cmod/Opener`: opens a thread, channel, or project reference, an artifact full screen over the `session` it names, or a file of a Board post by its `attachment` id, in the app, as the link Claude Code and Herdr follow.
- `cmod-web-ui/Files`: reads a file or a folder of its machine, from inside a git checkout, and that checkout's files, commits, and diffs, for the file preview of the app on another machine.
- `cmod-web-ui/Address`: gives the tailnet address of its machine, or null when another app holds that address, for the links of the app on another machine.

No line changes. The two new addresses serve this app's own page.
### Depends on
- cmod serve: `cmod/Board`, `cmod/Agents`, `cmod/Sessions`, `cmod/UI`, and `cmod/Store`, for the Board, each project's Skills and roles, every session and the question it waits on, mod views, and mod settings.
- anyhost: `anyhost/Machines`, `anyhost/KeyValue`, and its `anyhost shell` socket, for machines, the shared sidebar layout, drafts, and picks, and the Agents sidebar.
- oneclaude: `oneclaude/Pool`, for the Usage page.

## Related work
Decisions: none
Designs: [running-agents-come-first](../running-agents-come-first/design.md) orders the @ list, whose matcher this shares. [a-person-browses-a-repository](../a-person-browses-a-repository/design.md) gives the file preview a picked file opens in.
Other projects: none. cmod's search of posts already forgives a typo.

## Overlaps
none

## Verification
- `bun test tests/search.test.ts` in `cli/`: the post a search opens, the line it shows, and the files it finds.
- `bun test tests/mentions.test.ts tests/command-line.test.ts`: a typo, and picks first among equals.
- A headless browser on a copy of the app does each line below.

## Done when
- ⌘P opens the menu on the Board, in a session, and from a message box, and the browser prints nothing.
- `github.com/0xBreadguy/ai-slop-lint` and `breadgy` each give the post that holds it, and Return opens the thread there.
- `github.com/heyJordanParker/cmod-web-ui` gives the project first.
- `command-menu` gives `command-menu.tsx`, and Return opens it in the file preview.
- A typed letter is drawn within 50 ms while a search runs.

## Revisions
1. The first design.
