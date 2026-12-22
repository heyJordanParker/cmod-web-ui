# Start a session as an agent

## Problem
A person cannot choose which agent runs a session they start from the web app. It names none, so Claude Code runs the one its own settings name. On this Mac that is `cto`, from the `agent` key of ~/.claude/settings.json, and no project overrides it. A person who wants dent's orchestrator, or a debugger, has to start it in a terminal. The new session box does not say which agent will answer either.

Source: cmod's ask in #th_a7pun56ncqgz-2zuopj, the last part of Jordan's "BOTH agent formats should be supported" in #th_2vzzdihrh3w2: cmod's catalog lists every agent, and the web app lets a person start none of them.

## Modules
- cmod-web-ui: no change to Module.md.
  - Capabilities: "A person starts a session in a folder, on any machine, with a prompt", changed below.
  - Depends on: `cmod/Agents` of each machine, which `cli/src/server/skills.ts` already reads through `providersOf`, for the agents of a folder. `anyhost/Machines`, whose `start` it already calls for every machine, this one included.
- anyhost: `anyhost/Machines.start` gains `options?: { agentType?: string }`, as its owner answered in #th_7ze74cluikz7-2zwrpj.
- cmod and cmod-claude-code: `cmod/Agents.list(folder)` also answers which agent runs when a start names none. Asked in #th_7ze74cluikz7.
Overlaps: none. Tagging an agent with @ is #th_46n3a4vfkaz4.

## Capability changes
```diff
 cmod-web-ui/Capabilities.md
-- A person starts a session in a folder, on any machine, with a prompt.
+- A person starts a session as any agent a folder has, on any machine, with a prompt.

 anyhost/Capabilities.md
+ A mod starts a session on any machine as a named agent.
```

## UX changes
```diff
 UX.md
+# New session
+
+## Open the Agent menu beside the folder and the machine
+Sees: the agents the chosen folder has on the chosen machine, the project's own first, each with its description. The one that runs when nothing is picked is chosen already.
+Goes to: stays
```
```text
 [ Fix the failing release check                                          ]
 [ ~/Developer/dent    This Mac    cto v                            start ]
                                   +--------------------------------------+
                                   | dent-orchestrator                    |
                                   |   dent's orchestrator. Owns its ...  |
                                   | cto                                ✓ |
                                   |   Software engineer and CTO who ...  |
                                   | debugger ...                         |
                                   +--------------------------------------+
```
A folder or a machine that lacks the picked agent sets the menu back to the one that runs by default. @ keeps its one meaning in every box: it tags.

## Precedent
T3 Code's hero composer: what runs the session is chosen in the composer's footer, beside where it runs (`apps/web/src/components/chat/ProviderModelPicker.tsx`), and @ stays a reference.
- Deviation: the menu lists agents, not models <- an agent carries its own model and effort.
- Local: the menu is the one `RolePicker` in `cli/src/app/screens/conversation.tsx` uses, a name with its description.

## Architecture
The catalog of another machine is reached today: `providersOf('cmod/Agents')` answers one provider per machine, and `readSkills` calls `list(folder)` on each. The agents read uses the same provider.

- `cli/src/server/skills.ts` and its route: a read of one machine and one folder answers each agent's name, description, and whether it is the project's own, with the name that runs by default. On another machine the folder is that machine's checkout of the same repository, which `readSkills` already knows, because `anyhost/Machines.start` runs the session there. Without one, the machine's shared agents show.
- `cli/src/app/screens/new.tsx`: one `agent` state, set by the menu. A start sends it only when the person picked it.
- `cli/src/server/routes/machines.ts` passes it as `options.agentType` to `anyhost/Machines.start`. `cli/src/server/routes/sessions.ts`, used without anyhost, passes it as `agentType` to `cmod/Sessions.start`.

Release order: cmod and cmod-claude-code name the default agent, anyhost 0.29.0 takes `agentType`, then the web app shows the menu.

## Verification
- Tests, red first: the project's own agents come first, a picked agent the new folder lacks falls back to the default, and an untouched menu sends no agent.
- Live, at Mac size and iPhone 15 size: the menu's names equal `cmod/Agents.list` for cmod-web-ui and dent on this Mac, and for dent's checkout on another machine.
- Live: a session started as tester shows tester in `cmod sessions list`, on this Mac and on dev-nbg-1. One with the menu untouched shows the agent the menu showed. Each is ended, the one on dev-nbg-1 by anyhost's owner.
- `bun test` in `cli/` passes.

## Done when
The new session box shows which agent will run, and a person picks any other the chosen folder has on the chosen machine. The session runs as that agent.
