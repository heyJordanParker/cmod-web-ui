# A person browses a repository beside a thread, and sees its git diffs

## Request
> we need a tree/file viewer here that can open & preview files and show git diffs (separate work & thread)
> <cite>Jordan, 12-25</cite>

- "here": the file preview, where his press on "dotfiles' decisions" drew "decisions is a folder."
- "tree/file viewer": a linked folder opens as a tree of its repository.
- "open & preview files": a press draws Markdown, code, a picture, or a PDF.
- "show git diffs": Diff shows what the thread changed, and its menu holds every other diff.
- "separate work & thread": it has its own.

## Related requests
> color this coherently; most of this is unchanged but the diffs show some random ass shit; I can't read this.
> <cite>Jordan, 12-10</cite>

Diff opens on the thread's own commits. Only changed lines are colored, with the changed words marked.

> FIXES shouldn't REGRESS functionality, they should FIX the fucking root problem.
> <cite>Jordan, 12-12, on a link that opened a plain Markdown file</cite>

A linked file opens as it does today, and a commit of a repository this computer lacks still opens on GitHub.

> a diff viewer using pierre's diff work
> <cite>Jordan, 12-18, for the files of agents and Skills</cite>

The diffs and the tree are Pierre's.

> we need inline diffs in the web app; not just code blocks with diffs
> <cite>Jordan, 12-21</cite>

> the web app should support a file preview (a pane overlaps the sidebar, showing the file in a rich markdown viewer)
> <cite>Jordan, 12-21</cite>

The tree and the diffs stand in that pane.

## Problem
Jordan reviews Proposals and finished work in the web app. A post names files, folders, and changes. A linked folder is an error, he can't go from a file to the ones around it, and a change opens on GitHub in another tab, away from the thread. It happened on 12-25. How often is unknown.

## Why
He judges the work where he reads about it.

## Goal
none

## Current state
The preview draws one linked text file, and refuses a folder. A linked commit opens GitHub.

## Solution
The file preview shows a repository: its files as a tree, any of them opened, and its git diffs, the thread's own first.

## User's perspective
- **New:** a linked folder and a linked commit open beside the thread, the files around a file are one press away, and Diff shows what this thread changed.
- **Stays:** a linked file, a post's earlier versions, Back, and Esc. GitHub is one press away, on the commit's short hash.
- **Lost:** nothing.

## UX
1. Jordan presses "dotfiles' decisions" in the Proposal about shell commands. The tree of dotfiles opens, with `decisions` open and marked.
2. He presses a file, or searches for it first. It draws at the right of the tree, and the thread stays where it was.
3. He presses Diff. It shows this Proposal's three commits and no other agent's file, at the file he came from when they changed it.
4. He presses a commit a post links. The same pane shows it.
5. Esc closes the pane. The browser's Back goes back one step.

He asked for steps 1 to 4. Step 5 is today's.

Each control is T3 Code's, with its words and icon:
- From its right panel's header: the tabs **Files** and **Diff**, and **Show file explorer**. A linked file opens without the tree, as today, and the choice is remembered.
- From its file explorer: **Search files**.
- From its diff: the menu with **Changes**, **Uncommitted**, and **Commits**, the commit's short hash, **Collapse all files** and the arrow on each file, **Stacked** and **Split diff view**, and **Show whitespace changes**. Whitespace is hidden at first, and a phone has no split view.

```diff title="UX.md, File preview"
+ ## Press a folder a post or a reply links
+ Sees: the files of its repository as a tree, with that folder open and marked
+ Goes to: the file preview
+ ## Press a file in the tree
+ Sees: it at the right of the tree: Markdown and code as a linked file, a picture whole, a PDF in its viewer. On a phone it covers the tree.
+ Goes to: stays
+ ## Type in "Search files" over the tree
+ Sees: the files whose path holds it, in their folders. With none: "No matching files". Esc clears it.
+ Goes to: stays
+ ## Press "Show file explorer" over a file
+ Sees: the tree at the left of the file, open at it. The next file opens the same way. A second press hides it. On a phone the tree covers the file.
+ Goes to: stays
+ ## Press Diff
+ Sees: the commits of the open thread, the newest on top, each with its title and its changed files. With none: what is uncommitted in the open file or folder, or else its newest commit. Changed lines are colored and changed words marked. The tree at the left lists the changed files, and a press on one scrolls to it. A phone shows no tree. Files too large to draw are named under the rest.
+ Goes to: stays
+ ## Press the name of the diff
+ Sees: "This thread", "Changes", which is the branch against the main one, "Uncommitted", and the newest 100 commits of the open file or folder, each with its age. Changes and Uncommitted hold every agent's files, so all but the open one are folded.
+ Goes to: stays
+ ## Press a commit a post or a reply links
+ Sees: its diff in the same pane. Its short hash opens GitHub. A commit of a repository this computer does not have opens on GitHub.
+ Goes to: the file preview
```

## Architecture
```diff lang="txt" title="cli/src/"
  app/components/file-preview.tsx     the pane: header, Esc, one file
~   ├ TextLink                        a link: a file, a folder, and now a commit
+   ├ file-tree.tsx                   Pierre's tree and its search
+   └ diff-view.tsx                   the menu of diffs, and Pierre's diffs
  server/routes/files.ts
    GET /api/files                    a file of any machine
~     answers a folder, a picture, and a PDF too
+   GET /api/files/tree               every path of a checkout
+   GET /api/files/changes            the thread's commits, and the open file's
+   GET /api/files/diff               one diff, a part for each commit
  server/files.ts
    cmod-web-ui/Files                 read, and now tree, changes, diff
  server/looks.ts
~   GET /api/instructions/agents      names each repository's main checkout too
```
- **The fault:** the preview knew a file, and no repository and no thread. Each answer now names its checkout and machine, and every other read asks with those and the open thread.
- **What a thread changed:** a T3 Code thread has its own folder, and a Board thread has none, because agents share one. Its commits name it instead: 92 of dent's last 100 hold a thread's id, and 96 of dotfiles'. The branches `designs/<id>` and `land/<id>` are its own too. Git is asked for both, back to the day the thread was opened. Of two commits with one title the newest shows, because landing makes a copy.
- **Git decides what shows,** as today: only inside a checkout, and no ignored file but Markdown. It only reads, and draws a new file from its text.
- **Bounds:** 300,000 characters a file, 1.5 million a diff, 200 new files. The rest is named.
- **Address:** it holds `file` and `diff`, so a refresh and Back keep the place.
- **Time**, in ms, the middle of three runs of the tree, the thread's diff, and what is uncommitted:
  - dotfiles, 571 files: 50, 273, 74
  - dent, 6,425 files: 153, 116, 117
  - php-sharp, 62,195 files: 1,506, 370, 1,705. Git walks 10,474 files there that test runs left uncommitted. Revision 1 also copied git's index, and took 12 s.
  - The commits of the menu take 214 to 714. A pressed commit link stood drawn after 1.4 s.

1. **One Precedent?** T3 Code's right panel.
2. **Does the Module's Precedent hold?** Yes.
3. **First principles?** Git holds every fact, the thread of a commit included. Nothing is stored.
4. **Does today's Architecture support it?** Yes. `cmod-web-ui/Files` already reaches each machine.
5. **One call for each action?** Yes.

### Decision
none

## cmod-web-ui, `cli`

### Capabilities
```diff
  - A person opens one address on this computer, or on their tailnet from any device, phone included, and runs every Claude Code session of every machine from it.
  - A person sees the sessions that need them pinned on top, and every other running session under its project, with a mark for working and for an unread reply. They move with the arrow keys, and mark a reply read or unread from its menu.
  - A person can see what each session does now, such as working, done, or needing them, and counts of that for each project.
  - A person can find the sessions they pinned, snoozed, settled, or deleted, each kind apart.
  - A person can see the subagents of a session under it, and open one.
  - A person can look at the sessions of one project, or of one worktree, alone.
  - A person can sign in to the web app once in each browser. (not built)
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
  - A person can use a page an agent places in a post or a reply, at the line it explains, where it shows whole and changes in place when the agent changes it.
  - A person can see an artifact full screen, with what they set in it kept.
  - A person can answer with a button in an artifact, which writes the answer in their message box and sends nothing.
  - A person opens a file a post or a reply links in a file preview beside it, from whichever machine holds it.
+ - A person can browse the files of a git repository in a tree beside a thread, search them by name, and open any of them.
+ - A person can see what a thread changed in a git repository, commit by commit, beside that thread.
+ - A person can see what is uncommitted in a git repository, what its branch changed, and any commit a post links or a file has.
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
  - A person can set a task's stage, hand it to an agent, unblock it, and add or take off its labels.
  - A person picks the color and icon, or the picture, of any agent, and sees it wherever the app names that agent.
  - A person can read and edit the instructions of any agent and any Skill, and see what each save changed.
  - A person sees each project's roles and the role each session works in.
  - A person can see an agent's roles beside its name, on its row and on each post.
  - A person sees every machine anyhost joined, adds one from the tailnet, by ssh, or with an invite link, removes one, and moves a session to another.
```

### Precedent
T3 Code's web app: the file explorer and the diff of its right panel. The differences:
- "This thread" shows commits, where T3 Code shows an agent's turns <- a Board thread has no folder and no turns.
- Commits lists those of the open file or folder, where T3 Code lists the branch's <- that is how he sees what changed in the file he reads.
- A thread's or a commit's files start open, where T3 Code folds every file <- he pressed Diff to read them.
- A linked commit opens in the pane, where T3 Code opens GitHub <- his posts name changes by such links.
- The tree stands at the left of the file and of the diff, where T3 Code has it at the right <- the Architect chose it.
- Left out: choosing another branch to compare with, hiding test files, line wrapping, expanding all folders, and refresh <- no request needs them.

### API
```diff
  `cmod-web-ui serve`: the program cmod runs as the mod's service.
  `cmod/Opener`: opens a thread, channel, project, artifact, or file of a post in the app.
~ `cmod-web-ui/Files`: reads a file or folder of its machine, from inside a git checkout, and that checkout's tree, commits, and diffs, for the file preview of the app on another machine.
  `cmod-web-ui/Address`: gives the tailnet address of its machine.
```

### Depends on
- cmod serve, anyhost, and oneclaude, as today.
- `@pierre/trees`, beside `@pierre/diffs`.

## Related work
Decisions: [0002](../../architecture/decisions/0002-the-web-app-draws-its-own-ui.md) holds.
Designs: none.

## Overlaps
cmod-herdr-ui lists "A person can see the files a session changed" and "A person can browse a session's files". Those are Herdr's lists for the folder of a pane in the terminal. This one starts from a thread or a link. Git owns the facts of both.

## Plan
1. The server's reads, with their tests.
2. The tree, the diffs, and the links, pushed once Jordan approved them.

## Verification
- `bun test` in `cli/`: a thread's diff holds its commits and no other agent's, a file's commits are those that changed it, and an uncommitted diff leaves the checkout as it was.
- A headless browser, at Mac and phone width: the steps of `UX`, on dotfiles.

## Done when
- "dotfiles' decisions" opens the tree there, and a press opens each kind of file.
- Diff in that Proposal's thread shows its own commits alone.
- A linked commit opens in the pane.

## Revisions
3. The files stand at the left of what they open.
2. Diff opens on the thread's own commits, linked commits open here, and T3 Code's other controls are in. Revision 1 showed other agents' work.
1. The first design.
