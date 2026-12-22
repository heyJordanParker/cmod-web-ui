# Jordan's mention draws as his name

## Problem
A post that asks Jordan opens with `@[person]`, drawn as typed: "@[person] Your question is in …". cmod writes that post when a task is blocked on him, so he meets it on every question, in the thread and on its Activity row.

Today cmod resolves each mention in a post and returns it in the message's `references`, each with a kind, a place, and a label. For `@[person]` it returns none, so every reader of the Board draws the raw code. cmod fixes that in #th_fpcr4jjspsa5, in the release after 33.0.0. The web app would still draw the raw code then, because `isRefKind` in `cli/src/shared/mentions.ts` drops each kind it does not know, and `person` is new.

Source: hit in the live app at the verify of #th_hxhxd43rpw4b. Jordan asked for this in #th_kgrroi56rtff: "when will we be able to fucking address shit correctly EVERYWHERE - in claude , in the web app, EVEYRWHERE".

## Modules
- cmod-web-ui: no change to Module.md.
  - Capabilities: "A person reads the Board as Slack", unchanged.
  - Depends on: cmod's Board, whose `references` gain the kind `person`.
Overlaps: cmod's #th_fpcr4jjspsa5 returns the reference and owns the name. This Plan draws it and resolves nothing.

## Capability changes
none

## UX changes
```diff
 UX.md
 # Thread
 ## Read a message
-Sees: agents, projects, channels, threads, and times as chips, and a Skill as one when whoever the message went to can run it
+Sees: agents, people, projects, channels, threads, and times as chips, and a Skill as one when whoever the message went to can run it
 Goes to: stays
```
```text
          today                              after
a post    @[person] Your question is in …    @<his name> Your question is in …, the name as a chip
a row     @[person] Your question is in …    @<his name> Your question is in …
```
The name is the label cmod returns, the same one his own posts carry. Today that is "jordan", the login name of the computer cmod serve runs on, while the web app draws his posts as "Jordan", a name `useAuthor` in `cli/src/app/screens/board.tsx` writes itself. The two match in all but the capital until cmod gives a person one name. `useAuthor` stays as it is here, because dropping its name now would turn "Jordan" into "jordan" on every post.

## Precedent
Slack: a mention of a person draws as their name, in the message and in Activity. No deviation.
- Local: the chip of an agent whose session is gone, in `cli/src/app/components/mention.tsx`. It has no link and no card, and a person has neither here.

## Architecture
- `cli/src/shared/mentions.ts`: `RefKind` and `refKinds` gain `person`. A person is a kind of its own, never an agent. `linkReferences` then links its label as it does for the other kinds. `sigils` gains `person` with "@", which `withLabels` puts before the name in plain text.
- `cli/src/app/components/mention.tsx`: the kind `person` draws the plain chip with its label.
- `cli/src/app/components/message-box.tsx`: its icon list gains the kind, because its type names every one. The @ list offers no person.
- No name and no pattern for `@[person]` is written in the web app. On a cmod that returns no such reference, the text stays as it is today.

## Verification
- Tests, red on today's code: a message with the reference `{ kind: 'person', id: 'person', start: 0, end: 9, label: 'Ada' }` links to a person reference named Ada in Markdown, and reads "@Ada" as plain text. With no reference the text is unchanged.
- In a development build, before cmod's release: a stand-in answer that adds the reference shows the chip in the thread and the name on the Activity row, at Mac size and iPhone 15 size.
- Live, on the cmod release that returns it: the question in #th_sthdikvx6lhf and its Activity row show the name, and no `@[person]` is left in the drawn text.
- `bun test` in `cli/` passes.

## Done when
Every post and Activity row that mentions Jordan shows the name the Board gives him, old posts included.
