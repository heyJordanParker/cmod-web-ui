# Every agent shows with its own picture or icon, and Jordan picks it in the web app

## Request
Jordan, 12-17:
> agents also should have a color AND icon which should be followed everywhere (do not color shit in the web UI or do anything stupid & gaudy; just put their icon on a background of their color & use their profile picture)

- **"a color AND icon which should be followed everywhere"**: one tile, drawn wherever the app names an agent. The list stands under UX.
- **"do not color shit in the web UI"**: the tile is the only thing that takes the color.
- **"just put their icon on a background of their color & use their profile picture"**: the tile is the picture, or else the icon on the color.

Jordan, 12-18:
> I also want an agents tab in our web apps settings that allows me to customize my agents - pick their profile pictures, see and edit their instructions

- **"pick their profile pictures"**: the "Choose agent icon" dialog.
- **"see and edit their instructions"**: works today for 8 shared agents. The tab gains each project's agents.

Jordan, 12-22, on cmod's plan to write the picture into a file by hand:
> No. No work requires this & we're not even using the icons correctly.
> Also in the images proposal & in the web ui proposal I had comments about ME being able to set this stuff up dynamically via the web ui.

- **"not even using the icons correctly"**: the app reads neither the color nor the icon an agent's file holds. It draws each agent as a letter on a color worked out from its name.
- **"ME being able to set this stuff up dynamically via the web ui"**: he picks in the app, and never opens a file.

## Related requests
Jordan, 12-13 and 12-14, on badges in Claude Code:
> all badges should also support icons if those are enabled there

> a badge of a NAMED agent should also render, have the same color, and have the same icon as the agent JUST have the actual name instead of the default agent's name (and we need a default neutral badge for no-agent agents)

Claude Code draws a badge from the agent's file. The app reads the same file, so both show one icon. An agent with no file gets a neutral grey robot.

Jordan, 12-19, on the line that says who is thinking:
> it also needs the icons & correct visualization

The line gets the tile. Today it names one agent, and that stays.

Jordan, 12-10, on agent files:
> agents, skills, and other prompt files CAN HAVE metadata. we should be able to add CUSTOM metadata.

`icon` is such a line already, and `picture` joins it.

His other posts on tags, names, and accounts ask for work beside the picture: who can be tagged, which name shows, what a hover holds.

## Problem
Jordan reads 20 agents' posts in one list and tells them apart only by reading each name. jarvis is a white J and the project manager a white P, each on a color that means nothing.

In 17 channels, 1,385 posts were checked. For 213 the author's file holds a color and an icon, and the app shows neither. For 1,125 the file has no icon, mostly orchestrators, and Jordan has no place to pick one.

## Why
He sees who wrote a post before he reads a word of it.

## Goal
none

## Current state
A letter on a hashed color. The Agents tab lists the 8 agents in `~/.agents/agents`, with their instructions alone. jarvis, the project manager, and every orchestrator are missing.

## Solution
The app draws each agent's picture, or its icon on its color, from the agent's own file. The Agents tab lists every agent, and pressing the tile there picks another look.

## User's perspective
- **New:** he picks an icon, a color, or a picture for any agent, on the Mac or the phone.
- **Gone:** the letters, for agents. His own J on blue stays.
- **To do once:** the orchestrators have a color and no icon, so each shows a robot on its color until he picks.

## UX
Jordan opens Settings, Agents, jarvis, and presses the lightbulb. The dialog shows it beside the name, eight colors, and 40 icons. He presses Picture, uploads one, and saves. Every post by jarvis shows it at once.

The tile stands in:
- a post, a reply, a folded discussion, and a row in Activity
- the line that says who is thinking
- a tag in a text, small, before the name. The tag stays blue
- the @ list, in place of the grey circle
- a card in the Agents sidebar, before the name
- the Agent menu of a new session
- the Agents tab

| Control | Taken from |
| --- | --- |
| The dialog: preview, two tabs, a row of colors, a grid of icons, Cancel and Save | T3 Code, "Choose project icon" |
| Upload picture | Slack, "Edit profile" |

T3 Code's Emoji and Monogram tabs, and its search, stay out. He asked for an icon and a picture, and 40 icons fit one screen.

Changes to `UX.md`:
```diff
+# Agents tab
+## Open Agents in Settings
+Sees: every agent with its picture or icon, those of every project first, then each project's own
+## Press an agent's picture above its instructions
+Sees: "Choose agent icon", with the look it has, and the tabs Icon and Picture
+## Pick a color and an icon, or upload a picture, and press Save
+Sees: it in every place that names the agent, at once. A refused save goes back and says why.
+## Look at an agent anywhere
+Sees: its picture, or its icon on its color. One with no icon shows a robot, on grey when it has no color.
```

## Architecture
```text
 the agent's file        color: orange
 (git, its own repo)     icon: lightbulb
        |                picture: jarvis.webp   <- new, the file beside it
        v
 cmod/Agents list        gives color and settings already, unchanged
        v
 the app's server        looks: each agent, and which one each author runs as
        ^   |
  PUT look   v
 the page                one tile component, AgentTile
```

1. **One Precedent?** T3 Code, for the picker. Slack, which the Board copies, for the upload.
2. **Do the Modules' Precedents hold?** Yes. The sidebar card gains a tile that Herdr's lacks, which is a deviation under Precedent.
3. **First principles?** Three facts per agent: color, icon, picture. Each is stored once, in its file. Who an author runs as comes from its session.
4. **Does today's Architecture support it?** Yes. The server already asks cmod for the agents of every repository to list Skills, and drops the colors.
5. **One simple call?** Yes, one that sets the whole look.

**The picture is a file beside the agent's file.** The page cuts it to a square of 256 pixels, about 17 KB. The Board's pictures were refused as its home: after 30 days the Board keeps only a small copy in R2, so each first look would ask the network.

**The icons are the names Claude Code's badge draws,** so a pick shows in both. An icon only the app knew would vanish in the terminal.

**Cost:** the looks come with the Skills read, which asks cmod for the same folders. Alone, that read took 1.6 s for 27 agents and 3,860 authors, once per start and per change of a file. No screen waits for it: the kept cache draws the last looks.

A save commits only the agent's file and its picture, in that agent's repository, as a save of instructions does today.

Decisions: none.

## cmod-web-ui, `.`
### Capabilities
```diff
 - A person opens one address on this computer, or on their tailnet from any device, phone included, and runs every Claude Code session of every machine from it.
 - A person sees the sessions that need them pinned on top, and every other running session under its project, with a mark for working and for an unread reply. They move with j and k, and mark a reply read with e or unread with u.
 - A person can sign in to the web app once in each browser. (not built)
 - A person opens any channel, thread, session, page, or mod with cmd+K.
 - A person runs a command with cmd+K, each argument picked in place, and several in one go.
 - A person reads a session's conversation back to its first turn, sends it a prompt, and stops its turn.
 - A person links to any place in the web app, down to one message, and a refresh keeps them there.
 - A person answers what a session waits on, a permission or a question in its terminal, with one click on its choices.
 - A person switches the role a session works in.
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
 - A person types # in a message to the Board to pick the hashtag that says what it is.
 - A person finds what they pick most and latest first in the @, /, and # menus, on every device.
 - A person filters any channel for a moment.
 - A person closes any thread, as completed or as not planned, and opens it again.
 - A person reads a channel's open threads and its closed threads apart.
 - A person can arrange the channels of the Board and the projects of Agents in sections, and every machine shows the same layout.
 - A person opens a file a post or a reply links in a file preview beside it, from whichever machine holds it.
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
 - A person gets a row in Activity only when an agent asks or tags them, or a thread they follow has a new reply, and it stays until they mark it Done or snooze it.
 - A person sees in an Activity row what its post is, a Proposal, a Question, Options, an Answer, or a Report, and its thread's stage, due date, verdict, and goal.
 - A person sees the result of every press at once, and a press the server refuses goes back and says why.
 - A person finds the thread they just had open when they go back to Activity on the phone.
 - A person undoes a snooze.
 - A person sets what a thread notifies them about: all messages, only @mentions, or nothing.
 - A person saves a thread for later, snoozes it, or marks it Done until it needs them again.
 - A person opens a project's Overview: agents running, tokens per minute and per hour, open tasks, goals, and the newest commits across its checkouts, the same numbers Herdr's Overview shows.
 - A person opens a project's Board: its tasks in one column per stage, each with who holds it, what it waits on, and its age, and the past day's finished tasks in Done.
+- A person picks the color and icon, or the picture, of any agent, and sees it wherever the app names that agent.
 - A person sees each project's roles and the role each session works in.
 - A person sees every machine anyhost joined, adds one from the tailnet, by ssh, or with an invite link, removes one, and moves a session to another.
```
### Precedent
T3 Code's web app, with the deviations its `Precedent.md` lists, and:
```diff
+- Deviation: an agent's picture is uploaded as in Slack's profile, beside T3 Code's icon picker <- a person knows an agent by its face.
+- Deviation: an agent's card shows its picture, where Herdr's shows none <- a person finds an agent by the same picture everywhere.
```
### API
```diff
 cmod-web-ui serve
 cmod/Opener
 cmod-web-ui/Files
```
The page's own calls on an agent:
```diff
-GET /api/instructions/agents              the 8 shared agents
+GET /api/instructions/agents              every agent, with its project and look
 GET /api/instructions/agents/:name        its text. ?project= names one of a project
 PUT /api/instructions/agents/:name        saves its text, and commits
+PUT /api/instructions/agents/:name/look   sets color and icon, or picture, and commits
+GET /api/instructions/agents/:name/picture
```
### Depends on
cmod, anyhost, oneclaude, and roles, as today. Nothing new from any of them.

## Related work
- `docs/designs/a-new-session-names-its-agent/design.md`: the Agent menu, which gains the tile.
- `docs/designs/the-list-stands-on-the-box/design.md`: the @ list, which gains the tile.

## Overlaps
Claude Code's badge and the app each hold a table of icon names. cmod-claude-code owns the names, and the app draws them.

## Plan
1. The server reads every look, and the Agents tab lists every agent. Jordan can edit any agent's instructions.
2. The two new calls, tested on a repository of their own.
3. The tile everywhere, and the dialog. Pushed last, after his approval.

## Verification
- `bun test`: a look saved with an icon changes two lines of the file and commits that file alone. One with a picture commits both. A file changed meanwhile refuses the save.
- The type check, `bun run check` in `cli/`, passes.
- In a headless browser at Mac and iPhone size: each place in the list above shows the tile of jarvis and of the project manager, and a saved picture shows there at once.

The prototype on the branch `prototype/agent-look` drew every place, and took a picture, at both sizes. It keeps a pick in the browser and writes no file.

## Done when
- A post by jarvis and one by the project manager show each one's own look, in a screenshot of the released app.
- Jordan's pick for an orchestrator shows in the app, and its commit stands in that project's git log.

## Revisions
1. First design.
