# Start a session as an agent

## Problem
Every session started from the web app runs as the default agent. A person who wants cto, or a project's orchestrator, has to start it in a terminal. cmod's catalog now holds every agent of a folder on each machine, 17 for this project on this Mac, and the new session box offers none of them. Typing @cto there lists running sessions.

Source: Jordan, 12-20, in #th_2vzzdihrh3w2, on the web app losing agent tagging: "BOTH agent formats should be supported". cmod handed this part over in #th_a7pun56ncqgz-2zuopj.

## Modules
- cmod-web-ui: no change to Module.md.
  - Capabilities: "A person starts a session in a folder, on any machine, with a prompt", changed below.
  - Depends on: `cmod/Agents`, whose `agents` it starts to read, and `anyhost/Machines`, whose `start` it calls today.
- anyhost: `anyhost/Machines.start(machine, folder, prompt)` names no agent. Its owner adds it, asked in #th_7ze74cluikz7.
Overlaps: none. The @ list of the Board's boxes is #th_46n3a4vfkaz4, and tags agents that have a session.

## Capability changes
```diff
 cmod-web-ui/Capabilities.md
-- A person starts a session in a folder, on any machine, with a prompt.
+- A person starts a session as any agent a folder has, on any machine, with a prompt.
```

## UX changes
```diff
 UX.md
+# New session
+
+## Open the Agent menu beside the folder and the machine
+Sees: Default, then the agents the chosen folder has on the chosen machine, the project's own first, each with its description
+Goes to: stays
+
+## Type @ and an agent's name
+Sees: those agents as the list's first group, "Start as", above the running ones. A pick sets the Agent menu and leaves no text behind.
+Goes to: stays
```
```text
 [ Fix the failing release check                                          ]
 [ ~/Developer/cmod-web-ui    This Mac    cto v                     start ]
                                         +--------------------------------+
                                         | Default                        |
                                         | cmod-web-ui-orchestrator       |
                                         | cto                            |
                                         | debugger ...                   |
                                         +--------------------------------+
```
A folder or machine that lacks the chosen agent sets the menu back to Default.

## Precedent
T3 Code's hero composer: what runs the session is chosen in the composer's footer, beside where it runs (`apps/web/src/components/chat/ProviderModelPicker.tsx`).
- Deviation: the menu lists agents, not models <- an agent carries its own model and effort.
- Deviation: @ sets the same choice <- Jordan's ask was about the @ list.
- Local: the menu is the one `RolePicker` in `cli/src/app/screens/conversation.tsx` uses, a name with its description.

## Architecture
- `cli/src/server/routes/skills.ts` gains a sibling route that answers `cmod/Agents.list(folder)` of the chosen machine: each agent's name, description, and whether it is the project's own.
- `cli/src/app/screens/new.tsx`: one `agent` state, read by the menu and set by the menu or the @ list. Starting sends it.
- `cli/src/app/components/message-box.tsx`: an optional list of agents to start as, shown as the first group. The other boxes pass none.
- `cli/src/server/routes/sessions.ts` and `cli/src/server/routes/machines.ts`: a start takes `agent`, and passes it as `agentType` to `cmod/Sessions.start`, and to `anyhost/Machines.start` in the form its owner gives.

## Verification
- Tests, red first: a chosen agent the new folder lacks falls back to Default, and the @ list puts agents to start as first.
- Live, at Mac size and iPhone 15 size: the menu's names equal `cmod/Agents.list` for cmod-web-ui and dent on this Mac, and for one folder of another machine.
- Live: a session started as tester on this Mac shows tester as its agent in `cmod sessions list`, and one with Default shows what it shows today. Both are ended.
- `bun test` in `cli/` passes.

## Done when
In the new session box a person picks any agent the chosen folder has on the chosen machine, from the menu or with @, and the session starts as that agent.
