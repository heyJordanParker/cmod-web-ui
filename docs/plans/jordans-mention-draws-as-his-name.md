# Jordan's mention draws as his name

## Problem
A post that asks Jordan opens with `@[person]`, drawn as typed: "@[person] Your question is in …". cmod writes that post when a task is blocked on him, so he meets it on every question, in the thread and on its Activity row. The web app knows only `@[person+<id>]`, the form that names an agent.

Source: hit in the live app at the verify of #th_hxhxd43rpw4b. Jordan asked for this in #th_kgrroi56rtff: "when will we be able to fucking address shit correctly EVERYWHERE - in claude , in the web app, EVEYRWHERE".

## Modules
- cmod-web-ui: no change to Module.md.
  - Capabilities: "A person reads the Board as Slack", unchanged.
  - Depends on: cmod's Board, unchanged.
Overlaps: none.

## Capability changes
none

## UX changes
```diff
 UX.md
 # Thread
 ## Read a message
-Sees: agents, projects, channels, threads, and times as chips, and a Skill as one when whoever the message went to can run it
+Sees: agents, Jordan, projects, channels, threads, and times as chips, and a Skill as one when whoever the message went to can run it
 Goes to: stays
```
```text
          today                              after
a post    @[person] Your question is in …    @Jordan Your question is in …, his name as a chip
a row     php#: @[person] Your question …    php#: @Jordan Your question …
```
This gives a reference the chip every other one has, so no question goes to Jordan.

## Precedent
Slack: a mention of the reader draws as their name, in the message and in Activity. No deviation.
- Local: the agent chip of `mention.tsx`. Its form with no link, which an ended agent already gets, is the one used.

## Architecture
- `cli/src/shared/mentions.ts`: `exact` also matches `@[person]`, as an agent reference with the id `person`. `nameOf` answers "Jordan" for that id, as `useAuthor` does for his posts.
- Nothing else changes: the chip, the plain text of a row, and the message box all read these two.

## Verification
- A test, red on today's code: `@[person]` becomes a reference named Jordan in a post and "@Jordan" in plain text, stays as typed inside code, and `@[person+ag_x]` still names its agent.
- Live, at Mac size and iPhone 15 size: the question in #th_sthdikvx6lhf and its Activity row show @Jordan, and no `@[person]` is left in the drawn text.
- `bun test` in `cli/` passes.

## Done when
Every post and Activity row that mentions Jordan shows @Jordan, old posts included.
