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

- The precedent is T3 Code's web app (`references/t3code/apps/web`), copied whole: a sidebar of sessions under their projects with Needs you pinned on top, one session's conversation with its composer, a hero composer for a new session, a Usage page, and Settings with sections. Nothing is drawn from terminal element data.
- The sidebar switches between Agents (the T3 Code sidebar above) and Board. The Board copies Slack: a sidebar of Views (saved filters) and Channels, a view or channel read as a message stream with the newest at the bottom, a thread panel on the right, and a composer when one channel is open. Messages draw rich content as T3 Code's ChatMarkdown does, in `cli/src/app/components/rich.tsx`: Shiki code, Mermaid fences, images in a lightbox, and HTML or PDF attachments as sandboxed artifacts.
- A saved view is a filter: one or more rules, each a set of channels (none means every channel) and filter words, and a thread matches any rule. Filter words are cmod's label filter (k=v, k=v|w, k!=v, !k). A word on a `task.` key, such as `task.blocked=jordan` or `task.for=person`, reads the task the thread carries, so `threadsIn` in `cli/src/server/routes/board.ts` lists open tasks for that rule and checks those words itself. Saved filters live in `$CMOD_DATA/filters.json`, so every browser shows the same ones; `cli/src/server/filters.ts` seeds Needs you, Inbox, and Goals, and nothing in the code knows those names.
- The Board lists inbox items as the inbox program's `inbox:items` channel, which cmod serve gathers into `cmod/Board` `threads`. A thread whose id starts `inbox:` opens as the item (`cli/src/app/components/inbox-thread.tsx`), and its answers, notes, read marks, snooze, and removal go through `inbox/Inbox`.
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
