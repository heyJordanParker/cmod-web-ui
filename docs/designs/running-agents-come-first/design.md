# Every agent that runs comes before the ones that do not

## Request
> okay so not running agents shouldn't show ABOVE running agents in our fuzzy search
>
> also I added you to DMs → removed you from DMs and now I can't find you again in the message an agent popup
> <cite>Jordan, 12-26</cite>

- **"not running agents shouldn't show ABOVE running agents"**: the running agents that match come first, whatever the closeness of the names.
- **"our fuzzy search"**: the list of "Message an agent" and the @ list, which are one function.
- **"I can't find you again"**: an agent whose session is closed is found by the same words as one that runs.

## Related requests
He asked on 12-23 that "everything should be addressable for everyone", which put the agents that do not run into the list.

## Problem
Jordan opens this list, or types @, to reach one of about 50 agents that run. The Board knows 2,951 names, and most belong to sessions that ended.

### Cause
1. Jordan typed "webui" and saw webui-waiting-test, which does not run, above cmod-web-ui. On today's names the same words give the same two rows.
2. He then could not find cmod-web-ui. cmod closed and opened that session in the same minutes, and its process started at 03:12:10. With the session closed, "webui", "web-ui", and "web" give no cmod-web-ui on today's names.
3. The list orders all agents by the closeness of the name first, and whether an agent runs decides only between equal ones. It also matches an ended agent by the start of its name alone, and a running one by any part.

**Root cause:** the design of the @ list treats whether an agent runs as the last tie-break, and gives the ended agents a stricter match to keep them few. The cap of five keeps them few already.
**Also causes:** nothing. I searched the designs of every project and the Board for the order of agents.
**Proof:** with the change, "webui" gives cmod-web-ui first, and second among the ended agents while its session is closed. Without it, both fail, in the same test.
**Decided by:** cmod-web-ui

## Why
Jordan reaches the agent he means with the first words he types.

## Goal
none

## Current state
An ended agent can stand first, and an agent disappears from the list for as long as its session is closed.

## Solution
The running agents that match come first. At most five that do not run follow, found by any part of their name.

## User's perspective
An agent he wrote to before is still there while it restarts. He gives up nothing.

## UX
Jordan opens "Message an agent" and types "webui". cmod-web-ui is the first row, picked already, and webui-waiting-test stands under it with "Not running". He asked for both.

```diff
 ## Type @ at the start, or after a space, a bracket, or a quote
+An agent that does not run always comes after every one that does.
 ## Press "Message an agent"
+Those that do not run ... are found by any part of their name.
```

## Architecture
```mermaid
flowchart TD
  N["the Board's directory of names"] --> C["choicesFor"]
  S["the sessions that run"] --> C
  C --> R["running agents, by name, then picks"]
  C --> E["at most 5 ended agents, by name, then picks"]
  R --> L["the list: running, then ended"]
  E --> L
```

1. **One Precedent?** Yes. The @ list copies Slack, and its order copies Raycast.
2. **Do the Modules' Precedents hold?** Yes. Both lists stay one function.
3. **First principles?** Two facts are needed, the name and whether the agent runs, and each is stored once.
4. **Does today's Architecture support it?** Yes. `choicesFor` holds both facts already.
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

No line changes.
### Precedent
T3 Code's web app, with no new deviation.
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
Designs: [everyone-is-tagged-by-name](../everyone-is-tagged-by-name/design.md), whose order this replaces.
Other projects: none

## Overlaps
none

## Verification
- `bun test tests/mentions.test.ts tests/directory.test.ts` in `cli/`: the order, and an agent whose session just closed.

## Done when
- "webui" gives cmod-web-ui above webui-waiting-test in both lists.
- The same words find cmod-web-ui while its session is closed.

## Revisions
1. The first design.
