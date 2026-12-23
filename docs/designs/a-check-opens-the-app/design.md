# A check opens the app

## Problem
Jordan uses the web app all day, on his Mac and his phone. In the 8 days to 12-23, 66 fixes changed a screen, and in 32 of them the screen did not do what it was built to do. 23 of the 32 came with no test, so the same fault can come back, and Jordan is the one who finds it.

Source: problem 1 of #th_6c4hyry3syhj, the review Jordan ordered.
> we're just stacking PATCHES & HACKS on top of problems & not shifting left
> <cite>Jordan, 12-23, #th_6w3gk7hc3urn</cite>

### Cause
`bun test` checks functions, and nothing in the repository opens a screen. Version 1 was looked at by hand in a headless browser, and `CLAUDE.md` wrote that down as the way. Each change since then got its own script in a temporary folder, about 160 of them, and none runs again.

## cmod-web-ui
### Capabilities
none. What the screens do today keeps working.
### Precedent
```diff
+ - Its screens are checked as T3 Code's `scripts/scenarios` are: `*.e2e.ts` files that start the real app, seed it, open it, and expect only what a fault broke.
+ - Deviation: all of them share one app and one browser for each size, where T3 Code starts both for each file <- a start takes 3 to 5 seconds, and a scenario under 1.
+ - Deviation: agent-browser drives them, where T3 Code uses e2e with Playwright <- every project of ours drives browsers through agent-browser.
```
### API changes
```diff
+ - `bun run scenarios`, in `cli/`: builds the app and runs every scenario.
```
### Depends on
No change. It runs the installed cmod with a home folder of its own.

## Overlaps
none

## UX changes
none

## Architecture
1. **One Precedent?** Yes, T3 Code's scenarios, with the two differences above.
2. **Do the Modules' Precedents hold?** Yes.
3. **First principles?** One fact for each scenario: what a person sees after a press. The page itself answers it.
4. **Does today's Architecture support it?** Yes. The server takes its port and its name from the environment, and cmod its home folder.
5. **One simple call?** Yes, `bun run scenarios`.

- **`cli/scenarios/app.e2e.ts`** starts `cmod serve` in a new temporary home, posts a few threads, starts the app on a free port, and opens a browser of the Mac's size and one of the phone's. It stops all four and deletes the home at the end. It never reaches Jordan's Board, his browser, or port 47380.
- **It waits for a state, never for a time.** Each scenario asks the page every frame, for 3 seconds at most.
- **`CLAUDE.md`, the line on `bun test`:** "Before a push that changes `cli/src/app`, run `bun run scenarios`. A fix to a screen adds a scenario only when a headless browser can show the fault, and the scenario is red with the fix taken out."
- **The scripts in the temporary folder go** once their fault has its scenario.

### The scenarios
14 of the 23 faults can be shown on a Board of its own:
- a refused reply under a post opens its box again, with the words
- a notice leaves the box under a post free
- on a phone, a notice leaves the tabs free
- the sheet of a post slides away
- a phone selects Activity rows from their menu
- the row left on the phone is whole on the screen after news
- a diagram of json draws
- Ctrl+K stays with the text field on a Mac
- a snoozed thread leaves a dynamic channel
- a long title on a phone ends in an ellipsis
- a thread's title in the @ list names its agents
- the toolbar over a post is drawn whole
- the sidebar stays on the Board on another page
- J and K step the Board's threads

Three more came with no test and are in the trial: the cursor in the box of an opened thread, @ after a bracket, and no progress bar.

The other 9 stay without one:
- 5 need what this Board lacks: a second machine, the account pool, a mod's chart, or a session that asks. They are the sessions of every machine, the steady tabs of a session, the Usage header, the mod chart, and the answered dialog.
- 1 is the box that empties as a prompt is sent, which needs a running session.
- 1 is a message box that was replaced since.
- 2 are rounds of design with many small changes each.

### What it costs
The trial holds 7 scenarios. The busier the Mac, the longer it takes, so each part has its range at a load of 40 to 167:

| Part | Seconds |
| --- | --- |
| Build the app | 4 to 6 |
| Start cmod, fill the Board, start the app and two browsers | 3 to 5 |
| One scenario that passes | 0.2 to 0.7 at a load of 40 |
| The 7 scenarios with every start and stop, without the build | 7 at a load of 40, and 13 to 16 at 167 |

With 17 scenarios I expect about 20 seconds at a load of 40, and 30 at 167, and the build of this design measures it. `bun test` stays at 3 seconds and opens no browser.

### What the trial showed
- **It goes red.** With four fixes taken out, the cursor, the refused reply, and the progress bar went red. The scenario for @ failed with the cursor's. The diagram stayed green, so its scenario does not prove its fault yet.
- **It found a fault of 1.56.0.** On the phone, the row you go back to stood half below the screen after 10 new posts, in 7 of 8 runs. That is #th_eqf76be2q2tv, and its fix comes first, because a scenario that passes by chance is worth nothing.

## Verification
- `bun run scenarios` passes on `main`, and its time stands in the thread.
- `bun run scenarios` passes 10 times in a row, while the Mac is busy.
- For each scenario, the same command with the fix taken out fails on that scenario.
- After a run, no process and no port of it is left.

## Done when
- `bun run scenarios` holds the 17 scenarios, and each was seen red with its fix taken out.
- `bun test` runs no scenario and stays at 3 seconds.
- `CLAUDE.md` says when it runs.

## Revisions
1. The first.
