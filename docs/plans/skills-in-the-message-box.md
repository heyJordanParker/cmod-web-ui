# Typing / finds a Skill, and a sent /skill runs

## Problem
Typing `/` in any message box of the web app lists nothing, and a `/skill` in a message is plain text. Jordan has to remember each Skill's exact name, for each project.

Source: Jordan, in #th_z3wyn5dt44el: "we also need skill highlight & skill suggestion in the web app (/skill with full coverage of what claude code will show - local skills etc) + skills forwarded to agents should keep the /skill format so they're automatically recognized by the harnesses".

## Modules
- cmod-web-ui: its Module.md gains `cmod/Agents` under "Depends on", for each project's Skills.
  - Capabilities: one line added, below.
  - Depends on: cmod's `cmod/Agents.list(project)`, whose `skills` hold a name, a description, and the project a Skill belongs to, or `null` for one every project has. New in cmod 32.0.0.
Overlaps: none. The list, its keys, and its place at the cursor are those `@` and `#` use today.

## Capability changes
```diff
 Capabilities.md
+- A person types / in any message box to find a Skill of the project it goes to, and sends it as one.
```

## UX changes
`UX.md` does not exist yet. This Plan starts it with the place it changes, the message box, and later Plans add theirs.
```diff
 UX.md
 # Message box
 ## Type @ or #
 Sees: a list at the cursor of agents, or of channels, threads, and projects, narrowed as they type
 Goes to: stays
+## Type / at the start or after a space
+Sees: a list at the cursor of Skills, each name with its description, A to Z, narrowed as they type
+Goes to: stays
 ## Pick a row, with Return, Tab, or a click
-Sees: the agent, channel, or thread as a chip in the text
+Sees: the agent, channel, thread, or Skill as a chip in the text
 Goes to: stays
 # Thread
 ## Read a message
-Sees: agents, channels, and threads as chips
+Sees: agents, channels, threads, and Skills as chips
 Goes to: stays
```
```text
  /pla|
  +----------------------------------------------+
  | Skills                                       |
  |  /plan-tests    List the tests a change…     |
  |  /write-plan    Turn the shape that passed…  |
  +----------------------------------------------+
```
Which Skills the list holds:
```text
every box                       the Skills every project has, 193 today
a session's box                 and those of its project
a reply, or a new thread        and those of each tagged agent's project, or with no tag the assignee's,
                                or with no assignee the channel's
a new session                   and those of the chosen folder
```
- No agent has to run. The list comes from the project's files, so an agent that ended has the same Skills.
- A `/name` draws as a chip when any project has a Skill of that name, in every post, old or new. It turns to plain text only when the Skill is deleted.
- A path such as `/usr/bin` stays text, and so does a name no Skill has.
- Claude Code's commands, such as `/context`, are not in the list. A `/context` sent to a session reached its model as text and ran nothing.

## Precedent
Claude Code's own `/` menu: a name and its description on each row, narrowed as you type. With nothing typed it shows three recent ones, then A to Z, seen in 32.0.0's Claude Code.
- Local: the `@` list of this message box, copied for its keys, ranking, chip, and place.
- `Precedent.md` is new and moves here what CLAUDE.md states today: T3 Code's web app for sessions, Slack for the Board, Herdr's sidebar for the Agents list.
- Deviation: no recent rows <- Claude Code keeps them to itself, and no call answers them.
- Deviation: `/` also opens after a space <- a Board post opens with the agent's `@` tag.

## Architecture
```text
cli/src/server/routes/skills.ts         GET /api/skills: each known project's Skills in one read, once per name
                                        and project
cli/src/server/live.ts                  follows cmod/Agents' Change, so a new Skill shows without a refresh
cli/src/shared/skills.ts                skillsFor(readers, skills): the rows. readersOf: whose project a box asks
cli/src/shared/mentions.ts              finds a known /name in a text, never inside a path, a link, or code
cli/src/app/components/message-box.tsx  / as a third trigger of the list @ and # open
cli/src/app/components/markdown.tsx     draws a known /name as a chip
Precedent.md, UX.md                     new, imported by CLAUDE.md
```
The text that is stored and sent stays exactly `/name`. The browser keeps the one read, so the list opens with no request.

What already ran, on cmod 32.0.0:
- `cmod/Agents.list` answered one project in 3 to 59 ms, and all 254 folders with a session in 375 ms, 228 Skills in all.
- It answered dent's 14 own Skills with the project on each.
- A Board post holding `/principle-one-way` made a fresh Haiku 5.5 and a fresh Opus 5.6 session each run that Skill.

Not covered yet: Claude Code's bundled Skills, such as `/loop`, and the account's, such as `/pdf`. A session's own menu holds them and `cmod/Agents` does not. cmod-claude-code registers what that call lists, so the ask is with its owner in this thread, and they show here with no change to this app.

## Verification
- For cmod-web-ui, dent, and php-sharp, the box lists exactly the Skills `cmod/Agents.list` answers for that folder. dent's `/secrets` shows for a dent agent, ended ones included, and not for cmod-web-ui's.
- From the key press on `/` to the drawn list takes under 100 ms, first use included.
- At Mac size and iPhone 15 size, in light and dark: each of the four boxes, and a pick, a typed name, a delete, a copy, and a paste each keep `/name` in the text.
- `/usr/bin`, a link's path, and a `/name` in code stay text. A post by an agent that ended keeps its chip.
- A Skill picked in the app's text and sent to a scratch session runs there as a Skill.
- Typing speed stays within 1 ms a key of 1.38.0's.
- `bun run check` and `bun test` pass.

## Done when
Jordan types `/` in a thread to an agent, finds each Skill of that agent's project, sees the picked one highlighted there and in the sent post, and the agent runs it as a Skill.
