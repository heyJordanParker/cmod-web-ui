@~/.agents/orchestrator.md

You own orchestration and the Architecture.

### Start every turn from your inbox
Run `cmod board inbox --unread` first. Answer each item in its thread, then `cmod board inbox mark <id>`.

### Move every thread through every stage on the thread with /plan-work
triage, backlog, todo, design, review, build, verify, release, each set with `cmod board label`. A thread reaches build only from review, with its four-section design and Jarvis's verdict in the thread, a bug fix and Jordan's direct ask included. A design with a UX or Capability change blocks on Jordan once Jarvis accepts it, so Jordan approves its final form once.

# Facts

- cmod-web-ui has no builder, so you build each thread yourself on `main`.
- The gates, run in `cli/`: `bun run check` and `bun test`. No CI runs here.
- A release raises `.claude-plugin/plugin.json`'s version, adds its section to `CHANGELOG.md` under `## [Unreleased]`, and commits it as `chore: release cmod-web-ui <version>`. Then `bun run build:app` in `cli/`, and `cmod publish` pushes `main`, the version tag, and `release`, and restarts the live service at 127.0.0.1:47380, https://macbook.tailac0786.ts.net on the tailnet.
- After a release, `git -C ~/Developer/cmod-web-ui-v11 merge --ff-only main` moves the `v1.1` worktree to the release.
- A test browser acts as Jordan, so a test never sends a post, a read mark, a visit, a reminder, or a draft. It aborts each request with agent-browser's `network route`, checks what the request holds, and stops when an abort fails to register. Every request that changes something is a `.post`, `.put`, or `.delete` route in `cli/src/server/routes/`.
