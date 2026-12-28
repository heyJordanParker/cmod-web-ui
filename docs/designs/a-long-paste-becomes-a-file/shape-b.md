# B: The Board takes a long message, and the box draws a long paste as a reference

The whole paste travels inside the message, as Claude Code sends it to the model, and only the drawing turns it into a reference. Jordan named this way as "just allow for longer messages". It also gives him his "reference them like in claude code", because in Claude Code the reference is how the paste is drawn, and the model still gets every word.

## Worked out

1. **From nothing.** The pasted text is part of what the person says, so it belongs to the message and to nothing else. The Board holds the message, the draft holds it until it is sent, and the agent reads the message. Nothing else has to exist. A file, an artifact, or an upload each adds a second object with a life of its own: it can be stored before the message is sent, kept on one device only, or read by the agent in a second step.
2. **From the Precedent (Claude Code's prompt box).** The box draws a long paste as `[Pasted text #1 +42 lines]`, and on send the model gets the whole text inline, wrapped in `<pasted_content>` tags. Claude Code's CHANGELOG shows this ("Changed pasted text to be marked for Claude as pasted", and "raw `<pasted_content>` tags showing in prompts after forking"), and so does the system prompt of this very session. Claude Code makes no file and no upload.
3. **From our own projects.**
   - cmod's Board refuses a text over 10,000 characters: `textMax` in `~/Developer/cmod/cli/src/board/engine.ts:59`, and the same number again in `board/schedules.ts:369,436`. Neither file nor git history gives a reason for the number (it came with `9086e992`). The Board already stores a 4 MB file as base64 in the same database (`engine.ts:872`), so a long text is no new size for it. This one changes.
   - The box's `paste` (`cli/src/app/lib/box.ts:361`) and the serializer (`cli/src/app/lib/draft.ts`) already have a block node that is written out verbatim, `quote` with its `written` attribute (`draft.ts:106`). This gains a sibling node.
   - The attachment pill, its list, and its upload (`attach.tsx`, `lib/files.ts`) stay as they are.
   - Artifacts stay as they are. An artifact is drawn whole between the lines (UX: "Read a post or a reply with an artifact in it"). It must be an `.html`, `.md`, or `.json` page (`engine.ts:885`). The event names only its `{id, title, type, version}` (`views.ts:91`), and the web app has no route that publishes one (`routes/board.ts` only reads and answers). So taking "artifacts" literally fails R1, R2, and R5 (see below), and this shape does not use them.

## Parts

**B1: The Board takes a long message.** One constant in cmod replaces the 10,000 in `engine.ts:59` and in `schedules.ts:369,436`. I propose 4 MB of text, the most the Board already stores for one file, so anything a person can attach can also be pasted. This is cmod's code and stored data, so it goes as a thread to cmod's orchestrator, and Jarvis has to say yes.
⚠️ Nobody has measured what a long first post costs every list that carries it. The app's held thread lists carry each thread's first post (500 threads), and Activity's rows carry them too. Spike: post a 200,000-character thread and time a channel's read, compressed and uncompressed.

**B2: A `pasted` block node in the box.** `paste` in `box.ts:361` takes a plain text over the threshold and puts one atom block node, `pasted` (attribute `text`), at the cursor, in place of the slice. The node is built like `quote`. `draft.ts` writes it as `<pasted_content>` on its own line, then the text, then `</pasted_content>`, and `read()` turns that back into the node. A draft, a refresh, another device, a refused send, and Edit message therefore all bring the reference back.
⚠️ The threshold. Claude Code's own number is not in the reference copy (`~/Developer/references/claude-code` has only its CHANGELOG). Spike: paste 500, 800, and 1,000 characters, and 3 and 10 lines, into Claude Code and see where it starts to fold.
⚠️ The exact tag. Claude Code puts a random id on the tags it writes. Whether a tag that arrives in a Board event without that id still reads to the agent as a paste is not proven. Spike: send a test session such a post and ask it what the tag means.
**B2-alt:** `<details><summary>Pasted text #1 +42 lines</summary>`. The app already draws it closed (`text.ts:20`), and so do the terminal and Herdr. Its open state draws the body as Markdown in place, so a log comes out mangled and stretches the thread. I pick B2.

**B3: The reference is drawn as a pill.** The tag is added to the tags `text.ts:20` allows. Both the box and the post draw `pasted_content` as a pill (`components/pill.tsx`), with Claude Code's words "Pasted text #1 +412 lines".
- Pointing at the pill shows its first lines.
- Pressing it opens the whole text over the screen in a `DialogPopup` (`components/ui/dialog.tsx`), in monospace, with Copy.
- In the box, Backspace right after the pill deletes it whole, and ⌘Z brings it back. ProseMirror's history does this, as it does for the `attachment` node (`box.ts:560`).

**B4: Plain words leave the paste out.** `titleOf`, `plainOf`, and `saidIn` in `text.ts` read a pasted block as its label. A thread title or Activity's two lines then show "Pasted text +412 lines" and not the tag.
⚠️ The Board computes a title on its own side too, with `titleOf` in `~/Developer/cmod/core/src/references.ts:34`, which strips no HTML. A thread whose first line is a paste would get the raw tag as its title in other clients. That fix is cmod's, in the same thread as B1.

**B5: Nothing changes for the agent.** A Board event carries the message's whole text: `messageView` in `board/route.ts:309` and `wake.ts:17`. So the agent's prompt holds the whole paste, with no tool call. A session box and a new-session box send the text as it stands (`send.ts:124,155`), and Claude Code gets it the same way.

## Fit to R

- **R0 holds.** B1 and B2 cover every box, because each one is a `Composer` whose paste is `box.ts`'s. Nothing a person sends is refused under 4 MB.
- **R1 holds.** B2 and B3 put the reference at the place, in the box and in the post. One limit: a paste in the middle of a line stands on a line of its own, because the node is a block, as `quote` is.
- **R2 holds, in its strongest form.** The text is inside the event the agent receives (B5), as Claude Code's model gets it. With a file, the agent would have to run `cmod board download`, which no Prompt tells it to. The paste also reaches the agent when it reads a thread later with `cmod board read`. The limit is the agent's context: a text over about 600,000 characters can't be read whole in one turn, here or in Claude Code. Nobody has hit that (X2).
⚠️ Not proven: that cmod's `send` hands Claude Code a 100,000-character prompt whole. Spike: post one to a test session and read its transcript.
- **R3 holds.** B3 opens the whole text from the box and from the post, and deletes it whole with undo. A pasted text is no file, so it stays out of the file list under the box, as Claude Code lists none.
- **R4 holds.** Under the threshold, `paste` runs today's path unchanged: Markdown, chips, links, and quotes.
- **R5 holds.** The paste is text in the draft, so every device gets it (`shared/drafts.ts`), and `send.ts` sends it once, as it does every text. Shape A's file is kept on the device that added it until the message is sent, so on any other device its draft shows a red pill.
⚠️ anyhost/KeyValue is described as "small values" (`~/Developer/anyhost/Module.md:12`), and each draft put sends the whole text plus `before` (`drafts.ts:23`). Today's drafts already hold Jordan's text of over 10,000 characters. Spike: keep a 200,000-character draft and type in it while timing each put.

## Message box lines this shape touches, and where each lives

- "Paste formatted text from any app" and "Paste a text: … chips": unchanged under the threshold (R4). A long formatted paste keeps its Markdown inside the tag.
- "Point at a pill", "Press a pill", "Backspace right after a pill", "⌘Z after that": B3 gives the pasted pill the same four behaviors.
- "Open a draft with a file on another device": a paste never reaches that state, because it is text.
- "Send a post or a reply while the server does not answer", "Send a session a prompt it refuses", "Write the same draft on another device": unchanged, because the paste is part of the text.
- "Move, select, or delete by word around a chip": the pill is an atom, and a word step stops at its edge, as at a chip.
- "Open a message box the app can't draw": the plain box shows the tag and its text, and Return sends them.
- "Copy a text that holds a chip": the copy carries the tag, and a paste of it into a box draws the pill again.
- "Press Quote": quoting part of an open paste quotes its words, as from any post.
- Capability "A person searches every post": the Board indexes the whole text, so a pasted log can now be found by its words.
- Capability "put a file at the words … list below it": stays for files. A paste is no file (R3).
