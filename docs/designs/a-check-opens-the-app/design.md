# A check opens the app

## Problem
Jordan uses the web app all day, on his Mac and his phone. In the 8 days to 12-23, 66 fixes changed a screen, and in 32 of them the screen did not do what it was built to do. Jordan, or an agent that happened to look, found each one after it was on the development branch.

Source: problem 1 of #th_6c4hyry3syhj, the review Jordan ordered.
> we're just stacking PATCHES & HACKS on top of problems & not shifting left
> <cite>Jordan, 12-23, #th_6w3gk7hc3urn</cite>

### Cause
`UX.md` says what a person sees after each press, and nothing ever compares the app with it. `bun test` checks functions. So a screen is pushed when its builder believes it works.

Of the 32, two worked and were broken by a later change: diagrams of json, and the Owner of a thread. The messages of the other 30 name no version in which it worked. So a test for each past fault would have stopped 2 of 32. The step that is missing comes before the first push of a screen.

## cmod-web-ui
### Capabilities
none
### Precedent
```diff
+ - Its screens are checked as T3 Code's `scripts/scenarios` are: `*.e2e.ts` files that start the real app, seed it, open it, and expect what a person sees.
+ - Deviation: a scenario is one section of `UX.md` under its own heading, where T3 Code writes one for a bug <- in 30 of 32 faults the screen was wrong from the start, and `UX.md` already said what was right.
+ - Deviation: all of them share one app and one browser for each size, where T3 Code starts both for each file <- a start takes 3 to 4 seconds, and most sections a quarter of one.
+ - Deviation: agent-browser drives them, where T3 Code uses e2e with Playwright <- every project of ours drives browsers through agent-browser.
```
### API changes
```diff
+ - `bun run scenarios`, in `cli/`: builds the app and does what the sections of `UX.md` say, on a Board of its own.
```
### Depends on
No change. It runs the installed cmod with a home folder of its own.

## Overlaps
none

## UX changes
none

## Architecture
1. **One Precedent?** Yes, T3 Code's scenarios, with the three differences above.
2. **Do the Modules' Precedents hold?** Yes.
3. **First principles?** One fact, what a person sees after a press. `UX.md` holds it once, and a scenario takes its heading from there.
4. **Does today's Architecture support it?** Yes. The server takes its port and its name from the environment, and cmod its home folder.
5. **One simple call?** Yes, `bun run scenarios`.

- **A scenario is a section of `UX.md`.** `section('Press Reply on a post', ...)` does the press and expects the "Sees" line. A heading `UX.md` does not have stops the run, so a removed or renamed section takes its scenario along.
- **It is written before the screen.** `CLAUDE.md` gets this line: "Before you build or change a section of `UX.md`, write its scenario in `cli/scenarios/` and see it fail. Before a push that changes `cli/src/app`, run `bun run scenarios`."
- **A fault gets no scenario of its own.** It corrects the scenario of its section, or it shows that `UX.md` lacks a line.
- **It starts with Message box, Thread, and Activity,** 62 of the 76 sections, because Jordan reads and answers there. Another place joins when its next section changes.
- **It never reaches Jordan's Board, browser, or port 47380.** It starts `cmod serve` in a new temporary home, the app on a free port, and two headless browsers, and stops all four.
- **It waits for a state, never for a time.** Each scenario asks the page every frame, for 3 seconds at most.
- **The scripts in the temporary folder go.**

### What it costs, and what ends its growth
The trial does 8 sections. Three runs in a row, at a load of 89 to 112:

| Part | Seconds |
| --- | --- |
| The whole run, without the build of the app | 6 to 12 |
| Start cmod, fill the Board, start the app and two browsers | 2.5 to 4 |
| One of the 6 sections on a page that is open already | 0.1 to 0.3 |
| A section that opens a page | 0.8 to 2 |
| Build the app | 4 to 19 |

- **The end:** there are never more scenarios than sections, and a fault adds none. All 76 of today would take about 30 seconds and the build, by these times. That is an estimate.
- **Who waits:** a push that changes the app's screens. `bun test` stays at 3 to 4 seconds and opens no browser.

### What it leaves open
- **The session screens.** They need a running Claude Code session, and this Board has none. I put a saved session into its home, and cmod did not list it. The second machine, the account pool, and a mod's own chart are missing too.
- **How it looks.** A cut toolbar or a wrapped header is caught only when `UX.md` says so. The builder still looks at a picture.
- **What only an iPhone shows,** and UX that works as built and that Jordan does not want.

### What the trial showed
- **It goes red.** With their fixes taken out, the cursor in the box, the refused reply, and the progress bar of the first trial failed.
- **It found a fault in 1.57.0.** "Go back from a thread on the phone" failed in 6 of 7 runs: the row stood half below the screen. #th_eqf76be2q2tv fixes it.

## Verification
- `bun run scenarios` passes 10 times in a row while the Mac is busy, and its times stand in the thread.
- One line of the app taken out for each place makes that place's scenario fail.
- After a run, no process and no port of it is left.

## Done when
- `bun run scenarios` does each section of Message box, Thread, and Activity that a headless browser can show, and names the ones it can't.
- `bun test` runs no scenario.
- `CLAUDE.md` says to write the scenario first.

## Revisions
1. A scenario for each past fault.
2. A number corrected.
3. A scenario for each section of `UX.md`, written before the screen. It says what it leaves open and what ends its growth.
