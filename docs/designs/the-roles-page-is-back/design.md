# A person sees each project's roles and the role each session works in

## Request
No post of Jordan asks for this page. It brings back a line of `Capabilities.md` that Users had until the Roles mod dropped its program.

Jordan, 12-22, on roles:
> but no, we don't have switchable roles, the POINT of roles changed. The CAPABILITY they offer is different since the modes plugin.

- **"we don't have switchable roles"**: the role switcher under a session's message box goes, with its two calls and its line in `Capabilities.md`.

> ROLES is something that defines agent behavior & capabilities. They are fixed for the agent. There can be multiple active roles at the same time.

- **"defines agent behavior"**: a role opens to the instructions it gives.
- **"They are fixed for the agent"**: under a role stand the agents that hold it, whether or not a session of theirs runs.
- **"multiple active roles at the same time"**: an agent stands under each role it holds.

## Related requests
Jordan, 12-23, on starting to use roles:
> I also want a proposal for starting to use our cmod roles properly & what files we'd create

> make sure I motherfucking know about those checks if you plan to fcuking add them.

The roles are files now, and the instructions this page shows are those files' own text.

Jordan, 12-24, on role labels in Herdr:
> we can show the roles next to the agent IF they look fine. Show me both options in screenshots

Role labels on rows and posts are not in this design. The web app gets them as he picks them for Herdr.

## Problem
Jordan writes a rule for builders into one role, and can't see which agents hold that role, or in which projects they work. On 12-23 he was told that the builders of three projects held it, and an hour later that two sessions did. He then asked for the role in Dent, and had no place to see whether Dent had it.

`/api/roles` asks `roles/Roles`, which no program answers since Roles 5.0.0. So Settings shows no Roles, and the switcher never shows.

### Cause
The app hides the section when `roles/Roles` has no provider.
With it taken away: the build that reads `cmod/Agents` lists 4 roles, with 18 agents.
With it back: the live 1.62.0 lists no `roles` in the sections of `/api/meta`.

## Why
He sees which agents and projects a rule in a role reaches.

## Goal
none

## Current state
Settings shows Mods, Agents, Skills, Machines, and Log. He reads the roles as files, and learns who holds one by asking an agent.

## Solution
Settings, Roles is back. It lists each role once, with what it tells an agent, the agents that hold it, and the running sessions of each.

## User's perspective
- **Back:** each role with its color, its description, and its running sessions, of every machine. A press on a session opens it.
- **New:** the agents that hold a role, also those with no session now. The old page showed sessions alone.
- **Changed:** a role every project shares stands once, under "Every project". The old page repeated it under each project. The project of a session still shows: an orchestrator's or a project's own builder carries it in the agent's name, and a session of a shared agent has it written beside its title.
- **Changed:** a role opens to its whole instructions. The old page opened to its facts and Hooks, which roles no longer have.
- **Gone:** the role switcher, which has shown nothing since Roles 5.0.0.

## UX
Jordan adds a line to the builder role and wants to know whom it reaches. He opens Settings, Roles. Under builder stand three agents: designer, not running, engineer, with sessions in cmod, constructor, and Dent, and php-sharp-builder, with eight. So Dent has the role. The line at the top of the page tells him that a running session gets his new line when it restarts. He presses the role to read its text.

| Change | Asked, approved, or neither |
| --- | --- |
| The page with roles and sessions | He had it until Roles 5.0.0 |
| Shared roles once, under "Every project" | Neither. It is the layout of the Agents tab he uses |
| The agents under a role | Neither. His words: "They are fixed for the agent" |
| A role opens to its instructions | Neither |
| The switcher goes | His words, 12-22 |

| Control | Taken from |
| --- | --- |
| Groups, rows, and the arrow of a row | The app's own Agents tab, which copies T3 Code's Settings |
| An agent's picture and name | The app's own Agents tab |
| A session's chip | The old Roles page |
| "Not running" | The app's own @ list |

The instructions are read here and not edited, because nobody asked to edit them here.

Changes to `UX.md`:
```diff
+# Roles
+## Open Roles in Settings
+Sees: the roles every project shares, then each project's own. Each has its color, what it is for, and the agents that hold it, with the running sessions of each. An agent with no session says "Not running". A session of an agent every project shares names its project. An agent with two roles stands under both.
+Goes to: Roles
+## Press a role
+Sees: its instructions open under it, and a press again closes them
+Goes to: stays
+## Press an agent under a role
+Sees: its instructions, on the Agents tab
+Goes to: the agent
+## Press a session under a role
+Sees: that session
+Goes to: the session
```

## Architecture
```text
 role files (dotfiles, a project)
        |
        v
 cmod/Agents list(folder)  -> agents, roles     one read, already made for the looks
        |
        v
 server/looks.ts           keeps the roles beside the agents
        |
        v
 GET /api/roles            each role once, with its project or none, and its agents
        |
        v
 screens/roles.tsx  <----- the sessions the page holds, each with its agent
```

1. **One Precedent?** T3 Code's Settings, as the Agents tab.
2. **Do the Modules' Precedents hold?** Yes.
3. **First principles?** Three facts: a role's file, the roles an agent's file lists, and the agent a session runs as. cmod owns all three. Who holds a role is worked out from them.
4. **Does today's Architecture support it?** Yes. The app already lists `cmod/Agents` in every project's main checkout, and every session names its agent.
5. **One simple call?** Yes, `GET /api/roles`.

**A role is shared when the home folder lists it too.** A project's list repeats the shared ones, and its own are those whose name or text differs.

**The page never says that a running session works by the text shown.** A session reads its roles when it starts, and cmod lists its roles from the files as they are now, so no record holds which text a session has. The page says when a change reaches a session: at its restart.

**Cost:** one more `cmod/Agents` call in the read of the looks. The page's read takes 1 ms. The old page took 25 s, because it asked every session.

Decisions: none.

## cmod-web-ui, `.`
### Capabilities
```diff
 - A person opens one address on this computer, or on their tailnet from any device, phone included, and runs every Claude Code session of every machine from it.
 - A person sees the sessions that need them pinned on top, and every other running session under its project, with a mark for working and for an unread reply. They move with j and k, and mark a reply read with e or unread with u.
 - A person can sign in to the web app once in each browser. (not built)
 - A person opens any channel, thread, session, page, or mod with cmd+K.
 - A person runs a command with cmd+K, each argument picked in place, and several in one go.
 - A person reads a session's conversation back to its first turn, sends it a prompt, and stops its turn.
 - A person links to any place in the web app, down to one message, and a refresh keeps them there.
 - A person answers what a session waits on, a permission or a question in its terminal, with one click on its choices.
-- A person switches the role a session works in.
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
 - A person filters any channel for a moment.
 - A person closes any thread, as completed or as not planned, and opens it again.
 - A person reads a channel's open threads and its closed threads apart.
 - A person can arrange the channels of the Board and the projects of Agents in sections, and every machine shows the same layout.
 - A person can use a page an agent places in a post or a reply, at the line it explains, where it shows whole and changes in place when the agent changes it.
 - A person can see an artifact full screen, with what they set in it kept.
 - A person can answer with a button in an artifact, which writes the answer in their message box and sends nothing.
 - A person opens a file a post or a reply links in a file preview beside it, from whichever machine holds it.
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
T3 Code's web app, with the deviations its `Precedent.md` lists. None is added.
### API
```diff
 cmod-web-ui serve
 cmod/Opener
 cmod-web-ui/Files
```
The page's own calls on roles:
```diff
 GET /api/roles                each role once, with its project, color, description, instructions, and agents
-GET /api/sessions/:id/role
-POST /api/sessions/:id/role
```
### Depends on
```diff
 cmod
 anyhost
 oneclaude
-roles
```

## Related work
- `docs/designs/every-agent-has-its-own-picture/design.md`: the read of every project's agents, and the tile on a session's chip.
- Decisions: none touches this.

## Overlaps
none

## Plan
1. The server reads roles from cmod, and the switcher and its calls go.
2. The page. Pushed last, after Jordan's answer.

## Verification
- `bun test tests/roles.test.ts`: a shared role stands once, a project's own stands under it, and an agent stands under each role it lists, whether or not a session of it runs.
- `bun run check` in `cli/` passes.
- `grep -rn "roles/Roles" cli/src` finds nothing.
- In a headless browser at Mac and iPhone size, Settings, Roles shows every role with its agents and their sessions.

## Done when
- Settings, Roles of the released app lists every role that `cmod roles` lists, with every agent whose file lists it.
- `roles/Roles` stands nowhere in the code or `Module.md`.

## Revisions
2. A role shows its agents, also those with no session, and the project of each session. Revision 1 showed sessions alone, with no project, and implied that each works by the newest text.
1. First design.
