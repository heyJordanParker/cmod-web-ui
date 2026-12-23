# A session shows its own project

## Problem

Jordan searches for "rulebook" with cmd+K, and the web app lists its session under dotfiles. The Agents sidebar beside it says Rulebook. Six sessions that started in one repository and work in another have this today: rulebook, copium, totalrecall, claude-inbox, and claude-roles say dotfiles, and dent says design.

Source: #th_crts2cjfohgd. This is a bug.

The cause is one choice. Search takes the last folder of the session's `project`, which cmod keeps as the folder the session started in. The sidebar takes the session's repository. I read both for all 31 running sessions on the live app: `repository` names the right project for each of the six, and for every session that is in a repository.

The same wrong folder stands in three more places: the line under a session's title, the grey text of an agent in the @ menu, and the choices of Assign to. Two of dent's worktrees also show their folder, "design" and "speed", in place of dent.

## cmod-web-ui

### Capabilities
none

### Precedent
T3 Code, as today. The Agents sidebar already names a session's project by its repository. No deviation.

### API changes
none

### Depends on
No change. cmod answers `repository` for every session today.

## Overlaps
#th_exjukqlf5v52 fixes the roles of the same sessions in cmod, from the folder they run in. This does not wait for it.

## UX changes
none. The four places say the project the sidebar says.

## Architecture

1. **One Precedent?** Yes.
2. **Do the Modules' Precedents hold?** Yes.
3. **First principles?** A session's project is the repository it works in. A session in no repository shows its folder.
4. **Does today's Architecture support it?** Yes.

- `cli/src/shared/rows.ts`: `projectNameOf(session)` gives the repository's name, or the last folder of `cwd` when there is none.
- `rows.ts`, `mentions.ts`, `lib/commands.ts`, and `screens/session.tsx` use it, and each one's own way of naming the project is deleted.

The folder a new session starts in, and the Skills of a session, still come from `project`. Nobody hit a fault there.

Undo: revert the commit, and publish the version before.

## Verification

- A test for a session that moved, one in a worktree, and one in no repository. The first two fail today.
- On the live app, for each running session: the project in cmd+K, under the session's title, in the @ menu, and in the sidebar.

## Done when

- The search and the session list of the live web app name the same project for every running session.

## Revisions

1. The first design.
