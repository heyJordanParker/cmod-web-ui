# A: The paste travels inside the message's text until it is sent

A long paste becomes a pill in the box, as Claude Code's `[Pasted text #1 +42 lines]`. The pill's written form carries the whole pasted text, so the draft, the outbox, every device, and undo hold it with no new store. At send it becomes a Board file for a post, and the plain text again for a session's prompt.

## Worked out

**From nothing.** A pasted text is something the person wrote, so until they send it, it belongs to their draft, as every other letter does. Once they send it, the Board holds it. The Board takes 10,000 characters in a message and 4 MB in a file, so a text the message can't hold goes in as a file. The agent has to get the text itself, not only its name.

**From the Precedent.** I read Claude Code (`references/claude code`). `PromptInput.tsx:1224` turns a paste into a reference when it is over 800 characters (`PASTE_THRESHOLD`, `utils/imagePaste.ts:30`) or taller than the terminal's free rows. `history.ts` writes `[Pasted text #N +L lines]`, where N counts the pastes of the prompt and L counts newlines. The text itself stays in `pastedContents` beside the input, and `expandPastedTextRefs` puts it back in place of the reference before the model gets the prompt. So the model reads it inline, and the reference exists only in the box.

**Where it differs.** Claude Code can put the text back in because a prompt has no limit. A Board post can't take it, so for a post the text goes in as a file. Claude Code's 800 characters suits a terminal with two free rows. The web box has room, and R4 keeps every paste that fits as editable text. So this shape turns a paste into a reference only when it would put the message over the Board's limit. This is the one deviation from the Precedent. The fit check settles it against 800 (see Flags).

**From our own projects.**
- cmod-web-ui's box keeps its paste, pill, file list, and send. Each one changes, and nothing goes.
- cmod's Board keeps its limits and `upload`, unchanged.
- cmod-claude-code already draws a text file's contents in the terminal (`src/replies/attachments.ts`, `load`, up to 200,000 bytes) for the person watching. It stays unchanged.

## Parts

**A1: A long paste becomes a pill at the cursor.**
- Where: `paste` in `cli/src/app/lib/box.ts` (~361), the code-block branch included.
- When the box's written text plus the paste would pass the Board's 10,000 characters, the box inserts one `attachment` node in place of the paste. Its label is `Pasted text #N +L lines` (Claude Code's words and line count, with N = the box's paste pills + 1), and its address is A2's.
- The limit becomes one shared constant, beside `attachmentBytesMax` in `cli/src/shared/attachments.ts`.
- Below the limit, nothing in `paste` changes.

**A2: The written form of a paste.**
- `[Pasted text #1 +42 lines](data:text/markdown;charset=utf-8,<percent-encoded text>)`, with parentheses encoded too, so it stays on one line.
- `place`, `placeOf`, `aroundPlaces`, and `attachedIn` in `cli/src/shared/attachments.ts` read that address beside `attachment:<id>`. `Placed` carries the address. `sendable` lists only Board ids.
- The text holds the Markdown `pastedText` made of the clipboard, so its formatting reaches the file.
- These are pure functions, with tests in `cli/tests/`.

**A3: A paste pill draws from its own text, on every device.**
- `useFile` in `cli/src/app/lib/files.ts` decodes a `data:` address into a Blob URL, its type, and its size, and never gives the "on the device you added it on" error.
- The pill, its hover card, its press (a text file opens in a new tab, per the UX line "Press a pill"), the list's tile, and Backspace, the cross, and ⌘Z in `box.ts` (~560) all work as they do for a file today. Undo brings the paste back because its text sits in the node.

**A4: A post's paste goes to the Board as a file, at send.**
- `storedIn` in `files.ts` uploads each `data:` address once through the existing `/api/board/attachments` route, as `<label>.md` of type `text/markdown`, and puts `attachment:<board id>` in its place. `sendable` then lists it in the post's `attachments`. `send.ts`'s outbox, its key, `sendLeft`, and `followTabs` stay as they are.
- `editPost` in `cli/src/app/lib/thread-acts.ts` runs `storedIn` on the edited text too. cmod's `message.edited` has no `attachments` field, so an edited post holds the link alone, which still downloads by its id.
- A paste over 4 MB is refused with `triage`'s existing reason.

**A5: A session's prompt gets the paste back as text.**
- `prompt` and `askToStart` in `send.ts` swap each `data:` pill for its text before `storedIn`, as `expandPastedTextRefs` does.
- The session's model reads the paste inline, as Claude Code's does and as a session's long paste does today. It does not depend on the agent downloading a file.

**A6 ⚠️: How a Board agent reads the file.**
- The agent gets `<board-event>{…"message":{"text":"…[Pasted text #1 +42 lines](attachment:<id>)…","attachments":[{"id","name","type":"text/markdown","size"}]}}</board-event>` (`wakeOf` in cmod's `cli/src/board/wake.ts`, `messageView` in `views.ts`).
- The text reaches the model only when the agent runs `cmod board download <id> -`. cmod-claude-code draws the text in the terminal, but that drawing is not in the model's context. No Prompt tells an agent to read a message's files.
- Evidence: the session "Reads two files on another computer" downloaded the two pictures of a Board event without being asked.
- Spike: as a test user, send a 20,000-character paste to a test session, and read whether its next turn quotes the end of the text.
- If the spike fails, A6-B: cmod's wake puts a text file's contents into the event, as Claude Code expands a paste. That changes another project's Public API, so it goes to cmod's orchestrator in a thread, and Jarvis decides it.

E = A1 + A2 + A3 + A4 + A5 + A6 (A6-B only if the spike fails)

## Requirements

- **R0 holds.**
  - A post holds an 80-character link and the file (A1, A4).
  - A session takes the text whole (A5).
  - The forward window, a new message, and a reply are `Composer`s, so all of them get A1.
- **R1 holds.** The pill stands where the paste went, in Claude Code's words (A1).
- **R2 holds for sessions (A5), and is ⚠️ for Board agents** until A6's spike settles it.
- **R3 holds.** The pill and the list open the text whole, in the box from its own text and in a sent post from the Board. Delete and ⌘Z work as on any file (A3).
- **R4 holds.** A paste that fits takes today's path, letter for letter (A1).
- **R5 holds.**
  - The paste is part of the draft's text, so anyhost/KeyValue carries it to every device, and the outbox holds it under the same key.
  - A resend after a refresh may upload the file a second time. The post still lands once, by its key.

## Every message box line keeps its home

- Pills, the file list, opening a pill, Backspace, the cross, and ⌘Z: A3, the same code as for files.
- Dropping a file, `pickBox`, and a draft holding a file on another device: unchanged. A paste pill is never red.
- Chips, the lists, formatting, Return, and the quote and card features: untouched, because a short paste and everything typed take today's path.
- A tag written inside a long paste tags nobody, because the paste becomes a file. Today a paste that long can't be sent at all.

## Flags

1. ⚠️ A6: does a Board agent download the file without being told? The spike above settles it.
2. ⚠️ Size of a draft. A long paste already sits in a draft today (Jordan's refused message did). Percent-encoding adds about 30%.
   - Unmeasured: the box's delay per letter, since `textOf` writes the node at each letter, and anyhost/KeyValue's largest value. localStorage's 5 MB quota already fails into `unstored`.
   - Spike: paste 1 MB, type, and measure each letter.
3. Threshold for the fit check: the Board's limit (this shape) or Claude Code's 800 characters. 800 copies the Precedent whole, but it turns 800 to 10,000-character pastes into files, which can't be edited in place and which channel readers see as a pill.
4. One line for Jordan: the same `data:` form could carry a dropped file across devices too. Nobody asked for that, so it stays out.
