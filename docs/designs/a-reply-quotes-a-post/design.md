# A reply quotes a post

## Problem

Jordan answers one part of a post at a time, and retypes or copies each part he answers. On the phone he cannot select text in a post at all.

Source:
> also tap & hold on mobile doesn't let me to select text
>
> I should be able to AND I should be able to quote that text in my reply from selected text.
>
> Idelly the UX would allow me to quote → write somethign about the quote, quote something else, write something about that → etc
> <cite>Jordan, 12-22, in #th_6eusnm22hjh2-3md0pj</cite>

The phone cannot select because `pressable` in `cli/src/app/components/post.tsx` turns selection off on a touch screen, so that a hold of 450 ms can open the post's menu.

> or besides the title/author row
>
> Also I should be able to swipe to reply to the entire post like in other messaging apps
> <cite>Jordan, 12-23, #th_a4es4b7asxuu-44qppj</cite>

Each of the three sentences has its place: selecting under "Hold a word", quoting under "Press Quote", and quote, write, quote, write under "Press Quote again".

## cmod-web-ui

### Capabilities
```diff
+- A person selects any text of a post in a thread, and quotes it in their reply, as many parts as they answer.
+- A person swipes a post to reply to it.
```

### Precedent
```diff
+- Deviation: a quote stands in the message box as the sent post draws it, with the words about it under it, where T3 Code makes it a chip that holds a comment <- Jordan asked to quote, write, quote, and write in one reply.
+- Deviation: a swipe to the right on a post replies to it, as in WhatsApp and iMessage <- Jordan asked for it, and T3 Code has no replies.
```
Selecting copies T3 Code whole: a bar with one action beside the selection on a Mac, and a hold that selects on a phone. T3 Code's phone app puts Cite in the system's own menu over a selection. A web page cannot add to that menu, so the bar stands under the selection there.

### API changes
none. A reply is sent as today, and a quote in it is Markdown's `>`.

### Depends on
No change.

## Overlaps
- #th_p3fximnkjdx6 gives the same message box bold, lists, pictures, and a quote as he types `>`. This design only draws quotes. A quote is one kind of block in the box's document, and that work adds more kinds beside it.
- #th_5sj4mji65dsg puts a list on top of the box at the end of the thread. Quoting only adds to the text in the box.
- A channel's list of threads keeps selection off on the phone. A press there opens the thread, and no reply is written there.

## UX changes
```diff
 UX.md, Thread
+## Select text in a post, with the mouse
+Sees: a bar with Quote over the selection, once the button is up. A selection that reaches into another post shows none.
+Goes to: stays
+
+## Hold a word of a post, on a phone
+Sees: the word selected, with the phone's own handles and menu, and under it a bar with Quote and "…". "…" opens the post's menu. Holding the row with its title and writer, or beside its text, opens that menu at once.
+Goes to: stays
+
+## Swipe a post to the right, on a phone
+Sees: the post follow the finger with an arrow behind it, then come back, with the message box under it and the cursor in it. A swipe on the first post puts the cursor in the box at the end. Code or a table wider than the screen scrolls instead.
+Goes to: stays
+
+## Press Quote
+Sees: the text as a quote in the box they write in, with its bold, code, lists, and tables drawn as in the post, with the cursor on an empty line under it. With no box in use, a quote of the first post goes to the box at the end, and one of a reply opens the box under that reply.
+Goes to: stays
+
+## Press Quote again, on another part
+Sees: that quote under what they wrote, with the cursor under it. The post stays where it was.
+Goes to: stays
+
+## Quote a table
+Sees: each row the selection reaches, whole, under the table's header. A selection inside one cell is its words alone.
+Goes to: stays
+
+## Scroll while a box under a post holds a quote
+Sees: the box stay at the bottom of the thread while its own place is further down, and at the top while it is further up, so any post can be read and quoted. The box at the end of the thread is gone until the reply is sent or canceled, and comes back with its text. A box with no quote stays in its place under the post, as today.
+Goes to: stays
+
+## Open a box under a post, on a phone
+Sees: that box alone, with or without a quote. The box at the end of the thread comes back, with its text, when the reply is sent or canceled.
+Goes to: stays
+
+## Quote into a box, on a phone
+Sees: the post they quote from stay in view above the keyboard, because the box stops growing and scrolls to the line being written. A box with no quote grows as today.
+Goes to: stays
+
+## Press Backspace at the start of the line under a quote
+Sees: the quote gone, and ⌘Z brings it back. The words of a quote are not edited.
+Goes to: stays
```

### Prototype
The branch `prototype/th_a4es4b7asxuu`, served at https://macbook.tailac0786.ts.net:10444/board?thread=th_try_quote, on a made-up thread. It sends nothing to the Board.

A hold on a post's text selects it, because Jordan wrote that it should. It moves something his words do not name, so it goes to him as a Proposal:

> The post's menu, which a hold anywhere on a post opens today, will open from "…" in the bar over a selection, or from a hold beside the text. It keeps every row it has.

## Architecture

1. **One Precedent?** Yes, T3 Code, with the deviation above.
2. **Do the Modules' Precedents hold?** Yes.
3. **First principles?** A post is Markdown, and Markdown has quotes. So the draft and the sent reply are the same text, and nothing new is stored.
4. **Does today's Architecture support it?** Yes. The message box is a Tiptap document of lines, a quote is one block in it, and a draft is its text.

```text
cli/src/shared/quotes.ts          new   a draft's lines, quoted or not, and a quote put at its end
cli/src/app/lib/quote.ts          new   the box's document from a draft, and the draft from the document
cli/src/app/components/quote.tsx  new   a quote in the box, drawn by the posts' own Markdown
cli/src/app/lib/useSwipe.ts              also swipes to the right, for a reply
cli/src/app/lib/selected.ts       new   what is selected in which post, as Markdown
cli/src/app/components/quote-bar.tsx  new   the bar
cli/src/app/components/message-box.tsx    reads and writes its text through quote.ts
cli/src/app/components/post.tsx           a hold on a post's text is the phone's own
cli/src/app/screens/thread.tsx            picks the box a quote goes to
cli/src/shared/mentions.ts                a name inside quoted text tags nobody
```

- **Words under a quote are never part of it.** Markdown takes a line right under a quote into the quote. The box writes a blank line between them and hides it when it reads the draft again.
- **A quote is one block, drawn by `Markdown`.** The component that draws the sent post draws the quote in the box, so both look the same and no second renderer exists. Its text is not edited, so nothing has to map a caret into Markdown.
- **A quote is only a quote.** It carries no tag and no link. Jordan tags an agent himself.
- **A name inside the quoted words tags nobody.** `encodeMentions` turns a typed `@name` into a tag. It will skip quoted lines.
- **The selection is read as Markdown.** Headings, nested and numbered lists, bold, code, links, and tables are written as such. Markdown has no part of a table row, so a table is read from the page and not from the copied range.
- **The box under a post is `position: sticky`,** so nothing measures or follows the scroll. It holds only while the box has a quote. The one box and its four lines are CSS alone.

Undo: revert the commit and publish the version before it. A draft with a quote is plain text there.

## Verification

On the running app at Mac and iPhone 15 size, with real mouse and touch input:

- quote, write, quote, write, and send, on the first post, on a reply, and across both, then read the sent reply's text and look at it
- at iPhone 15 width and 460 px high, what the keyboard leaves: four parts of two agents' posts quoted into one reply, with each next part in view and not covered by a box
- a numbered list, a nested list, two table rows, a whole table, code, a heading, a callout, and a thread's link quoted, each beside its post
- a swipe on a reply, on the first post, and on a wide code block, a short swipe that does nothing, and one to the left
- a post with an agent's name quoted and sent, with no tag in the sent text
- on the Mac at 1440 by 700, a plain reply stays in its place while the thread scrolls, and a quoting box is the only box
- Backspace under a quote, then ⌘Z
- a refused reply, and a refresh with a quote in the box: the same quote is back
- on the phone, a hold on the text, on the writer's row, beside the text, on a link, and on a picture

A headless browser does not draw a phone's own selection. In it the test selects the word itself after the hold, so holding a word is proven only on Jordan's iPhone.

`bun test` holds the order of quotes and words, that a draft is read and written back unchanged, and that a quoted name tags nobody.

## Done when

- On the phone and on the Mac, Jordan selects part of a post, quotes it, writes under it, quotes a second part, writes under that, and sends it as one reply that reads in that order.
- The post's menu keeps everything it offers today, and is reached from a post on the phone.
- A swipe to the right on a post opens a reply to it.

## Revisions

1. The first design.
2. After Jarvis's round 1: one box at a time on a phone, four lines high once it quotes. A quoted agent is tagged. A table keeps its rows. The hold selects, and only the menu's new place goes to Jordan. The prototype's two choices are gone. Typing `>` is in the list, with every box it reaches.
3. After Jordan's corrections: a quote tags nobody and links nothing, and `>` as he types is left to the rich text editor. A swipe replies to a whole post, and a hold on the writer's row opens the menu. The box's limit is written as its goal.
4. After Jarvis's round 3: only a box with a quote follows the scroll, and it is the only box, on the Mac too. A quote in the box is drawn as the sent post draws it.

Measured on the prototype at iPhone 15 size: a box with three quotes, one of them a table, is 154 px high.
