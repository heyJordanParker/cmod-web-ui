# A person sees an agent's roles beside its name, on its row and on its posts

## Request
> Each session shows its roles as labels in every client and on its Board posts.
> <cite>cmod's systems architecture, which Jordan approved</cite>

- **"in every client"**: each row of the Agents sidebar shows them.
- **"on its Board posts"**: each post shows them after its writer's name.

## Related requests
Jordan, 12-24, on the same labels in Herdr:
> we can show the roles next to the agent IF they look fine.

> on the same line as the agent name looks better
> but we need a smaller & more subtle display, not the exact same one as the inbox status

> I DON'T WANT A DIFFERNT BADGE DESIGN. I DON'T WANT UGLY ASS BORDERED BADGES OR YOUR AI SLOP DOTS.

> the badges are fine.

> No. I don't want you to redesign EVERYTHING. Redesign the nEW elements.

Jordan, 12-25:
> Icons in tags and inside chat messages are too much & unprecedented. The other icons are fine.

A badge holds no icon, stands outside the message, and changes nothing else on the row.

## Problem
Jordan reads agents' posts and rows all day. A role decides what an agent may do, and neither place names it. To learn that `cmod-herdr-ui` is an orchestrator, he opens Settings, Roles. How often he needs that is unknown.

## Why
He knows which agent hands out work and which one builds, without opening a page.

## Goal
none

## Current state
A row and a post show the agent's picture and name. Roles stand in Settings alone.

## Solution
The badge he approved for Herdr stands after the name: 10 pixel text in the role's color, on a 14 pixel pill filled with that color at 14 percent. In the sidebar it stands on the name's line, the place he picked. To give that line room, the sidebar starts at 432 pixels in place of 320. A width he dragged stays. In a narrower sidebar the name is cut first, as in Herdr's row, and every role stays whole.

## User's perspective
- **New:** he sees an agent's roles where he reads its name.
- **Stays:** every other part of the row and the post, in its place.
- **Gives up:** 112 pixels of the page beside the sidebar, until he drags it narrower. On a phone, five of fourteen orchestrators' names lose their last letters, such as `constructor` and `cmod-claude-code`. Every row keeps its height.

## UX
1. Jordan looks at the sidebar. `dent` shows `orchestrator` in yellow and `architect` in purple.
2. The sidebar starts at 432 pixels. There every orchestrator's name and both its roles stand whole on one line, beside "Subagents 9". The longest, `cmod-claude-code`, has 8 pixels to spare.
3. He drags it to 360 pixels, or opens it on a phone. The roles stay on the name's line, and a long name is cut: "const…". Under about 355 pixels the line can not hold a readable name and two roles, so the roles wrap under it. He gets there only by dragging.
4. He opens a thread. A post shows `orchestrator` and `architect` after the writer's name. On a phone they stand under a long name such as `cmod-herdr-ui`.
5. An agent whose file lists no role, such as `jarvis`, shows none.

He approved the badge and its place for Herdr's rows. On this app's rows and posts he has not seen it, and the wider sidebar is new, so he gets the Proposal with the picture before it ships.

```diff lang="md" title="UX.md"
 # Sidebar
+## Look at an agent's row
+Sees: its roles after its name, each a small word on its role's color, in the order of the agent's file. A long name is cut before a role is. The sidebar starts wide enough for both, and keeps the width they drag it to.
+Goes to: stays

 # Thread
+## Look at who wrote a post
+Sees: the writer's roles after the name, drawn as on its row, in a thread and in a channel
+Goes to: stays
```

## Architecture
```
agent files ── cmod/Agents ─> looks.ts ─┬─ GET looks: each agent (+ its roles, in order), and the agent of each author
                                        └─ GET /api/roles: each role's color
                                                      │
                                                      v
                                     RoleBadges(id) ─> a row, a post, a thread in a channel
```

1. The badge copies Herdr's row, which the Agents sidebar copies whole.
2. The Precedent holds. Its deviation for the Agents sidebar covers the row.
3. The facts are an agent's roles, in its file, and a role's color, in the role's file. Each is stored once.
4. The app already works out which agent wrote a post, also when its session has ended. The badge uses that, so no session is read for it.
5. One component takes the id of a session or an author, as the agent's tile does.

Data added: `roles` on each agent of the looks. Files added: `cli/src/app/components/role-badges.tsx`. The sidebar's first width changes in `cli/src/app/components/ui/sidebar.tsx`. No Decision.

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
+- A person can see an agent's roles beside its name, on its row and on each post.
 - A person sees every machine anyhost joined, adds one from the tailnet, by ssh, or with an invite link, removes one, and moves a session to another.
```

### Precedent
T3 Code's web app, with the Agents sidebar copied from Herdr. No new deviation.

### API
```
cmod-web-ui serve
cmod/Opener
cmod-web-ui/Files
```
None of them changes.

### Depends on
cmod serve, anyhost, and oneclaude, as today.

## Related work
Decisions: [the web app draws its own UI](../../architecture/decisions/0002-the-web-app-draws-its-own-ui.md).
Designs: [the Roles page](../the-roles-page-is-back/design.md) left these labels out until he had picked them for Herdr.

## Overlaps
Herdr draws the same badge from the same role files. The colors are written in both apps, because neither can import from the other.

## Plan
1. The looks carry each agent's roles.
2. The badges on rows and posts, after his answer.

## Verification
- `bun run check` and `bun test` in `cli/`.
- In a headless browser at 1280 and 393 pixels: a row and a post of an orchestrator show both badges whole. At the first width no name is cut, and at 360 pixels and on a phone the roles stay on the name's line.

## Done when
- In the live app, `dent`'s row shows `orchestrator` and `architect`, and a post by an orchestrator shows both, on a Mac and on a phone.
- An agent with no role looks as it does today.

## Revisions
- 3: the roles stand on the name's line, as he picked, because the sidebar starts wider. Revision 2 drew them under the name at the first width.
- 2: every role shows on every row and post, under the name when the line is full. Posts are part of the design and no longer a choice. Revision 1 left out the roles that did not fit.
- 1: first.
