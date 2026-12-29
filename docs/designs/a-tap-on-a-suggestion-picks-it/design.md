# A tap or a click on a suggestion of the @, /, or # list puts its chip in the box

## Request
> In the tagging menus, I can’t actually tap on items on mobile. See what the scope of this actually is and fix it (maybe it’s desktop as well, I don’t really click those with my mouse much)
> <cite>Jordan, 12-29</cite>

- **"the tagging menus"**: the suggestion list over every message box, of agents, projects, channels, threads, and people after @, of Skills after /, and of hashtags after #, in `suggestion-list.tsx`. One list draws all three, so one fix reaches all three.
- **"can't actually tap on items on mobile"**: a tap on a row puts no chip in the box. This design makes the tap pick the row.
- **"See what the scope of this actually is"**: every control over a box that keeps its focus the same way: the suggestion rows, the phone's format row, the quote bar, and the list under Forward's "To". This design changes all four.
- **"maybe it's desktop as well"**: a click with a mouse. In headless Chrome a click picks the row today. Firefox and Safari on a Mac are not checked here, and the same change covers them.

## Related requests
Jordan, 12-25: "An INPUT fucking field shouldn't crash the app."

## Problem
Jordan writes a reply on his iPhone, types "@jar", and taps the row he wants. No chip lands, the text stays "@jar", and the keyboard drops. It happens at every tap, so he has to type the whole name or give up the tag.

## Why
Jordan tags an agent with one tap, as the list promises, on the phone he answers most posts from.

## Goal
none

## Current state
A tap on a row of the list does nothing on his iPhone. The keys, Return and Tab, pick a row. In Chrome a tap and a click pick it.

## Root cause
1. A tap on a row sends the row a `mousedown`, whose default moves the focus out of the box. The box's blur closes the list, so the click that follows lands on the page under it. Headless Chrome as an iPhone shows it once the row's pointerdown handler does not run: `touchstart, pointerup, touchend, mousedown:row, focusout, click:BODY`, the text stays "@jar", and the box loses the cursor.
2. The row keeps the box's focus only by `preventDefault` on `pointerdown`, which keeps the focus only where the browser ties the `mousedown` to the pointer. Chrome does. Safari on the iPhone sends a `mousedown` of its own after the tap. That step is read from what Jordan met, because no iPhone Safari runs here.

**Root cause:** each control over a message box keeps the box's focus by preventing `pointerdown`, since the first message box: the suggestion rows, the phone's format row, the quote bar, and Forward's list. T3 Code prevents the `mousedown`, whose default is the focus move in every browser.
**Also causes:** the phone's format row takes the focus and gives it back at each press, and Forward's list on the phone. Searched the Board and every design's Root cause: nothing else.
**Proof:** with the row's pointerdown handler kept from running, the tap picks nothing. With a `mousedown` `preventDefault` on the row, the same tap gives `mousedown:row, click:row`, the chip in the box, and the cursor still in it.
**Decided by:** the cmod-web-ui orchestrator

## Solution
Each control over a box prevents the press's `mousedown`, as T3 Code's composer menu does, so a tap and a click leave the box its focus in every browser, and the row's click picks it.

## Ways
| What he wants | CURRENT | A: prevent `mousedown`, as T3 Code | B: the list outlives the blur |
| --- | --- | --- | --- |
| A tap on a row picks it on the phone | no | yes | yes |
| A click picks it on a Mac | yes in Chrome | yes | yes |
| Every control with the same cause works | no | yes | no |
| The keyboard and the cursor stay | no | yes | no |

CURRENT: the tap above gives `click:BODY` and no chip. B: the box still loses the focus at the tap, so the phone drops its keyboard and raises it again, and the format row and Forward's list keep the fault.

## User's perspective
- **New:** a tap on a suggestion tags it, on the phone and with a mouse.
- **Stays:** the list, its order, its keys, and every format button.
- **Gives up:** nothing.

## UX
Jordan types "@jar" in a reply on his iPhone, and the list shows Jarvis at the bottom. He taps Jarvis. The chip "@jarvis" stands in the box with the cursor after it, and the keyboard stays up. He taps Bold in the row over the keyboard, and the keyboard stays up too.

No control is added, moved, or taken away. UX.md: none.

## Architecture
```mermaid
flowchart TD
  T["a tap or a click on a control over the box"] --> M["mousedown: prevented, so the box keeps its focus"]
  M --> C["click: the control does its action"]
  C --> B["the box, still focused, with the list open until the pick"]
```
Before, the first step was `pointerdown: prevented`, and in Safari the `mousedown` after it moved the focus out.

1. **One Precedent?** Yes. T3 Code's composer menu row prevents `mousedown` and acts on `click`. `direct-conversation.tsx` does the same already.
2. **Do the Modules' Precedents hold?** Yes.
3. **First principles?** The box holds the focus while a person presses a control over it. The browser moves the focus in the default of `mousedown`, so that is the one event to prevent.
4. **Does today's Architecture support it?** Yes: `pick` and every format button already give the box its focus back.
5. **One simple call for each action?** Yes, no call changes.

The work changes the press handler of four files: `components/suggestion-list.tsx`, `components/format-bar.tsx`, `components/selection-bar.tsx`, and `components/forward.tsx`. A field inside the format row, the link's address, still takes its focus. No data and no Decision changes.

### Breadboard
| Affordance | Place | Wires out |
| --- | --- | --- |
| Suggestion row | the list over the box | `mousedown`: prevented. `click`: `box.pick(choice)` |
| Format button | the phone's row, the Mac's bar | `mousedown`: prevented unless the target is the link field. `click`: the format |
| Quote | the bar over selected post text | `mousedown`: prevented, so the selection stays. `click`: the quote |
| Forward's "To" row | the list under "To" | `mousedown`: prevented. `click`: the pick |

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
T3 Code's web app (`references/t3code/apps/web`), with the deviations Precedent.md lists. This work copies its composer menu's press handling, and adds no deviation.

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
- Headless Chrome as an iPhone, signed in as a test user, with every write aborted: type "@jar" in a reply box, keep the page's pointerdown handlers from running, and tap the third row. Expected: `mousedown:row, click:row`, its chip in the box, and the box still focused.
- The same with a mouse click at 1280 px: its chip in the box.
- `grep -rn "onPointerDown" cli/src/app/components | grep preventDefault` prints nothing.

## Done when
- A tap on any row of the @, /, and # lists puts its chip in the box with the cursor after it and the keyboard up, in Safari on Jordan's iPhone, which he tries in the release.
- A click does the same in Chrome, seen in headless Chrome.

## Revisions
- Revision 1.
