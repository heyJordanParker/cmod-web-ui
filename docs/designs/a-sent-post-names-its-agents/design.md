# A sent post shows each agent it tags by its name from its first frame

## Request
> oh, I can also briefly see the ID of the agent when I tag them & the message posts before their name pops in; that's annoying
> <cite>Jordan, 12-30</cite>

- **"the ID of the agent"**: an "@" and the first 8 letters of the agent's id, which the page draws for a tag it has no name for.
- **"the message posts before their name pops in"**: the post the page draws the moment he sends it, before the Board answers. The Board's answer brings the name.

## Related requests
none

## Problem
Jordan sends "@cmod-web-ui can you check this" in a direct message. The post stands there at once with the tag as "@" and 8 letters of the agent's id, and a moment later turns into "@cmod-web-ui can you check this". It happens at every post that tags an agent with no running session, and in the title of a new thread that tags one in its first line.

## Why
Jordan reads the post he sent as he wrote it, with nothing changing under his eyes.

## Goal
none

## Current state
The message box shows the tag as "@cmod-web-ui". The sent post shows it as "@" and 8 letters of the id until the Board answers, and as "@cmod-web-ui" after. A tag of an agent that runs a session shows that session's title both times, so it never flashes.

## Root cause
1. Until the Board answers, the page draws the sent post from its own text, where the tag is `@[person+<id>]`, and `postingOf` in `cli/src/app/lib/send.ts` gives that post no `references`. The Board's answer carries a `references` list with each agent's name as its `label`.
2. With no label, `Reference` in `cli/src/app/components/mention.tsx` and `nameWith` in `cli/src/app/lib/text.ts` name the agent by a session of it, and else by `nameOf` of `cli/src/shared/mentions.ts`, which gives the id's first 8 letters.
3. The page holds the Board's directory of names (`/api/board/names`, 3635 names, `cmod-web-ui` for `<id>` among them), and the message box names tags from it, but the sent post never reads it.

**Root cause:** the post the page draws before the Board answers carries no names, where CLAUDE.md says a sent post reads every name from the Board's one directory, since the outbox in `send.ts` was written.
**Also causes:** the title of a new thread that tags an agent in its first line, in its channel and in ⌘P, shows the id until the Board answers.
**Proof:** `nameOf('<id>', [])` gives its first 8 letters. `titleOf` of `Ask @[person+<id>] about it` gives `Ask ` and 8 letters of the id, and `Ask cmod-web-ui about it` with one labeled reference.
**Decided by:** the cmod-web-ui orchestrator

## Solution
The sent post carries a `references` list from its first frame, built from its text and the directory, the same list the Board's answer will carry. Every reader of a post already draws a labeled reference by its label, so none of them changes.

## Ways
| What he wants | CURRENT | A: the chip falls back to the directory | B: the sent post carries the Board's references |
| --- | --- | --- | --- |
| The tag shows the name from the first frame | no | yes | yes |
| Also for an agent that runs no session | no | yes | yes |
| Everywhere the post shows, its title included | no | no | yes |
| The same name the message box showed | no | yes | yes |

A leaves the title of a new thread on the id, because `titleOf` and `plainOf` have no directory.

## User's perspective
- **New:** a sent post shows each agent it tags by name at once.
- **Stays:** every chip and title once the Board answers, and a running agent's chip, which shows its session's title as today.
- **Gives up:** nothing.

## UX
Jordan types "@cmod" in a direct message, picks cmod-web-ui, writes "can you check this", and presses Return. The post stands in the conversation as "@cmod-web-ui can you check this" from its first frame, and stays so when the Board answers. He starts a thread "Ask @cmod-web-ui about the scroll" in a channel, and its row shows that title at once.

No control is added, moved, or taken away. UX.md: none.

## Architecture
```mermaid
flowchart TD
  S["Return in a message box"] --> P["postingOf: the post as it is drawn now"]
  D["the Board's directory, held by the page"] --> R["referencesOf(text, directory)"]
  R --> P
  P --> C["chips, titles, rows: draw each label"]
  A["the Board's answer, with its own references"] --> C
```
Before, `postingOf` gave the post no references, so each reader fell back to the id.

1. **One Precedent?** Yes. Slack's sent message draws each mention by name from the moment it leaves the box, from the same member directory the box completed it from.
2. **Do the Modules' Precedents hold?** Yes. The outbox stays T3 Code's.
3. **First principles?** The post a page draws early is a stand-in for the Board's answer, so it carries what that answer carries, from the same directory.
4. **Does today's Architecture support it?** Yes. Every reader takes a post's `references`, and the page holds the directory in its query cache.
5. **One simple call for each action?** Yes. `referencesOf(text, directory)` in `cli/src/shared/mentions.ts` returns, for each `@[person+<id>]` outside code that the directory names, `{ kind: 'agent', id, start, end, label }`. `postingOf` sets it as the post's `references`, reading the directory with `queryClient.getQueryData(queries.names().queryKey)`.

### Breadboard
| # | Place | Component | Code affordance | Control | Wires Out | Returns To |
| --- | --- | --- | --- | --- | --- | --- |
| N1 | a message box | `send.ts` | `postingOf` | call | N2, S1 | N3, N4 |
| N2 | | `shared/mentions.ts` | `referencesOf` | call | | N1 |
| N3 | a post | `mention.tsx` | `Reference` | render | | the chip |
| N4 | a row, a title | `text.ts` | `titleOf`, `plainOf` | call | | the row |

| # | Place | Store | Description |
| --- | --- | --- | --- |
| S1 | the page | the query `names` | the Board's directory, which the box reads too |

## cmod-web-ui, `cli`
### Capabilities

- A person opens one address on this computer, or on their tailnet from any device, phone included, and runs every Claude Code session of every machine from it.
- A person sees the sessions that need them pinned on top, and every other running session under its project, with a mark for working and for an unread reply. They move with the arrow keys, and mark a reply read or unread from its menu.
- A person can see what each session does now, such as working, done, or needing them, and counts of that for each project.
- A person can find the sessions they pinned, snoozed, settled, or deleted, each kind apart.
- A person can see the subagents of a session under it, and open one.
- A person can look at the sessions of one project, or of one worktree, alone.
- A person can sign in to the web app once in each browser.
- A person goes to any command, channel, thread, session, project, page, mod, or file with cmd+P or cmd+K, by its name.
- A person finds words inside any post or conversation with cmd+P or cmd+K, also with a typo in them, and opens the place that holds them.
- A person searches every post, and every file in the repositories of the computer the app runs on, from a pane on the right, narrows it, and opens each place from it.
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
- A person drops a file anywhere in the app, and it lands in the message box they write in, or starts a new one.
- A person can find the message they were writing on every device, until they send it.
- A person can format a message while they write it, with headings, bold, italic, underlined, struck through, code, lists, quotes, and links.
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
- A person can look through the pictures of a post one by one, in the post and over the screen, with the mouse, the arrow keys, or a finger.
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
- A person can put a whole message into anything they write, by a button on it or by its link.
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

### Precedent
T3 Code's web app (`references/t3code/apps/web`), with the deviations Precedent.md lists. This work adds no deviation.

### API
- `cmod-web-ui serve`: the program cmod runs as the mod's service, serving the app at 127.0.0.1:47380 and https://macbook.tailac0786.ts.net.
- `/sign-in/test+<name>`: signs a browser in as that test user of the Board, for an agent that tests the app.
- `cmod/Opener`: opens a thread, channel, or project reference, an artifact full screen over the `session` it names, or a file of a Board post by its `attachment` id, in the app, as the link Claude Code and Herdr follow.
- `cmod-web-ui/Files`: reads a file or a folder of its machine, from inside a git checkout, and that checkout's files, commits, and diffs, for the file preview of the app on another machine.
- `cmod-web-ui/Address`: gives the tailnet address of its machine, or null when another app holds that address, for the links of the app on another machine.

### Depends on
- cmod serve: `cmod/Board`, `cmod/Agents`, `cmod/Sessions`, `cmod/UI`, and `cmod/Store`, for the Board, each project's Skills and roles, every session and the question it waits on, mod views, and mod settings.
- anyhost: `anyhost/Machines`, `anyhost/KeyValue`, and its `anyhost shell` socket, for machines, the shared sidebar layout, drafts, and picks, and the Agents sidebar.
- oneclaude: `oneclaude/Pool`, for the Usage page.

## Related work
Decisions: none
Designs: none
Other projects: none

## Overlaps
none

## Verification
- A test of `referencesOf` in `cli/tests/`: `hi @[person+<id>]` with a directory that names it gives one reference with the label `cmod-web-ui` at the tag's offsets; a tag inside backticks gives none; an id the directory lacks gives none.
- Headless Chrome and WebKit as an iPhone and at 1280 px, signed in as a test user, with the post's request held unanswered by `network route`: send a direct message that tags an agent with no session. Expected: the post's chip reads the agent's name in the first frame drawn after Return, and no frame holds `ag_`.
- The same with a new thread in a channel whose first line tags that agent: the channel's row shows the name.

## Done when
- A post that tags an agent shows the agent's name from the first frame it is drawn, on the Mac and on the phone, and never its id, which Jordan sees in the release.

## Revisions
- Revision 1.
