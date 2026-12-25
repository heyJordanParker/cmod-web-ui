# The states of a message box, and what moves each

This is the state behind [the design](design.md). The draft itself, and a message on its way, stand in [the states of the app](../each-fact-has-one-owner/states.md).

## What holds a state today, and after

`message-box.tsx` holds 6 `useState`, 7 refs, and 4 effects that write into the editor.

| Fact | Today | After |
| --- | --- | --- |
| the open text | the editor, the `value` prop, the ref `written`, and `first` | the editor's document |
| the open list: its sign, query, and place | Tiptap's Suggestion plugin, `menu`, and `shown` | the Suggestion plugin |
| the picked row | `chosen`, and the ref `isListOpen` | the list's plugin state |
| the order of the list while it is open | the ref `order` | the list's plugin state, set as it opens |
| the names, Skills, and hashtags it knows | the ref `live`, set again at each draw | one plugin's state |
| the name a chip shows | the chip, and an effect after each draw | the chip, changed with the names |
| whether the cursor is in the box | the editor, and `isFocused` | the editor |
| whether Shift+Return runs now | the ref `isNewLine` | nothing. Shift+Return is a key of its own |
| the link field | `isLinking` | the same, because it ends with the bar |
| the editor and the callback, for late readers | the refs `editorNow` and `change` | nothing |

## The text of an open box

| State | Event | Goes to |
| --- | --- | --- |
| closed | the box opens | open, with the draft's text |
| open | he types, formats, pastes, or picks | open, with that change. The draft is saved |
| open | a quote or an artifact's words come in | open, with them added, and the cursor under them. ⌘Z takes them out |
| open | another tab or device changes the draft | open, with the part that differs replaced. The cursor stays, and ⌘Z does not touch it |
| open, a word being composed | any outside change | the same, and the change enters at the word's end |
| open | he sends | open and empty |
| open | a refused text comes back | open, with it above what he wrote since |
| open | the names change | open. Each chip shows its new name, and the draft is not saved, because nobody wrote |
| open | code of a letter throws | plain: a text box with the text that stood on the screen, stored as the draft at once |
| open or plain | the draft can't be stored on this device | the same. It goes to the server as always, and each letter tries again. Until one copy is stored, the browser asks before the page closes |
| plain | the box opens again, and the text changed since or a new version is out | open, with the draft's text. Until then it stays plain |
| closed | the box opens with a text the editor can't read, or one a page ended in | plain, with the draft's text |
| open or plain | the box closes | closed. The draft holds the text |

## The list

| State | Event | Goes to |
| --- | --- | --- |
| closed | he types @, /, or #, or puts the cursor in a typed name | open, on its first row |
| open | he types on, and rows match | open, on its first row |
| open | he types on, and no row matches | closed |
| open | up, down, or the pointer | open, on that row |
| open | Return, Tab, or a press on a row | closed, with the chip in the text |
| open | Esc | closed, and it stays closed for this name until the cursor leaves it |
| open | the cursor leaves the name, or the box | closed |

Return takes the row of the letters typed by then, also when the list still draws the letter before, because the match is made in the same step as the letter.

## A text that ends its page

The app notes which text it reads before it reads it, and takes the note away after. A page that opens and finds a note left behind draws that text as it was written, until the text changes or a new version is out. So a text that never ends freezes one page once, and not each page that opens it. Only a library can still do that, because `bun run check` refuses such a search in our own code.

## A change from outside

A quote, an artifact's words, a refused text, and an edit on another device each replace only the part of the text that differs, in one transaction, so the cursor keeps its place. While a phone's keyboard composes a word, the change waits for the word's end.
