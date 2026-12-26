# A quote of your message shows its real lines, and opens the rest

## Request
> Plus the quote is partial & shows me insufficient context.
>
> can we get those quotes to be rich in the web app? for them to show a range of lines from my actual message but also have a way to expand that to the full message with a click. And jump to it via cmd click or something.
> <cite>Jordan, 12-25</cite>

- **"the quote is partial & shows me insufficient context"**: an agent's quote is text it typed, which left out words and lines of his. The web app draws his own lines in its place.
- **"rich in the web app"**: the web app alone changes. Claude Code and Herdr draw the typed quote as today.
- **"a range of lines from my actual message"**: each line of his message that the quote takes words from, whole, read from the message itself.
- **"expand that to the full message with a click"**: a press on the quote opens the whole message in its place.
- **"jump to it via cmd click or something"**: a press with ⌘ held goes to the message in its thread. A phone has no ⌘, so the name under the quote goes there too.

## Related requests
> I should be able to AND I should be able to quote that text in my reply from selected text.
> <cite>Jordan, 12-22</cite>

> WHY? THIS IS OVERENGINEERED AS F*CK. THIS IS SIMPLY A F*CKING QUOTE.
> <cite>Jordan, 12-23, on an earlier design in which quoting an agent told that agent</cite>

A quote stays Markdown's `>`, and nobody is told of it.

## Problem
Jordan reads replies that open with a quote of what they answer. When the quote leaves words out, he has to find his own message to know what he asked. On 12-25 he voted on such a post and wrote that its quote lacked context. In the three days from 12-24, agents wrote 2,554 quotes. How often he goes looking is unknown.

### Cause
1. Jordan read a reply whose quote held one part of his message, and nothing on the screen opened the rest.
2. The web app draws a quote as the text its writer typed, and knows nothing of the message it repeats.

**Root cause:** a quote is only typed text, and nobody decided that the web app connects it to its message.
**Also causes:** nothing. "quote" was searched in every design's Cause and on the Board.
**Proof:** the request's own quote on the Board leaves out his tag of Jarvis and three paragraphs. With this design the same post shows his lines, and a press opens the rest.
**Decided by:** the cmod-web-ui orchestrator

## Why
He reads what he asked at the place where it is answered.

## Goal
none

## Current state
A quote stands as its writer typed it, with a source such as "Jordan, 12-25" that is plain words, or a chip when it names a post.

## Solution
The web app finds the message a quote repeats by the quote's words, and draws that message's lines in place of the typed ones. A press opens the whole message there, and a press with ⌘ held goes to it.

## User's perspective
He sees his real lines, also when an agent cut them, and reads the rest without leaving the reply. Agents write quotes as before. The source an agent typed, such as "you, 12-25", gives its place to his name and the message's age.

## UX
Jordan reads the reply to his vote. The quote on top shows his two paragraphs whole. He presses it, and his whole message stands there, the quoted lines bright and the others grey, so he sees what the reply took. He presses again, and reads on. When he wants the replies around his message, he presses the quote with ⌘ held.

- **Asked for:** the lines, the press that opens, and the press with ⌘ that goes.
- **Details these can't work without:** "Show more" and "Show less", which show that a press opens it. The name and age, which show whose message it is and are the way there on a phone. A press that ends a selection opens nothing, so quoting from a quote still works.
- **A fault this meets:** Markdown takes a line written right under a quote into the quote. With the real lines in its place that line would be lost, so it stands under the quote, as its writer meant.

Copied from Slack's shared message: the bar at the left, the text, "Show more", and the line under it that goes to the message. They show in a thread, a channel, and a direct message, on the Mac and the phone. No control goes.

```diff
+## Read a quote of a person's message
+Sees: the lines of that message the quote takes, each whole, as the message draws them, also when the writer cut or shortened them. "…" stands where lines between them are left out. Under them stand who wrote it and its age, in the place of the source the writer typed, and "Show more" when the message holds more. A quote whose message is not found, and one of an agent, stands as its writer typed it.
+Goes to: stays
+
+## Press a quote of a person's message, or "Show more" under it
+Sees: the whole message in its place, with the quoted lines bright and the others grey. A second press, or "Show less", shows only the quoted lines again. A press that selects text changes nothing.
+Goes to: stays
+
+## Press a quote with ⌘ held, or the name and age under it
+Sees: the quoted message in its own thread, highlighted
+Goes to: the thread
```

## Architecture
```mermaid
flowchart TD
  subgraph before
    A["a post's text"] --> B["the quote as typed"]
  end
  subgraph after
    C["a post's text"] --> D["the quote's words and the post its source names"]
    D --> E["lib/quoted.ts: finds the message, and its lines"]
    F["the thread the page holds, and the posts it links"] --> E
    E --> G["components/post-quote.tsx: draws the lines, the whole message, or the quote as typed"]
  end
```

The message is the post the quote's source names, else the post the reply answers, else the newest message of a person before it in the thread that holds all the quote's words. Two words or fewer count only in the first two. When no message holds every word, the quote stands as typed, so no quote shows words nobody quoted.

It was run on the 2,554 quotes of the three days:
- 1,219 found their message, 1,180 of them as one run of lines.
- 24 name a post that does not hold their words, and stay as typed.
- 89 name a post outside the copy the run used, so the run does not judge them.
- 1,222 name no post and repeat no message of a person in their thread: quotes of agents, words he typed in a terminal, and his posts in other threads. An earlier count over the same days found about 412 of these in other threads.

In the five longest threads the search took at most 10 ms of processor time for a whole thread.

1. **One Precedent?** Yes, Slack, which the Board copies.
2. **Do the Modules' Precedents hold?** Yes.
3. **First principles?** One fact is needed, which message a quote repeats, and the words and the source already say it. So nothing is stored.
4. **Does today's Architecture support it?** Yes. The page holds the thread, and loads each post it links with it.
5. **One simple call for each action?** Yes, no call is added.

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
+- A person can read the whole message a quote of a person comes from, in place, and go to it.
 - A person reacts to a message, replies in its thread or right under it, marks it unread, or has it come back later.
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
T3 Code's web app, with the Board copied from Slack. No deviation is added.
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

No line changes.

## Related work
Decisions: [0005](../../architecture/decisions/0005-each-fact-has-one-owner.md), one owner per fact: the message alone holds its words.
Designs: [a-reply-quotes-a-post](../a-reply-quotes-a-post/design.md), whose quotes in the message box stay as they are, and [one-renderer-for-every-text](../one-renderer-for-every-text/design.md), whose one reader also reads the quotes.
Other projects: dotfiles is asked to have a Proposal's quote name its post, as every other quote of ours must. That finds the messages of other threads, and this design works without it.

## Overlaps
none

## Verification
- `bun test tests/quoted.test.ts` in `cli/`: 9 pass.
- The post of the request in a headless browser: the quote holds his tag of Jarvis, a press shows the whole message, a second press folds it, and a press with ⌘ goes to it.
- The same press on a phone's width.

## Done when
- A quote of his message shows the lines it takes, a press opens the whole message in place, and a press with ⌘ held goes to it in its thread.

## Revisions
1. The first design.
