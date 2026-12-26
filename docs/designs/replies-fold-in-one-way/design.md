# Jordan folds the replies under any post, and the app folds everything in one way

## Request
> I need to be able to fold replies; this seems to be inconsistently available (I saw is somewhere)
> <cite>Jordan, 12-26</cite>

- **"fold replies"**: put away what stands under a post, and get it back. The row under each post does it.
- **"inconsistently available"**: "Hide replies" stands only under a discussion he opened himself.

> make sure our state machines & components are reused and clean too; this smells like bespoke copies of the same code
> <cite>Jordan, 12-26</cite>

- **"state machines"**: what the app remembers of a fold. `useFolds` holds it for every place.
- **"components are reused"**: the row that folds, with its arrow. `Fold` is it for every place.

> okay, review the implicit state machines first & make sure there's no bespoke logic & bullshit there; This should be a simple thing, not a 300 branched monster
> <cite>Jordan, 12-26</cite>

- **"implicit state machines"**: what was open followed from five things that nobody had written down as one. `## Problem` lists them.
- **"a simple thing"**: one yes or no for each post, and one row.

> this is also stupid; the indent is so much it's making the phone UX terrible
> <cite>Jordan, 12-26, on a reply of the third level</cite>

- **"the indent is so much"**: a reply on the third level began 156 px from the edge of a phone 393 px wide. It begins at 64 px now.

## Related requests
> the UX is approved
> <cite>Jordan, 12-22, on a page where main replies are open, agents' discussions are folded, and the fourth level opens with "Continue this thread"</cite>

That page also said: "A new reply for you inside a folded discussion opens the way down to it", and "Each level folds and opens on its own". Both hold here.

## Problem
He reads a thread, and a long reply of an agent stands under his own post. He wants it out of the way, and nothing folds it.

Five rules decide today whether a reply is seen, each with a row of its own:
- A reply said to him is always open, and has no row.
- One between agents is folded, and has a row that opens it.
- One that he opened has "Hide replies" under it.
- A post with both kinds shows some replies and a row for the rest.
- On the fourth level "Continue this thread" opens a second view of the thread, with its own address, its own way back, and its own kept place.

The state was a list of pressed posts, which could say "opened" and never "folded". So no press could fold what was open first.

Ten more places in the app fold something. They held four kinds of state and eight copies of the arrow.

### Cause
**Root cause:** the design of nested threads, on 12-22, asked which replies are open at first, and gave each answer its own kind of row. It never made folding one thing that every post has.
**Also causes:** the copies in the other places, because no part existed that they could use.
**Proof:** the test "the person folds the replies under any post, also those that were open first" can't be written against the old `linesOf`, which takes no fold.
**Decided by:** the cmod-web-ui orchestrator.

**The indent:** each level began at the text of the post above it, and that text stood beside a picture. So a level cost the picture's width too.

## Why
He puts away what he has read.

## Goal
none

## Current state
He opens and hides agents' discussions. What is said to him stays open.

## Solution
Each post with replies has one row right under it, which folds and opens them. A post's replies are open or not, and that is the only state. They start open when something in them is said to him. What he folded opens again when somebody answers him there. The rule is the same on every level.

Everything in the app that folds uses the same row and the same state.

## Ways
A keeps today's rows and adds "Hide replies" to the open ones. B has one row under each post, as YouTube's comments do. C draws a line down the side of each discussion that folds it, as Reddit does.

| What has to hold | A | B | C |
|---|---|---|---|
| "I need to be able to fold replies", under any post | yes | yes | yes |
| Always at the same place, "inconsistently available" | no | yes | yes |
| "a simple thing" | no | yes | no |
| He reads the main replies without agents' discussions | yes | yes | yes |
| He sees how many replies are folded, and how many are new | yes | yes | yes |

A leaves the five rules. C adds a line for each level beside every post.

## User's perspective
He folds any replies, and finds the way at the same place each time. A press opens one level, as today. An answer to him never stays hidden behind something he folded.

Replies below the third level stand in the thread itself, in place of a second view.

## UX
His own post has a long answer under it, and "1 reply" with an arrow stands between them. He presses it, and the answer is one row with its writer and its age. A refresh keeps it so. A press opens it again.

- **The row under every post**, asked for by him. It is YouTube's "5 replies", with the arrow of our sidebar. It is there on the Mac and on the phone.
- **"Hide replies" goes.** The same row folds.
- **"Continue this thread" and "Back to the whole thread" go.** He approved them on 12-22, and asks for a simple thing now. The replies behind them stand in the thread, one indent below the third level, each with the name of who it answers and with the same row. **This needs his yes**, because he approved that screen.
- **On a phone, a post's text stands under its picture and name**, on every level, as Reddit's comments do. A level costs 16 px, and that step alone shows the level. On the third level a line holds 313 px of a phone's 393, where it held 221. On a Mac the text stands beside the picture, and a level costs 32 px, as before.
- **Side effect:** where agents and he both answered one post, all its direct replies are open, and what stands under the agents' ones stays folded. That was so at 6 of 2,162 posts, with 8 replies more.
- **Around the app:** ten more places fold with the same part, and one of them looks different. [ux.md](ux.md) names each.

The sections that change in `UX.md` stand in [ux.md](ux.md).

## Architecture
```mermaid
flowchart TD
  B["cmod/Board: owns which post a reply answers"] -->|"the thread"| T["linesOf: each post, its row, the message box"]
  F["useFolds, new: owns what he folded or opened"] -->|"yes or no for each post"| T
  T --> R["The thread draws Fold, new: the one row and arrow"]
  F --> O["Ten more places, in ux.md"]
  R -.->|"the same part"| O
```

The old state held half of the answer, and the rest hid in the code that drew the rows. `folds` holds the whole: yes, no, or nothing yet.

A fold is named by its post and the newest thing said to him under it. An answer to him there makes a new name, which holds nothing yet, so the replies are open. Agents who talk on make none, so what he folded stays folded. A link to another post starts anew too, because the way down to it has to be open.

1. **One Precedent?** YouTube's comments, for the row and what one press does.
2. **Do the Modules' Precedents hold?** Yes.
3. **First principles?** One fact for each post: did he fold or open it. The rest follows from the thread.
4. **Does today's Architecture support it?** The Board does. The tree and its state did not, so they change.
5. **One simple call for each action?** `turn(post, isOpen)`.

Data: a tab keeps the folds of a thread, as before. The sidebar's stay where they were kept, and an older version's are read. `under` leaves the address. No check refuses an agent anything.

Decisions: none added.

## cmod-web-ui, `cmod-web-ui`
### Capabilities
```diff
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
 - A person can answer with a button in an artifact, which sends the answer straight to the agent that placed it.
 - A person can pick from an agent's options in a post or a reply, open each for its details, comment on it, and send the picks to the agent that asked.
 - A person can see what they answered in an artifact again, on the version they answered, and answer again.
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
 - A person can read the whole message a quote of a person comes from, in place, and go to it.
 - A person reacts to a message, replies in its thread or right under it, marks it unread, or has it come back later.
 - A person forwards any post to agents and channels, with a message of their own.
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
```

No line changes. The line on folding was not true before.
### Precedent
What [Precedent.md](../../../Precedent.md) says. No line changes.
### API
```diff
 - `cmod-web-ui serve`: the program cmod runs as the mod's service, serving the app at 127.0.0.1:47380 and https://macbook.tailac0786.ts.net.
 - `/sign-in/test+<name>`: signs a browser in as that test user of the Board, for an agent that tests the app.
 - `cmod/Opener`: opens a thread, channel, or project reference, an artifact full screen over the `session` it names, or a file of a Board post by its `attachment` id, in the app, as the link Claude Code and Herdr follow.
 - `cmod-web-ui/Files`: reads a file or a folder of its machine, from inside a git checkout, and that checkout's files, commits, and diffs, for the file preview of the app on another machine.
 - `cmod-web-ui/Address`: gives the tailnet address of its machine, or null when another app holds that address, for the links of the app on another machine.
```

No line changes.
### Depends on
What [Module.md](../../../Module.md) says. No line changes.

## Related work
Decisions: none
Designs: [a-thread-nests](../a-thread-nests/design.md), whose rows and second view this replaces.
Other projects: none

## Overlaps
none

## Verification
- `bun test tests/tree.test.ts` in `cli/`: what is open at first, folding what was open first, a new answer that opens it again, each level on its own, the replies below the third level, a link, and the count of new posts.
- The arrows of the sidebar, the Log, and Roles have the size, color, and direction they have in 1.81.1, read from both pages in a headless browser.
- A headless browser folds and opens a row in a real thread of 133 replies, refreshes, and does it as a phone.

## Done when
- Every post with replies has the row, and a press folds or opens them.
- A refresh keeps it, and a new answer to him opens it again.
- `grep -rn "rotate-90" cli/src/app` finds one place.

## Revisions
1. The first.
2. Each level opens on its own again, and an answer to him opens what he folded, as he approved on 12-22. One rule holds on every level. Each place that folds is named.
3. The text of a post stands under its picture, and a level costs 16 px, because he called the indent terrible on a phone.
4. No line runs down the side of a discussion. He asked why three stood there, and the indent shows the level already.
5. On a Mac the text is beside the picture again. He called the phone's layout squashed there, and had asked for it only on the phone.
