# A person browses a repository beside a thread, and sees its git diffs

## Request
> we need a tree/file viewer here that can open & preview files and show git diffs (separate work & thread)
> <cite>Jordan, 12-25</cite>

- "here": the file preview beside a thread, where his press on "dotfiles' decisions" drew "decisions is a folder."
- "tree/file viewer": a linked folder opens as a tree of its repository, at that folder.
- "open & preview files": a press on a file draws it: Markdown, code, a picture, or a PDF.
- "show git diffs": Diff shows what is uncommitted, or one commit.
- "separate work & thread": it has its own.

## Related requests
> color this coherently; most of this is unchanged but the diffs show some random ass shit; I can't read this.
> <cite>Jordan, 12-10</cite>

Only changed lines are colored, with the changed words marked.

> FIXES shouldn't REGRESS functionality, they should FIX the fucking root problem.
> <cite>Jordan, 12-12, on a link that opened a plain Markdown file</cite>

A linked file opens as it does today.

> a diff viewer using pierre's diff work
> <cite>Jordan, 12-18, for the files of agents and Skills</cite>

The diffs and the tree are Pierre's.

> we need inline diffs in the web app; not just code blocks with diffs
> <cite>Jordan, 12-21</cite>

> the web app should support a file preview (a pane overlaps the sidebar, showing the file in a rich markdown viewer)
> <cite>Jordan, 12-21</cite>

The tree and the diff stand in that pane.

## Problem
Jordan reviews Proposals and finished work in the web app. A post names files, folders, and changes. A linked folder is an error, he can't go from a file to the ones around it, and he can't see what changed. It happened on 12-25, on the last link of a Proposal. How often is unknown.

### Cause
`readFileHere` in `cli/src/server/files.ts` answers one text file and refuses all else.
With it taken away: the prototype answers a folder, and his link opens the tree at `decisions`.
With it back: version 1.70.0 says "decisions is a folder."

## Why
He judges the work where he reads about it.

## Goal
none

## Current state
The preview draws one linked text file of at most 1 MB.

## Solution
The file preview shows a repository: its files as a tree, any of them opened, and its git diffs.

## User's perspective
- **New:** a linked folder opens, the files around a file are one press away, and Diff shows what changed.
- **Stays:** a linked file, an earlier version of a post, the machine that holds the file, Back, and Esc.
- **Lost:** nothing.

## UX
1. Jordan presses "dotfiles' decisions" in a Proposal. The tree of dotfiles opens, with `decisions` open and marked.
2. He presses `0016-when-an-agent-tags-the-architect.md`. It draws beside the tree, and the thread stays where it was.
3. He presses Diff. The newest change shows: what is uncommitted, or else the last commit. Each changed file has its diff, and the tree lists the changed files with A, M, D, or R.
4. He presses the name of the change, and picks another commit.
5. Esc closes the pane. The browser's Back goes back one step.

He asked for steps 1 to 4. Step 5 is today's.

- **Files and Diff**, in the pane's header: T3 Code's two tabs of its right panel, with its words.
- **The tree**: T3 Code's file explorer at the right of the file, with its icons.
- **Show file explorer**, in the header while a file is open: T3 Code's button and icon. A linked file opens without the tree, as today, and the choice is remembered.
- **The menu of changes**: T3 Code's, with Uncommitted and Commits. Its "Changes", for a whole branch, stays out: he asked for no branch.
- On a phone, the tree or the file fills the screen, and the same button goes back to the tree.

```diff title="UX.md, File preview"
+ ## Press a folder a post or a reply links
+ Sees: the files of its repository as a tree, with that folder open and marked
+ Goes to: the file preview
+ ## Press a file in the tree
+ Sees: it beside the tree: Markdown and code as a linked file, a picture whole, a PDF in its viewer. On a phone it covers the tree.
+ Goes to: stays
+ ## Press "Show file explorer" over a file
+ Sees: the tree beside the file, open at it. The next file opens the same way. A second press hides it. On a phone the tree covers the file.
+ Goes to: stays
+ ## Press Diff
+ Sees: what changed last in the repository: the uncommitted files, or else the newest commit. Each file stands with its changed lines colored and its changed words marked. The tree lists the changed files, and a press on one scrolls to it. A phone shows no tree. Files too large to draw are named under the rest.
+ Goes to: stays
+ ## Press the name of the change over a diff
+ Sees: Uncommitted, with how many files, and the newest 100 commits, each with its age. A press on one shows it.
+ Goes to: stays
```

## Architecture
```diff lang="txt" title="cli/src/"
  app/components/file-preview.tsx     the pane: header, Esc, one file
+   ├ file-tree.tsx                   Pierre's tree, for the files and for a diff
+   └ diff-view.tsx                   the menu of changes, and Pierre's diffs
  server/routes/files.ts
    GET /api/files                    a file of any machine
~     answers a folder, a picture, and a PDF too
+   GET /api/files/tree               every path of a checkout
+   GET /api/files/changes            its uncommitted count and commits
+   GET /api/files/diff               one diff
  server/files.ts
    cmod-web-ui/Files                 read, and now tree, changes, diff
```
- **The fault:** the preview knew a file and no repository. Each answer now names its checkout's root and machine, and every other read asks with those two.
- **Git decides what shows,** as today: only inside a checkout, and no ignored file but Markdown.
- **It reads only.** New files enter an uncommitted diff through a copy of git's index, so the checkout's own index stays as its agents left it.
- **Bounds:** 300,000 characters a file, 1.5 million a diff, 200 new files. The rest is named.
- **Address:** `file` and `diff` in the page's address, so a link, a refresh, and Back keep the place.
- **Load**, measured on this Mac while busy: dotfiles' 571 files 0.7 s, dent's 6,425 files 0.3 s, php-sharp's 62,195 files 4.5 s. Diffs: 0.7 s, 0.6 s, and 12 s with 10,474 uncommitted files. Nothing runs before a press.

1. **One Precedent?** T3 Code's right panel.
2. **Does the Module's Precedent hold?** Yes. The pane still covers the sidebar, as he asked on 12-21.
3. **First principles?** Git holds every fact. Nothing is stored.
4. **Does today's Architecture support it?** Yes. `cmod-web-ui/Files` already reaches each machine.
5. **One call for each action?** Yes.

### Decision
none

## cmod-web-ui, `cli`

### Capabilities
```diff
  - A person opens one address on this computer, or on their tailnet from any device, phone included, and runs every Claude Code session of every machine from it.
  - A person sees the sessions that need them pinned on top, and every other running session under its project, with a mark for working and for an unread reply. They move with the arrow keys, and mark a reply read or unread from its menu.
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
  - A person can put a file at the words it belongs to, see every file of their text in a list below it, and delete one whole or bring it back.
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
+ - A person can browse the files of a git repository in a tree beside a thread, and open any of them.
+ - A person can see what changed in a git repository, uncommitted or in one commit.
  - A person opens any picture and zooms into it to read its details.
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
  - A person picks the color and icon, or the picture, of any agent, and sees it wherever the app names that agent.
  - A person sees each project's roles and the role each session works in.
  - A person can see an agent's roles beside its name, on its row and on each post.
  - A person sees every machine anyhost joined, adds one from the tailnet, by ssh, or with an invite link, removes one, and moves a session to another.
```

### Precedent
T3 Code's web app, unchanged.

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
none

## Plan
1. The server's four reads, with their tests.
2. The tree, the diff, and the pane, pushed once Jordan approved them.

## Verification
- `bun test` in `cli/`: a folder answers its place, the tree leaves out ignored files, an uncommitted diff holds a new file and leaves the index as it was, a commit's diff, and a large file is named and left out.
- A headless browser, at Mac and phone width: the five steps of `UX`, on dotfiles.

## Done when
- The link "dotfiles' decisions" opens the tree at that folder, and a press opens each kind of file.
- Diff shows the uncommitted files and any of the newest commits.
- `git status` in the checkout is the same before and after.

## Revisions
1. The first design.
