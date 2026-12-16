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

- The precedent is Linear's web app, copied whole: a left sidebar of sections, cmd+K for every jump, one list grouped by state, a detail pane, keyboard first, one column on a phone.
- `src/mod.ts` runs one `program` job, `cmod-web-ui serve`, with `isService` and `isWebApp`. The program in `cli/` is a Bun server that holds one `connect()` to cmod serve, and it is the app's only backend.
- `cli/src/server/` is the Hono API. Every route validates its input with zod, and `call` in `cli/src/server/cmod.ts` parses every cmod answer with a zod schema from `cli/src/shared/schemas.ts`, so a changed cmod shape fails loudly at the boundary.
- `cli/src/app/` is the React app: Vite, TanStack Router (code routes in `router.tsx`, zod search params), TanStack Query, Tailwind 4, Radix, cmdk. It calls the API only through Hono's typed client in `lib/api.ts`.
- `/api/events` streams cmod serve's events as server-sent events. `lib/events.ts` turns each into TanStack Query invalidations, so screens refetch instead of patching state.
- `ourMods` in `cli/src/server/mods.ts` lists our mods. A mod outside it shows nothing, Settings included. A section shows only while its mod is on and its interface has a provider (`sectionsOn`).
- A session's mod views are drawn from `cmod/UI` element data by `cli/src/app/drawn/element.tsx`, a React port of `htmlOf` in cmod's `core/src/runtime/web.ts`. App views run in `drawn/app-frame.tsx`, a sandboxed iframe speaking MCP Apps' postMessage JSON-RPC.
- `replaced` in `cli/src/server/routes/ui.ts` hides the mod views a native screen replaces: cmod's History and Settings, the inbox's Tasks (rethought by the inbox owner), and rulebook's results (out of scope).
- `anyhost/Machines` has a provider on every machine, so `callHere` in `cli/src/server/cmod.ts` calls the one on this computer, as anyhost's release note asks. `oneclaude/Pool` and `roles/Roles` go through it too, and `followHere` in `cli/src/server/live.ts` follows each one's `Change` again whenever its provider restarts.
- Each other machine's cmod provides `cmod/Sessions` and `cmod/UI`. `cli/src/server/devices.ts` lists and follows those sessions, and `callSession` routes a session's calls to the machine that runs it.
- `modsNow` in `cli/src/server/mods.ts` caches the mods and sections, and cmod's store and provider changes clear it. `cli/src/server/routes/ui.ts` drops a session's tab whose section replaces it, so tabs never appear and vanish.
- `cli/build.ts` writes `cli/build/main.ts`, which imports every built app file with `type: 'file'`, and compiles it per machine into `cli/dist/`, because `bun build --compile` bundles an `.html` entrypoint instead of embedding it.
- The service keeps its port in `$CMOD_DATA/port`, so its address and bookmark survive restarts. `CMOD_WEB_UI_PORT` overrides it for a development copy.
- Development: `bun run build:app` in `cli/`, then `CMOD_MOD=cmod-web-ui CMOD_PROGRAM=cmod-web-ui-dev CMOD_WEB_UI_PORT=47300 bun src/main.ts serve`. `bun run dev` serves the app with hot reload on 47301 against that server.
