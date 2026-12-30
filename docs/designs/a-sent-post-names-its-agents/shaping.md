# A sent post names its agents: Shaping

## Questions

1. Add, remove, refactor, or rewrite? Refactor: the post a page draws before the Board answers carries the names the Board's answer will carry.
2. Which one system Precedent? Slack's sent message, which draws each mention by its name from the moment it leaves the box, from the same directory of members the box completed it from.
3. Which project builds the Capability? cmod-web-ui. No line of `Capabilities.md` or `UX.md` changes: the work makes "A person can tag any agent the Board knows by its name" and "Send a post or a reply while the server does not answer" hold together.

## Energy level

Small. One function builds a post's references, and the page's sent post takes them.

## Requirements

| R | Requirement | Status | Source |
|---|-------------|--------|--------|
| R0 | A post Jordan sends that tags an agent shows the agent's name from its first frame, and never its id. | Core goal | Jordan: "I can also briefly see the ID of the agent when I tag them & the message posts before their name pops in" |
| R1 | It holds for an agent that runs no session. | Must-have | Capabilities.md: "tag any agent the Board knows by its name, also one that runs no session now" |
| R2 | It holds wherever the sent post is drawn: its text, a thread's title, and a channel's row. | Must-have | Follows from R0: "the message posts before their name pops in" names the post, not one place of it. |
| R3 | The name is the one the message box showed, from the Board's directory. | Must-have | CLAUDE.md: "Every name comes from the Board's one directory ... the @ list, a typed name, and a sent post all read it through `useDirectory`." |

## Boundaries

- X1: No R without a quoted source, so no Capability nobody asked for.
- X2: No R for a case nobody ever hit.
- X3: The R list of the picked shape is frozen, and a change to it starts here.
- X4: The simplest shape that passes every R wins.
- X5: Every UX R passes the principle that only excellent UX ships.
- X6: The fit check names the Problem the request solves.
- X7: A chip of a running agent shows what it shows today once the Board answers; this work changes only the moment before.

## Shapes

- **A: the agent chip falls back to the directory.** `Reference` in `components/mention.tsx` reads `useDirectory()` before `nameOf`, so a tag with no label shows the directory's name.
- **B: the sent post carries the Board's references.** `postingOf` in `lib/send.ts` gives the post it draws `references` with the label of each agent from the directory, as the Board's answer does, through one new `referencesOf(text, directory)` in `shared/mentions.ts`. Every reader of a post then draws it as it draws the Board's answer.

## Fit check

| R | CURRENT | A | B |
|---|---|---|---|
| R0 | ❌ | ✅ | ✅ |
| R1 | ❌ | ✅ | ✅ |
| R2 | ❌ | ❌ | ✅ |
| R3 | ❌ | ✅ | ✅ |

- CURRENT fails R0, R1, R3: `nameOf('<id>', [])` gives its first 8 letters, and `/api/board/names` gives `cmod-web-ui` for the same id.
- CURRENT and A fail R2: a title and a row read a post through `plainOf` in `lib/text.ts`, whose `nameWith` gives `label ?? nameOf(id, names)` and has no directory, so a new thread whose first line tags an agent shows its id in the channel until the Board answers.

Spike, run with bun on today's code: `linkReferences` of `hi @[person+<id>]` gives the link `[@person+<id>](#ref/agent/<id>)` with no references, and `[cmod-web-ui](#ref/agent/<id>/cmod-web-ui)` with one labeled reference. `titleOf` of `Ask @[person+<id>] about it` gives `Ask ` and 8 letters of the id without, and `Ask cmod-web-ui about it` with it.

Picked: B. It changes the one place the fault lives, the sent post that lacks the names every reader expects, and leaves every reader as it is.
