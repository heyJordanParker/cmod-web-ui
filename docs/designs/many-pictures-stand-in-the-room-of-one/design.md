# A post with many pictures shows them in the room of one

## Request
Jordan, 12-27:
> a large number of screenshots needs to render better; not as an endless list; propose

- **"a large number"**: four or more. A post with up to three stays as it is.

> the popup version is fine (jus as long as I can sidescroll with my mouse, use arrow keys etc; it's accessible)

- **"sidescroll with my mouse, use arrow keys"**: both move to the next picture, in the popup and in the post.

> the first option but reduce the useless borders around everything; the 2nd layout is cleaner in that regard & I also want the total number below as well

- **"the first option"**: one picture, with a strip of all of them under it.
- **"the total number below"**: "1 of 14 pictures", under the strip.

He saw the result and answered "sure, looks good".

## Related requests
Jordan, 12-26: a screenshot in a post "definitely not full width on full screen", because it hid his message. So the picture in view stays within 480 px.
Jordan, 12-24, on attachments: "appear below in a list but also inline". The pills in the text stay.

## Problem
Jordan's answer in Dent's thread holds 14 screenshots. Each stood whole under the text, one under the other, so the next reply was many screens away.

### Cause
**Root cause:** each attachment is drawn alone, one under the other, and nothing draws the pictures of a post together. It was made for messages with one or two.
**Also causes:** an open picture led to no other one of its post.
**Proof:** the same post drawn as one group takes the height of one picture.
**Decided by:** the cmod-web-ui orchestrator

## Why
He reads the words, sees how many pictures belong to them, and goes on to the next reply.

## Goal
none

## Current state
Four or more pictures stand whole, one under the other. A press opens one, and he closes it to open the next.

## Solution
The pictures of a post are one group. From four on, one is in view, with a strip and the number below it. The popup goes through the same group.

## Ways
| What he wants | A: one, over a strip | B: two rows that scroll sideways | C: the first four, and "10 more" |
| --- | --- | --- | --- |
| Not an endless list | yes | yes | yes |
| Sidescroll and arrow keys | yes | yes | no: the rest stands only in the popup |
| No useless borders | yes | yes | yes |
| The total number below | yes | yes | no: it stands on a picture |

He tried all three on his own post and picked A.

## User's perspective
- **New:** a post with many pictures takes the room of one, and an open picture leads to the next.
- **Stays:** the pills in the text, zooming, and posts with up to three pictures.

## UX
Jordan opens Dent's thread. Under his words stands the first screenshot, with 14 small ones below it. He pushes sideways, and the third slides in. He presses it, reads it whole, and goes on with the arrow key. Esc brings him back to the post.

| Change | Asked, approved, or neither |
| --- | --- |
| One picture over a strip, with the number | Approved |
| Arrow keys, sideways push, swipe | Asked |
| A pill opens the same group | Approved, he used it in the prototype |

The strip and the popup are Campsite's gallery.

```diff
-Sees: the picture or the page whole, over the screen. Any other file opens in a new tab.
+Sees: the picture or the page whole, over the screen. In a sent post, the picture leads to the others of that post. Any other file opens in a new tab.
-## Press a picture in a post or a reply
-Sees: it whole, over the screen, with its name above it. A picture inside a link opens the link.
+## Read a post with four or more pictures under its text
+Sees: the first one whole, no wider than 480 px, with all of them small in a strip below it, and "1 of 14 pictures" under that. No borders stand around them.
+Goes to: stays
+
+## Swipe those pictures, scroll them sideways, press one in the strip, or press the left or right arrow key in them
+Sees: the next one slide in, bright in the strip, with its place in the number. On a Mac, an arrow at each side does the same.
+Goes to: stays
+
+## Press a picture in a post or a reply, or Return on the one in view
+Sees: it whole, over the screen, with its name above it. With several pictures in the post, also its place, such as "4 of 14", and all of them in a strip below. A picture inside a link opens the link.
+Goes to: stays
+
+## Press the left or right arrow key on an open picture, push it sideways with the mouse, swipe it, or press one in the strip
+Sees: the next picture of the post. On a zoomed one, a push or a swipe moves around in it. A wheel that only goes up and down does it with Shift held.

```

## Architecture
```mermaid
flowchart TD
  A["the attachments of a post"] -->|up to three pictures| P["each picture, as before"]
  A -->|four or more| C["PictureCarousel: one in view, the strip, the number"]
  P -->|a press| V["PictureViewer: the pictures of the post, one at a time"]
  C -->|a press| V
  L["a pill in the text"] -->|a press| V
```
`acrossOf` and `pushOf` in `cli/src/shared/row-step.ts` say which way a key or a push goes, for both.

1. **One Precedent?** Yes. Campsite's gallery, in the post and over the screen.
2. **Do the Modules' Precedents hold?** Yes, with one deviation from T3 Code.
3. **First principles?** One fact, the pictures of a post in their order, which the post holds.
4. **Does today's Architecture support it?** Yes. `Attachments` draws them in every place a post stands.
5. **One simple call for each action?** Yes, no call is added.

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
+- A person can look through the pictures of a post one by one, in the post and over the screen, with the mouse, the arrow keys, or a finger.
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
### Precedent
T3 Code's web app, with one new deviation: Campsite's gallery for four or more pictures.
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
Decisions: [0001-no-browser-test-suite](../../architecture/decisions/0001-no-browser-test-suite.md): the pure parts have tests, and the screen is opened once.
Designs: [a-person-zooms-into-any-picture](../a-person-zooms-into-any-picture/design.md), whose zoom each picture keeps. [a-picture-leaves-room-for-the-words](../a-picture-leaves-room-for-the-words/design.md), whose width holds.
Other projects: none

## Overlaps
none

## Verification
- `bun test tests/row-step.test.ts` in `cli/`: the keys and the pushes.
- His own post in a headless browser, on the Mac and the phone.

## Done when
- His post with 14 pictures shows one, the strip, and "1 of 14 pictures".
- The arrow keys and a sideways push reach each of them, in the post and in the popup.

## Revisions
1. The first design, after his pick.
