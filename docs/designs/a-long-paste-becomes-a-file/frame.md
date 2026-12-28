# A long paste becomes a file: Frame

## Source

> I can't post my long message to dent; check why (we might need to turn long pastes into artifacts & reference them like in claude code… or just allow for longer messages; but likely reference them)

Jordan, in a direct message to cmod-web-ui, 2026-12-28 00:44 UTC.

## Problem

Jordan pasted a long text into a message to the agent dent, and the message could not be sent. cmod's Board refuses any message over 10,000 characters (`textOf` in cmod's `cli/src/board/engine.ts`), and the message box puts a pasted text of any length into the message itself, so the Board refuses the whole message and the box hands the text back.

It happens each time a person pastes a long text, such as a log, a document, or a long brief, into any box. Until it is fixed, the text can't reach the agent from the web app at all.

## Outcome

- A person pastes a text of any length into any message box and sends the message.
- The agent the message goes to reads the whole text.
- The pasted text stands in the message as a reference at the place it was pasted, as Claude Code shows a long paste, which Jordan named.

## Less about

- Raising the Board's limit. Jordan named it as the other way, and leaned to references: "but likely reference them".
