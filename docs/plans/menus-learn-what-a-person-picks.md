# The @ and / menus learn what a person picks

## Problem
In every message box, @ lists agents by who ran last, and / lists Skills A to Z. Neither order knows what the person picks. An item they pick ten times a day stays where it was, so they type its name or scroll to it each time.

Source: Jordan, in #th_lhvui7obzzho: "my auto-suggest menu should rearrange based on how often I pick different items from it; like in raycast".

## Module: cmod-web-ui

### Capabilities
```diff
 Capabilities.md
+- A person finds what they pick most and latest first in the @ and / menus, on every device.
```
Overlaps: #th_46n3a4vfkaz4 changes where the @ list's agents come from. A pick is kept by the item's id, so it holds after that change.

### UX changes
```diff
 UX.md
 # Message box
 ## Type @ at the start, or after a space, a bracket, or a quote
-Sees: a list at the cursor of agents, projects, and channels, and threads once they type a word, narrowed as they type
+Sees: a list at the cursor of agents, projects, and channels, and threads once they type a word, narrowed as they type. In each group, what they pick most and latest comes first.
 ## Type / at the start, or after a space, ( or "
-Sees: a list at the cursor of the Skills whoever reads the message can run, each name with its description, A to Z, narrowed as they type. With two readers, a Skill only one has names that agent.
+Sees: a list at the cursor of the Skills whoever reads the message can run, each name with its description, narrowed as they type. What they pick most and latest comes first, then the rest A to Z. With two readers, a Skill only one has names that agent.
```
```text
Jordan picks /board most, then /write-plan

/  today            /  after            /pla  after
  /agent-browser      /board              /plan-tests   its name starts with it
  /agent-instru…      /write-plan         /write-plan
  /architecture…      /agent-browser
  /ardia              /agent-instru…
```
- The groups stay as they are, and none is added. Every item stays in its own group, once.
- The words typed decide first, as today. Picks decide between names that match equally well.
- Threads still show only once a word is typed, and the ones picked before come first among equal matches.
- A pick with Return, Tab, or a click counts, and so does a name typed whole that turns into a chip.

### Precedent
Raycast, which Jordan named. Its manual ranks a search by how well the title matches, then by frecency, "a blend of frequency and recency". Its published `useFrecencySorting` (raycast/utils) is that ranking for one list, copied whole: a pick is worth 100 points, points halve every 10 days, picked items come before unpicked ones, and unpicked ones keep their order. It keeps one number per item, the moment its score falls to 1, so comparing two numbers ranks two items.
- Deviation: no Reset Ranking action <- Jordan did not ask for one, and an item no longer picked sinks by itself.
```diff
 Precedent.md
-- Deviation: typing / lists Skills as Claude Code's own menu does, A to Z, without its recent rows and its commands <- no call answers the recent ones, and a message cannot run a command.
+- Deviation: typing / lists Skills as Claude Code's own menu does, without its commands <- a message cannot run a command.
+- Deviation: the @ and / menus rank as Raycast does, by match and then by frecency <- Jordan asked for it by name.
```

### API changes
```diff
+GET  /api/picks    every picked item as "<kind>:<id>" with its number
+POST /api/picks    counts one pick
```
Only the app calls them.

### Architecture
- `cli/src/shared/picks.ts`, new: `pickedAgain(rank, now)` is Raycast's `getNewFrecency`, and `byPicks(picks, otherwise)` is the order between two equal matches.
- `ranked` in `cli/src/shared/mentions.ts` already sorts by match and then by an order it is given. Each group gives it `byPicks` around today's order.
- `cli/src/server/routes/picks.ts`, new: one key `pick:<kind>:<id>` per item in the shared store, as `routes/drafts.ts` keeps drafts. Two devices never overwrite each other's picks of different items.
- `cli/src/app/components/message-box.tsx`: `putTag`, the one place a chip is made, counts the pick. An open menu keeps its order until it closes.

### Depends on
```diff
 Module.md
-- anyhost: `anyhost/Machines`, `anyhost/KeyValue`, and its `anyhost shell` socket, for machines, the shared sidebar layout and drafts, and the Agents sidebar.
+- anyhost: `anyhost/Machines`, `anyhost/KeyValue`, and its `anyhost shell` socket, for machines, the shared sidebar layout, drafts, and picks, and the Agents sidebar.
```

## Verification
- Tests, red first: an item picked twice outranks one picked once at the same time, one pick today outranks one 40 days ago, a better match outranks a picked one, and unpicked rows keep today's order.
- `pickedAgain` gives the same numbers as Raycast's function for the same picks.
- Live, at Mac and iPhone size, with a stand-in for the store so no check changes Jordan's own order: pick /write-plan twice and /board once, and / opens on /write-plan, then /board. The same for @.
- Live: one real pick reaches the other machine's store, and is removed after.
- The menus open as fast as before. Measured on 1.41.2 with 10 opens each, from the key to the drawn list:
```text
            @ median, worst     / median, worst
Mac         13 ms, 26 ms        30 ms, 33 ms
iPhone      14 ms, 24 ms        35 ms, 51 ms
```
  The same script runs on both versions in the same minutes, and the new median is at most 5 ms over the old.
- `bun test` in `cli/` passes.

## Done when
What a person picks most and latest comes first in both menus of every message box, in the same order on every device.
