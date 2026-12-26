# Only Jordan signs in to the web app as Jordan

## Request
> we need a proper user system & for you to use a testing user, not mine
> <cite>Jordan, 12-22</cite>

- **"a testing user"**: the refusal names the link that signs an agent in as a test user.
- **"not mine"**: the live app refuses an agent's press on "Sign in as Jordan".

## Related requests
The Proposal of the sign-in, which Jordan approved with "Yes, build the sign-in.", says: "An agent that presses 'Sign in as Jordan', or that drives your own browser, still acts as you. A rule will refuse that press to agents."

## Problem
An agent tests the web app many times a day in a headless browser. One press on "Sign in as Jordan" makes that browser Jordan, so its next reply, reaction, or Done is his. No agent has been seen to do it. The sign-in went live tonight, and the Proposal promised the refusal with it.

### Cause
1. An agent that tests the web app presses "Sign in as Jordan", and is Jordan from then on. `POST /api/account` answered a headless browser and `curl` with the cookie of his account, in a test of today's code.
2. The route checks nothing about who sends the press.
3. The design of the accounts decided so. It leaves the refusal to a rule in dotfiles, and that rule reads only shell commands. `agent-browser click @e5` and `bun check.ts` do not say what they press.

**Root cause:** the server signs in whoever asks, and leaves the refusal to a rule that can't see the press. It stands in the route of the sign-in and in the design of cmod's accounts.
**Also causes:** nothing. I searched the Board and the designs of every project for this press and for acting as Jordan, and found only the accounts and the sign-in themselves.
**Proof:** the same test of the press ran on both. On main it was answered with 200 and Jordan's cookie. With the check in the route it is answered with 403 and no cookie.
**Decided by:** cmod-web-ui

## Why
Jordan can trust that a post under his name is his.

## Goal
none

## Current state
A headless browser or `curl` that sends the press is signed in as Jordan.

## Solution
The live app refuses the press when a program sent it, and says how an agent signs in instead.

## User's perspective
Jordan signs in as before, on each browser and phone. It is no lock, as he approved: an agent that writes the cookie itself, hides what its browser is, or drives his own browser still acts as him.

## UX
Jordan sees no change. An agent that presses the button reads the refusal where the page already says why a sign-in failed.

## Architecture
```mermaid
flowchart TD
  P["POST /api/account"] --> D{"a development copy?"}
  D -- yes --> S["signs in as Jordan"]
  D -- no --> A{"no Origin header, or a headless browser?"}
  A -- no --> S
  A -- yes --> R["403, names /sign-in/test+name"]
```

- **Refused: a request with no `Origin` header.** Each browser sends one with every POST, by the Fetch standard. `curl` and `fetch` in Bun send none.
- **Refused: a user agent with "headless" in it.** agent-browser's Chrome says `HeadlessChrome`.
- **Not used: a missing `Sec-Fetch-Site`, or a user agent with no browser name.** A browser may leave out the first at a plain `http` address, and an app on an iPhone's home screen may leave out the second, so either could lock Jordan out.
- **A development copy** is one started with `CMOD_WEB_UI_PORT`. The checks of cmod and of the web app sign in there.

1. **One Precedent?** Yes. The sign-in keeps its shape.
2. **Do the Modules' Precedents hold?** Yes.
3. **First principles?** One fact is needed, who sent the press, and the request holds it.
4. **Does today's Architecture support it?** Yes. The route that signs a browser in is the one place each press passes.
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
Designs: [cmod's accounts](https://github.com/heyJordanParker/cmod/blob/main/docs/designs/accounts/design.md), which gives the test user its account. The refusal it left to a rule stands in this app instead.
Other projects: none

## Overlaps
Dotfiles' rules keep nothing of this, because they never see the press.

## Verification
- `bun test tests/account.test.ts` in `cli/`: the live app refuses agent-browser and `curl`, a development copy takes both, and Safari on an iPhone signs in.
- The live app, after the push: `curl -X POST 127.0.0.1:47380/api/account` answers 403.

## Done when
- A shell call or a headless browser that signs in at the live app is refused, and reads the test user's link.
- The same call on a development copy signs in.
- Jordan's browsers sign in as before.

## Revisions
2. The cause with its proof, and the design of the accounts it comes from.
1. The first design.
