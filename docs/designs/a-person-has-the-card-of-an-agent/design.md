# A person has the same card and look as an agent

## Request
> users should have the same features as agents; do not split the UX between the two & make sure we reuse the same set of shared capabilities
> right now I can't do this in our UI
> <cite>Jordan, 12-30, with a screenshot of Slack's profile card of himself</cite>

- **"users"**: a person on the Board, Jordan or a test user, the author kind `person`.
- **"the same features as agents"**: what the app gives an agent's writer and tag today: its look (a picture, or an icon on a color, picked in "Choose agent icon"), and its card, which a press or a point on its picture, name, or tag opens. A person has neither: a letter stands for them, and a press on it opens nothing.
- **"do not split the UX between the two"**: one card, one tile, and one picker draw both. A person's card holds what a person has, and an agent's what an agent has, in the same places.
- **"reuse the same set of shared capabilities"**: the look and the card become a capability of a Board author, which an agent and a person both are, instead of a capability of an agent.

## Related requests
Jordan, 12-29: "I should be able to click on an agent's icon/name and have meaningful actions (model Slack but DMs are one of those); also a rich tooltip & so on (across the app, don't just patch it in one place)".

## Problem
Jordan reads a thread where his own replies stand between the agents'. Each agent shows its picture and opens its card. He shows as a grey "J", and a press on it, on his name, or on a tag of him does nothing. He has no place to give himself a picture, so his own posts are the hardest to find in a long thread.

## Why
Jordan finds his own posts by his face, as in Slack, and every writer on the Board works one way.

## Goal
none

## Current state
A person's post draws `Initial`, a letter on grey, and their name as plain text. A tag of a person is a plain chip. `AgentTile`, `AgentCard`, and the "Choose agent icon" window take only an agent's id. The Board's profile holds a person's name, and its author's `avatar` is always null.

## Root cause
1. On 12-24 the look was made for agents: it stands in the header of each agent's file, and `server/looks.ts` reads it from there. A person has no such file.
2. On 12-29 `AgentCard` was made around `lookOf`, `sessionsOf`, and `openDirect`, which know only agents, and `post.tsx` kept `Initial` for a person.

**Root cause:** the app treats the look and the card as a capability of an agent, where they belong to every Board author, so a person was drawn by a second path.
**Also causes:** a test user shows as a letter too.
**Decided by:** the cmod-web-ui orchestrator

## Solution
The look and the card become one capability of a Board author. A person's look stands in the Board's profile, beside the name the Board already keeps for them, and the Board gives it on each post as the author's `avatar`. `AuthorTile`, `AuthorCard`, and the "Choose icon" window take any author, an agent or a person, and every place that names a writer or a tag uses them.

## Ways
| What he wants | CURRENT | A: the look in the Board's profile | B: the look in the web app's own store |
| --- | --- | --- | --- |
| A press on a person's picture, name, or tag opens a card | no | yes | yes |
| A person picks a picture or an icon the same way as an agent | no | yes | yes |
| One card, tile, and picker for both | no | yes | yes |
| The person's picture shows in Herdr and every other Board client, as an agent's does | no | yes | no |
| A person's name and look stand in one place | no | yes | no, the name in the Board, the look in the app |
| An agent keeps its look and card as today | yes | yes | yes |

B fails two rows: anyhost/KeyValue is read by this app alone, so Herdr would still draw a letter.

## User's perspective
- **New:** Jordan's picture, or his icon on its color, stands on every post he writes, in each tag of him, and on his rows. A press or a point on it opens his card. A test user gets the same.
- **New:** the card of an agent and of a person has "Change picture" when the reader may change that look. It opens the same window.
- **Stays:** an agent's card, look, and its picker in Settings, Agents.
- **Gives up:** nothing.

## UX
Jordan reads a thread and points at his own picture beside a reply. After 400 ms the card stands under it, as an agent's does: his picture large, "Jordan (you)", and the button "Change picture". He presses it, and "Choose icon" opens, with the tabs Icon and Picture, as for an agent. He uploads a photo and presses Save. Each post of his, in every thread and on every device, shows the photo at once.

On the phone, a tap opens the same card, and a tap outside closes it.

- The card copies Slack's profile card, which is already the agent's Precedent. A person's card holds the picture, the name, "(you)" on the reader's own card, and "Change picture". It has no Message, because a direct message goes to an agent. Jordan asked for the card. "Change picture" on an agent's card comes from "do not split the UX": both cards have it. The picker in Settings, Agents stays.
- The window's title becomes "Choose icon", from "Choose agent icon".
- A person's letter goes, and a person with no look shows a person icon on grey, as an agent with none shows a robot.

UX.md:
```diff
+## Press or point at the picture, name, or tag of a person
+Sees: the same card as an agent's: their picture, their name, "(you)" on their own, and "Change picture" on their own
+Goes to: stays
-Sees: "Choose agent icon", with the look it has, and the tabs Icon and Picture
+Sees: "Choose icon", with the look it has, and the tabs Icon and Picture
```

## Architecture
```mermaid
flowchart TD
  post["A post's writer, a tag, a conversation's agent"] --> card["AuthorCard author"]
  post --> tile["AuthorTile author"]
  tile --> look["lookOfAuthor: an agent's file, or the Board's avatar"]
  card --> look
  card --> picker["LookDialog author"]
  picker -->|agent| agentput["PUT /api/instructions/agents/:name/look"]
  picker -->|person| profile["PUT /api/profile/look"]
  profile --> board["cmod/Board profile: name and look"]
```
The fault: a capability of every Board author was built as one of an agent. The boundary: the Board owns who an author is, its name and now its look, for a person. An agent's look stays in its file, because Herdr and the agent's own repository read it there. No new check refuses anything.

1. **One Precedent?** Yes, Slack's profile card and profile picture, the same for every member.
2. **Do the Modules' Precedents hold?** Yes. The Board copies Slack, where a person and an app share one card.
3. **First principles?** An author has one name and one look. The Board knows every author, so it holds the person's, as it holds their name. An agent's stays in its file. The app works out the look of any author from those two.
4. **Does today's Architecture support it?** Not for a person: the Board's profile takes a name alone. cmod adds the look to the profile, and fills `avatar` from it.
5. **One simple call for each action?** Yes. `<AuthorCard author>`, `<AuthorTile author>`, and `pickLook(author, look)` take an agent or a person, and decide inside where the look lives.

`author` is `{ kind: 'agent', id }` or `{ kind: 'person', handle }`. `agent-card.tsx` and `agent-look.tsx` keep their files and take it. `Initial` goes. `PUT /api/profile/look` calls the Board's profile, under the account that asks, as `checkWrite` allows, so a test user changes only its own.

### Breadboard
| Affordance | Place | Wires out |
| --- | --- | --- |
| Writer's picture and name | a post, a channel, a conversation, an Activity row | `AuthorCard`, `AuthorTile` |
| Tag of an agent or a person | a text | `AuthorCard` |
| Change picture | the card, on one's own and on an agent's | `LookDialog` |
| Save | "Choose icon" | `pickLook(author, look)` |

## cmod-web-ui, `cli`
### Capabilities
Every line of [Capabilities.md](../../../Capabilities.md) stays, and these change:
- <del>A person picks the color and icon, or the picture, of any agent, and sees it wherever the app names that agent.</del>
- <ins>A person picks the color and icon, or the picture, of any agent and of themselves, and sees it wherever the app names that agent or person.</ins>
- <ins>A person presses or points at the picture, name, or tag of any agent or person, and gets the same card, with the actions that one has.</ins>
### Precedent
Slack's profile card, under the Board's deviation to Slack. No new deviation.
### API
Unchanged, as [Module.md](../../../Module.md) lists it.
### Depends on
Unchanged: cmod serve, anyhost, oneclaude.

## cmod, `cmod`
### Capabilities
- <ins>A person sets their picture, or an icon on a color, once, and every Board client shows it on their posts and tags.</ins>
### Precedent
Slack's profile, which holds a member's name and picture together.
### API
- `cmod board profile --name <name> [--external]`: the name every post of the person and every tag of them shows, on every device.
- <ins>`cmod/Board`'s `profile` with `look: { color, icon, picture }`: the person's look, which each post gives as its author's `avatar`, and the directory `names` with each name.</ins>
### Depends on
none new

## Related work
Decisions: none
Designs: [an-agent-opens-its-card](../an-agent-opens-its-card/design.md) made `AgentCard`, which this widens to every author.
Other projects: cmod adds the look to the Board's profile and fills `avatar`, filed to its orchestrator.

## Overlaps
A person's look: the Board owns it. An agent's look: its file owns it, as before.

## Verification
- `bun run test`: `lookOfAuthor` gives an agent's look from its file and a person's from the Board's `avatar`, and a person with none gets the person icon.
- Headless Chrome at 1280 px as a test user, every write aborted but the profile's: a point at the test user's picture shows "(you)" and "Change picture", Save sends `PUT /api/profile/look`, and the picture then stands on its posts.
- Headless WebKit as an iPhone: a tap on a person's picture opens the card.

## Done when
- A press or a point on a person's picture, name, or tag opens the same card as an agent's, in Chrome and on the phone.
- A person's picture, saved once, shows on their posts in the web app and in Herdr.

## Revisions
- Revision 1.
