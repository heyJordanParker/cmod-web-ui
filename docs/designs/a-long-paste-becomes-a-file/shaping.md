# A long paste becomes a file: Shaping

## Questions

1. Add, remove, refactor, or rewrite? Add: the box's paste gains one outcome for a long text. The pill, its list, and the upload stay as they are.
2. Which one system Precedent? Claude Code's prompt box, which Jordan named: a long paste stands in the prompt as `[Pasted text #1 +42 lines]`, and the model gets the whole text.
3. Which project builds the Capability? cmod-web-ui, in the message box. cmod's Board already stores a file of up to 4 MB (`cmod board upload`) and keeps its 10,000-character limit on a message.

## Energy level

A careful adjustment of one box's paste. Jordan pastes long texts to agents often, so it earns a finished path, and no new system.

## Requirements

| R | Requirement | Status | Source |
|---|-------------|--------|--------|
| R0 | A person sends a message that holds a pasted text of any length, from any message box, and it reaches the agent. | Core goal | "I can't post my long message to dent; check why" |
| R1 | A long paste stands in the message as a reference, at the place it was pasted. | Must-have | "turn long pastes into artifacts & reference them like in claude code… but likely reference them" |
| R2 | The agent reads the whole pasted text, with no step from the person. | Must-have | Follows from R0: a message that reaches the agent without its text did not reach it, as Claude Code gives the model the whole paste. |
| R3 | The person opens the pasted text whole from the box and from the sent post, and deletes it whole with undo. | Must-have | Capabilities.md: "A person can put a file at the words it belongs to, see every file of their text in a list below it, and delete one whole or bring it back." |
| R4 | A short paste stands as text, with its formatting and chips, as today. | Must-have | UX.md: "Paste formatted text from any app: Sees: it as it was"; "Paste a text: Sees: its agents, channels, threads, Skills, and hashtags as chips" |
| R5 | The message keeps its draft on every device, and is sent once while the server is away, as every message is. | Must-have | Capabilities.md: "A person can find the message they were writing on every device, until they send it."; UX.md: "Send a post or a reply while the server does not answer" |

## Boundaries

- X1: No R without a quoted source, so no Capability nobody asked for.
- X2: No R for a case nobody ever hit.
- X3: The R list of the picked shape is frozen, and a change to it starts here.
- X4: The simplest shape that passes every R wins.
- X5: Every UX R passes the principle that only excellent UX ships.
- X6: The fit check names the Problem the request solves.

## Shapes

- [Shape A: the paste becomes an uploaded file](shape-a.md): a long paste becomes a pill whose text is uploaded as a `.md` attachment on send.
- [Shape B: the Board takes a long message, and the box draws the paste as a reference](shape-b.md): the whole paste travels in the message between `<pasted_content>` tags, and the box and the post draw it as a pill.

## Fit check

| R | A | B |
|---|---|---|
| R0 | ✅ | ✅ (needs cmod to raise its 10,000-character limit) |
| R1 | ✅ | ✅ (a paste in mid-line moves to its own line) |
| R2 | ❌ the agent gets only the attachment's id, name, type, and size, and no Prompt tells it to run `cmod board download` | ✅ the Board event carries the whole text (`messageView`, cmod `board/route.ts:309`) |
| R3 | ✅ | ✅ |
| R4 | ✅ | ✅ |
| R5 | ❌ the file stays on the device that added it until sent, so another device shows a red pill | ✅ the paste is text in the draft |

The Problem: Jordan's long message to an agent is refused, because the Board caps a message at 10,000 characters.

**Picked: B.** It copies Claude Code whole: the box draws a reference and the agent gets every word in its prompt, as Claude Code's model does. It gives both things Jordan named, "allow for longer messages" and "reference them like in claude code". A fails R2 and R5. B's part B1 and the title half of B4 are cmod's code and stored data, so they go to cmod's orchestrator as their own thread, with Jarvis's yes, before B builds.

Spikes before the design is final: a 200,000-character post timed through a channel read and Activity, a 100,000-character prompt to a test session, a 200,000-character draft typed in, and whether an untagged `<pasted_content>` reads to the agent as a paste.
