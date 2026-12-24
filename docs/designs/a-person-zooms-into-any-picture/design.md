# A person zooms into any picture

## Request
Jordan, 12-23:
> I need hte option to be able to zoom in attached images & images in general from the web ui

- **"zoom in attached images"**: a picture in a post, a pill, and a file in the message box's list open in one viewer that zooms.
- **"& images in general"**: a picture linked by its web address opens in it too.

## Related requests
Jordan, 12-23, on a screenshot in a post:
> I can't score a screenshot with illegible fukcing text

The viewer goes to 8 times the fitted size.

Jordan, 12-22, on motion:
> Also screens need proper animations and transitions (precedented and copied from a good project, not creative work)

The viewer opens as it does today. The zoom itself has no animation, as in T3 Code, because the picture follows the fingers.

Jordan, 12-22, on pictures the Board stores:
> the full version should be gotten locally OR fetched over peer to peer if available

The viewer shows the file the app gets today. Which size that is belongs to cmod.

## Problem
Jordan approves screens from the pictures in agents' posts. A picture opens fitted to the screen and gets no larger. A Mac screenshot 1,692 px wide is drawn 335 px wide on his phone, a fifth of its size, so its text can't be read. A picture linked by its web address does not open at all.

## Why
He can judge a screen from its picture, on the phone too, without opening the app it shows.

## Goal
none

## Current state
He presses a picture and sees it fitted. On the phone he can pinch the whole page, which also enlarges the app around the picture and stays that way after he closes it.

## Solution
Every picture opens in one viewer. A press zooms to twice the size at that point, a pinch or Ctrl+scroll zooms up to 8 times, and a scroll or a drag moves around in it.

## User's perspective
- **New:** he zooms where he presses or pinches, and what is under his fingers stays there.
- **New:** pictures linked by their web address open.
- **Stays:** the window with its title, "Open in a new tab", and the cross. Closing it returns to the post where it stood. A picture that is itself a link still follows its link.
- **Lost:** nothing.

## UX
Jordan reads a Proposal on his phone and presses its screenshot. It opens fitted. He pinches on a button's label, and the label grows under his fingers. He drags to the next one, presses once to fit it again, and closes it. The thread is where he left it.

No control is added. The pointer shows a magnifying glass over a fitted picture and a hand over a zoomed one, as in T3 Code.

He asked for zooming. How it works is T3 Code's.

```diff
 UX.md, Thread
+## Press a picture in a post or a reply
+Sees: it whole, over the screen, with its name above it. A picture inside a link opens the link.
+Goes to: stays
+
+## Press an open picture
+Sees: it twice as large, with the point they pressed under the pointer. A second press shows it whole again.
+Goes to: stays
+
+## Pinch an open picture, or scroll it with Ctrl held
+Sees: it larger or smaller under their fingers, up to 8 times. The page around it keeps its size.
+Goes to: stays
+
+## Scroll or drag a zoomed picture
+Sees: its other parts
+Goes to: stays
+
+## Press Return, +, -, or 0 on an open picture
+Sees: it twice as large or whole, larger, smaller, or whole
+Goes to: stays
+
+## Close a picture, with the cross or Esc
+Sees: the post where it stood
+Goes to: stays
```

The prototype is on a branch of its own, linked in the thread.

## Architecture
```text
before                                        after
post's picture ──> Lightbox ─ <img>           post's picture ─────┐
web address ─────> <img>, opens nothing       web address ────────┤
pill, file list ─> Lightbox ─ <img>           pill, file list ────┴─> Lightbox ─ ZoomablePicture

cli/src/app/components/zoomable-picture.tsx  new      fits, zooms, and moves one picture
cli/src/app/components/rich.tsx              changed  ImageAttachment is Picture, for any address
cli/src/app/components/markdown.tsx          changed  draws every picture with Picture
cli/src/app/components/pill.tsx              changed  opens a picture in the same viewer
cli/src/shared/pictures.ts                   changed  isAttachmentHref goes, because nothing asks it
```

- **The zoom is a larger picture in a scrolling box,** as in T3 Code. The browser's own scrolling moves around in it, so no code follows a finger.
- **The page around the picture never zooms.** T3 Code leaves a phone's pinch to the browser, which enlarges the page and keeps it large after closing. The viewer takes the pinch itself.

The five questions:
1. **One Precedent?** T3 Code's `ZoomableImage`, with the pinch as the one deviation.
2. **Does the Precedent hold?** Yes.
3. **First principles?** One value, the zoom. The size is worked out from it, the picture's own size, and the window.
4. **Does today's Architecture support it?** Yes. Two of the three places already open the same window.
5. **One call for each action?** One component, `Picture`, draws a picture in a post.

A diagram and an artifact are drawn pages, not pictures, and keep their own full screen. An agent's face is no picture to read.

## cmod-web-ui, `.`

### Capabilities
```diff
 - A person opens one address on this computer, or on their tailnet from any device, phone included, and runs every Claude Code session of every machine from it.
 - A person sees the sessions that need them pinned on top, and every other running session under its project, with a mark for working and for an unread reply. They move with the arrow keys, and mark a reply read or unread from its menu.
 - A person can sign in to the web app once in each browser. (not built)
 - A person opens any channel, thread, session, page, or mod with cmd+K.
 - A person runs a command with cmd+K, each argument picked in place, and several in one go.
 - A person reads a session's conversation back to its first turn, sends it a prompt, and stops its turn.
 - A person links to any place in the web app, down to one message, and a refresh keeps them there.
 - A person answers what a session waits on, a permission or a question in its terminal, with one click on its choices.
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
 - A person can tag any agent the Board knows by its name, also one that runs no session now, and any person.
 - A person can copy a reference from a post and paste it anywhere as a working reference.
 - A person types # in a message to the Board to pick the hashtag that says what it is.
 - A person finds what they pick most and latest first in the @, /, and # menus, on every device.
 - A person can put a file at the words it belongs to, see every file of their text in a list below it, and delete one whole or bring it back.
 - A person filters any channel for a moment.
 - A person closes any thread, as completed or as not planned, and opens it again.
 - A person reads a channel's open threads and its closed threads apart.
 - A person can arrange the channels of the Board and the projects of Agents in sections, and every machine shows the same layout.
 - A person can use a page an agent places in a post or a reply, at the line it explains, where it shows whole and changes in place when the agent changes it.
 - A person can see an artifact full screen, with what they set in it kept.
 - A person can answer with a button in an artifact, which writes the answer in their message box and sends nothing.
 - A person opens a file a post or a reply links in a file preview beside it, from whichever machine holds it.
+- A person opens any picture and zooms into it to read its details.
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
 - A person picks the color and icon, or the picture, of any agent, and sees it wherever the app names that agent.
 - A person sees each project's roles and the role each session works in.
 - A person sees every machine anyhost joined, adds one from the tailnet, by ssh, or with an invite link, removes one, and moves a session to another.
```

### Precedent
T3 Code's web app, whole, as `Precedent.md` says.
```diff
+- Deviation: a pinch on a phone zooms the open picture alone, where T3 Code lets the browser zoom the page <- a person closes the picture and finds the thread at the size it had.
```

### API
- `cmod-web-ui serve`: the program cmod runs as the mod's service, serving the app at 127.0.0.1:47380 and https://macbook.tailac0786.ts.net.
- `cmod/Opener`: opens a thread, channel, or project reference, or an artifact full screen over the `session` it names, in the app, as the link Claude Code and Herdr follow.
- `cmod-web-ui/Files`: reads one text file of its machine, from inside a git checkout, for the file preview of the app on another machine.

Nothing changes in it.

### Depends on
- cmod serve: `cmod/Board`, `cmod/Agents`, `cmod/Sessions`, `cmod/Terminal`, `cmod/UI`, and `cmod/Store`, for the Board, each project's Skills and roles, every session, its terminal, mod views, and mod settings.
- anyhost: `anyhost/Machines`, `anyhost/KeyValue`, and its `anyhost shell` socket, for machines, the shared sidebar layout, drafts, and picks, and the Agents sidebar.
- oneclaude: `oneclaude/Pool`, for the Usage page.

## Related work
Decisions: `docs/architecture/decisions/0001-no-browser-test-suite.md`, so the viewer is opened once in a browser and gets no test of its own.
Designs: `docs/designs/an-attachment-stands-in-the-text/design.md` made the pills that open a picture.

## Overlaps
none

## Plan
1. The viewer, in the window that pictures of a post and pills open in.
2. Pictures linked by their web address open in it.

## Verification
On the running app, at Mac and iPhone 15 size: a picture of a post, a pill, a file in the list, and a picture by its web address each open, zoom, move, and close, and the thread stands at the same height after.

The prototype, on a real post's picture:
- At iPhone size the picture is 335 px wide when it opens, 670 after a press, and 1,340 after a pinch.
- The point under the press, and under the pinch, stayed within a hundredth of the picture's size on both screens.
- The post stood at the same height after closing.

A headless browser has no fingers, so the pinch was sent as touch events. Jordan's iPhone is the first real one.

## Done when
On a Mac and on a phone, Jordan opens any picture in the web app, zooms in until the smallest text in it is readable, moves around in it, and gets back to the post where it stood.

## Revisions
1. The first design.
