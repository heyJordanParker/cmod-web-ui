# Typing / finds a Skill, and a sent /skill runs

## Problem
Typing `/` in any message box of the web app lists nothing, and a `/skill` in a message is plain text. Jordan has to remember each Skill's exact name, for each project.

Source: Jordan, in #th_z3wyn5dt44el: "we also need skill highlight & skill suggestion in the web app (/skill with full coverage of what claude code will show - local skills etc) + skills forwarded to agents should keep the /skill format so they're automatically recognized by the harnesses".

## Modules
- cmod-web-ui: its Module.md gains `cmod/Agents` under "Depends on", for each project's Skills.
  - Capabilities: one line added, below.
  - Depends on: cmod's `cmod/Agents.list(project)`, whose `skills` hold a name, a description, and the project a Skill belongs to, or `null` for one every project has. New in cmod 32.0.0. Each machine answers for its own.
  - Waits on cmod-claude-code's #th_lk5wnwmukevn, which registers the Skills Claude Code bundles, such as `/loop`, and the account's, such as `/pdf`. The box can ship before it, and this work closes only after it.
Overlaps: none. The list, its keys, and its place at the cursor are those `@` and `#` use today.

## Capability changes
```diff
 Capabilities.md
+- A person types / in any message box to find any Skill the agent it goes to can run, and sends it as one.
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
**Whose Skills.** Each box and each post has readers, and a Skill counts only when a reader's machine has it, for every project or for the reader's own:
```text
                        its readers
a session's box         that session
a reply, or a post      each agent it tags, or with none the thread's assignee
a new thread            each agent it tags, or with none the channel's project on this Mac
a new session           the chosen folder on the chosen machine
```
- **The list and the chip follow one rule.** So a `/name` is a chip only where a reader can run it. dent's `/secrets` in a post to a cmod-web-ui agent is plain text, in the box and in the thread.
- With two readers, a Skill either one has is listed, and a row only one of them has names that agent.
- No agent has to run. The Skills come from the machine's files, and an ended agent's machine and folder stay on record, so its old posts keep their chips. A chip turns to text when the Skill is deleted, or when a thread with no tag gets another assignee.
- A machine that does not answer keeps the Skills it last gave.
- A path such as `/usr/bin` stays text, and so does a name no reader has.
- Claude Code's commands, such as `/clear` and `/context`, are not Skills and are not listed, because a message cannot run one. Claude Code's `PromptSubmitArgs` leaves `command` out of what a mod's prompt may carry. A `/context` sent to a session reached its model as text.

## Precedent
Claude Code's own `/` menu: a name and its description on each row, narrowed as you type. With nothing typed it shows three recent ones, then A to Z, seen in 32.0.0's Claude Code.
- Local: the `@` list of this message box, copied for its keys, ranking, chip, and place.
- `Precedent.md` is new and moves here what CLAUDE.md states today: T3 Code's web app for sessions, Slack for the Board, Herdr's sidebar for the Agents list.
- Deviation: no recent rows <- Claude Code keeps them to itself, and no call answers them.
- Deviation: `/` also opens after a space <- a Board post opens with the agent's `@` tag.

## Architecture
```text
cli/src/server/skills.ts                asks every machine's cmod/Agents for each folder its sessions work in, and
                                        keeps a machine's last answer
cli/src/server/routes/skills.ts         GET /api/skills: each Skill once, with the machine and folder it belongs to
cli/src/server/live.ts                  follows cmod/Agents' Change, so a new Skill shows without a refresh
cli/src/shared/skills.ts                readersOf(text, thread): each reader's machine and folder. skillsFor(readers):
                                        the Skills of the list and of the chips, both from this one call
cli/src/shared/mentions.ts              finds a /name of skillsFor in a text, never inside a path, a link, or code
cli/src/app/components/message-box.tsx  / as a third trigger of the list @ and # open
cli/src/app/components/markdown.tsx     draws a known /name as a chip
Precedent.md, UX.md                     new, imported by CLAUDE.md
```
The text that is stored and sent stays exactly `/name`. The browser keeps the one read, so the list opens with no request.

What already ran, on cmod 32.0.0:
- `cmod/Agents.list` answered all 254 folders this Mac's sessions work in, in 375 ms, 228 Skills in all.
- The machines differ: 193 Skills on this Mac (9 ms) and 187 on the Mac Studio (63 ms) for the dotfiles folder, and 176 on dev-nbg-1 (274 ms) for anyhost's.
- It answered dent's 14 own Skills with the project on each.
- A Board post holding `/principle-one-way` made a fresh Haiku 5.5 and a fresh Opus 5.6 session each run that Skill.

## Verification
- For cmod-web-ui, dent, and php-sharp, the box lists exactly the Skills `cmod/Agents.list` answers for that folder, and for an agent of dev-nbg-1 exactly that machine's.
- `/secrets` is listed and drawn as a chip in a post to a dent agent, running or ended. In a post to a cmod-web-ui agent it is neither.
- For one running session, the box lists every name `cmod sessions read commands` prints for it, except Claude Code's built-in commands and the commands of mods. This one passes only once #th_lk5wnwmukevn ships, and the thread stays open until then.
- From the key press on `/` to the drawn list takes under 100 ms, first use included.
- At Mac size and iPhone 15 size, in light and dark: each of the four boxes, and a pick, a typed name, a delete, a copy, and a paste each keep `/name` in the text.
- `/usr/bin`, a link's path, and a `/name` in code stay text. A post by an agent that ended keeps its chip.
- A Skill picked in the app's text and sent to a scratch session runs there as a Skill.
- Typing speed stays within 1 ms a key of 1.38.0's.
- `bun run check` and `bun test` pass.

## Done when
Jordan types `/` in a thread to an agent, finds every Skill Claude Code shows that agent, sees the picked one highlighted there and in the sent post, and the agent runs it as a Skill.
