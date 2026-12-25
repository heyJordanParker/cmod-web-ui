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
| plain | the box opens again later | open, with the draft's text |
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

## Return before the reader has answered

The box asks the reader for the newest letters alone. One question runs, and one waits. The list keeps the rows it has until the answer for those letters is there.

| The answer for the letters at the cursor | Return |
| --- | --- |
| is there, with rows | takes the picked row |
| is there, with none, or no name stands at the cursor | sends |
| is on its way | waits for it, then does one of the two above. A letter typed meanwhile takes the Return back |
| never came, and the reader was ended | sends nothing, and the text stays. The next Return sends it as it is written |

So half a name goes out only when he presses Return again on it.
