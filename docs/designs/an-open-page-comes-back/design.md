# An open page comes back when its server does

## Problem
Jordan reads Unread to know which agents answered. Five had, and an open page showed nothing for half an hour, because it had stopped following the server. It happens at every release of the web app, and there were 34 in 23 hours.

Source:
> but my notifications don't work; my unread tab shows exactly nothing
> <cite>Jordan, 12-23, #th_gkeq3w7z7wcz-4avzpj</cite>

## The cause
The page follows `/api/events` with the browser's `EventSource`. That one asks again after a lost line, and closes for good after an answer that is an error. While the server restarts, the proxy of the tailnet answers 502. Measured: a port of ours with nothing behind it answers 502 at the tailnet address, and a page of 1.53.2 that met a 502 still said "Reconnecting" 12 seconds after its server was back.

## cmod-web-ui
### Capabilities
none
### Precedent
No change. T3 Code's web app asks for its backend again after it restarts, in `apps/web/src/connection/platform.ts`.
### API changes
none
### Depends on
No change. cmod 33.16.0 names a computer it did not reach as an object with its name and a time, where it gave the name alone. The web app reads both.

## Overlaps
- How the page shows a lost connection stays #th_3blxiwrnkfpt.
- When a page takes a new version stays #th_7j7m6bwzkic7. Until that ships, a page that comes back takes the new version once it is hidden, as every connected page does today. Jordan refused that, so #th_7j7m6bwzkic7 is my next one.

## UX changes
none

## Architecture
1. **One Precedent?** Yes.
2. **Do the Modules' Precedents hold?** Yes.
3. **First principles?** The page follows the server for as long as it is open. Nothing else is needed: on its return the server already sends the number of each list, and the page reads whole each list whose number differs.
4. **Does today's Architecture support it?** Yes, but for the browser giving up.
5. **One simple call?** `followStream` in `cli/src/app/lib/stream.ts`. A source the browser closed is opened again after one second, until it holds.

`unreachedSchema` in `cli/src/shared/board.ts` reads both shapes of a computer that was not reached. The live log holds 19 lists lost to the new shape.

A page costs its server one small request a second while the server is away, and none after.

Undo: publish 1.53.2 again.

## Verification
- `cli/tests/stream.test.ts`: a source that answers with an error twice is opened a third time, and is live. A list with a computer that was not reached is read.
- In a headless browser, through a proxy that answers 502 for 5 seconds: "Reconnecting" while it is down, and "Live" after. 1.53.2 stays "Reconnecting".
- The same, with a thread that tags the person posted while the server is away: its row is in Unread after the return.

## Done when
- The three checks pass on the build.

## Revisions
1. First design.
