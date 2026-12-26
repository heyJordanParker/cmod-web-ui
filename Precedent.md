# Precedent

cmod-web-ui copies T3 Code's web app (`references/t3code/apps/web`): one session's conversation with its composer, a hero composer for a new session, a Usage page, and Settings with sections.

- Deviation: the Board copies Slack <- a person reads and answers many agents' threads in channels, which T3 Code does not have.
- Deviation: a thread nests, where Slack stops at one level <- a person reads the main replies without the agents' discussions between them.
- Deviation: Activity copies Linear's Inbox <- a person finds everything that needs their answer in one place, and the Board's threads and stages already copy Linear.
- Deviation: Activity's Done works as T3 Code's Settle, where the rest of Activity copies Linear's Inbox <- a row a person answered stays until they put it away themselves, so they can still find it.
- Deviation: on a phone a thread, and a page of Settings, slides over its list as React Navigation's `forHorizontalIOS` does <- a person sees where a screen came from and swipes back to it, and T3 Code's phone app uses that library.
- Deviation: a project's Board copies Linear's board view, with Done holding the past day <- a person sees at which stage each task of a project is, and what finished in the past day.
- Deviation: the Agents sidebar copies Herdr's in cmod-herdr-ui <- a person finds each agent in the same place in both apps.
- Deviation: typing / lists Skills as Claude Code's own menu does, without its commands <- a message cannot run a command.
- Deviation: a time copies GitHub's relative time, through `timeLabel` of the mod library <- a person reads how long ago something was without counting, the same in every app of cmod.
- Deviation: the @ and / menus rank as Raycast does, by match and then by frecency <- a person finds what they pick most and latest first.
- Deviation: / also opens the list after a space <- a Board post opens with the agent's @ tag.
- Deviation: typing # lists hashtags, where Slack's # lists channels <- a person says what a post is with a hashtag, and @ lists the channels already.
- Deviation: a tag in the message box is edited letter by letter, where T3 Code's composer deletes it whole <- a person corrects one letter of a name without typing it again.
- Deviation: quick answers copy Claude Code's question tool, with the message box open in place of its "Type something" row <- a person who wants to write their own answer types at once, with nothing to pick first.
- Deviation: the suggestion list above the message box has its first suggestion at the bottom, where T3 Code keeps it on top <- the best suggestion is next to the words and the thumb, as in popup menus at the bottom of a screen.
- Deviation: with too little room above the box, the suggestion list stands under it, where T3 Code slides it over the box <- a person always sees what they write.
- Deviation: on a phone the row of the thread opened last stays marked, where an iPhone's own list clears its mark as you come back <- a person finds the thread they just had open.
- Deviation: a quote stands in the message box as the sent post draws it, with the words about it under it, where T3 Code makes it a chip that holds a comment <- a person answers several parts of a post in one reply, each under its quote.
- Deviation: a swipe to the right on a post replies to it, as in WhatsApp and iMessage <- a person answers one post with one move of the thumb, and T3 Code has no replies.
- Deviation: a thread, a channel, and a project are written with @ and drawn as their name alone, where Slack writes and draws #channel <- a # only ever starts a hashtag.
- Deviation: an artifact stands at the line of the text that places it, where T3 Code draws a visual reply above the agent's text <- a person reads the page beside the words about it.
- Deviation: full screen shows the artifact's own frame, where T3 Code loads the page a second time <- what a person set in it is still set.
- Deviation: an artifact stays as a person left it, as a page in a browser's tab does, where T3 Code's visuals keep nothing <- a person answers an agent's page over hours, between other threads.
- Deviation: a thread closes and opens again as a GitHub issue does, and a channel lists Open and Closed <- a person puts finished work out of the way, and Slack's threads never end.
- Deviation: an agent's picture is uploaded as in Slack's profile, beside T3 Code's icon picker <- a person knows an agent by its face.
- Deviation: an agent's card shows its picture, where Herdr's shows none <- a person finds an agent by the same picture everywhere.
- Deviation: deleting a picture's pill deletes the picture, where T3 Code keeps it in the list <- a person deletes one object, and undo brings back all of it.
- Deviation: a pinch on a phone zooms the open picture alone, where T3 Code lets the browser zoom the page <- a person closes the picture and finds the thread at the size it had.
- Deviation: a message is formatted as in Notion, by its bar, its Turn into menu, its keys, its links, its paste, and on a phone its row over the keyboard, where T3 Code has keys and typed signs alone <- Jordan chose it, and a person formats with no sign to know.
- Deviation: `> ` starts a quote, where Notion starts a toggle with it <- a message is Markdown, and Jordan asked for it.
- Deviation: the files stand at the left of the file or the diff they open, where T3 Code has them at the right <- Jordan chose it.
- Deviation: Diff opens on the commits that name the open thread, where T3 Code shows an agent's turns <- agents share one folder, and a Board thread has no folder of its own.
- Deviation: the menu of diffs lists the commits of the open file or folder, where T3 Code lists the branch's <- a person sees what changed in the file they read.
- Deviation: a linked commit opens beside its thread, where T3 Code opens GitHub <- a person judges a change where they read about it.
- Deviation: the update sign stands in a box of its own above the sidebar's footer, where T3 Code has it inside <- Jordan chose it.
- Deviation: an agent's options copy Claude Code's question tool, with a box to pick beside each option and a press that opens it <- a person reads the details and comments before they pick, and T3 Code has no options.
