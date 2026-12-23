# A project's Done column reads the tasks, not the Board's events

## Problem

Jordan opens a project's Board, and each change on it asks the Board for up to 16,000 of its events, to learn who finished a task and when. One such read takes 0.45 s of `cmod serve`, and every session and app on his Mac waits meanwhile.

> make sure that your entire app is F*CKING FAST
> <cite>Jordan, #th_xgqydsaojyaz</cite>

Source: #th_kgaajzgkdldo. The events were needed because a task did not say who closed it, or when. Since cmod 33.13.0 it says both, in `closed`.

## cmod-web-ui

### Capabilities
none. "The past day's finished tasks in Done" stays as it is.

### Precedent
Linear's board view, as today.

### API changes
`/api/projects/:owner/:name/finished` keeps its shape. No other program reads it.

### Depends on
cmod 33.13.0 or later, for `closed` on a task. `.claude-plugin/plugin.json` will ask for it, where it asks for 33.11.0 today.

## Overlaps
none. When a task closed is then said by cmod alone.

## UX changes
none

## Architecture

1. **One Precedent?** Yes.
2. **Do the Modules' Precedents hold?** Yes.
3. **First principles?** When a task closed is one fact, and the task holds it.
4. **Does today's Architecture support it?** Yes. This removes the second place that worked it out.

`finishedIn` will ask for one page, and keep nothing between two reads:

```ts
call(tasksSchema, 'cmod/Board', 'tasksList', [null, { channel, state: 'completed', latest: true, limit: 500 }])
```

`latest` gives the 500 completed tasks last active. A task finished today was active today, and the busiest channel finished 25 in the past day.

Deleted: the event schema, `known`, `readDay`, and `readOn` in `cli/src/server/finished.ts`, `finishedAfter` in `cli/src/shared/project-board.ts` with its tests, and the Fact about the events in `CLAUDE.md`.

Undo: revert the commit, and publish the version before.

## Verification

I read both ways on his Board on 12-23, reading only. Each channel gave the same tasks, each with the same person and the same time:

| Channel | Finished in the past day | The live app's answer | The new read |
| --- | --- | --- | --- |
| cmod-web-ui | 25 | 0.41 s | 0.11 s |
| cmod | 24 | 0.31 s | 0.12 s |
| dotfiles | 24 | 0.23 s | 0.11 s |
| anyhost | 15 | 0.27 s | 0.08 s |

- `bun test` in `cli/`: a canceled task, one closed 25 hours ago, and one opened again are not in Done, and the newest is first.
- The same comparison again on the build, before the release.
- `grep -rn "'poll'" cli/src` finds nothing.

## Done when

- A project's Board shows the same finished tasks, each with who finished it and when.
- The web app's server sends no `poll` to `cmod/Board`.

## Revisions

1. The first design.
