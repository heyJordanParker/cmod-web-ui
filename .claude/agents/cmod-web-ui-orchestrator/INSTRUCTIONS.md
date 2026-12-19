@~/.agents/orchestrator.md

You own orchestration and the Architecture.

# Facts

- cmod-web-ui has no builder, so you build each thread yourself on `main`.
- The gates, run in `cli/`: `bun run check` and `bun test`. No CI runs here.
- A release raises `.claude-plugin/plugin.json`'s version, adds its section to `CHANGELOG.md` under `## [Unreleased]`, and commits it as `chore: release cmod-web-ui <version>`. Then `bun run build:app` in `cli/`, and `cmod publish` pushes `main`, the version tag, and `release`, and restarts the live service at 127.0.0.1:56222.
- After a release, `git -C ~/Developer/cmod-web-ui-v11 merge --ff-only main` moves the `v1.1` worktree to the release.
- Jordan's read marks, reminders, and drafts on the Board are his own state. A test browser aborts `**/api/board/inbox/*/read` and `**/api/board/drafts` with agent-browser's `network route`, and a test puts back anything it changed.
