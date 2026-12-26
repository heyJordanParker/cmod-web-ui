# The pool shows overuse and underuse in different colors, and says as much as the terminal

## Request
> the pool shows overuse and underuse with the same yellow bar; it's confusing; this looks like we're way into the overuse territory; plus the web one has less context than the CLI one
> <cite>Jordan, 12-26</cite>

- **"overuse and underuse with the same yellow bar"**: the bar and the words right beside it say one thing, how far the week is over or under an even pace. Only overuse is yellow, and far over is red. Underuse is blue.
- **"it's confusing"**: the pace of the last 15 minutes stands apart, with the word "now".
- **"less context than the CLI one"**: the sidebar says each fact of the terminal's line: the pace now, the next refill, and how many agents run.

## Related requests
On 12-20 he wrote that "there NEEDS to be a proper color showing the overspent budget & how far ahead we are", and that he does not mind the blue, and that "the pacing should be dynamic". The overspent part keeps its color, its size now stands in words, and the pace now still changes as agents start and stop.

## Problem
Jordan reads the sidebar to know whether to start or stop agents. It read 56% used and 62% under pace, with a yellow part from 35% to 56%.

### Cause
1. Jordan read a yellow bar as "way into the overuse territory" beside the words "62% under".
2. The yellow is true: the pool has used 57% of its week, and an even spend is at 35%. The words are true too: at the speed of the last 15 minutes, most of what is left stays unspent.
3. The page calls both "pace" and shows them as one. An account's words measure its week, as its bar does, and the pool's words measure the last 15 minutes. So the pool read "73% under pace" over six accounts that all read over pace.

**Root cause:** two measures share the one word "pace", and the pool's bar shows one while its words say the other. It stands in the pool's words this app copied from the terminal's line.
**Also causes:** the same pair in the terminal's line, which oneclaude and cmod-claude-code draw.
**Proof:** on today's pool, 57% used against 35%, the words beside the bar say "73% under pace" on main and "22% over pace this week" with the change.
**Decided by:** Jordan, who called it confusing

## Why
One look says how the week stands, and a second one whether more agents fit now.

## Goal
none

## Current state
The bar is yellow beyond an even pace, also under pace. The sidebar shows the percent and the pace alone.

## Solution
The words beside the pool's bar say what the bar shows, how far the week is over or under an even pace, in the bar's color. How fast the agents spend now follows as "72% under pace now". The sidebar adds the next refill and the agents.

## User's perspective
He reads the overspent budget and the speed now as two facts, and the pool agrees with its accounts under it. He gives up nothing: both numbers he has today stay.

## UX
Jordan looks at the foot of the sidebar. "Pool" and 57% stand over a bar that is blue up to 35% and yellow up to 57%. Under it: "22% over pace this week · 72% under pace now · next refill in 3d · 51 agents", the first in the bar's yellow, the second in green. He sees that the week is ahead, and that the agents running now do not add to it. On the Usage page the pool's card says the same two, and each account under it says its own week, in the color of its own bar.

The limits are the terminal's: even within 5%, red from 25% over. An account far over pace had red words beside a yellow bar, and both are red now.

```diff
 ## Look at Pool at the foot of the sidebar
-Sees: how much of the week's pool is used, against an even pace, as a number and a bar
+Sees: how much of the week's pool is used, as a number and a bar, then how far the week is over or under an even pace, how fast the agents spend now, when the next refill comes, and how many agents run. The bar is blue up to an even pace. The part beyond it has the color of the words "over pace this week": yellow, and red far over it.
```

## Architecture
```mermaid
flowchart TD
  P["oneclaude/Pool: used, even, pace, next refill, agents"] --> M["shared/pool-bar.ts: the words and limits of a pace"]
  M --> B["PoolBar: used against even, in one color with its words"]
  M --> F["PoolPace: this week, then now"]
  B --> S["the sidebar"]
  F --> S
  B --> U["the Usage page"]
  F --> U
```
No request is added. The page holds every one of these numbers today.

1. **One Precedent?** Yes. The terminal's usage line, in words, limits, and order.
2. **Do the Modules' Precedents hold?** Yes. The Usage page keeps its shape, with one more fact in the pool's card.
3. **First principles?** The facts are the five numbers of the pool, which oneclaude stores once. How far the week is ahead is worked out from two of them.
4. **Does today's Architecture support it?** Yes. The answer the page reads holds all five.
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
Designs: none
Other projects: none

## Overlaps
The terminal's line has the same yellow, and cmod-claude-code owns it.

## Verification
- `bun test tests/pool-bar.test.ts` in `cli/`: the limits of the pace and the words.
- A headless browser on the live pool: the bar and the words "this week" in one color, and the line with its four facts.

## Done when
- The bar is yellow or red only while the words beside it say "over pace this week", in the same color, for the pool and for each account.
- The pool and its accounts measure the week the same way.
- The sidebar says the pace, the next refill, and how many agents run.

## Revisions
2. The bar and its words measure the week, and the speed now is its own fact. Revision 1 put the color of the last 15 minutes on the week's bar, so the pool read green over six accounts that read over pace, and the overspent part lost its color.
1. The first design.
