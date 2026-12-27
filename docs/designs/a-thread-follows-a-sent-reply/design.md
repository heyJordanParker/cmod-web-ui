# A thread follows a sent reply to its end

## Request
> I didn't get the full scroll to the bottom after posting to a thread; sort it out
> <cite>Jordan, 12-27, in his direct messages with this project's agent, with a screenshot</cite>

- **"the full scroll to the bottom"**: the whole reply stands above the box, its last line included. His screenshot shows only its first paragraph. `toEnd` in `cli/src/app/lib/held-post.ts` aims for that today, and loses it.
- **"after posting to a thread"**: a reply sent from the box at the end of a thread, with Return or the Reply button. A direct message ends its conversation the same way, through `useAtEnd` in `components/direct-conversation.tsx`, and carries the same fault, so it changes too.
- **"sort it out"**: the cause goes, not one case of it.

## Related requests
> REVIEW YOUR IMPLICIT STATE MACHINES
> <cite>Jordan, 12-25</cite>

The follow state becomes one explicit state with one pure transition.

## Problem
Jordan answers a Proposal in its thread with several paragraphs and presses Return. He sees only the first paragraph above the box, and scrolls by hand to read what he sent and what comes after it. It happened on 12-27. Any reply the thread grows around can miss, and each miss costs him a scroll and his trust that the thread shows what he sent.

## Why
He reads his whole reply, and what an agent answers under it, without touching the thread.

## Goal
none

## Current state
A sent reply stands whole at the end, unless the thread grows in the frame after the page scrolls to its end. Then the page holds the post at the top, and only the start of the reply shows.

## Root cause
1. Only the start of the reply shows: the page holds the top post in place and stops following the end.
2. It holds the top post because `keep` set the held place from a `scroll` event that read the thread 100 to 600 px before its end.
3. That event came from the page's own write to `scrollTop`. A browser fires it one frame later, and in that frame the thread grew: the server's post took the pending one's place, Markdown and chips were drawn, the box emptied.
4. `keep` takes every `scroll` event as the person's, because nothing in the page tells the person's scroll from its own.

**Root cause:** the place a person reads is taken from every scroll, also from one the page made, and not from what the person did. In T3 Code only the person's own input lets go of the end (`useTimelineFollow.ts`, `navigationReleasesFollow`).
**Also causes:** the same in a direct message, where `useAtEnd` sets `isAtEnd` from every `scroll` event. The 5 seconds `drawingTakes` and the `isOpening` flag exist only to keep the opening from the same fault.
**Proof:** [spike.html](spike.html) in Chrome writes the end, then adds 100 or 600 px in a `setTimeout(0)`: the held place ends as the post, that far short, as in Jordan's screenshot.
**Decided by:** cmod-web-ui

## Solution
The thread follows its end from a send until the person scrolls away by wheel, key, touch, scrollbar, or selection drag. A scroll the page made changes nothing. A reply that still misses the end reports why.

## Ways
| | `CURRENT` | A: a gesture window | B: an explicit follow state |
| --- | --- | --- | --- |
| "the full scroll to the bottom after posting to a thread" | no | yes | yes |
| A refresh opens the thread where it stood | yes | yes | yes |
| A link to a post opens at that post | yes | yes | yes |
| Posts drawn or arriving above keep the post being read in place | yes | yes | yes |
| The person's scroll up lets go of the end | yes | yes | yes |
| Their scroll back to the end follows again | yes | yes | yes |
| A reply that misses the end reports why | yes | yes | yes |
| The follow state is explicit, one transition a test drives | no | no | yes |

- `CURRENT`: the spike above.
- A: `personScrolls` marks the person's scroll until 150 ms pass with no scroll event, and the state stays in a timer.

## User's perspective
He reads all of a reply he sent, and the answers under it, without scrolling. Everything else stays, and he gives up nothing.

## UX
1. Jordan reads a Proposal in its thread, at the end, the box under it.
2. He writes three paragraphs and presses Return.
3. The box empties, and his reply stands whole above it, its last line in view.
4. The server's post replaces the pending one and an agent starts typing. The thread grows, and its end stays in view.
5. He scrolls up with the trackpad to read the Proposal again. The thread stays where he stops, also while an agent's answer arrives under it.
6. He scrolls back down to the end, and the thread follows it again.

The same holds in a direct message.

No control is added, moved, or taken out, and no UX.md section changes: "Press Reply on a post" and "Send a direct message" already say what he sees.

## Architecture
Before:

```text
scroll event (person or page) -> keep -> held = end or the top post
ResizeObserver -> settle -> scrollTop from held
toEnd -> held = end
isOpening, 5 s -> keep leaves held alone while the thread draws
```

After:

```text
person input -> watchPerson -> navigated  \
toEnd, opening, stay -> followEnd, hold    -> follow(state, event) -> state
scroll event -> reachedEnd or leftEnd     /
state following -> held = end; released -> held = the top post; holding -> held stays
ResizeObserver -> settle -> scrollTop from held
```

- `cli/src/app/lib/follow.ts`, new: the pure `follow(state, event)`, and `watchPerson(element, onNavigated)`, which calls back on the person's input that can take a scroller off its end. It copies T3 Code's `transitionTimelineFollow`, `navigationReleasesFollow`, and `attachTimelineViewport`'s listeners, without what serves LegendList, side panes, frames, and middle-button autoscroll.
- `lib/held-post.ts`: `useHeldPost` keeps a `Follow` beside `held`. `keep` sends `reachedEnd` or `leftEnd`, sets `held` only while `released`, and writes the place for a refresh as today. `toEnd` sends `followEnd`, and `stay` sends `hold`. `isOpening`, `stopOpening`, `handled`, and `drawingTakes` go: a thread opened at a post is `holding` until the person moves.
- `components/direct-conversation.tsx`: `useAtEnd` keeps a `Follow` with the same `follow` and `watchPerson` in place of its `isAtEnd` ref.

The states, after T3 Code's:

```ts
type Follow = { mode: 'following' } | { mode: 'holding' } | { mode: 'released'; atEnd: boolean }
type FollowEvent = 'followEnd' | 'hold' | 'navigated' | 'reachedEnd' | 'leftEnd'
// followEnd -> following; hold -> holding
// navigated -> released (atEnd: true from following, atEnd: false from holding), else same
// reachedEnd -> following from released with atEnd false, else same
// leftEnd -> released with atEnd false from released with atEnd true, else same
```

`holding` is ours: a post the page holds, at an opening or by `stay`, until the person moves. T3 Code opens only at the end.

`watchPerson` counts a wheel up, a press on the scrollbar, a scroll key outside a box, a drag of a selection, and, away from the end, a wheel down or a touch. A key in the box never counts.

The report of `b088184` stays, and its trail holds the last ten changes of `Follow`, each with its event and time.

The fault: the last `scroll` event owns the held place. After this, the person owns letting go, and the page owns following.

1. **One Precedent?** T3 Code's follow, `useTimelineFollow.ts` and `timelineViewport.ts`. `holding` is the one addition, for our opening at a post and for `stay`.
2. **Does it hold?** Yes. The app copies T3 Code, and this copies its follow whole.
3. **First principles?** One fact, whether the page follows the end, held once per scroller in its `Follow`. The post at the top is read from the layout only while the person holds it. The place for a refresh stays in `sessionStorage`.
4. **Does today's Architecture support it?** Yes. `useHeldPost` and `useAtEnd` are the only owners, and their callers keep their calls.
5. **One call for each action?** Yes: `toEnd` follows, `stay` holds, as today, and `follow` is the one transition.

No data or Decision changes, and no check refuses an agent.

### Breadboard
In [breadboard.md](breadboard.md): two Places, four UI and nine code affordances, and four stores.

## cmod-web-ui, `.`
### Capabilities
No line changes:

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
T3 Code's web app, `references/t3code/apps/web`, with the deviations of [Precedent.md](../../../Precedent.md), none of which changes. The follow copies T3 Code's own.

### API
No call changes:

- `cmod-web-ui serve`: the program cmod runs as the mod's service, serving the app at 127.0.0.1:47380 and https://macbook.tailac0786.ts.net.
- `/sign-in/test+<name>`: signs a browser in as that test user of the Board, for an agent that tests the app.
- `cmod/Opener`: opens a thread, channel, or project reference, an artifact full screen over the `session` it names, or a file of a Board post by its `attachment` id, in the app, as the link Claude Code and Herdr follow.
- `cmod-web-ui/Files`: reads a file or a folder of its machine, from inside a git checkout, and that checkout's files, commits, and diffs, for the file preview of the app on another machine.
- `cmod-web-ui/Address`: gives the tailnet address of its machine, or null when another app holds that address, for the links of the app on another machine.
- cmod serve: `cmod/Board`, `cmod/Agents`, `cmod/Sessions`, `cmod/UI`, and `cmod/Store`, for the Board, each project's Skills and roles, every session and the question it waits on, mod views, and mod settings.
- anyhost: `anyhost/Machines`, `anyhost/KeyValue`, and its `anyhost shell` socket, for machines, the shared sidebar layout, drafts, and picks, and the Agents sidebar.
- oneclaude: `oneclaude/Pool`, for the Usage page.

### Depends on
cmod serve, anyhost, and oneclaude, as today.

## Related work
Decisions: none
Designs: none
Other projects: none

## Overlaps
none

## Verification
- `cli/tests/follow.test.ts` drives `follow` through each event from each state, and the case of the fault: `followEnd`, then `leftEnd` and `reachedEnd` in any order with no `navigated`, ends `following`.
- `cli/checks/follow.ts` opens a development copy in agent-browser as a test user, every write route aborted as the test browser does, in a thread longer than the screen. It sends a reply of three paragraphs, and in the next `setTimeout(0)` adds 600 px under the last post, as the spike does. After the posts draw, `scrollHeight - scrollTop - clientHeight` of the thread is under 48 px, and no fault reached the Log. It does the same in a direct message.
- The same script scrolls up by a wheel event after the send: the thread stays where it stopped while 600 px more arrive under it. A wheel back to the end follows again.
- It reloads a thread opened at a post, and opens a link to a post: each stands at that post.
- In `cli/`, `bun run check` and `bun run test` pass.

## Done when
- A sent reply stands whole above the box, also when the thread grows after the send: `cli/checks/follow.ts`.
- The person's scroll up holds, and their scroll to the end follows: the same script.
- A miss names its cause: the trail in the fault, shown by the test of `follow`.

## Revisions
- Revision 1.
