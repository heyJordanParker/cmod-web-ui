# cmod-web-ui

This mod is the one browser app for cmod and our mods. cmod has no browser app of its own.

The app is redesigned from scratch, and nothing is built beyond what a screen needs. A screen is done when its Evidence shows it beside the screen of its precedent it copies.

The plan and its review live on the Board, channel `cmod-web-ui`, thread 6a9f9ff3-75a6-48d0-b44c-e41e57558dfa-1.

@Module.md
@Capabilities.md
@UX.md
@Precedent.md

# Facts

- Nothing is drawn from terminal element data.
- The Agents sidebar copies Herdr's sidebar in cmod-herdr-ui (`herdr/sessions/main.js`): Projects with All projects and each project's state counts, worktrees under a project with two or more checkouts, then the Pinned, Active, and Working cards and the Snoozed, Settled, and Deleted shelves. `cli/src/server/agents.ts` reads the same `anyhost shell` socket Herdr's sidebar reads, and `agentsOfShell` in `cli/src/shared/agents.ts` copies Herdr's shelves, states, and counts, except that a parent's state does not rise from its subagents'. Without anyhost it draws cmod's sessions as Active cards.
- The sidebar switches between Agents and Board. The Board is a sidebar of channels in sections, a channel read as a message stream with the newest at the bottom, a thread panel on the right, and a composer when one channel is open. Messages draw rich content as T3 Code's ChatMarkdown does, in `cli/src/app/components/rich.tsx`: Shiki code, Mermaid fences, images in a lightbox, and HTML and PDF attachments as artifacts, the HTML ones sandboxed.
- cmod's Board owns every channel. A dynamic channel carries rules instead of threads: each rule is a set of channels (none means every channel) and filter words, a thread matches any rule, and the Board evaluates them, `task.` words included (`task.blocked=jordan`). A filter edited inside a channel is temporary until it is saved as a dynamic channel with `createChannel`. Inbox and Goals are dynamic channels, and nothing in the code knows those names.
- The sidebar's sections and their channel order live in anyhost/KeyValue (store `cmod-web-ui`, key `sidebar`), so every machine shows the same layout.
- The app keeps its TanStack Query cache in IndexedDB, and a channel draws from the every-channel thread list until its own read lands, so no read shows its outline twice. `Loading` in `cli/src/app/components/loading.tsx` draws that outline after 400 ms, and no screen says "Reading" or "Loading".
- An open page never reloads in front of Jordan. `lib/version.ts` loads a new version while the page is hidden, or when a lazy file of the old one is gone. The version is a hash of the source, so building the same code twice changes nothing, and the kept cache is dropped only when a file that shapes the answers changes. A read the server does not answer, as in a restart, is asked again for 10 seconds.
- Every call acts as the person: `cmod/Board` methods get `null` as their acting session, because a session id there posts as that session.
- When cmod serve restarts, the program's connection closes for good, so `restartWhenClosed` in `cli/src/server/cmod.ts` exits and launchd starts the service again with a fresh connection and fresh listeners. cmod serve gives the same closed code when a provider's program exits, so it first asks cmod serve for `cmod/Sessions` providers and exits only when that fails too.
- `src/mod.ts` runs one `program` job, `cmod-web-ui serve`, with `isService` and `isWebApp`. The program in `cli/` is a Bun server that holds one `connect()` to cmod serve, and it is the app's only backend.
- `cli/src/server/` is the Hono API. Bodies and queries are validated with zod, and `call` in `cli/src/server/cmod.ts` parses every cmod answer with a zod schema, so a changed cmod shape fails loudly at the boundary.
- `cli/src/app/` is the React app: Vite, TanStack Router (code routes in `router.tsx`, zod search params), TanStack Query, Tailwind 4, Radix, cmdk. It calls the API through Hono's typed client in `lib/api.ts`, except the event stream, which `lib/events.ts` opens.
- `/api/events` streams changes as server-sent events. The sessions, the agents, Activity, the read marks, and every list of threads are held by the server in `cli/src/server/held.ts`, which sends the rows that changed, numbered, and `lib/lists.ts` puts them in the page's list. A missing number reads that list whole. `lib/events.ts` turns every other event into a TanStack Query invalidation, and `readAgain` in `lib/lists.ts` never touches a held list.
- `reachOf` in `cli/src/shared/activity.ts` decides why a thread reaches Jordan and at which post. A row leaves Unread on Jordan's reply, Done, or a snooze, never on reading, so it is worked out from the posts since Jordan's last one and not from the inbox item's unread count. `cli/src/server/activity.ts` reads the posts for it, because cmod's inbox item names neither. The Board has no event for a row marked read or Done, so the `/inbox/*` routes refresh the held lists, and no time for a closed task, so `live.ts` marks a thread's row Done as it closes.
- `/api/board/threads/:id` answers a thread with the posts it links and the size of each picture in it, so nothing on the page moves when they load. `cli/src/server/picture-sizes.ts` reads a picture's bytes once for its size, because cmod's attachments carry none.
- A project's Board reads who finished a task, and when, from the Board's events in `cli/src/server/finished.ts`, because a task does not say either. The file goes when cmod's Board puts both on the task. An open task with no stage shows in Triage, and one at release in Verify.
- A link to a post is named through `/api/board/posts`, one request for every post a screen links, because cmod's Board has no read of one post and a whole thread can hold 1.3 MB.
- `ourMods` in `cli/src/server/mods.ts` lists our mods. A mod outside it shows nothing, Settings included. A section shows only while its mod is on and its interface has a provider (`sectionsOn`).
- What a session waits on comes from its `waitingFor`, and its choices from `cmod/Terminal`'s `screen`, parsed by `cli/src/server/waiting.ts`. A choice is answered with `cmod/Terminal`'s `press`.
- `anyhost/Machines` has a provider on every machine, so `callHere` in `cli/src/server/cmod.ts` calls the one on this computer. `oneclaude/Pool` goes through it too, and a session's role goes to `roles/Roles` on the machine that runs it, and `followHere` in `cli/src/server/live.ts` follows each one's `Change` again whenever its provider restarts.
- Each other machine's cmod provides `cmod/Sessions` and `cmod/Terminal`. `cli/src/server/devices.ts` lists and follows those sessions, and `callSession` routes a session's calls to the machine that runs it.
- `readSkills` in `cli/src/server/skills.ts` asks every machine's `cmod/Agents` for each git repository its sessions worked in, and for no other folder, because macOS guards some, such as Downloads, and `skillsFor` in `cli/src/shared/skills.ts` picks the Skills of a text's readers, for the / list and for the chips alike.
- `modsNow` in `cli/src/server/mods.ts` caches the mods and sections, and cmod's store and provider changes clear it.
- `cli/build.ts` writes `cli/build/main.ts`, which imports every built app file with `type: 'file'`, and compiles it per machine into `cli/dist/`, because `bun build --compile` bundles an `.html` entrypoint instead of embedding it.
- `src/mod.ts` declares the tailnet port 443 and the target port 47380, so the app answers at https://macbook.tailac0786.ts.net and at 127.0.0.1:47380 through every restart. cmod gives the service `CMOD_PORT`, and a taken port stops the start instead of moving the app. `CMOD_WEB_UI_PORT` sets the port of a development copy.
- The live app is a linked build of this checkout: `cmod watch` rebuilds `cmod-web-ui.linked` and restarts the service on every file change here, so an uncommitted edit in `~/Developer/cmod-web-ui` reaches Jordan's open tabs within a minute. Build every change in a git worktree, and land it here only as a commit.
- Development: `bun run build:app` in `cli/`, then `CMOD_MOD=cmod-web-ui CMOD_PROGRAM=cmod-web-ui-dev CMOD_WEB_UI_PORT=47300 bun src/main.ts serve`. `bun run dev` serves the app with hot reload on 47301 against that server.
- The development branch is `main`, and the production branch is `release`. No CI runs here. In `cli/`, `bun run check` is the type check of the server and the app, and `bun test` runs the server, the shared code, and the app's own functions. Neither opens the app, so a screen is checked in a headless browser.
