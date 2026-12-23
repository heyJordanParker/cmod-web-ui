# A new session runs as the agent its menu shows

## Problem

Jordan starts his own sessions from the web app's New session screen. With nothing picked, the menu shows the machine's default agent, `cto`, and the start names no agent. That works only because `"agent": "cto"` in the machine's settings names it for every session.

dotfiles removes that setting, because it also makes a `cto` of most sessions agents start. From that day the menu would show "No agent", and Jordan's new sessions would lose the name `cto`, its color, and its crown.

Source: #th_veawouc3ik4v, asked for by the accepted design of #th_ys6znqhp2d73, "Only a session Jordan opens runs as his agent".

## cmod-web-ui

### Capabilities
none. "A person starts a session as any agent a folder has, on any machine, with a prompt" stays as it is.

### Precedent
T3 Code, as today: its composer sends the choice it shows. No deviation.

### API changes
none. Both start routes already take `agent`.

### Depends on
nothing new. This ships before dotfiles removes the setting, and works with the setting there or gone.

## Overlaps
#th_ys6znqhp2d73 decides that whoever opens a session names its agent, and that `cto` is the agent of Jordan's own. This does the web app's part of it.

## UX changes
none. UX.md already says: "The one that runs when nothing is picked is chosen already."

## Architecture

1. **One Precedent?** Yes.
2. **Do the Modules' Precedents hold?** Yes.
3. **First principles?** The start names what the menu shows. Showing one agent and sending none is what let the setting decide.
4. **Does today's Architecture support it?** Yes.

- `cli/src/shared/start-as.ts`: `startingAs(agents, picked)` returns one name, and the menu and the start both use it. It is the first of these the folder has on the chosen machine:
  1. the agent Jordan picked
  2. the default agent the folder's settings name
  3. `cto`
- `cli/src/app/screens/new.tsx`: a start waits for the folder's list of agents when it has not arrived yet. Today a quick Return sends no name, which the setting hides.

A folder with none of the three shows "No agent" and names none, as today. When the list cannot be read, the session still starts, with no agent.

The name `cto` stands in the code once. A setting for it would be a second place to name the machine's default, which is what dotfiles takes out.

Undo: revert the commit, and publish the version before.

## Verification

- Tests of `startingAs`: nothing picked and no default gives `cto`, which fails today. A default wins over `cto`. A pick wins over both. A pick the next folder lacks falls back. A folder with none of them gives no name.
- In a headless browser, against a cmod whose settings name no agent, with nothing picked: the menu shows `cto`, and the start request names `cto`. The same with Return pressed before the list arrives.
- A session started that way, on that cmod, runs as `cto`.

## Done when

- A new session in the web app with nothing picked runs as `cto` on a machine whose settings name no default agent.

## Revisions

1. The first design.
