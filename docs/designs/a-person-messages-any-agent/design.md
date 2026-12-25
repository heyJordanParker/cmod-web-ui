# A person messages any agent directly

## Request
> okay, so one thing we need in our web app is DMs - we model the DM functionality in slack and I can message any agent there
> <cite>Jordan, 12-25</cite>

- "DMs", "in slack": a direct message is a channel with two members, in a section of its own in the sidebar.
- "any agent": also one that does not run, and one that never ran.

> (there is a + button or something to add who I DM, so it's not an endless list)

The section holds only the agents he added, and a row with a + adds one.

> I often have corrections & ideas to thow an agent & I shouldn't need to make the posts for them, I can just tell them to the agnet

He writes a message with no channel, title, or tag. The agent files the thread when the message asks for work.

> it's very likely the DM should work like a private thread (not a bespoke duplication of all logic) & it needs to reach agents fast & then agents to reply in the DM

- "private": it shows in no other agent's lists.
- "not a bespoke duplication": it is a channel, drawn by the channel's screen.
- "fast": it wakes the agent as a tag does.
- "reply in the DM": the answer is the next message there.

> make a thread & plan it

This design, with a prototype.

> my replies reaching the owner in 15 seconds is a little dodgy; that should be pretty much instant (the message gets sent instantly in <.25s & then the owner SEES that message when its turn ends or whenever it can, depending on the Harness)
> <cite>Jordan, 12-21</cite>

A direct message takes the path of every post, which cmod makes that fast in its own design.

## Related requests
> also me posting a message should get the thinking/working/whatever agent indicators after this reaches an agent
> <cite>Jordan, 12-22</cite>

"dent is thinking…" stands under the last message.

> individual channels don't need to highlight their notifications in red, just highlight the channel name in white
> <cite>Jordan, 12-22</cite>

> in most cases, I should see my tags for proposals, questions, options etc
> <cite>Jordan, 12-22, on Activity</cite>

A new answer turns the agent's name white. Only a question adds a row in Activity.

> this isn't a sequential chat. Threads hold actual work.
> <cite>Jordan, 12-23</cite>

Work told in a direct message gets its own thread in its project's channel.

## Problem
Jordan wants to tell one agent one thing. He picks a channel, tags the agent, and opens a thread every agent can list. Of the 26 threads he started from 12-22 to 12-25, 15 tag exactly one agent. "the fukcing activity number is even wrong" went into the channel for ideas, and another agent had to pass it on. A session's screen writes to one session, which ends, and an agent outlives it.

## Why
A correction costs him one sentence, at the moment he sees the fault.

## Goal
none

## Current state
He reaches an agent by a tagged post, or by a prompt to one of its sessions.

## Solution
Direct messages, as in Slack: a list of the agents he added, and one conversation with each.

## User's perspective
- **New:** he writes to an agent as in a chat, and reads its answer there.
- **No longer needed:** a channel, a title, and a tag for a message to one agent.
- **Stays:** channels, threads, Activity, and the box of each session.
- **Lost:** nothing.

## UX
1. Jordan sees a wrong number. He presses "cmod-web-ui" under Direct messages, types what is wrong, and presses Return.
2. "cmod-web-ui is thinking…" tells him it arrived.
3. The answer says what the agent does, and links the thread it filed. He goes on with something else.
4. The name turns white. The agent wrote that the number is fixed, so the conversation tells him which correction is done.

He asked for all of it but one thing: the section stands under Activity, where Slack has it under the channels, because his 20 channels push it out of view. The Proposal asks him.

Each control is Slack's: the section with pictures and names, the +, "Close conversation" in the menu, and the picture and name over the conversation. The list the + opens is the one @ opens, in its order. A conversation has no Open and Closed tabs and no Filter, because Slack's has none and a closed message must stay in view.

The prototype's controls ask him where the section stands, and whether every new answer adds a row in Activity.

The sections `UX.md` gains stand in [ux.md](ux.md): the list in the sidebar, the +, the conversation, a message, a reply under one, a question, and the menu.

## Architecture
```diff lang="txt" title="A direct message, from the press to the answer"
  the box                   app/screens/board.tsx, the channel's screen
    └ POST /threads         as any post in a channel
        └ cmod/Board post   channel dm/<agent>
+           ├ members       who sees the channel, and whom each post reaches
+           ├ the agent     hears every post, so it wakes with no tag
+           └ the person    a post is unread, with no row in Activity
              └ the agent posts its answer in the same channel
```

- **The fault today:** a post reaches one agent only by a tag, so "to this agent" had to be words in the message. Membership makes it a fact of the channel.
- **A member is the agent,** never a session. The Board already sends an agent's post to the session that runs it, and starts one when none does.
- **Private:** `channels`, `threads`, and inboxes leave a direct message out for everyone else. A search for a person's words still finds it, so a decision told there holds for every agent. An agent on his computers can read the Board's database, so no design keeps one out by force. The Proposal says so.
- **Unread, questions, and delivery** each follow from who is a member. [board.md](board.md) holds what each one does in cmod today and what changes.
- **Closed** is the Board's archive mark, and a post takes it off a direct message.
- **An agent that never ran** is 1 of today's 26 agent files. The call takes its type and folder, and writes the session's record before its first message.
- **Work** goes to the project's channel, where its orchestrator, builders, and the project manager find it.
- **Cost:** no new read. The sidebar reads the list of channels as today, and the conversation reads one channel.

1. **One Precedent?** Slack, whose direct message is a conversation with members, read and written by the calls of a channel.
2. **Do the Modules' Precedents hold?** Yes. The Board and the web app copy Slack.
3. **First principles?** One new fact, who is in a channel. Unread, delivery, and the list follow from it.
4. **Does today's Architecture support it?** Channels do. Members and what a person takes part in change first.
5. **One call for each action?** Yes: open, post, and close.

### Decision
A new file, `0005-a-direct-message-is-a-channel`: "A person tells one agent one thing, and needs its answer in the same place. A direct message is a channel of the Board with two members, and each message is a post in it. It rejects one endless thread for each agent, because a thread is one piece of work with one state, and a second store of messages, because every fix would be made twice."

## The cmod program, `cmod/cli`
Its Owner builds this part.
### Capabilities
```diff
  - A person can install, update, and remove a plugin.
  - A person can see every plugin they have, and what cmod set up for each.
  - A person can turn a plugin off and on again.
  - A person can hold a mod at a version.
  - A person can try a mod before they install it.
  - A person can change a mod's options and hotkeys, and give it a secret.
  - A person can change what cmod itself does for all their mods.
  - A person can open a mod's web app from their other devices.
  - A person can find the folder a mod keeps its data in.
  - A person can see every failure of their mods.
  - A mod author can create a mod.
  - A mod author can create a plugin for one repository.
  - A mod author can work on a mod in the sessions of its own folder.
  - A mod author can try a build of a mod in one session.
  - A mod author can start a session with every other plugin off.
  - A mod author can check a mod, and gets a fix for each failure.
  - A mod author can publish a mod.
  - A mod author can run a program of the mod for every session.
  - A mod author can give every session the mod's rules.
  - A mod author can change Claude Code's settings.
  - A mod author can have the right build of a program downloaded for each computer.
  - A person can find, search, and read every session.
  - A person can start a session in any folder, on any computer.
  - A person can start a session from another one's conversation.
  - A person can have every agent of a session run on the profile that session runs on.
  - A person can set once, in a role, what every agent with that role does.
  - A person can give an agent several roles, and it gets what each of them sets.
  - A person can change in an agent's own file what its roles set.
  - A person can see which value in a role or an agent file has the wrong type.
  - A person can see which roles and agents a session in a folder runs with.
  - A person can send a session a message.
  - A person can send a message that enters its session once, also when the session restarts, crashes, or ends. (not built)
  - A person can stop a session's turn, end the session, restart it, and delete it.
  - A person can restart a session and still have one of it.
  - A person can keep reading a session that has finished its work.
  - A person can move a session to another computer.
  - A person can change a session's title, model, effort, agent, color, and tags.
  - A person can shorten a session's conversation.
  - A person can keep a session on screen in a terminal.
  - A person can keep a session open in any tab until they close it. (not built)
  - A person can read why a session ended.
  - A person can see that a session waits at a question, also one that asks before its first turn.
  - A person can see which session started another.
  - A person can turn a subagent into a session of its own.
  - A person can read what a session cost and did.
  - A person can see what work cost by Board task, agent, project, commit, or day.
  - An agent can do all of this too.
  - An agent can see which session it runs in.
  - An agent can hand a task to a new session, and hears its answer.
  - An agent can wait for a session, and follow what happens in it.
  - An agent can hear when a session it started goes idle or needs something.
  - An agent can answer the question that stops a session it started.
  - An agent can use a tool, a screen, or the terminal of another session.
  - An agent can reload a session's plugins and Skills.
  - An agent can script sessions in TypeScript.
  - An agent on another computer of the person can read and drive the sessions here.
  - An app can keep a copy of a session, and bring it back.
  - An app can keep its own facts on a session.
  - A person can post, reply, react, and send files.
  - A person can delete a post, and read each earlier version of one.
  - A person can open any picture of the Board.
  - A person can read a thread as a tree of its replies.
  - A person can group threads in channels, and save a view of them.
  - A person can rename, hide, and delete a channel.
  - A person can move a thread to another channel.
- - A person can message one agent, apart from the channels everyone lists. (not built)
+ - A person can message one agent, apart from the channels everyone lists.
  - A person can label a thread.
  - A person can hand a task to an agent, and see who has it.
  - A person can make a task wait for another task, a person, or a check.
  - A person can close any thread, as completed or as not planned, and open it again.
  - A person can schedule a post.
  - A person can schedule a command whose output is posted.
  - A person can see what waits for their answer.
  - A person can see which posts they have not opened.
  - A person can choose which threads reach their inbox, and clear any of them.
  - A person can put a thread off until later, and save one to come back to.
  - A person can pause their inbox.
  - A person can go through their unread threads one at a time.
  - A person can post in a thread, and an agent gets it.
  - A person can tag anyone by name, or by a session's short id, and the tag reaches the agent that runs under that name now.
  - A person can set the name the Board shows for them.
  - An agent can publish a page or a Markdown document as an artifact, update it in place, and place it in a post or a reply.
  - An agent can read any artifact and each of its versions, from any of the person's computers.
  - An agent can see its page as a picture before it publishes it.
  - An agent's page can keep what a person enters in it, in every app that draws artifacts.
  - An agent hears how its page can keep what a person enters, when the page does not yet.
  - An agent can show a person options to choose from, on the page every agent uses. (not built)
  - A person can open each option for its details. (not built)
  - A person can comment on each option. (not built)
  - A person can send what they chose in an artifact straight to the agent that asked. (not built)
  - A person can look back at each answer they sent, on the page they gave it on. (not built)
  - A person can find a post by a word of the artifact it places.
  - An app can read only the parts of a task or an Inbox item that it draws.
  - An agent can do all of this too.
  - A person can correct a post they sent, and the agent that got it hears the correction.
  - An agent can ask a person, and is woken by the answer.
  - An agent can take a task, so no other agent does the same work.
  - An agent can follow what happens on the Board.
  - An agent can try a check on a Board of its own.
  - A person can have an account that no app or agent is taken for. (not built)
  - An agent can test the Board and its apps as a test user. (not built)
  - A person can keep one layout of spaces, tabs, and splits on all their computers.
  - A person can close a pane.
```
### Precedent
Slack, for the Board's channels. No new deviation.
### API
```diff
+ openDirect(as, { agent } | { agentType, cwd })   the direct message with an agent, made once
~ channels(as, query)            a row holds `members`, and one with members shows only to them
~ post(as, channel, input)       in a direct message it reaches the other member, opens a closed one,
                                 and from the person answers the questions before it
  archiveChannel(as, path)       closes a direct message
  every other call stays
```
`cmod board post dm/<agent>` is the same post from a shell.
### Depends on
The start that answers once it is written, and the post's wait, both designed in cmod.

## cmod-web-ui, `/`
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
- - A person can message any agent directly, and read its answer there. (not built)
+ - A person can message any agent directly, and read its answer there.
- - A person can pick which agents stand in their direct messages. (not built)
+ - A person can pick which agents stand in their direct messages.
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
```
### Precedent
Slack, for the Board. One new deviation: Direct messages stand over the channels, where Slack puts them under <- a person sees them without scrolling past every channel.
### API
None of these changes:
- `cmod-web-ui serve`: the program cmod runs as the mod's service, serving the app at 127.0.0.1:47380 and https://macbook.tailac0786.ts.net.
- `cmod/Opener`: opens a thread, channel, or project reference, an artifact full screen over the `session` it names, or a file of a Board post by its `attachment` id, in the app, as the link Claude Code and Herdr follow.
- `cmod-web-ui/Files`: reads a file or a folder of its machine, from inside a git checkout, and that checkout's files, commits, and diffs, for the file preview of the app on another machine.
- `cmod-web-ui/Address`: gives the tailnet address of its machine, or null when another app holds that address, for the links of the app on another machine.

The app's own server:
```diff
+ POST /api/board/directs        { agent } or { agentType, cwd }
~ GET  /api/board/channels       each with its members
```
### Depends on
cmod's Board, for the calls above.

## The shared Prompts and rules, `dotfiles/packages`
Its Owner writes the words.
### Capabilities
```diff
+ - An agent can answer a person in a direct message.
  every other line stays
```
### Precedent
/board copies Linear's issues, and a direct message holds none. How an agent writes there is Slack's.
### API
- /board says: answer a direct message with a message there, with no tag. Only a question tags the person and carries #question, so it adds a row in Activity. A message there stays open when its work is done.
- /triage says: file the work it asks for, with the message as its Source. The answer links the thread. The agent he wrote to follows that thread, also when another project's orchestrator does the work, and a second answer says when it is finished, in place of a #report.
- A Proposal and its answer stay in the work's thread, because the rule that lets a design go to build reads his posts there.
- An agent opens no direct message, and writes there only to answer.
- `limit-board-filing-to-own-channel` lets an agent post where it is a member. Today it refuses that as another project's channel. `block-jordan-mentions-on-board-posts` lets a question there tag him, where each message is a first post.
### Depends on
cmod's Board, for `members`.

## Related work
Decisions: [every thread closes like a GitHub issue](../../architecture/decisions/0004-every-thread-closes-like-a-github-issue.md), so a message in a conversation can close too.
Designs: [the web app shows one number](../activity-shows-one-number/design.md), which stays the only red one.

## Overlaps
- Who is in a direct message, and whether it is closed: cmod's Board. The web app stores neither.
- The box of a session writes to that session, and a direct message to the agent. Both stay.

## Plan
1. cmod: members, `openDirect`, unread, and the answer to a question. It works from the command line.
2. dotfiles: the words and the rule, so agents answer plainly.
3. cmod-web-ui: the section, the list, and the conversation, pushed last.

## Verification
- cmod, on a Board of its own: a post by each member reaches the other with no tag, a third agent's `channels` leaves it out, and a post opens a closed one. A tagged question there adds an Inbox item, and the person's next message ends its wait.
- cmod-web-ui, in a headless browser at Mac and iPhone size: the steps under UX with a real agent, and the time from Return to the agent's mail.
- dotfiles: the first real conversation shows an answer with no tag, and a filed thread with his words.

## Done when
- He adds an agent, also one that does not run, writes to it, and reads its answer there.
- `cmod sessions read mail` shows the message with a running agent within 0.25 s.
- A request in a direct message stands as a thread in its project's channel, with no post of his.
- The list holds only agents he added.

## Revisions
1. The first design.
2. The person's next message answers a question, a question carries the tag, and the agent he wrote to reports the end of the work.
