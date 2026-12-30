# Releasing cmod-web-ui

A release ships `main` whole. It raises the version, on its own thread's branch, in `package.json` and in `.claude-plugin/plugin.json`, and `cmod publish` refuses it when one still names the last.

The web app runs on every machine anyhost joined, and each copy writes to the one Board, so an old copy on another machine still does what a release took out. `cmod publish` updates this Mac alone, and the others read the version from `.claude-plugin/marketplace.json` on `main`.

## The validation round

Every release, a bug fix too, passes this round before it counts as out, because Jordan runs every agent from this app on every device. It needs no person and runs in minutes.

1. In `cli/`, `bun run check` and `bun run test` on the release commit.
2. Each screen the release changes, opened once in headless agent-browser as a test user (`/sign-in/test+<name>`).
3. `bun run release` in `cli/`. It clones the committed version into a temporary folder and builds there, because `cmod watch` builds this checkout at each commit and Vite refuses a second build of one folder. It types Jordan's posts into the built app (`cli/checks/typing.ts`) and publishes only when no letter throws or holds the page.
4. `curl -s 127.0.0.1:47380/version.json` names the new version.
5. A task filed to anyhost's agent with `--for` runs `cmod update cmod-web-ui` on each other machine, and the release is done once it reports each one updated.

Jordan then tries each user-facing change the release ships on the live app.
