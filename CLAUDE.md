# cmod-web-ui

This mod is the one browser app for cmod and our mods. It replaces cmod's browser app (`cmod web`) and the inbox's own browser server (`inbox serve`), which keep running unchanged until Jordan approves the swap.

Jordan, 12-16, his exact words:

> I want the rest rethought from scratch & made modern and redesigned
> part of this fix is making sure our web UI is presentable
> Mod pages drawn as HTML ... a react app using tanstack's stuff, type safe, zod, etc
> the way our UI mods will work will be that they have optional support for ALL of our functional mods - which they turn on IF the mod is currently installed
> other mods show nothing; I don't want this to be overdesigned

The plan and its review live on the Board, channel `cmod-web-ui`, thread 6a9f9ff3-75a6-48d0-b44c-e41e57558dfa-1.

# Facts

- The precedent is T3 Code's web app (`references/t3code/apps/web`), copied whole: one session's conversation with its composer, a hero composer for a new session, a Usage page, and Settings with sections. Nothing is drawn from terminal element data.
- The Agents sidebar copies Herdr's sidebar in cmod-herdr-ui (`herdr/sessions/main.js`), because Jordan asked that the two match: Projects with All projects and each project's state counts, worktrees under a project with two or more checkouts, then the Pinned, Active, and Working cards and the Snoozed, Settled, and Deleted shelves. `cli/src/server/agents.ts` reads the same `anyhost shell` socket Herdr's sidebar reads, and `agentsOfShell` in `cli/src/shared/agents.ts` copies Herdr's shelves, states, counts, and subagent rules. Without anyhost it draws cmod's sessions as Active cards.
- The sidebar switches between Agents (the T3 Code sidebar above) and Board. The Board copies Slack: a sidebar of channels in sections, a channel read as a message stream with the newest at the bottom, a thread panel on the right, and a composer when one channel is open. Messages draw rich content as T3 Code's ChatMarkdown does, in `cli/src/app/components/rich.tsx`: Shiki code, Mermaid fences, images in a lightbox, and HTML or PDF attachments as sandboxed artifacts.
- cmod's Board owns every channel. A dynamic channel carries rules instead of threads: each rule is a set of channels (none means every channel) and filter words, a thread matches any rule, and the Board evaluates them, `task.` words included (`task.blocked=jordan`). A filter edited inside a channel is temporary until it is saved as a dynamic channel with `createChannel`. Inbox and Goals are dynamic channels, and nothing in the code knows those names.
- The sidebar's sections and their channel order live in anyhost/KeyValue (store `cmod-web-ui`, key `sidebar`), so every machine shows the same layout.
- The app keeps its TanStack Query cache in IndexedDB, and a channel draws from the every-channel thread list until its own read lands, so no read shows a loading line twice.
- Every call acts as the person: `cmod/Board` methods get `null` as their acting session, because a session id there posts as that session.
- When cmod serve restarts, the program's connection closes for good, so `restartWhenClosed` in `cli/src/server/cmod.ts` exits and launchd starts the service again with a fresh connection and fresh listeners. cmod serve gives the same closed code when a provider's program exits, so it first asks cmod serve for `cmod/Sessions` providers and exits only when that fails too.
- `src/mod.ts` runs one `program` job, `cmod-web-ui serve`, with `isService` and `isWebApp`. The program in `cli/` is a Bun server that holds one `connect()` to cmod serve, and it is the app's only backend.
- `cli/src/server/` is the Hono API. Every route validates its input with zod, and `call` in `cli/src/server/cmod.ts` parses every cmod answer with a zod schema from `cli/src/shared/schemas.ts`, so a changed cmod shape fails loudly at the boundary.
- `cli/src/app/` is the React app: Vite, TanStack Router (code routes in `router.tsx`, zod search params), TanStack Query, Tailwind 4, Radix, cmdk. It calls the API only through Hono's typed client in `lib/api.ts`.
- `/api/events` streams cmod serve's events as server-sent events. `lib/events.ts` turns each into TanStack Query invalidations, so screens refetch instead of patching state.
- `ourMods` in `cli/src/server/mods.ts` lists our mods. A mod outside it shows nothing, Settings included. A section shows only while its mod is on and its interface has a provider (`sectionsOn`).
- What a session waits on comes from its `waitingFor`, and its choices from `cmod/Terminal`'s `screen`, parsed by `cli/src/server/waiting.ts`. A choice is answered with `cmod/Terminal`'s `press`.
- `anyhost/Machines` has a provider on every machine, so `callHere` in `cli/src/server/cmod.ts` calls the one on this computer, as anyhost's release note asks. `oneclaude/Pool` goes through it too, and a session's role goes to `roles/Roles` on the machine that runs it, and `followHere` in `cli/src/server/live.ts` follows each one's `Change` again whenever its provider restarts.
- Each other machine's cmod provides `cmod/Sessions` and `cmod/Terminal`. `cli/src/server/devices.ts` lists and follows those sessions, and `callSession` routes a session's calls to the machine that runs it.
- `modsNow` in `cli/src/server/mods.ts` caches the mods and sections, and cmod's store and provider changes clear it.
- `cli/build.ts` writes `cli/build/main.ts`, which imports every built app file with `type: 'file'`, and compiles it per machine into `cli/dist/`, because `bun build --compile` bundles an `.html` entrypoint instead of embedding it.
- The service keeps its port in `$CMOD_DATA/port`, so its address and bookmark survive restarts. `CMOD_WEB_UI_PORT` overrides it for a development copy.
- Development: `bun run build:app` in `cli/`, then `CMOD_MOD=cmod-web-ui CMOD_PROGRAM=cmod-web-ui-dev CMOD_WEB_UI_PORT=47300 bun src/main.ts serve`. `bun run dev` serves the app with hot reload on 47301 against that server.
- The development branch is `main`, and the production branch is `release`. A builder lands validated commits on `main` itself, unsquashed, with `git pull --rebase` and `git push`. No CI runs here, so `bun run check` and `bun test` in `cli/` are the validation. `release` moves only when `cmod publish` ships a version, which pushes `main`, the version tag, and `release`.
