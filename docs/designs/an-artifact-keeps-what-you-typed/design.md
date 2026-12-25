# An artifact keeps what you typed and picked in it

## Request

> "A reload of the page loses what you typed, so send before you leave it. The web app gives a page no storage."

A page has storage, and the warning goes.

> FOR FUCKS SAKE. I JUST LOST A FUCKTON OF WORK.

What he entered in the page he used is kept at each letter.

> AND I DIDN't RELOAD I JUST OPENED A DIFFERENT F*CKING THREAD OT MESSAGE THERE

Every page, whatever its agent wrote, is as he left it when he comes back from another thread on the Mac. A page that stores what he enters also has it after a reload and on the phone.

> PROPOSE A F*CKING FIX FOR ARTIFACTS FOR FUCKS SAKE YOU AND YOUR HALF-ASSED F*CKING ARHCITECTURE LEFT & FUCKING RIGHT.
> (SEPARATELY)
> <cite>Jordan, 12-25</cite>

It holds for every artifact, at the one place that draws them all, in a Proposal of its own.

## Related requests

> our artifacts should be more like live widgets […] not just file embeds.
> <cite>Jordan, 12-22</cite>

> make sure this proposal takes in to account that we have TWO f*cking consumers of artifacts & how can we best serve BOTH
> <cite>Jordan, 12-23</cite>

> the point is that the artifact should be an INTERACTIVE thing where I can click around & SEE things visually
> <cite>Jordan, 12-19</cite>

> agents need a programmable surface that they can edit & we can render with our various UIs
> <cite>Jordan, 12-22</cite>

So the store belongs to cmod's page, which every client draws, and not to the web app.

> also enrich your artifacts; add hovers/tooltips/clicks effects & let me progressively find this data inside them.
> <cite>Jordan, 12-24</cite>

A tab he opened or a filter he set in a page is something he entered too.

> DO add a note for me to write comments on various options, so you can more easily get nuanced feedback outside of option X is the best.
> <cite>Jordan, 12-24</cite>

So one page holds many answers, and each is kept as an answer of its own.

A terminal shows an artifact as a picture and opens the web app to use it, so storage in the web app serves both.

## Problem

Jordan voted and wrote notes in a page of 74 answers. He opened another thread to write there. When he came back, every vote and note was gone. A reload, a new version of the page, a switch between light and dark, and a second device lose them too. The reply box under that same post keeps his words through all of these. Three more pages an agent gave him collect votes, and one has a filter his answer depends on. All lose what he set.

### Cause

The app draws a page in a sandboxed frame and removes the frame with its thread. The sandbox gives the frame no address of its own, so the browser refuses it `localStorage`. The vote page did call `localStorage.setItem` at each letter. The refusal threw, and the page swallowed it.

With it taken away: the same published page, unchanged, in the web app with this design. A vote and two notes stood there after another thread, after a reload, in light colors, and in a second browser at phone width. With its `localStorage` taken out, the page still held its vote and note after another thread and in light colors.
With it back: the same steps in 1.69.1. After another thread the vote and both notes were gone.

## Why

A person can answer a long page over a day, between other threads, and on whichever device is at hand.

## Goal

none

## Current state

An artifact holds what a person set only while its thread stays open, on that one device.

## Solution

An artifact behaves as a page in a browser tab. Three parts, each from the browser:

1. A page a person used stays loaded when its thread closes, as a tab in the background does. This needs nothing from the page's agent.
2. A page's `localStorage` works, as on every website. The app keeps it with the drafts of the message boxes, so it survives a reload and reaches the phone.
3. A switch between light and dark recolors the loaded page, and never loads it again.

## User's perspective

They open another thread in the middle of a page and lose nothing, in every page, old or new. That holds in every browser but Safari.

A page whose agent never stores what they enter is still empty after a reload, after a new version, on a second device, and in Safari on the phone after another thread. Its answers live only in the page's own code, and nothing outside can read them. The agent is told at `cmod artifacts publish`.

What they typed before this ships is not back. The frame held the only copy.

## UX

1. Jordan reads answer A in the vote page, presses "Pick A as a favorite", and writes "Too long, but the drawing helps" in its note.
2. He opens another thread and replies there.
3. He goes back. The page is as he left it, with the note in its box.
4. On the phone he opens the same thread. The vote and the note are there, and he writes five more notes.
5. Back on the Mac, the cursor still stands in the first note. The page shows the five notes. If the Mac was asleep and he types before the news arrives, his letter and the five notes are all kept.
6. He presses "Write my votes", and sends the message. The page still holds his votes. He can change one and answer again.
7. The agent publishes a new version while he types. The page waits. Once he leaves it, the new version stands there with his votes and notes.

No control is added, moved, or removed. He asked for steps 2 and 3. The others are what his message box and "changes in place" already do, now also for the page.

```diff
 UX.md, Thread
+ Come back to an artifact from another thread, in any browser but Safari
+ Come back to an artifact that stores what they enter, after a reload, in Safari, or on another device
+ Send what a button of an artifact wrote in the message box    the page keeps its words and picks
+ Switch between light and dark with an artifact in view    it keeps what they set
~ Have an agent publish a new version of an artifact they look at    it holds what the page stored, and no longer starts anew
```

## Architecture

```diff
  cmod: artifactPage(html, theme, stored)     every client draws a page with it
    ├ artifact.reply, artifact.size
+   ├ localStorage         starts with `stored`, tells the client `artifact.stored` at each change
+   └ artifact.theme       the client sends new colors to a loaded page
  cmod-web-ui: ArtifactView
    ├ Frame                shows one loaded page
+   ├ pages.ts             keeps a used page loaded while nothing shows it
+   └ useDrafts, the draft `page:<artifact id>`
+       └ withChanged      puts only the changed answers into the draft
            ├ this browser's own store
            └ PUT /api/drafts, with the same withChanged ──> anyhost/KeyValue ──> every device
```

**The fault.** The app removes the frame at will and was built as if the frame held nothing. The rule: the app never throws away a page a person used, and what the page stores belongs to the drafts.

**A loaded page moves without loading again** by the browser's `moveBefore`, which Chrome has since version 133 and Firefox since 144. Safari has it unfinished behind a flag. There the frame is removed as today, and the page comes back with what it stored.

**One draft, many answers.** A page's draft is JSON. `withChanged(before, after, current)` compares what this copy held before the letter with what it holds after, and puts only the difference into the newest draft. So a copy that missed another device's news replaces none of it. The server does the same with what each device sends, and answers with the merged draft. Where both changed the same answer, the last change counts, as in a message box.

**When a copy is in use.** A person pressed or typed in it in the last 5 seconds. Another device's answers draw in it after that, also with the cursor still in a note. A new version waits longer, until they press or write elsewhere, as the accepted design of the live page says.

**What ends a draft.** Nothing but the person's own change. A button of a page only writes in the message box, so the app can't know that a page is finished, and a person who sent votes may correct one. A page that wants to start empty after its button calls `localStorage.clear()`. One draft is about 1,000 characters.

**The artifact's id comes from the app, never from the page.** So a page reads and writes its own draft alone.

**What a page stores by itself as it loads is not kept.** Only a page the person pressed or typed in changes its draft. Without that, a page that stores its empty start on the phone would replace the Mac's notes.

**A page can store 200,000 characters.** More throws `QuotaExceededError`, as a browser does. Without a limit one page could fill the browser's 5 million characters, which hold the message drafts too.

**What tells an agent.** `cmod artifacts publish` refuses a page that takes input and never uses `localStorage`, unless its agent says that nothing in it is worth keeping, such as a filter. The store it names is cmod's own, so the refusal is right for every client that draws `artifactPage`. It can't see a page that stores its votes and forgets its notes. Such a page still keeps its notes across threads by the first part.

**Rejected: the app presses and types everything again** when it draws a page. It would cover a page that stores nothing. It also votes in his name, and in a changed page it presses the wrong button without a sign.

**Speed.** A letter costs one message and one comparison of about 1,000 characters. A page kept loaded takes its memory until a reload, and only pages a person pressed or typed in are kept.

1. **One Precedent?** The browser itself, whole: a tab in the background stays loaded, and `localStorage` survives a reload.
2. **Do the Precedents hold?** T3 Code's web app holds with one deviation. Its frames have the same sandbox and no store.
3. **First principles?** Two facts: the loaded page, once, and what it stored, once for each artifact. The app holds both, and a thread only shows them.
4. **Does today's Architecture support it?** Yes. The drafts already keep and sync text by key.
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
+ - A person can come back from another thread to an artifact as they left it, in every browser but Safari.
+ - A person can find what an artifact stored of their words and picks there again after a reload, and on every device.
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
+ Deviation: an artifact stays as a person left it, as a page in a browser's tab does, where T3 Code's visuals keep nothing <- a person answers an agent's page over hours, between other threads.
```

### API

```diff
  - `cmod-web-ui serve`: the program cmod runs as the mod's service, serving the app at 127.0.0.1:47380 and https://macbook.tailac0786.ts.net.
  - `cmod/Opener`: opens a thread, channel, or project reference, an artifact full screen over the `session` it names, or a file of a Board post by its `attachment` id, in the app, as the link Claude Code and Herdr follow.
  - `cmod-web-ui/Files`: reads one text file of its machine, from inside a git checkout, for the file preview of the app on another machine.
  - `cmod-web-ui/Address`: gives the tailnet address of its machine, or null when another app holds that address, for the links of the app on another machine.
```

### Depends on

- `@cmodjs/core/artifacts.js`: `artifactPage` with what the page stored, and its messages.
- cmod serve: `cmod/Board`, `cmod/Agents`, `cmod/Sessions`, `cmod/UI`, and `cmod/Store`, for the Board, each project's Skills and roles, every session and the question it waits on, mod views, and mod settings.
- anyhost: `anyhost/Machines`, `anyhost/KeyValue`, and its `anyhost shell` socket, for machines, the shared sidebar layout, drafts, and picks, and the Agents sidebar.
- oneclaude: `oneclaude/Pool`, for the Usage page.

## cmod, `cmod`

### Capabilities

```diff
  An agent publishes a page or a Markdown document as an artifact, and a newer version in its place.
+ An agent's page keeps what a person enters with the browser's own `localStorage`, in every client that draws artifacts.
+ An agent is told, before a person sees it, that a page loses what the person enters.
```
Every other line stays. cmod's orchestrator owns the wording and the build.

### Precedent

Unchanged.

### API

```diff
~ artifactPage(html, theme, stored?)    `stored` is the JSON the page's `localStorage` starts with
+ artifact.stored { items }             a page tells its client all it stores, at each change
+ artifact.theme { style }              a client gives a loaded page new colors
~ cmod artifacts publish                refuses a page that takes input and never uses `localStorage`, unless its agent says it holds nothing worth keeping
~ cmod artifacts --help                 says that a page keeps what a person enters with `localStorage`, up to 200,000 characters
```

A client that gives nothing back, such as a terminal's picture, draws the page as today.

### Depends on

Nothing new. cmod names no client.

## Related work

Decisions: none.
Designs:
- [an-agent-shows-a-live-page](../an-agent-shows-a-live-page/design.md): this replaces its "What was set in the old one is gone", its loss at a switch between light and dark, and its sentence that cmod gives a page no way to save.

## Overlaps

none

## Plan

1. cmod: `artifactPage` with the store and the two messages, the refusal, and the help line.
2. cmod-web-ui: the kept page, the draft, and the merge, on that release.

## Verification

- `bun test tests/page-answers.test.ts tests/drafts.test.ts tests/artifacts.test.ts` in `cli/`: a letter typed in a copy that missed five notes keeps all five, two devices that both started empty, the same answer changed twice, a cleared answer, and what a page stores.
- In two headless browsers, the second at phone width and without `moveBefore`, as Safari: the published vote page, and the same page with its `localStorage` taken out. Vote, type, open another thread by a press, come back, switch to light colors, reload, write on the second device while the first misses the news, press the button that answers, and publish a new version while typing.
- On Jordan's iPhone, in Safari: another thread and back.

## Done when

- A page that stores nothing holds its vote and its note after another thread and in the other colors.
- A vote and a note in the published vote page stand there after a reload, after a new version, and on the phone.
- A letter typed on a device that missed the other's notes loses none of them.
- `cmod artifacts publish` refuses a page with a field and no `localStorage`, and publishes it once its agent says it holds nothing worth keeping.

## Revisions

1. The first design.
2. A used page stays loaded, whatever its agent wrote. Two devices merge answer by answer. The store belongs to cmod's page, so cmod depends on no client. What ends a draft is said.
