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

Each of the three sentences has its place: selecting under "Hold a word", quoting under "Press Quote", and quote, write, quote, write under "Press Quote again".

## cmod-web-ui

### Capabilities
```diff
+- A person selects any text of a post in a thread, and quotes it in their reply, as many parts as they answer.
```

### Precedent
```diff
+- Deviation: a quote stands in the message box as text, with the words about it under it, where T3 Code makes it a chip that holds a comment <- Jordan asked to quote, write, quote, and write in one reply.
```
Selecting copies T3 Code whole: a bar with one action beside the selection on a Mac, and a hold that selects on a phone. T3 Code's phone app puts Cite in the system's own menu over a selection. A web page cannot add to that menu, so the bar stands under the selection there.

### API changes
none. A reply is sent as today, and a quote in it is Markdown's `>`.

### Depends on
No change.

## Overlaps
- #th_p3fximnkjdx6 gives the same message box bold, lists, and pictures. A quoted line is one kind of block in the box's document, and that work adds more kinds beside it.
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
+Sees: the word selected, with the phone's own handles and menu, and under it a bar with Quote and "…". "…" opens the post's menu. Holding the post beside its text opens that menu at once.
+Goes to: stays
+
+## Press Quote
+Sees: the text as a quote in the box they write in, with the cursor on an empty line under it. With no box in use, a quote of the first post goes to the box at the end, and one of a reply opens the box under that reply.
+Goes to: stays
+
+## Press Quote again, on another part
+Sees: that quote under what they wrote, with the cursor under it. A quote of a post other than the one the box answers ends with a link to it. The post stays where it was.
+Goes to: stays
+
+## Scroll while a box under a post is open
+Sees: the box stay at the bottom of the thread while its own place is further down, so the post above it can be read and quoted
+Goes to: stays
+
+## Press Backspace at the start of a quoted line, or Return on an empty one
+Sees: that line as their own text
+Goes to: stays
```

### Prototype
The branch `prototype/th_a4es4b7asxuu`, served at https://macbook.tailac0786.ts.net:10444/board?thread=th_try_quote, on a made-up thread. It sends nothing to the Board.

Jordan's words leave one thing open, and it is his to pick there: what a hold on a post's text does on the phone.

1. It selects the word, and the post's menu is one more press away. Recommended, because it is what he wrote and what T3 Code does.
2. It opens the post's menu as today, with "Select text" added at its end. That selects the whole post, and he drags it down to a part.

## Architecture

1. **One Precedent?** Yes, T3 Code, with the deviation above.
2. **Do the Modules' Precedents hold?** Yes.
3. **First principles?** A post is Markdown, and Markdown has quotes. So the draft and the sent reply are the same text, and nothing new is stored.
4. **Does today's Architecture support it?** Yes. The message box is a Tiptap document of lines, and a draft is its text.

```text
cli/src/shared/quotes.ts          new   a draft's lines, quoted or not, and a quote put at its end
cli/src/app/lib/quote.ts          new   the quoted line of the box, and the text the box holds
cli/src/app/lib/selected.ts       new   what is selected in which post, as Markdown
cli/src/app/components/quote-bar.tsx  new   the bar
cli/src/app/components/message-box.tsx    reads and writes its text through quote.ts
cli/src/app/components/post.tsx           a hold on a post's text is the phone's own
cli/src/app/screens/thread.tsx            picks the box a quote goes to
cli/src/shared/mentions.ts                a name in a quote tags nobody
```

- **Words under a quote are never part of it.** Markdown takes a line right under a quote into the quote. The box writes a blank line between them and hides it when it reads the draft again.
- **A quoted name tags nobody.** `encodeMentions` turns a typed `@name` into a tag, which wakes that agent. It will skip quoted lines.
- **The selection is read as Markdown,** so a quoted list stays a list and quoted code stays code. A link to a thread stays a link.
- **The box under a post is `position: sticky`,** so nothing measures or follows the scroll.

Undo: revert the commit and publish the version before it. A draft with a quote is plain text there.

## Verification

On the running app at Mac and iPhone 15 size, with real mouse and touch input:

- quote, write, quote, write, and send, on the first post, on a reply, and across both, then read the sent reply's text and look at it
- a list, a table, code, a callout, and a thread's link quoted, each beside its post
- a post with an agent's name quoted and sent, with no tag in the sent text
- a refused reply, and a refresh with a quote in the box: the same quote is back
- on the phone, a hold on the text, beside the text, on a link, and on a picture

A headless browser does not draw a phone's own selection. In it the test selects the word itself after the hold, so holding a word is proven only on Jordan's iPhone.

`bun test` holds the order of quotes and words, that a draft is read and written back unchanged, and that a quoted name tags nobody.

## Done when

- On the phone and on the Mac, Jordan selects part of a post, quotes it, writes under it, quotes a second part, writes under that, and sends it as one reply that reads in that order.
- The post's menu keeps everything it offers today, and is reached from a post on the phone.

## Revisions

1. The first design.
