# An artifact keeps what you typed and picked in it

## Request

> "A reload of the page loses what you typed, so send before you leave it. The web app gives a page no storage."

A page has storage, and the warning goes.

> FOR FUCKS SAKE. I JUST LOST A FUCKTON OF WORK.

What he types is stored at each letter.

> AND I DIDN't RELOAD I JUST OPENED A DIFFERENT F*CKING THREAD OT MESSAGE THERE

It is there when he comes back from another thread, and after a reload.

> PROPOSE A F*CKING FIX FOR ARTIFACTS FOR FUCKS SAKE YOU AND YOUR HALF-ASSED F*CKING ARHCITECTURE LEFT & FUCKING RIGHT.
> (SEPARATELY)
> <cite>Jordan, 12-25</cite>

It holds for every artifact, at the one place that draws them all, in a Proposal of its own.

## Related requests

> our artifacts should be more like live widgets […] not just file embeds.
> <cite>Jordan, 12-22</cite>

> make sure this proposal takes in to account that we have TWO f*cking consumers of artifacts & how can we best serve BOTH
> <cite>Jordan, 12-23</cite>

A terminal shows an artifact as a picture and opens the web app to use it, so storage in the web app serves both.

## Problem

Jordan voted and wrote notes in a page of 74 answers. He opened another thread to write there. When he came back, every vote and note was gone. A reload, a new version of the page, a switch between light and dark, and a second device lose them too. The reply box under that same post keeps his words through all of these. Three more pages an agent gave him collect votes, and one has a filter his answer depends on. All lose what he set.

### Cause

The app draws a page in a sandboxed frame and removes the frame with its thread. The sandbox gives the frame no address of its own, so the browser refuses it `localStorage`. The vote page did call `localStorage.setItem` at each letter. The refusal threw, and the page swallowed it.

With it taken away: the same published page, unchanged, in the web app with this design. A vote and two notes stood there after another thread, after a reload, in light colors, and in a second browser at phone width.
With it back: the same steps in 1.69.1. After another thread the vote and both notes were gone.

## Why

A person can answer a long page over a day, between other threads, and on whichever device is at hand.

## Goal

none

## Current state

An artifact holds what a person set only while its thread stays open, on that one device.

## Solution

A page's `localStorage` works. The app keeps what a page stores where it keeps the drafts of the message boxes, so it survives and travels as they do. `cmod artifacts publish` refuses a page that collects input and never stores it.

## User's perspective

They leave a page at any moment and lose nothing. A new version of a page no longer empties it. They give up nothing. What they typed before this ships is not back: the frame held the only copy.

## UX

1. Jordan reads answer A in the vote page, presses "Pick A as a favorite", and writes "Too long, but the drawing helps" in its note.
2. He opens another thread and replies there.
3. He goes back. A is still his favorite, and the note stands in its box.
4. On the phone he opens the same thread. The vote and the note are there, and he goes on.
5. The agent publishes a new version while he types. The page waits. Once he leaves it, the new version stands there with his votes and notes.

No control is added, moved, or removed. He asked for steps 2 and 3. Steps 4 and 5 are what his message box and "changes in place" already do, now also for the page.

```diff
 UX.md, Thread
+ Come back to an artifact they typed or picked something in, after another thread, a reload, or on another device
~ Have an agent publish a new version of an artifact they look at    it holds what they typed, and no longer starts anew
```

## Architecture

```diff
  ArtifactView
    └ framedPage                     the page, in the app's colors
+       ├ pageStore                  its localStorage: starts with what was stored, tells the app of each change
        └ a sandboxed frame          still no address, so it reads nothing of the app
+           └ artifact.stored ──> useDrafts, the draft `page:<artifact id>`
                                     ├ this browser's own store
                                     └ PUT /api/drafts ──> anyhost/KeyValue ──> every device
```

**The fault.** The app removes the frame at will and was built as if the frame held nothing. The rule: whatever a person enters belongs to the drafts, and a frame or a box only draws it.

**The artifact's id comes from the app, never from the page.** So a page reads and writes its own draft alone.

**What a page stores by itself as it loads is not kept.** Only a page the person pressed or typed in changes its draft. Without that, a page that stores its empty start on the phone would replace the Mac's notes before they arrive.

**Two copies of a page.** The newest change wins, as for a message box. A copy nobody works in draws anew one second after the last change, hidden behind the old one until it is ready. A copy in use never changes under the person.

**A page can store 200,000 characters.** More throws `QuotaExceededError`, as a browser does. Without a limit one page could fill the browser's 5 million characters, which hold the message drafts too. The vote page stores about 1,000.

**The check that refuses an agent.** `cmod artifacts publish` refuses a page that has a field, or whose `artifact.reply` words are put together from what the person set, when the page never uses `localStorage`. The message gives the line to add. Of the 12 published pages it would have refused five, among them all three earlier vote pages. A button with fixed words, such as "Add the index", passes. It can't tell that a page stores everything it should. That stays with the agent, which `cmod artifacts --help` tells.

**Speed.** A letter costs one message and one write of the page's own data, on the path a message box uses for each letter.

1. **One Precedent?** The web's own `localStorage`, whole: its calls, its error, its life across versions. Agents write it already.
2. **Do the Precedents hold?** T3 Code's web app holds with one deviation. Its frames have the same sandbox and no store.
3. **First principles?** One fact: what the person entered, stored once per artifact. All drawn copies are worked out from it.
4. **Does today's Architecture support it?** Yes. The drafts already keep, sync, and merge text by key.
5. **One call for each action?** Yes. A page has the browser's calls and learns nothing of ours.

Data: one draft for each artifact a person used. Decisions: none.

## cmod-web-ui, `cli`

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
  - A person can format a message while they write it, with headings, bold, italic, struck through, code, lists, quotes, and links.
  - A person can paste text from any app with its formatting kept.
  - A person filters any channel for a moment.
  - A person closes any thread, as completed or as not planned, and opens it again.
  - A person reads a channel's open threads and its closed threads apart.
  - A person can arrange the channels of the Board and the projects of Agents in sections, and every machine shows the same layout.
  - A person can use a page an agent places in a post or a reply, at the line it explains, where it shows whole and changes in place when the agent changes it.
  - A person can see an artifact full screen, with what they set in it kept.
+ - A person finds what they typed and picked in an artifact there again, on every device, until they change it.
  - A person can answer with a button in an artifact, which writes the answer in their message box and sends nothing.
  - A person opens a file a post or a reply links in a file preview beside it, from whichever machine holds it.
  - A person opens any picture and zooms into it to read its details.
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

T3 Code's web app, with Slack for the Board.

```diff
+ Deviation: an artifact keeps what a person typed and picked in it, as a website does with `localStorage`, where T3 Code's visuals keep nothing <- a person answers an agent's page over hours, between other threads.
```

### API

```diff
  - `cmod-web-ui serve`: the program cmod runs as the mod's service, serving the app at 127.0.0.1:47380 and https://macbook.tailac0786.ts.net.
  - `cmod/Opener`: opens a thread, channel, or project reference, an artifact full screen over the `session` it names, or a file of a Board post by its `attachment` id, in the app, as the link Claude Code and Herdr follow.
  - `cmod-web-ui/Files`: reads one text file of its machine, from inside a git checkout, for the file preview of the app on another machine.
  - `cmod-web-ui/Address`: gives the tailnet address of its machine, or null when another app holds that address, for the links of the app on another machine.
+ In an artifact: `localStorage`, kept for that artifact on every device
```

### Depends on

- cmod serve: `cmod/Board`, `cmod/Agents`, `cmod/Sessions`, `cmod/UI`, and `cmod/Store`, for the Board, each project's Skills and roles, every session and the question it waits on, mod views, and mod settings.
- anyhost: `anyhost/Machines`, `anyhost/KeyValue`, and its `anyhost shell` socket, for machines, the shared sidebar layout, drafts, and picks, and the Agents sidebar.
- oneclaude: `oneclaude/Pool`, for the Usage page.

## cmod, `cmod`

### Capabilities

```diff
  An agent publishes a page or a Markdown document as an artifact, and a newer version in its place.
+ An agent is told, before a person sees it, that a page loses what the person enters.
```
Every other line stays. cmod's orchestrator owns the wording and the build.

### Precedent

Unchanged.

### API

```diff
  cmod artifacts preview, publish, read, list, delete
~ publish    refuses a page that collects input and never uses `localStorage`
~ --help     says that a page keeps what a person enters with `localStorage`
```

### Depends on

This release of cmod-web-ui, so no agent is told to use a store that isn't there.

## Related work

Decisions: none.
Designs:
- [an-agent-shows-a-live-page](../an-agent-shows-a-live-page/design.md): this replaces its "What was set in the old one is gone", its loss at a switch between light and dark, and its sentence that cmod gives a page no way to save.

## Overlaps

none

## Plan

1. cmod-web-ui: the store and its draft. Every page that already uses `localStorage` keeps its input, the vote page included.
2. cmod: the refusal and the help line.

## Verification

- `bun test tests/artifacts.test.ts` in `cli/`: what was stored is there, each change is told whole, the limit, and a stored `</script>`.
- In a headless browser, on the published vote page: vote, type, open another thread by a press, and come back. Then a reload, light colors, a second browser at phone width, a new version while typing, and a second open device.

## Done when

- A vote and a note in a published page stand there after another thread, a reload, and a new version, and on the phone.
- `cmod artifacts publish` refuses a page with a field and no `localStorage`.

## Revisions

1. The first design.
