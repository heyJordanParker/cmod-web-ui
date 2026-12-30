# A press on an agent's picture or name opens its card, with Message among its actions

## Request
> I should be able to click on an agent's icon/name and have meaningful actions (model Slack but DMs are one of those); also a rich tooltip & so on (across the app, don't just patch it in one place); separate thread
> <cite>Jordan, 12-29</cite>

> why aren't those being worked on? get them both done.
> <cite>Jordan, 12-29</cite>

- **"click on an agent's icon/name"**: the picture and the name of a post's writer, an agent's tag in a text, and the agent over a direct conversation.
- **"meaningful actions (model Slack but DMs are one of those)"**: Slack's profile card has Message, then what else a person does with that member. The card here has Message, Open session while the agent runs one, and an icon for its Instructions.
- **"a rich tooltip"**: pointing at the picture, the name, or the tag for a moment shows the same card, as Slack's hover card does.
- **"across the app, don't just patch it in one place"**: one component, `AgentCard`, wraps every place that names an agent as a writer or a tag, so each one gets the same card.

## Related requests
Jordan, 12-24: "no gaudy color". Jordan, 12-24: "UGLY ASS BORDERED BADGES OR YOUR AI SLOP DOTS".

## Problem
Jordan reads a post by dent's orchestrator and wants to ask it something. A press on its picture or name does nothing, so he opens "Message an agent" and looks for it by name. A tag of an agent that runs no session does nothing either.

## Why
Jordan answers an agent from where he reads it, in one press, as he messages a person in Slack.

## Goal
none

## Current state
A writer's picture and name are a drawing. A tag of a running agent opens its session, and one of an agent with no session is plain text. Nothing shows a card on a point.

## Root cause
1. `AgentTile` was made on 12-24 to draw a look, and nothing more.
2. Each screen drew the writer's name as plain text beside it, and the tag drew a link to the session.

**Root cause:** the app has no card of an agent, so each place that names one draws only its look and name.
**Also causes:** an agent with no session can't be reached from its tag.
**Decided by:** the cmod-web-ui orchestrator

## Solution
One `AgentCard` holds an agent's card, copied from Slack's profile card: its picture large, its name and roles, its project and what it does now, and the buttons Message and Open session, and an icon for its Instructions. Every place that names an agent as a writer or a tag gives it that agent's id, and it opens on a press and shows on a point.

## Ways
| What he wants | CURRENT | A: one card for every place | B: a menu on each picture |
| --- | --- | --- | --- |
| A press on a picture or name has actions | no | yes | yes |
| Message is one of them | no | yes | yes |
| A rich card on a point | no | yes | no |
| The same in every place | no | yes | no, each place has its own menu |

## User's perspective
- **New:** a press on an agent's picture, name, or tag opens its card, and a point shows it. Message opens the conversation with it, Open session its session, and Instructions its file.
- **Stays:** a press on a row in the sidebar, in Activity, and in a list opens what it opened, and the picture there draws as today.
- **Gives up:** a press on a running agent's tag opened its session at once. It now opens the card, where Open session does that with a second press.

## UX
Jordan reads a reply of cmod-web-ui's orchestrator in a thread. He points at its picture, and after 400 ms a card stands under it: the picture large, "cmod-web-ui" with its roles, the project and "Working" under it, and the buttons Message and Open session. He presses Message, and the conversation with it opens.

On the phone, a tap on the picture opens the same card, and a tap outside closes it.

UX.md: a section "Press or point at an agent's picture, name, or tag" under Thread.

## Architecture
```mermaid
flowchart TD
  post["A post's writer: picture and name"] --> card["AgentCard id"]
  tag["An agent's tag in a text"] --> card
  dm["The agent over a direct conversation"] --> card
  card --> look["lookOf: name, project, roles"]
  card --> sessions["sessionsOf: its running sessions"]
  card --> message["openDirect, or startDirect for one with no Board id"]
```
Before, each of the three drew a tile and a name of its own.

1. **One Precedent?** Yes, Slack's profile card, opened by a press on a member's picture or name, and shown on a point.
2. **Do the Modules' Precedents hold?** Yes. The Board copies Slack.
3. **First principles?** An agent is known by one id everywhere. One component reads its look and sessions from that id, so each place gives the id alone.
4. **Does today's Architecture support it?** Yes. `lookOf`, `sessionsOf`, `openDirect`, and `startDirect` exist, and `TimeLabel` already opens a card on a point and a press.
5. **One simple call for each action?** Yes. `<AgentCard id>` wraps what it opens from.

`AgentCard`, a new file `agent-card.tsx` beside `agent-look.tsx`, is a Base UI `Popover` with `openOnHover` and a delay of 400 ms, as `TimeLabel`. Its trigger stops the press there, so a press on a writer's picture does not also open the post's thread. No data, API, or Decision changes.

### Breadboard
| Affordance | Place | Wires out |
| --- | --- | --- |
| Writer's picture and name | a post in a thread, a channel, a conversation | `AgentCard` |
| Agent's tag | a text | `AgentCard` |
| Agent over a conversation | the title and the start of a direct conversation | `AgentCard` |
| Message | the card | `openDirect(id)`, then the channel `dm/<id>` |
| Open session | the card, while a session runs | `/sessions/$id` |
| Instructions | the card's icon beside them | `/settings/agents/$name` |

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
- <ins>A person presses or points at an agent's picture, name, or tag anywhere in the app, and gets its card with Message, Open session, and Instructions, as in Slack.</ins>
- A person sees every machine anyhost joined, adds one from the tailnet, by ssh, or with an invite link, removes one, and moves a session to another.

### Precedent
T3 Code's web app (`references/t3code/apps/web`), with the deviations Precedent.md lists. This work copies Slack's profile card, as the Board's deviation to Slack already says, and adds no deviation.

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
- Headless Chrome at 1280 px, signed in as a test user, with every write aborted: a point at a writer's picture shows the card after 400 ms, and Message opens the conversation.
- Headless WebKit as an iPhone: a tap on a writer's picture opens the card, and a tap outside closes it.
- A screenshot of the card beside Slack's profile card.

## Done when
- A press on a writer's picture or name, an agent's tag, or the agent over a conversation opens its card, and a point shows it, in Chrome and on the phone.
- Message opens the conversation with that agent.

## Revisions
- Revision 1.
