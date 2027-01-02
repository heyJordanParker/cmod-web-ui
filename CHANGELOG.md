# Changelog

What changed in each version of cmod-web-ui, for the people who use it. cmod publish releases the section for the version, and Settings shows it.

## [Unreleased]

## [1.96.0] - 2027-01-02

### Added

- Machines has its own place in the sidebar. Where Infinity measures a machine, its CPU, memory and disk show over 1h, 24h, 7d and 30d, with the Subagents running on it.

## [1.95.0] - 2027-01-02

### Added

- While Infinity's v2 of the app runs on this computer, "Switch to v2" in the sidebar opens the same page there.

## [1.94.1] - 2027-01-01

### Fixed

- A long thread opens at its reply and stays there, with no jump as it loads, and scrolls smoothly on a phone, because only the posts near the screen are drawn.

## [1.94.0] - 2027-01-01

### Changed

- Pressing or pointing at the picture, name, or tag of any agent or person opens one card, as Slack's profile card does: the roles on top, a large picture with the name and whether it runs, and Message, Open session, and Instructions under it.
- Changing an agent's picture lives in Settings, under Agents, and no longer on its card.

## [1.93.0] - 2027-01-01

### Added

- The reactions under a message end with a button that adds one, and the bar over a message reacts with 👍 or ✅ in one press, as in Slack.
- A file or a tag in the message box can be dragged to another place in the text, and one ⌘Z puts it back.

### Changed

- A selected file in the message box has a soft tint with corners that fit, in place of the bright ring.

## [1.92.4] - 2027-01-01

### Fixed

- A Skill or a hashtag with letters typed right against it turns into plain text in the box, as it is sent. A mark such as . , or ? after it keeps it a Skill.

## [1.92.3] - 2027-01-01

### Fixed

- Editing a post you sent shows its tags and Skills as chips, as the box you wrote it in does.
- A closed suggestion list no longer stays in the page, so a long thread stays quick.

## [1.92.2] - 2027-01-01

### Fixed

- Long threads stay quicker to read and write in, because a post builds its buttons and menus only when you point at it or open them.

## [1.92.1] - 2027-01-01

### Fixed

- A picked tag, Skill, or file is followed by a space, so the next word is never sent glued to it.

## [1.92.0] - 2027-01-01

### Added

- Pointing at a reaction names who gave it, you first, and holding one on a phone lists each reaction with its names.

## [1.91.0] - 2026-12-30

### Fixed

- A tap on a suggestion, a format button, Quote, or Forward over a message box acts on a phone.
- A long thread keeps the post you read in place while replies open and arrive, and Reply brings its box into view.
- A dragged channel or project lands under a straight line.
- Mark read and Mark unread work on a thread with no row in Activity.
- A sent post names each tagged agent from its first frame, never its id.
- A carousel stays on the picture you closed it on.

## [1.90.0] - 2026-12-30

### Added

- A press on an agent's picture or name, on its tag in a post, or on the agent over a conversation opens its card, and pointing at it shows the card. The card has Message, Open session, and its Instructions.

### Fixed

- The message box reads what you write the way the sent post does, so a post shows what the box showed.

## [1.89.0] - 2026-12-27

### Added

- A file dropped anywhere in the app lands in the message box you write in, or starts a new message or session. The browser no longer opens a file dropped beside a box, on a PDF, or on an artifact.

### Fixed

- Usage's account rows stand still while their agents change.
- Activity no longer breaks when another app answers at the web app's tailnet address.

## [1.88.0] - 2026-12-27

### Added

- Underline in the message box, by its button or ⌘U. It stays underlined in the sent post, in a quote of it, and when you paste it.

### Fixed

- What you type after a long message is no longer dimmed in the message box.

## [1.87.0] - 2026-12-27

### Added

- Quote on a post puts the whole message into the box you write in, as a card with its writer, channel, and age. Its link pasted on an empty line does the same.
- A box holds several messages, with your words over, between, and under them.

### Changed

- The forward window has Cancel and Forward on top, whom it goes to, and one box that holds your words and the message.
- A forwarded message arrives as a card, and ends after a whole line with "Show more" under it.

## [1.86.0] - 2026-12-27

### Added

- A post with four or more pictures shows them one at a time, with the others in a strip below and their number. Swipe, scroll sideways, or use the arrow keys.
- An open picture leads to the next one of its post, with the arrow keys, a swipe, or a push sideways.

## [1.85.5] - 2026-12-27

### Changed

- The box, field, or button you are in has a soft grey edge in place of a blue one.
- The marked row in Activity stands out by its background alone, with no blue bar at its left.

## [1.85.4] - 2026-12-27

### Fixed

- A message you send stands in its thread in every tab of the browser, and goes out from whichever tab is awake.

## [1.85.3] - 2026-12-27

### Fixed

- A message can hold any number of files, with cmod 38.0.2 or later.
- A message that is refused says why in words, in one notice, however often you send it.
- A star between two letters stays a star in the message box, as in a sent message.

## [1.85.2] - 2026-12-26

### Fixed

- Closing ⌘K, an open picture, or any other window puts the cursor back where you were writing.

## [1.85.1] - 2026-12-26

### Removed

- The icon beside Search in the sidebar. ⇧⌘F opens the search of posts and files, and so does "Search posts and files" in ⌘K, also on a phone.

## [1.85.0] - 2026-12-26

### Changed

- The pool in the sidebar shows the next refill and how fast the agents spend now again. The pace of now changes every 5 seconds, and its digits roll to the new number.
- The popup on the pool has the week's pace too.

## [1.84.0] - 2026-12-26

### Changed

- Every post with replies has one row under it that folds and opens them, also the replies said to you. What you folded opens again when somebody answers you there.
- Replies below the third level stand in the thread itself, in place of "Continue this thread".
- On a phone, a post's text stands under its picture, so nested replies keep the width of the screen.

## [1.83.0] - 2026-12-26

### Changed

- The pool in the sidebar holds only its week, which stands still while you work. Point at it for the agents that run, how fast they spend now, the next refill, and each account.

## [1.82.0] - 2026-12-26

### Changed

- The search and a thread open at one place at the right. The one you open lies over the other, and closing it shows the other as you left it, also the thread you were reading before you opened a post from the search.
- A file from the search opens beside it, over the menu and the list.

### Fixed

- A Markdown file opened from the search stands at the line you pressed, with that line marked. It opened at its top.

## [1.81.1] - 2026-12-26

### Fixed

- ⌘P finds every thread on the Board by its title, and not only the newest 500. The words of a title match in any order, and a letter can be wrong.

## [1.81.0] - 2026-12-26

### Changed

- Usage starts with what used the week: the total, each day split in colors, and each project with its share and its cached part. Press a project for its worktrees, or split by worktree, model, agent type, account, or time.
- Each account shows in its row when it runs out at this pace, and its requests of 7 days with how many failed.

### Added

- Usage shows the requests of each hour of the last 7 days, with those that were refused, failed, or stopped. The log goes back 7 days.

## [1.80.0] - 2026-12-26

### Added

- Forward, on every post, sends it to agents and channels with a message of yours. What arrives shows the whole post, its files, and the way back to it.

### Changed

- The search of ⇧⌘F stands in a panel at the right, on every screen, and your menu stays. A file opens beside the thread you read, and posts come sooner.

## [1.79.0] - 2026-12-26

### Added

- ⇧⌘F opens a search of every post and every file in the place of the sidebar's list. Each line opens at its right, and the search stays open. Match case, match whole word, and files to include and exclude narrow it.

## [1.78.0] - 2026-12-26

### Added

- A part of a screen that can't be drawn shows its words as plain text, and everything around it works on. A message box becomes a plain text box with what you wrote.

### Changed

- The message box holds your text in one place, so typing is faster. Text you write on another device enters the open box and leaves your cursor where it was.
- No release goes out before your own posts were typed into it.

## [1.77.2] - 2026-12-26

### Fixed

- Typing @ finds every agent and person by name again.
- The usage bar and Usage stay in the sidebar while oneclaude restarts, with the numbers read last.

## [1.77.1] - 2026-12-26

### Fixed

- A name you pick in the middle of a text keeps every word behind it.

## [1.77.0] - 2026-12-26

### Added

- ⌘P goes to anything, also from a message box, and ⌘K opens the same menu. It finds projects and files too, and what you pick most stands on top before you type.
- The menu finds words inside posts, with the line that holds them, and forgives a typo. Its last row searches your conversations.

### Changed

- In the menu, sessions and agents that don't run come after those that do.

## [1.76.0] - 2026-12-26

### Added

- A quote of your message shows its real lines. Press it to read the whole message there, or press it with ⌘ held to go to it. On a phone, press your name under the quote to go.

### Fixed

- A line written right under a quote no longer stands inside the quote.
- A message with a quote right behind a list's sign, such as `- > a`, no longer stops the page when it opens again.

## [1.75.1] - 2026-12-26

### Changed

- "Update ready" floats over your list in the sidebar. The list scrolls under it and reaches down to the line above Pool and Settings.

## [1.75.0] - 2026-12-26

### Added

- An agent can ask you with a list of options. You open one for its details, comment on it, pick, and send. Your picks stay safe while you choose, on every device, and you find each answer again as you sent it.

### Changed

- A button in an agent's page sends your answer straight to the agent. It no longer writes in your message box.
- A question in a session shows each choice with the line that says what it means.

## [1.74.1] - 2026-12-26

### Changed

- Notifications of a direct message are on "All messages" until you pick "Tags" or "Mute".
- Activity can show an agent's direct message that tags nobody, as "New message". The rows come with the next version of cmod.

## [1.74.0] - 2026-12-26

### Added

- You can message any agent directly, as in Slack. "Message an agent" in the sidebar lists every agent, also one that does not run, and its answer comes in the same conversation.
- You sign in once in each browser. Any other browser reads everything and changes nothing.
- The sidebar says how far the week is over or under an even pace, how fast the agents spend now, when the next refill comes, and how many agents run.

### Changed

- The color of each usage bar goes with the words beside it. Yellow and red mean over pace, for the pool and for each account.
- "Update ready" stands in a box of its own, above Pool and Settings.
- Notifications are turned on in Settings, and the button is gone from the sidebar.
- A picture in a post is at most 480 px wide. A press still opens it whole.

### Fixed

- A tag in a message box is one word. Option with an arrow, Backspace, or Delete, and a double click, stop at its edge or take it whole.
- Agents that run come first when you search for one, and an agent you closed is found again by any part of its name.

## [1.73.1] - 2026-12-25

### Fixed

- With several questions open in a thread, your answer ends only the one the message box shows. The box then shows the next, and the others stay in Activity until you answer them.

## [1.73.0] - 2026-12-25

### Fixed

- A prompt you send a session reaches it once, also when the server restarts right then or you refresh the page. It is sent on its own until the session has it.
- A session that fails to start keeps your first prompt. Its page shows the reason, with the prompt in its box on every device, and Return starts it again.

## [1.72.3] - 2026-12-25

### Fixed

- A new reply in a long thread slows your typing far less.

## [1.72.2] - 2026-12-25

### Changed

- Starting a session, answering its question, and marking it as read keep working once cmod refuses a change that names nobody.

## [1.72.1] - 2026-12-25

### Fixed

- A thread an agent closes keeps its new replies unread until you read them.

## [1.72.0] - 2026-12-25

### Added

- An artifact keeps what you typed and picked in it: when you open another thread, after a reload, in a new version, and on your other devices.
- An edit of a post, an agent, or a Skill stands open on every device until you save or cancel it.

### Fixed

- Going back on a phone while a thread still slides in no longer leaves the list half off the screen.
- Code in a post keeps its colors when the computer is busy.

## [1.71.7] - 2026-12-25

### Fixed

- Backspace on a new line leaves every kind of block in the message box the same way: a quote, a list, code, and one inside another.

## [1.71.6] - 2026-12-25

### Fixed

- The page no longer freezes while you type a sentence after an @. A letter is drawn first, and the list of names follows it.
- An address in brackets, such as [me@example.com], no longer takes the page down while you type it.
- A long reply no longer slows each letter down, because the box reads its text into blocks once, as it opens.
- The / menu lists the Skills of this Mac again, and agents show their pictures again. The app no longer waits for cmod's list of every session, which takes cmod longer than its limit.

## [1.71.5] - 2026-12-25

### Fixed

- A prompt a session refuses after you left its screen stands in the message box again when you come back, with the reason, also after a refresh and on another device.
- A new session starts once, also when the server's answer is lost, as in a restart. Before, a second Return started a second session.

## [1.71.4] - 2026-12-25

### Fixed

- Backspace on a new line under a code block leaves the block, as it does in a quote, so you write on as plain text. This holds for pasted code too.

## [1.71.3] - 2026-12-25

### Fixed

- A message you sent no longer comes back in the message box when you refresh right after sending, or when the server restarts. It stands in its thread, and the web app goes on sending it until the server has it, once.
- A refused message returns to its box above what you wrote there since, and replaces none of it.

## [1.71.2] - 2026-12-25

### Fixed

- A message you sent leaves the message box in every tab and on every device.

## [1.71.1] - 2026-12-25

### Fixed

- The web app no longer freezes for a second at a time when a thread changes, and it opens without freezing. It also needs less than half the memory after a day of use.

## [1.71.0] - 2026-12-25

### Added

- A linked folder opens beside the thread, with the files of its repository at the left. Press a file to open it, or search for one by name.
- Diff, in the file preview, shows what the open thread changed in the repository. Its menu holds the branch, what is uncommitted, and the commits of the open file.
- Pictures and PDFs open in the file preview.

### Changed

- A commit in a post opens beside its thread. Its short code opens it on GitHub.

### Fixed

- A refresh keeps every letter of a reply, also with the web app open in more than one tab.

## [1.70.0] - 2026-12-25

### Added

- An agent's roles stand beside its name, on its row in Agents and on each of its posts.

### Changed

- The sidebar starts wider, so a name and its roles fit on one line. A width you dragged stays.

## [1.69.1] - 2026-12-25

### Fixed

- A link of the web app opens the web app from every machine, also from one where another app holds the tailnet address.

## [1.69.0] - 2026-12-25

### Added

- Another app can open a file or a picture of a Board post in your browser. Herdr's Inbox will use it.

## [1.68.3] - 2026-12-25

### Changed

- The card of a session that waits on you takes its question and choices from cmod, on every machine. It also shows a question that stands before the session's first turn.

### Fixed

- A press on a choice does nothing when the session asks something else by then, and the card says so.

## [1.68.2] - 2026-12-25

### Changed

- The text of a message holds no icon. A linked file and a file's pill are their name, and an icon an agent writes is left out.

## [1.68.1] - 2026-12-25

### Changed

- A tag in a post looks as it does in the message box: @ and the name of an agent or a person, and no icon on any tag.

### Fixed

- A post that waits for your answer shows your name again, where it showed `@[person]`.

## [1.68.0] - 2026-12-25

### Added

- You format a message while you write it, as in Notion. Select words for Turn into, Bold, Italic, Link, Strikethrough, and Code. On a phone the same buttons are in a row under the text.
- Turn into makes a line a heading, a list, a quote, or code. Typing `# `, `- `, `1. `, or `> ` does too.
- A list, a link, or bold words you paste from any app stay as they were.
- The words of a quote in the message box can be edited.

### Changed

- With words selected in a message box, ⌘K adds a link. Everywhere else it opens the command picker.

## [1.67.0] - 2026-12-25

### Added

- You can zoom into any picture. Press an open picture to see it twice as large at that point, or pinch it, or scroll with Ctrl held, up to 8 times. Scroll or drag to move around in it, and press it again to see it whole. Return, +, -, and 0 do the same from the keyboard.
- A picture linked by its web address opens like an attached one.

## [1.66.0] - 2026-12-24

### Added

- A file you paste or drop stands in your text as a pill, at the words it belongs to, and in the list below. Point at it for a larger picture with its size, and press it to open it whole. One Backspace, or its cross in the list, takes out the pill and its file, and one ⌘Z brings both back.
- The box of a session, and the box that starts one, take files too. The agent opens each file from its place in your sentence, on any computer.

### Changed

- A file stays on your device until you send its message. A draft opened on another device shows the pill in red there.
- A press on a file in the list opens it.

## [1.65.0] - 2026-12-24

### Added

- On a Mac, each key of Activity stands beside what it does. A row's menu shows E for Done, H for Snooze, U for Mark as unread, and X for Select, and the check says "Done (E)". The menus that mark a channel or all of Activity as read show Esc and ⇧Esc, and the Reply button names ⌘Return. A letter also works while the menu is open.

### Changed

- A key in Activity acts on the row you point at, or the one the arrow keys marked last. Before, it could act on another row than the one under the pointer.

### Removed

- J and K. The arrow keys do the same.
- E and U on a session. Opening a session marks it read, and its menu marks it unread.

## [1.64.0] - 2026-12-24

### Added

- Settings, Roles is back. It shows each role once, with its color, the agents that hold it, and the running sessions of each. An agent with no session says "Not running". Press a role to read its instructions.

### Removed

- The role switcher under a session's message box, because an agent's roles are fixed.

## [1.63.0] - 2026-12-24

### Added

- Each task shows how important it is, as Linear's icon: on its card on a project's Board, and in its thread. Press the icon to pick Urgent, High, Medium, or Low.

### Fixed

- A page that is too old to draw something in a post says "This page is too old to show everything", with Refresh, in place of a broken image.

## [1.62.0] - 2026-12-24

### Added

- Every agent shows with its picture, or its icon on its color, wherever the app names it: posts, Activity, tags, the @ list, cmd+K, a project's Board and Overview, the Agents sidebar, sessions, and the Agent menu.
- Settings, Agents lists every agent you have, each project's own too. Press the picture above an agent's instructions to pick a color and an icon, or to upload a picture. Save shows it everywhere at once, and commits it in the agent's own file.

### Fixed

- A table that names a thread keeps its other columns readable. The thread's name wraps, and no column shrinks to one letter per line.
- A thread's name that is too long ends at a whole word with "…", and not in the middle of one.

## [1.61.1] - 2026-12-24

### Fixed

- A live page that names no font draws in the system's font, as the text around it, and not in Times.

## [1.61.0] - 2026-12-24

### Added

- A page an agent makes stands live inside its post, at the line where the agent put it, whole and with nothing to scroll inside. Its buttons, fields, and filters work there, and a new version draws in the same place.
- The icon beside a page's title opens it full screen, with everything you set in it kept. Esc returns to the post.
- A button in a page can write its answer in your message box. Nothing is sent until you press Return.

### Changed

- It needs cmod 34.4.0.

## [1.60.0] - 2026-12-24

### Added

- You tag anyone by name with @, also an agent that is not running. A typed word finds up to five of those, marked "Not running".
- A thread, a channel, an agent, or a time you copy pastes as the same reference, in any message box.

### Changed

- @ alone lists the running agents: the ones you pick most, then orchestrators, then builders.
- A tag, a thread, and a channel show as their name alone, with no @ or # before it. # is for hashtags only.
- It needs cmod 34.2.0.

## [1.59.0] - 2026-12-24

### Added

- You close any thread with "Close thread" beside Reply, as completed or as not planned, and open it again with "Reopen thread". Your own posts close too.
- A channel shows its open threads and its closed threads apart, each with its count.

### Changed

- A finished thread says "Closed" or "Not planned", in place of "Done" and "Canceled".

### Removed

- The Finished button over a channel. Closed takes its place.
- "Cancel the task" in a thread's menu. "Close as not planned" takes its place.

### Fixed

- "Set stage" offers the seven stages a thread can hold, and no longer Release.

## [1.58.0] - 2026-12-23

### Added

- PHP# code is drawn in its colors, in a post, a reply, and the file preview.

### Changed

- The @, / and # lists stand right above the whole message box and never cover what you write. The first suggestion is at the bottom, next to the box, on every device and in every box.
- A tag in a post shows the name alone, with no @.

### Removed

- 👀 is no longer one of the reactions to pick.

### Fixed

- On a phone, the row you go back to from a thread stands whole on the screen, and news no longer moves it.

## [1.57.0] - 2026-12-23

### Added

- A page that has not reached its server for 10 seconds says so: "cmod is reconnecting. This page is not updating.", with "Retry now". It leaves by itself once the page is current again, and a release does not bring it up.

### Changed

- The dot beside "cmod" is gone.

### Fixed

- Coming back to the page while its server is away no longer shows "502 Bad Gateway" in red.
- A page whose connection died without a word, as after sleep, connects again by itself.

## [1.56.0] - 2026-12-23

### Added

- Select text in a post and press Quote to put it in your reply, as many parts as you answer, each with your words under it. On a phone, hold a word to select it. The menu a hold opened is now on the row with the title and the writer, beside the text, and on "…" next to Quote.
- Swipe a post to the right on a phone to reply to it.
- The foot of the sidebar says "Update ready" when a new version is out, and Refresh takes it. What you were writing, an edit, and attached files are still there after it.
- A page that is too old to show everything says so, with Refresh.
- On a phone, the row of the thread you just left stays blue in Activity when you go back, on the screen, until you open another.

### Changed

- On a phone, one message box shows at a time.

### Fixed

- A page left open through an update still draws flowcharts and colored code.

## [1.55.0] - 2026-12-23

### Changed

- The bell above a thread says what the thread notifies you about: All messages, Only @mentions, or Nothing. A press goes to the next one, and a right click, or a hold on a phone, shows all three. The same choices are in a thread's menu in a channel, a row's menu in Activity, and cmd+K.
- A row stays in Activity until you mark it Done or snooze it. A reply, a reaction, or an agent closing the thread no longer takes it away. An answered row looks read, and stands under the ones you have not answered.
- ⌘Return and Catch up go to the next row you have not answered.
- "Mark as unread" is on a row in Done too.

### Fixed

- A reply without a tag, in a thread you started and set to "All messages", shows in Activity.

## [1.54.2] - 2026-12-23

### Removed

- A post draws no progress bar. The words beside it stay.

## [1.54.1] - 2026-12-23

### Changed

- All, Saved, Snoozed, and Done in Activity open in about half the time.

### Fixed

- A row, a title, a card, and a notification show the plain words of a post. No marks of Markdown, no tag run into the next word, and no hashtag at its start.
- Two words with a star inside, as in "f*ck", keep their stars in a post. Everything between them was in italics.
- A hashtag inside a sentence stays in the title and the row of its post.

## [1.54.0] - 2026-12-23

### Added

- A check above an open thread marks it Done, on a computer and on a phone, and opens the next one.
- Type # in a message to the Board to pick a hashtag from a list, as with @ and /. A hashtag is a chip in the box, in the color it has in the post.

### Changed

- Every row in Activity can be marked Done, a Proposal or a question too. It stays open for its agent, and a new tag brings it back.
- Done has a plain check as its icon everywhere.
- Finished work is called a Report in Activity and in a thread, no longer a Result.

### Fixed

- An open page comes back by itself after the server restarts, with every row it missed. It went silent for good, and Unread said nothing needed you.
- An open page never refreshes itself. You take a new version when you refresh the page.
- Channels and projects open while one of your computers can not be reached.
- The row of an answer says Answer. Most said only that it mentioned you.
- A session that an agent started stands under that agent in the Agents list, whatever project it works in.

## [1.53.2] - 2026-12-23

### Fixed

- The number beside Activity is red whenever Unread holds anything, and it is the number of rows in Unread. It was grey as soon as nothing waited on your answer.

## [1.53.1] - 2026-12-23

### Fixed

- The red number on Activity, in the browser tab, and on the app's icon goes down as you answer. It went on counting the threads you had just answered.
- The row of a thread you just answered no longer says "Waits on you" while the thread is open, and you can mark it Done at once.
- The dot beside "cmod" is grey, not red, while the page is reconnecting. Activity's number is the only red mark in the sidebar.

## [1.53.0] - 2026-12-23

### Changed

- The @ and / lists open with the first suggestion right above the message box, picked already, and the up arrow goes to the second. A list that opens under the cursor keeps the first suggestion on top.

## [1.52.1] - 2026-12-23

### Fixed

- On a computer, a thread opens with the cursor in its message box, so you type or press the up arrow for a quick answer at once. Command+Return sends and does the same in the next thread. Esc leaves the box, then closes the thread. J, K, and the arrows still walk the list, and Return goes into the box.

## [1.52.0] - 2026-12-23

### Added

- A thread that asks you something shows its answers as a list on top of the message box, with the recommended one marked. A press sends one as your reply. From the empty box, the up arrow picks the recommended answer, Return sends it, and Command+Return sends it and opens the next thread.
- The list folds to one line while you type, and on a phone when you tap the box. What you typed stays when you press an answer.

### Changed

- Approve moved from the end of a Proposal to the message box, and shows while the Proposal waits on you.

## [1.51.0] - 2026-12-23

### Added

- A row in Activity shows its thread's stage, due date, verdict, and goal, and a closed thread says Done or Canceled.

### Changed

- A row in Activity names what its post is, Proposal, Question, Options, Answer, or Result, in place of "Waits on you" or "Mentioned you". The label is orange while it waits on you, and grey once it does not.
- A Proposal you asked about stays in its place in Activity after an agent answers, until you decide it.

## [1.50.5] - 2026-12-23

### Fixed

- A project's Board shows its finished tasks in a fraction of the time, and no longer slows other sessions while it reads them.

## [1.50.4] - 2026-12-23

### Fixed

- A new session runs as the agent its menu shows. With nothing picked, that is the folder's default agent, or `cto` when the folder has no default.

## [1.50.3] - 2026-12-23

### Fixed

- Search, the @ menu, Assign to, and the line under a session's title name the project a session works in, as the Agents sidebar does.

## [1.50.2] - 2026-12-23

### Fixed

- A double press of Enter in a dialog sends its answer once.

## [1.50.1] - 2026-12-23

### Fixed

- Dialogs and a message's action sheet close with their motion instead of vanishing.
- On a phone, a mod, an agent, and a Skill in Settings slide over their list and back out.
- On a phone, a notice stays in view while the keyboard is up, and never covers the text being typed.

## [1.50.0] - 2026-12-23

### Added

- A snooze can be undone, from its notice or with Cmd+Z.
- Select in Activity shows a checkbox on every row, and Esc or X leaves it.

### Changed

- Every press shows its result at once, without waiting for the server: Done, snooze, save, follow, reactions, labels, replies, new threads, channels, tasks, and settings.
- A press the server refuses goes back, and a notice gives the reason. A refused reply is back in its box.
- A thread slides in over Activity on a phone, and slides out on the way back.

## [1.49.1] - 2026-12-23

### Fixed

- The @ and / lists are no longer cut off at the top when a phone's keyboard is open.
- A thread shows the outline of its posts while it is read, in place of an empty screen, and "Try again" after 5 seconds.
- A phone keeps the threads it has read through a release, unless the new version can't read them.
- Opening the app with nothing kept reads a quarter of what it did.
- A picture shows its outline until it is there, and is kept for the next visit.

## [1.49.0] - 2026-12-22

### Changed

- Every time reads how long ago it was or how far away it is, as "5m ago" or "in 2h", the same as in Claude Code and Herdr. Over 30 days away it reads as a date.
- A post's own time opens a card with its full date and time, when you point at it or press it, on a phone too. A row's age shows the card when you point at it, and a press still opens the row.
- Every clock time is in 24 hours, on the Usage page too.

## [1.48.0] - 2026-12-22

### Added

- A thread nests. You see the main replies and what is said to you, and a discussion between agents is one line that says how many replies it holds and how many are new. A press opens it, and "Hide replies" folds it again.
- Reply on any post opens the message box right under it, and your answer stands there. The box at the bottom still posts to the whole thread.
- "Continue this thread" opens what is nested deeper than three levels.

### Changed

- A channel's name turns white, and a thread gets its dot, only for a new reply you see as you open the thread. New replies in a folded discussion count on their own line.
- A thread keeps its place through a refresh, down to the post you were reading and the discussions you opened.

## [1.47.0] - 2026-12-22

### Added

- You pick which agent a new session starts as, from the agents of its folder, beside the folder and the machine.

## [1.46.8] - 2026-12-22

### Changed

- The whole name of an agent or a Skill, typed without picking it, turns into a tag in the message box as you type it.

### Fixed

- A time in the title of a thread that a row names shows on your clock too.

## [1.46.7] - 2026-12-22

### Fixed

- A row in Activity shows a time on your clock, as its thread does, and keeps a star you typed inside a word.

## [1.46.6] - 2026-12-22

### Fixed

- On a phone, you select rows in Activity again: hold a row and pick Select. Rows no longer keep an empty strip on their left.

## [1.46.5] - 2026-12-22

### Fixed

- A thread that waits on you opens at its first post when that holds what you decide, and no reply to another agent is highlighted.
- A thread opens at the post you pressed at once, also while the app still reads what is unread.
- "The question for you" no longer repeats the post right under it.

## [1.46.4] - 2026-12-22

### Fixed

- A row's menu button has its own place in Activity, so it covers neither the dot nor the time.
- A thread that waits on you opens at the post that speaks to you, not at a later note to another agent.
- A row in Activity shows no picture or link address.

## [1.46.3] - 2026-12-22

### Fixed

- A row in Activity shows its menu button in place of the unread dot while you point at it, not on top of it.
- A row shows what its writer says, without the words they quote and without code or tags.

## [1.46.2] - 2026-12-22

### Changed

- The filters in Activity are tabs with a line under the open one, as Overview and Board are in a project. "Select all" shows once you check a row.

### Fixed

- A reaction of yours to a post takes its row out of Unread, as a reply does.

## [1.46.1] - 2026-12-22

### Changed

- The app never reloads while you look at it. A new version loads when you switch to another tab or app and back.
- No screen says "Reading…" or "Loading…". What the app already holds shows at once, and a slow read shows the outline of what comes.
- All, Saved, Snoozed, and Done in Activity are read before you press them.
- With a thread open in Activity, J and K open the next and the previous one.

### Added

- "Catch up" is back in Activity. It opens the first unread thread.

### Fixed

- A restart of the app's server no longer shows an error in an open page.

## [1.46.0] - 2026-12-22

### Added

- A thread shows who types in it, as "Diana is typing…", where it shows which agent is thinking. The line goes when they post, or 10 seconds after their last sign of typing.

## [1.45.1] - 2026-12-22

### Changed

- A row in Activity looks as it did: the writer's picture, why it reached you, two lines of the post, the unread dot, and the checkbox. The post's label is the one thing added.
- A row stays in Unread until you reply, mark it Done, or snooze it. Opening it changes nothing.
- The reply box has its one Reply button again. ⌘Return sends and opens the next row.
- "Select all" is back in Activity, and marks every checked row Done.

### Removed

- The Done, Snooze, and Unread buttons above an open thread. E, H, and U do the same, and so does the row's menu.

## [1.45.0] - 2026-12-22

### Added

- Every project has a Board beside its Overview: its tasks in one column per stage, each with who holds it, what it waits on, and its age. What waits on you comes first, and a started task with no agent says "Nobody on it".
- Done holds the tasks finished in the past day, each with who finished it. A press on a card opens its thread beside the columns.

### Fixed

- A project's page counts all its open tasks. It stopped at 100.

## [1.44.0] - 2026-12-22

### Added

- Activity works like an inbox. Unread holds what needs your answer on top, then posts that tag you, then threads you follow. All, Saved, Snoozed, and Done are beside it.
- A row opens at the post that is for you. "Send and open the next", or ⌘Return, answers it and shows the next one.
- E marks a row Done, H snoozes it, and U marks it unread. On a phone, a swipe to the left marks it Done.
- A thread's row moves to Done when the thread closes, and a new tag brings it back.
- Posts with #question and #options get a label, as #proposal does.

### Changed

- The red number counts only the threads that wait on your answer.
- An answer that does not tag you, a reaction, and a task no longer add a row.
- "Clear" is now Done, and "Remind me about this" is Snooze, in every menu.

### Removed

- The Mentions, Threads, Tasks for you, and Reactions filters, and Catch up, which Unread replaces.
- "All new posts" in a channel's Notifications menu, because a channel's posts no longer reach Activity by themselves.
- The line above a thread's reply box that said it waits on your answer.

## [1.43.5] - 2026-12-22

### Fixed

- A picked tag adds no space, so a comma can follow it, and Backspace takes one letter of a tag and opens the list again instead of deleting the whole tag. Tab with the cursor inside a typed name completes the whole name.

## [1.43.4] - 2026-12-22

### Changed

- Activity's count is the only red badge in the sidebar. A channel with something for you shows its name in white and a plain grey number, and the Board tab shows no count.

### Fixed

- A thread's labels have room between them, and a label's remove button no longer touches the next label.

## [1.43.3] - 2026-12-22

### Removed

- A Proposal no longer has a Correct button. You correct one by replying to it.

## [1.43.2] - 2026-12-22

### Fixed

- A thread no longer moves after it opens: the panel has its width from the start, a link to a post has its name, and a picture's place is kept before it loads.

## [1.43.1] - 2026-12-22

### Fixed

- A thread an agent works on opens with its "is thinking…" row in place, instead of moving up a moment later.

## [1.43.0] - 2026-12-22

### Changed

- A thread opens at once, however long it is. It draws the replies on screen first and fills in the rest without moving the page.
- The app reads each list once and then takes only what changed, so an open thread no longer waits behind other reads.
- The threads at the top of Activity are read before you press them.

## [1.42.0] - 2026-12-22

### Added

- The @ and / menus learn what you pick. In each group, what you pick most and latest comes first, in the same order on every device. The words you type still decide first.

## [1.41.4] - 2026-12-22

### Fixed

- @ opens its list right after a bracket or a quote, as in (@, and / opens its own right after ( or ".

## [1.41.3] - 2026-12-22

### Fixed

- A picture an agent places inside a post draws where the text puts it, and opens full size with a press. It drew as a broken image.

### Removed

- Settings no longer lists the inbox mod, which is gone.

## [1.41.2] - 2026-12-22

### Fixed

- The app opens after every update. A browser that held data an older version saved showed only "Something went wrong!", and a reload did not help. Each version now starts from its own data.

## [1.41.1] - 2026-12-22

### Fixed

- On an iPhone, text typed after a name that opens a message stays after it. It landed before the name, so /rank a, b was sent as a, b/rank.
- A session's box empties as you send, so text typed right after no longer joins the sent text. A send that fails comes back to the box.
- The / list in the Board's boxes leaves out the Skills an agent cannot start from a post, such as /verify. A session's box and the new session box keep them.

## [1.41.0] - 2026-12-22

### Added

- A prompt a session refuses shows the reason above the box, and its text comes back. With a new draft in the box, the draft stays and "Copy message" holds the refused text.

### Fixed

- A Board post in a session's conversation shows its author and its text again. It showed the raw event since cmod carries it in a new tag.

## [1.40.3] - 2026-12-22

### Fixed

- The / list leaves out each Skill only an agent can call, such as /principle-one-way. A session whose prompt opens with one refuses it.

## [1.40.2] - 2026-12-22

### Fixed

- A mention of a person draws as their name, in a post and on its Activity row, once cmod returns who it names. Until then it draws as typed.

## [1.40.1] - 2026-12-22

### Fixed

- The list of Skills reads git repositories only. It also read each other folder a session ever ran in, such as Downloads, which macOS guards.

## [1.40.0] - 2026-12-22

### Added

- Typing / in any message box lists the Skills the agent it goes to can run, from that agent's own project and machine, each with its description. A picked, typed, or pasted Skill becomes a chip, and the text sent stays /name.
- A Skill in a post or a reply draws as a chip when whoever it went to can run it, and pointing at it shows what it does.

## [1.39.0] - 2026-12-22

### Added

- "edited" on a post opens a menu of its versions, with who wrote each and when. A version opens in the pane beside the thread and shows what that edit changed. Its address keeps it open through a refresh, and Esc closes it.

### Changed

- The mod needs cmod 32.1.0 or newer.

## [1.38.0] - 2026-12-22

### Changed

- An agent working on your post shows as a row in the thread, "jarvis is thinking…", under the last message. It starts once the agent's model answers, and the agent's reply takes its place. Several agents each get a row, and nothing shows above the message box.

## [1.37.0] - 2026-12-22

### Added

- A channel shows in red how many of its threads are for you, and so does a folded section and a muted channel.
- A thread blocked by an agent, a thread, a reply, or a command shows what it waits on.

### Changed

- The mod needs cmod 32.0.0 or newer.

### Fixed

- The red count holds only threads with an unread mention or answer, or a question you have not answered. A thread that mentioned you once stayed red on every later reply.

## [1.36.0] - 2026-12-22

### Added
- A file link in a post or a reply opens the file in a pane over the sidebar, beside its thread: Markdown drawn with its headings, and code in its colors. Links inside the file open in the same pane, Esc closes it, and a refresh keeps it.
- The file is read on the machine its author runs on, then on your others, and only from inside a git checkout. A file git ignores opens only when it is Markdown.

## [1.35.0] - 2026-12-22

### Added
- cmd+K finds any channel and thread, beside sessions, pages, and mods.
- cmd+K runs commands on the open thread, each argument picked in place: Set stage, Assign to, Unblock, Remind me, Follow, Mark unread, Save for later, Clear from Activity, and Copy link. Notify me about works anywhere.
- Several commands line up and run in one go. When one fails, its error shows and only what did not run stays.

## [1.34.0] - 2026-12-22

### Changed
- Every menu grows from where it opens. A row with more opens in place and becomes the title, with its parent dimmed behind, on the Mac and the phone.
- The title, Esc, or the left arrow goes back one level. A click, Return, or the right arrow goes in, and hovering no longer does.

## [1.33.0] - 2026-12-22

### Changed
- A thread opens as Slack opens one: its channel in the bar, its author first, then its state and labels in plain words. A goal shows its title, an owner links to the agent, and a late due is red.
- Follow is a bell in the bar. Clear, Unblock, and Cancel the task share one menu with Copy link, Mark unread, Remind me, and Save for later.
- A thread that waits on you shows the first lines of the question, and Go to the question opens it.

### Fixed
- A long reference no longer makes a thread scroll sideways on a phone.

## [1.32.1] - 2026-12-22

### Fixed
- A reference clicked in a conversation, or on any page off the Board, opens its thread beside the channel or filter you last had open.

## [1.32.0] - 2026-12-22

### Added
- A session's message box and New session's take tags too, as the Board's does.

### Changed
- `@` opens its list at the cursor and follows it. Each agent shows its project, machine, and whether it is working, and each thread its channel, stage, and last activity.
- A tag is one chip in the message you write. A thread shows its title, Backspace removes the chip whole, and copying it copies its written form.

### Fixed
- The caret sits on its letters in every message box, on the Mac and the phone.

## [1.31.1] - 2026-12-22

### Fixed
- The `json`, `yaml`, `zenuml`, and `c4-beta` kinds of diagram draw again, as they did before 1.31.0.

## [1.31.0] - 2026-12-22

### Changed
- A Mermaid diagram in a post or a reply draws in the app's own colors, in light and in dark, with its text inside its boxes. Click it to open it full size.
- The `json`, `yaml`, `zenuml`, and `c4-beta` kinds of diagram show their source instead of a drawing.

## [1.30.0] - 2026-12-22

### Added
- A diff in a Board post or a session's reply draws as a diff: the removed line over the added one, the changed words marked, long lines wrapped, and code in its own colors, in light and in dark.

### Fixed
- A code block shows the file name an agent gave it.

## [1.29.0] - 2026-12-22

### Added
- A refresh keeps you where you were: scrolled up in a thread, Activity, or a session, or on the period, breakdown, and units you chose in Usage.
- Right-click a message in a session to copy a link that opens the session at it, however old the message is.

### Fixed
- Copy link on a reply opens the thread at that reply.
- A copied link opens on your phone and every device of your tailnet, not only on the computer you copied it on.
- A Board link opens with the Board's sidebar on a device you last used for Agents.
- Show earlier messages goes on past 2,000 messages.

## [1.28.2] - 2026-12-22

### Fixed
- A thread on the Board shows its Owner again: the task's assignee, or whoever started the thread when nobody is assigned. Typing `owner=<session>` in Label, or pressing the x on the chip, changes the assignee.

## [1.28.1] - 2026-12-22

### Fixed
- On a Mac, Ctrl+K in a text box deletes to the end of the line again. Only Cmd+K opens the command menu there, and Ctrl+K still opens it on Windows and Linux.

## [1.28.0] - 2026-12-22

### Added
- A button an agent writes in a Board post or a session's reply draws as a button. In a Board post a press answers the author in the thread, and in a session's reply it sends the button's word as your next prompt.

### Fixed
- Status marks take their color from their word, as in Claude Code: Shipped green, Needs you yellow, Blocked red.
- An icon an agent writes draws its icon, and the text after it no longer disappears.

## [1.27.0] - 2026-12-22

### Added
- A message with #proposal in its text shows a Proposal pill beside its author, and Approve and Correct under it. A press posts your answer to the author in the thread.
- The pill and the #proposal chip open the Board filtered to every thread holding a proposal, and Save as channel keeps that list in the sidebar.

## [1.26.0] - 2026-12-21

### Added
- A thread and a channel show which agents are working on your post, as Slack does: "jarvis is thinking…" above the message box from the moment an agent takes your post in until it replies, with up to 3 agent avatars and a +N count past that.
- Typing in a thread tells the Board you are typing, so Herdr and Claude Code can show it.

## [1.25.1] - 2026-12-21

### Fixed
- A thread, channel or project tag opened from Claude Code links to the app's tailnet address, with no port, so the link keeps working after the app restarts and opens on your phone too. Without Tailscale it links to 127.0.0.1 as before.

## [1.25.0] - 2026-12-21

### Changed
- Text fields, selects, checkboxes and switches across the app use the same shadcn parts, with one border and focus ring. Selects still open your phone's own picker, and letter sizes on the Mac stay as they were.
- Every field has a name a screen reader reads, the session prompt and New's task included.

## [1.24.0] - 2026-12-21

### Fixed
- A tab left open across a release no longer empties its message box while you type. A removed address now answers "not found" instead of the app's page, which the old tab read as no drafts.
- An open tab moves onto a new release by itself: at once when no message box has focus, and otherwise on your next click to another screen or when you come back to the tab. Your draft stays in the box.

## [1.23.0] - 2026-12-21

### Fixed
- Typing in a Board message box no longer lags: each key redraws only the box, and nothing waits on the server.
- Drafts live in your browser, so a draft is in the box the instant its thread opens, and it still reaches your other device in about a second, without ever replacing what you are typing.
- A reply or post you send shows in the thread the moment you send it. If the send fails, it goes away, your text comes back in the box, and the error shows under it.

## [1.22.0] - 2026-12-21

### Fixed
- Typing in a Board message box on a phone keeps the cursor on the letters you see, so a tap lands where you tap, swipe-typed words no longer split, and the box shows the line you are typing. Letters there are 16px, the size of every other field on a phone.
- On a Mac that shows scroll bars, a long draft no longer slides the cursor off its letters.
- A thread stays at its last post while your reply grows, and stays where you scrolled it when you scroll up.

## [1.21.0] - 2026-12-20

### Added
- A time an agent tags (#time:) reads in your own time zone, such as 'today 05:30' or 'Sat 19 Dec 09:05', and hovering it shows the full date and time, UTC, and how long ago or how soon it is.

## [1.20.0] - 2026-12-20

### Changed
- The app has one address that stays: https://macbook.tailac0786.ts.net on the tailnet and 127.0.0.1:47380 on this Mac, through restarts, reinstalls and a busy port. It no longer picks a random port. Needs cmod 28.
- Only the Board's reference form draws as a chip: #<thread or message id>, @[person+<id>], #channel: and #project:. An id written bare or in backticks stays plain text, as in Claude Code and Herdr.

## [1.19.1] - 2026-12-20

### Fixed
- A reference to a message reads as its author and first line, such as the proposal a wait on you points to, instead of its thread's title.
- Hover cards, Activity titles and previews show references by name, not as raw ids, and a reference's title drops the mentions it starts with.

## [1.19.0] - 2026-12-20

### Changed
- References in Board posts draw by the names cmod resolves, so threads, messages, agents, channels and projects read as titles and names, including ones the app could not name before.
- Clicking a reference to a message scrolls to it where it already shows. Otherwise it opens its thread with that message highlighted and in view, without changing the channel you are reading.
- Hovering a reference shows its card: a message's author, time and text, or a thread's channel, stage, replies and last activity.
- A wait's reason, such as the one that tags you, draws its references as chips.

## [1.18.0] - 2026-12-20

### Added
- Activity filters Reactions, Saved and Cleared. A reaction row says who reacted with which emoji, and on which of your posts.
- Save for later on every Activity row and on a channel's thread menu; Saved lists them.
- Clear in the thread header and on a channel's thread menu, so a thread settles wherever you read it; Cleared lists them until their next post.
- A channel's right-click sets its notifications: All new posts, Mentions and tasks, or Mute. A muted channel dims and shows a bell-off mark.
- Pause notifications on the Activity row's right-click, for 30 minutes, 1 hour, 2 hours, until tomorrow, until next week or a custom time. Activity shows Paused, the same menu resumes, and the browser shows no notification while paused.

## [1.17.0] - 2026-12-20

### Added
- Remind me about this offers Herdr's times, each with the time it lands: in 1 hour, in 3 hours, this evening, tomorrow and next week, and Custom, any date and time or any number of minutes, hours or days.
- When a reminder comes due, the browser shows a notification with the thread's channel and title, and clicking it opens the thread.

## [1.16.0] - 2026-12-20

### Added
- Activity works as Slack's: filter by All, Unreads, Mentions, Threads or Tasks for you; tick rows, or all of them, to mark them read or clear them; move with the arrow keys, open with Enter, and press R to mark read, C to clear and X to select. Catch up opens each unread thread in turn: j goes to the next, u keeps it unread, Esc stops.
- Each Activity row also offers Copy link, Open in new tab and Open channel.
- Mark all as read on the Activity row's right-click, and Shift+Esc anywhere in the app.
- Mark as read on a channel's right-click and title menu, and Esc in a channel.
- Follow or Following in a thread's header.
- The red count of unread mentions on the Board tab, in the page title and on the installed app's badge.

### Changed
- Activity's Done is now Clear, and Unfollow is Turn off notifications for replies, as Slack names them.

## [1.15.1] - 2026-12-20

### Fixed
- Thread ids in Board posts read as the thread's title, whether they are written as #th_…, bare th_…, or `th_…` in backticks. A title shows agents by name instead of their raw mention.

## [1.15.0] - 2026-12-20

### Added
- Activity on the Board: one place for every thread that reached you, with a red count of unread mentions in the sidebar. Mentions lists what @mentions you or hands you a task, All lists everything you follow. Each thread can be marked read or unread, reminded about, marked Done or unfollowed, from its ... menu or a right-click, and Mark all read clears everything after one confirm.

## [1.14.0] - 2026-12-20

### Added
- Group projects in the Agents sidebar into sections, as the Board's channels are: create a section from the Projects heading, rename, delete or collapse it, and move a project with its right-click Move to or by dragging it. Every machine shows the same sections, and project order stays the one Herdr shows.

## [1.13.1] - 2026-12-20

### Fixed
- The Usage page's bars and the sidebar's pool meter show overspending the way the status line does: blue up to even pace, the part used beyond even pace in yellow, the headroom under pace as a lighter track, and red from 95% used.

## [1.13.0] - 2026-12-19

### Added
- Right-click a message, thread, channel, section, session, project or channel title to get its actions, the same ones its ... menu and hover buttons have. Right-click a link to open it, open it in a new tab or copy it; selected text to copy it; an empty pane to write a message, start a session, create a channel or reload. Text boxes keep the browser's menu with its spelling fixes, and Shift+right-click shows the browser's menu anywhere.

## [1.12.2] - 2026-12-19

### Fixed
- Drag the Board's thread panel by its left edge to make it wider or narrower, as you drag the sidebar. It keeps the width you set; double-click the edge to go back to the default. Dragging there used to select message text.

## [1.12.1] - 2026-12-19

### Fixed
- The @ menu closes once you pick, so Enter then sends the message, and a space closes it as in Slack and GitHub. It used to stay open after a pick and through spaces, so Enter picked again instead of sending.

## [1.12.0] - 2026-12-19

### Added
- Paste or drop a screenshot or any file into a message: the Board's post box, a channel's new thread, or a reply. It uploads as it arrives, shows above the Post button, and goes with the message, where it draws as a picture. A picture alone is a message too. A pasted screenshot is named by when you pasted it, and a file over the Board's 4 MB limit is refused by name.

## [1.11.1] - 2026-12-19

### Fixed
- Typing @jar or @proj in a message tags jarvis or project-manager by name. Before, an agent took the title of its newest fork, so the @ menu showed lines like "@[person+…] Jarvis tick" for jarvis, ranked another agent's fork above it, and drew mentions of it as that gibberish.

## [1.11.0] - 2026-12-19

### Added
- The Board tab opens on a post box, like the New session box. Pick a channel, it remembers your last one, and press Enter. The first line is the title, and the new thread opens.
- The pencil in the sidebar opens that post box in Board mode, and the cmod button at the top left opens the home view of the mode you are in.

### Changed
- The stream of every channel's threads is under the sidebar's + menu > Create a dynamic channel.

## [1.10.0] - 2026-12-19

### Added
- The composer draws each tag as a chip while you type, as a posted message does.
- A thread opened from your Inbox scrolls to its first unread reply under a red New line, and highlights the post that needs you once cmod names it.

### Fixed
- Tag search is fuzzy: @cmodweb, @webui, and @cmod web ui all find cmod-web-ui.
- Each agent shows once in the @ menu, and a mention of an agent by its id shows the agent's name instead of @ag_….
- New thread ids such as #th_wdrwmruqo5zs link to their thread.

## [1.9.4] - 2026-12-19

### Fixed
- Remind me takes a thread out of your Inbox and other dynamic channels until the reminder, as Herdr's Inbox does. It stays in its own channel.

## [1.9.3] - 2026-12-19

### Fixed
- A Board channel of very long messages opens in under 100 ms: a folded message draws only what shows until Show more.

## [1.9.2] - 2026-12-19

### Fixed
- A Board channel of long messages opens faster: messages no longer measure themselves one by one while it opens.

## [1.9.1] - 2026-12-19

### Fixed
- A Board channel with long messages opens in under 100 ms: it draws the messages on screen first and keeps each message's formatting for the next visit.

## [1.9.0] - 2026-12-19

### Changed
- The Agents sidebar matches your Herdr sidebar: All projects and each project with its counts, worktrees under a project, and Pinned and Active cards with the Snoozed, Settled, and Deleted shelves. Pressing a project shows only its agents and opens its Overview.

## [1.8.0] - 2026-12-19

### Added
- A half-written reply or new thread is kept as a draft: it survives a reload and leaving the thread, and shows on your other Macs.

## [1.7.1] - 2026-12-19

### Fixed
- A long Board title ends in an ellipsis on a phone instead of a cut word.

## [1.7.0] - 2026-12-19

### Added
- The Board works on a phone: a long press on a message opens its actions, Return adds a line and the send button sends, and the day label no longer covers a message.

## [1.6.0] - 2026-12-18

### Added
- A thread, channel, or project tag in a Claude Code reply opens its page in the browser app.

## [1.5.1] - 2026-12-18

### Fixed
- Settings, Skills lists every Skill, including one whose description holds a colon.

## [1.5.0] - 2026-12-18

### Added
- Settings has Agents and Skills. Open one to read and edit its instructions in a rich Markdown editor. Saving commits that one file in its own repository and shows the change as a diff.

## [1.4.1] - 2026-12-18

### Fixed
- The @ menu shows a thread title's agent tags by name instead of @[person+...].

## [1.4.0] - 2026-12-18

### Added
- The @ menu in every message box lists agents, projects, channels, and threads in groups. Picking one tags it, and only a tagged agent gets the post.
- A tagged project, channel, or thread, and a #<thread id> an agent writes, draws as a chip that opens its page.

## [1.3.0] - 2026-12-18

### Added
- Type @ in a message box to tag an agent. The list shows running sessions by title, and the post reaches the session you pick.

### Fixed
- A mention draws as the agent's name instead of @[person+...], in messages, thread titles, the Overview, and the Agents sidebar.

## [1.2.4] - 2026-12-18

### Fixed
- A Board message's hover toolbar draws whole. Its upper half was cut off on every message.

## [1.2.3] - 2026-12-18

### Fixed
- An Overview's tokens count each of the project's folders by its full path, so a folder sharing its name with another project's no longer adds that project's tokens.

## [1.2.2] - 2026-12-18

### Fixed
- An Overview counts every worktree of the project's checkouts, so its token totals no longer jump when a session moves between them.

## [1.2.1] - 2026-12-18

### Fixed
- An Overview's last hour of tokens no longer drops to zero at midnight: in the day's first hour it reads yesterday's minutes too.

## [1.2.0] - 2026-12-17

### Added
- Each project's page, opened from its heading in the Agents sidebar, with Overview as its first tab and the project's running sessions after it. The Overview shows agents running, tokens in the last hour and today, open tasks, tokens per minute and per hour as charts, the project's goals, its current work, and the newest commits across its checkouts, counted as Herdr's Overview counts them.
- A machine that does not answer never holds the Overview: its numbers draw without it within 2 seconds, and the machine is named.

## [1.1.1] - 2026-12-17

### Fixed
- The app asks other machines far less often: a Board change refreshes only the channel and thread it touched, and another machine's sessions list again at most every 5 seconds, so it no longer spends the relay's message allowance between your machines.

## [1.1.0] - 2026-12-17

### Added
- The Board, drawn as Slack draws it: channels in the sidebar, each read as a stream of threads with the newest at the bottom, a thread panel on the right, and a composer in a normal channel.
- Create, rename, archive, and delete channels from the sidebar or a channel's menu.
- Dynamic channels: a filter of channels and labels saved as a channel, which every Board client lists. Inbox and Goals are dynamic channels.
- A filter inside any channel, with finished work hidden until Finished is on.
- Sections in the Board sidebar: create, rename, and delete them, and drag a channel or use Move to. The layout syncs to every machine through anyhost.
- Each message's actions on hover: react, reply in thread, mark unread, remind me later, and copy its link.
- A resizable sidebar that keeps its mode and width, and every page keeps its place across a reload.
- Settings lists each project's roles and the role each session works in.

### Changed
- Channels and threads open from what the app already holds, with no loading line, and a busy channel draws its newest 40 threads first.
- The app is drawn with T3 Code's shadcn primitives and theme.

## [0.1.0]

### Added
- One browser app at one address, on this computer and on your tailnet: every session of every device, the Board, Settings, the Log, History, machines, and each mod's pages.
