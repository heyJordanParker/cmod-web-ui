# Every agent shows with its own picture or icon, and Jordan picks it in the web app

## Request
Jordan, 12-17:
> agents also should have a color AND icon which should be followed everywhere (do not color shit in the web UI or do anything stupid & gaudy; just put their icon on a background of their color & use their profile picture)

- **"followed everywhere"**: one tile, the picture or else the icon on the color, wherever the app names an agent.

Jordan, 12-18:
> I also want an agents tab in our web apps settings that allows me to customize my agents - pick their profile pictures, see and edit their instructions

- **"see and edit their instructions"**: today for 8 shared agents, and with this for each project's too.

Jordan, 12-22, on cmod's plan to write the picture into a file by hand:
> No. No work requires this & we're not even using the icons correctly.
> Also in the images proposal & in the web ui proposal I had comments about ME being able to set this stuff up dynamically via the web ui.

- **"not even using the icons correctly"**: the app reads neither the color nor the icon an agent's file holds.
- **"dynamically via the web ui"**: he picks in the app, and never opens a file.

## Related requests
**On badges and messages in Claude Code, 11-30 to 12-14:**
> does the tag color match the actual agent color? or the default if the agent doesn't have one?  make sure it does

> all badges should also support icons if those are enabled there

> a badge of a NAMED agent should also render, have the same color, and have the same icon as the agent JUST have the actual name instead of the default agent's name (and we need a default neutral badge for no-agent agents)

Claude Code draws a badge from the agent's file, and the app reads the same file. An agent with no file gets a grey robot. In the app only the tile takes the color, because "do not color shit in the web UI" is his later word.

**On the line that says who is thinking, 12-19:**
> okay, this is better; it also needs the icons & correct visualization so I can still see multiple agents above 2 (to some sensible limit) via their icons; use modern precedent & modern UX there; zero creativity

Each thinking agent has its own line today, with a letter. Each line gets the tile, so three agents show three icons.

**On tags, 12-19 and 12-21:**
> tagging should be able to tag ANY person here not just me; plus the tag should be specific & rich.

> references to things should be done using @ & not show the @ sign inside the reference's render

A tag shows the tile and the name, with no @. Who can be tagged is work of its own.

## Problem
Jordan tells 20 agents' posts apart only by reading each name. jarvis is a white J and the project manager a white P, each on a color that means nothing.

In 17 channels, 1,385 posts were checked. For 213 the author's file holds a color and an icon, and the app shows neither. For 1,125 the file has no icon, mostly orchestrators.

## Why
He sees who wrote a post before he reads a word of it.

## Goal
none

## Current state
The Agents tab lists the 8 agents in `~/.agents/agents`, with their instructions alone. jarvis, the project manager, and every orchestrator are missing.

## Solution
The app draws each agent's picture, or its icon on its color, from the agent's own file. Pressing the tile in the Agents tab picks another. The 16 agents with no icon get one with this work, so all 25 look different on the first day.

## User's perspective
- **New:** he picks an icon, a color, or a picture for any agent, on the Mac or the phone.
- **Gone:** the letters, for agents. His own J stays.

## UX
Jordan opens Settings, Agents, jarvis, and presses the lightbulb. The dialog holds eight colors and 40 icons. He presses Picture, uploads one, and saves. Every post by jarvis shows it at once.

The tile stands before an agent's name in:
- posts, replies, folded discussions, rows in Activity, and the lines of thinking agents
- a tag in a text, small. The tag stays blue
- the @ list and cmd+K, "Assign to" included
- a card on a project's Board, for who holds or finished the task
- a project's Overview, a session's heading, and the Agents sidebar
- the Agent menu of a new session, and the Agents tab

A name inside a sentence of the app stays text, such as "Waits on jarvis" or "Reply to jarvis".

**The looks they start with.** Colors stay where a file has one:

| Agent | Look |
| --- | --- |
| anyhost, cmod, dent | blue: link, terminal, dollar |
| claude-inbox, cmod-claude-code, cmod-herdr-ui, constructor | cyan: flag, sparkle, eye, gear |
| cmod-web-ui, php-sharp, php-sharp-builder | purple: star, bolt, wrench |
| copium, rulebook, totalrecall | green: rocket, shield, history |
| dotfiles, oneclaude | yellow: folder, user |
| prober | blue: question |

| Control | Taken from |
| --- | --- |
| The dialog: preview, two tabs, a row of colors, a grid of icons, Cancel and Save | T3 Code, "Choose project icon" |
| Upload picture | Slack, "Edit profile" |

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
+Sees: its picture, or its icon on its color. A new one with no icon shows a robot, on grey when it has no color.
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

1. **One Precedent?** T3 Code. The upload is Slack's, which the Board copies.
2. **Do the Modules' Precedents hold?** Yes. The two deviations stand under Precedent.
3. **First principles?** Three facts per agent: color, icon, picture. Each is stored once, in the agent's file on its project's development branch.
4. **Does today's Architecture support it?** Yes. cmod lists every agent with its color and icon.
5. **One simple call?** Yes, one that sets the whole look.

**One agent has one look, in whichever folder or on whichever computer it runs.** The app finds an agent by its repository and its name, never by its session's folder. It reads and writes one copy of the file, in the project's main checkout, and never the copies in worktrees. An agent every project shares has one file, in dotfiles.
- **A session on another computer** carries its repository and its agent's name, so it gets the same look. Of 119 such sessions, 117 found theirs. The agent file of the other 2 is gone.
- **The commit** holds the agent's file and its picture alone, on that project's development branch. That project's next push carries it, as with saved instructions today. A refused commit puts the file back, and the dialog says why.
- **"At once" is the app he picked in, on every device that opens it.** The app of another computer, and Claude Code's badge in a worktree, show it once they pulled that commit.

**The picture is a file beside the agent's file.** The page cuts it to a square of 256 pixels, about 17 KB. The Board can't hold it, because it drops a full picture after 30 days.

**Cost:** the read took 1.5 s for 25 agents and 3,920 authors on three computers, once per start and per change of a file. The kept cache draws the last looks meanwhile.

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
The app offers the icon names Claude Code's badge draws, so a pick shows in both. cmod-claude-code owns them.

## Plan
1. The server reads every look, and the Agents tab lists every agent. Jordan can edit any agent's instructions.
2. The two new calls, tested on a repository of their own.
3. The tile everywhere, and the dialog. Pushed last, after his approval.
4. The 16 starting looks, each saved through the new call.

## Verification
- `bun test`: a look saved with an icon changes two lines of the file and commits that file alone. One with a picture commits both. A file changed meanwhile refuses the save, and so does a refused commit, with the file as it was. A session in a worktree and one on another computer get the look of the main checkout.
- `bun run check` in `cli/` passes.
- In a headless browser at Mac and iPhone size, each place listed under UX shows jarvis's tile, and a saved picture at once.

The prototype is the branch `prototype/agent-look`.

## Done when
- A post by jarvis and one by the project manager show each one's own look, in a screenshot of the released app.
- All 25 agents show a look of their own.
- A look picked for an orchestrator shows in the app, and its commit stands in that project's git log.

## Revisions
1. First design.
2. Every agent starts with a look of its own. One copy of the file holds it, for every folder and computer. The tile stands in five more places.
