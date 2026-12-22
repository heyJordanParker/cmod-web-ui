# The @ and / menus learn what a person picks

## Problem
In every message box, @ lists agents by who ran last, and / lists Skills A to Z. Neither order knows what the person picks. An item they pick ten times a day stays where it was, so they type its name or scroll to it each time.

Source: Jordan, in #th_lhvui7obzzho: "my auto-suggest menu should rearrange based on how often I pick different items from it; like in raycast".

## Modules
- cmod-web-ui: no change to Module.md.
  - Capabilities: one line added below.
  - Depends on: `anyhost/KeyValue`, which already carries the sidebar layout and the drafts to every device.
Overlaps: #th_46n3a4vfkaz4 changes where the @ list's agents come from. A pick is kept by the item's id, so it holds after that change.

## Capability changes
```diff
 cmod-web-ui/Capabilities.md
+- A person finds what they pick most and latest first in the @ and / menus, on every device.
```

## UX changes
```diff
 UX.md
 # Message box
 ## Type @
-Sees: a list at the cursor of agents, projects, and channels, and threads once they type a word, narrowed as they type
+Sees: a list at the cursor of agents, projects, and channels, and threads once they type a word, narrowed as they type. What they picked before comes first, under Suggestions.
 ## Type / at the start or after a space
-Sees: a list at the cursor of the Skills whoever reads the message can run, each name with its description, A to Z, narrowed as they type. With two readers, a Skill only one has names that agent.
+Sees: a list at the cursor of the Skills whoever reads the message can run, each name with its description, narrowed as they type. What they picked before comes first, under Suggestions, then the rest A to Z. With two readers, a Skill only one has names that agent.
```
```text
today, /            after, /                   after, /pla
Skills              Suggestions                Suggestions
  /agent-browser      /board                     /write-plan   picked often
  /agent-instru…      /write-plan              Skills
  /architecture…    Skills                       /plan-tests   never picked
  /ardia              /agent-browser
```
- A name typed whole comes first, picked or not.
- An item shows once: in Suggestions, or in its own group.
- A pick with Return, Tab, or a click counts. A name typed whole and turned into a chip counts too.
- A pick for a Skill or an agent the reader lacks is not shown there.

## Precedent
Raycast. Its search opens on a Suggestions section of what the person uses, ranked by frecency. Its published `useFrecencySorting` (raycast/utils, src/useFrecencySorting.ts) is the ranking, copied whole: a pick is worth 100 points, points halve every 10 days, picked items come before unpicked ones, and unpicked ones keep their order. One number per item holds it all: the time its score falls to 1.
- Deviation: an exact name goes first <- Return after a whole name must pick that name.
- Deviation: no Reset Ranking action <- Jordan did not ask for one, and an unused pick sinks by itself.
- Local: the drafts of `cli/src/server/routes/drafts.ts`, one key per item in the shared store, so two devices never overwrite each other's picks of different items.

## Architecture
- `cli/src/shared/picks.ts`: `pickedAgain(rank, now)` is Raycast's `getNewFrecency`, and `suggestedFirst(choices, picks, query)` orders a menu's rows and names their group.
- `cli/src/server/routes/picks.ts`: `GET` answers every pick as `<kind>:<id>` with its number, from the keys `pick:` of the store `cmod-web-ui`. `POST` counts one pick.
- `cli/src/app/lib/query.ts`: `queries.picks()`, read again on the `keyValue` event that already follows the store.
- `cli/src/app/components/message-box.tsx`: both menus pass their rows through `suggestedFirst`, and `putTag`, the one place a chip is made, counts the pick. The open menu keeps its order until it closes.

## Verification
- Tests, red first: an item picked twice outranks one picked once at the same time, one pick today outranks one pick 40 days ago, an exact name leads, unpicked rows keep their order, and no row shows twice.
- `pickedAgain` gives the same numbers as Raycast's function for the same picks.
- Live, at Mac size and iPhone 15 size, with a stand-in for the store so no check changes Jordan's own order: pick /write-plan twice and /board once, and / opens on /write-plan, then /board. The same for @.
- Live: a real count of one item reaches the other machine's store, and is removed after.
- The list still opens within a frame or two of the key, as measured before.
- `bun test` in `cli/` passes.

## Done when
What a person picks most and latest comes first in both menus of every message box, in the same order on every device.
