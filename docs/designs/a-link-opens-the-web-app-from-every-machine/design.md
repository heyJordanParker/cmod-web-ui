# A link of the web app opens the web app, from whichever machine gave it

## Request
> A person links to any place in the web app, down to one message, and a refresh keeps them there.
> <cite>Capabilities.md</cite>

Every machine's web app gives an address that opens the web app.

## Related requests
> A (recommended): [the web app's address with] No port in the address. The Board takes 443 on the tailnet and listens on 47380 locally.
> sure for now
>
> make sure my macbook & individual details don't leak in the repo. We just want a sensible fucking setup. Not to hardcode shit.
> <cite>Jordan, 12-20, the first line quoting the option he picked</cite>

The address keeps no port, and no machine is named in the code: each copy finds the address while it runs.

## Problem
Jordan presses a thread, a picture, or a file in Herdr, and the browser opens the address the web app of that machine gives. On the Mac Studio that address answers 404 from OpenClaw Control. On dev-nbg-1 it answers with the login of Hermes Agent. A link copied in the web app there is wrong too. How often he uses Herdr there is unknown. It was found in the check of release 1.69.0.

### Cause
cmod maps port 443 of a machine to the web app only when no other app holds it. It still gives the web app the machine's tailnet name, and `addressNow` built every link from that name without asking who answers there.
With it taken away: the new `ownAddress` run against the three real addresses gives the MacBook's, and null for the other two. Each of the three then gives an address that returns the same picture, 200 and `image/webp`.
With it back: 200, 404, and 401.

## Why
A press in Herdr shows what he pressed, on every machine.

## Goal
none

## Current state
Links of the MacBook's web app open. Links of the other two machines open another app.

## Solution
The web app gives its machine's address only when it answers there itself. Otherwise it gives the address of a machine whose web app has its own. Every copy shows the same Board and the same sessions, so the link opens the same place.

## User's perspective
- **New:** a press in Herdr on the Mac Studio or dev-nbg-1 opens what was pressed.
- **Stays:** the MacBook's address, and the addresses of OpenClaw Control and Hermes Agent.
- **Lost:** nothing. While no machine with its own address is reached, the link is `127.0.0.1:47380`, which opens on that machine alone.

## UX
none. The same press opens the right page.

## Architecture
```diff lang="txt" title="cli/src/server/opener.ts"
  cmod/Opener open()  and  /api/meta ──> addressNow()
-   https://<this machine's tailnet name>
+   1. this machine's, when its /version.json is the one this app serves
+   2. the first one another machine's cmod-web-ui/Address gives
+   3. http://127.0.0.1:47380
```
`own` of `cmod-web-ui/Address` answers step 1 for its machine alone and never asks another one, so two machines without an address never ask each other in a circle.

Cost of a press, measured on the MacBook: 26 ms there. An address another app holds took about 260 ms from there. The check stops after 2 seconds.

1. It copies one system: `cmod-web-ui/Files`, by which one copy already asks another.
2. The Module's Precedent holds.
3. The work needs one fact, who answers at the address, and asks the address itself.
4. Today's Architecture took the name for the address. That changes here.
5. One call, `own`.

Data and files: none. Decisions: none.

## cmod-web-ui, `cmod-web-ui`
### Capabilities
No line changes.
```txt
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
T3 Code's web app, from Precedent.md. No new deviation.
### API
```diff
  - `cmod-web-ui serve`: the program cmod runs as the mod's service, serving the app at 127.0.0.1:47380 and https://macbook.tailac0786.ts.net.
  - `cmod/Opener`: opens a thread, channel, or project reference, an artifact full screen over the `session` it names, or a file of a Board post by its `attachment` id, in the app, as the link Claude Code and Herdr follow.
  - `cmod-web-ui/Files`: reads one text file of its machine, from inside a git checkout, for the file preview of the app on another machine.
+ - `cmod-web-ui/Address`: gives the tailnet address of its machine, or null when another app holds that address, for the links of the app on another machine.
```
### Depends on
Unchanged: cmod serve, anyhost, and oneclaude.

## Related work
Decisions: none
Designs: [a person opens a file of a Board post from Herdr](../the-opener-opens-a-file/design.md) added the file links this one makes right on every machine.

## Overlaps
cmod owns which app holds a port of the tailnet. The web app asks only whether it answers at its own address.

## Plan
1. The address, its tests, and the lines in Module.md and CLAUDE.md.

## Verification
1. `bun test tests/opener.test.ts` in `cli/`: an address where another app answers, with a 404 or a login, is not the machine's own, and the opener then takes another machine's.
2. After the update, `cmod/Opener` of each machine is asked for one picture and one thread, and each address is opened from the MacBook.

## Done when
- Each of those six addresses answers 200 from the web app.

## Revisions
- rev1: first design.
