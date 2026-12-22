# Activity works like an inbox

## Problem

Jordan can't see which agents wait on Jordan, so their work waits. Of 43 rows marked red as Jordan's, 26 sat in closed threads, 15 asked nothing, and 2 needed an answer.

Source:
> it needs to function more like an inbox
> <cite>Jordan, 12-22, in #th_a2fcilq7wtid</cite>

## cmod's Board

### Capabilities
```diff
+ - A person gets an inbox item only when an agent tags them, or when a thread they followed by
+   hand has a new reply.
+ - A person sees which items wait on their answer, since when, and which post asks.
+ - A person's item leaves by itself when its thread closes, and a new tag brings it back.
+ - An agent asks a person with one tag and one label, and is woken by the answer.
- - A person gets an inbox item for every answer in a thread they wrote in, every reaction to
-   their posts, every task assigned to them, and every new post of a channel they follow.
```
A task assigned to Jordan reaches Jordan when its post tags Jordan.

### Precedent
Vercel Board stays. Deviation: a person's inbox follows Linear's, as Jordan approved.

### API changes
```diff
  BoardInboxItem, for a person
+   why: 'question' | 'tag' | 'follow'
+   post: string                      the post that put it there
+   question: { label: 'proposal' | 'question' | 'options', since: string } | null
  board.inbox.items({ unread: true })
+   questions: number                  threads that wait on the reader, without the snoozed ones
  board.threads({ label: ['task.blocked-by=jordan'] })
*   answers the threads with an open question, so Herdr's inbox keeps working
- cmod board tasks block <id> --by jordan   one release later
```
`post` and `question` name the question that has waited longest. `done` on an open question is refused with `needs_answer`. The fields today's web app reads stay until its new release.

### State
A row is never stored. It is worked out from the log and Jordan's record, so a restart at any point shows the same rows.

| Fact | Kept in | Starts | Ends |
| --- | --- | --- | --- |
| Open question | the thread's log | an agent's post first holds Jordan's tag and one of the three labels, by a new post or an edit | Jordan replies to that post, or posts in the thread to no post in particular. The tag or label is edited out, the post is deleted, or the thread closes |
| Question from a block, until `--by jordan` goes | the thread's log | the block. Its post is the agent's last one before it, its label Question | the same, or the block is lifted |
| Read posts, which no row depends on | the read record | Jordan opens the thread | Unread |
| Followed | Jordan's record | Jordan follows | Jordan unfollows |
| Done | Jordan's record, as a time. A close is read from the thread's log | Jordan marks it, or the thread closes | a tag after that time, or a reply after it in an open thread Jordan follows |
| Snoozed | Jordan's record, as a time | Jordan snoozes | its time, or a question opened after Jordan snoozed |
| Saved | Jordan's record | Jordan saves | Jordan removes it |

- **An edit never asks an answered question again,** so linking a new Plan revision in an approved Proposal stays quiet. To ask again, an agent posts a reply with the tag and the label that says what changed.
- **Two questions in one thread are answered one at a time.** A reply from Activity answers the post its row opened, and the row then names the next.

### Depends on
The read record of #th_zffmizhnq2fs, accepted first and shipped in the same release, so no channel loses its unread mark.

## cmod-web-ui

### Capabilities
```diff
+ - A person sees what needs their answer above everything else unread, and answers one and gets
+   the next, from the keyboard or the phone.
- - A person saves a thread for later, follows it, or clears it from Activity until its next post.
+ - A person saves a thread for later, follows it, snoozes it, or marks it Done until it needs
+   them again.
- - A person filters Activity by mentions, threads, tasks, and reactions.
- - A person sets a channel to put every new post in Activity.
```
The last line is the "All new posts" choice in a channel's Notifications menu. No channel is set to it today. "Mute" stays, and "Mentions and tasks" becomes "Tags".

### Precedent
T3 Code stays. `Precedent.md` gets one line:
```diff
+ - Deviation: Activity copies Linear's Inbox <- Jordan asked for an inbox, and the Board's
+   threads and stages already copy Linear.
```

### API changes
none

### Depends on
cmod's Board, for the fields above and the read record.

## dotfiles, `packages/agents`

### Capabilities
```diff
+ - An agent can ask Jordan for an answer with one tag, and is woken when the answer comes.
```

### Precedent
Linear, which /board already copies. Deviation: the post's label says that an answer is needed.

### API changes
```diff
  /board
- A question for Jordan exists only as a block with `--by jordan`
+ A question for Jordan is one post that tags Jordan with #proposal, #question, or #options
+ A tag with none of the three is for Jordan to read, and nothing waits on it
+ To ask again after an answer, reply with the tag, the label, and what changed
+ When Jordan answers your question under another post, edit your post and take the tag out
```
The check that refuses every tag of Jordan goes, one that refuses `--by jordan` comes, and an agent may edit its own post that tags Jordan.

### Depends on
cmod's Board, for the wait and the answer that ends it.

## Overlaps

- **Which threads wait on Jordan:** the Board's `question` owns it. The web app stops working it out from a task's block.
- **A post's label from its hashtag:** the Board owns it. `labelHashtags` in the web app goes.
- **How replies nest** is #th_4vxzlsyrm2fd's, **quick answers** #th_5sj4mji65dsg's, and **tags in the message box** #th_lgiiizlddlbl's.
- **Threads that wait on Jordan in Herdr's inbox:** the Board answers them through the same label filter as today, and Herdr changes nothing.
- **claude-inbox's Inbox** is being removed in its own thread.

## UX changes

```diff
+ # Activity
+ ## Open Activity
+ Sees: Unread, with what waits on you first, the longest wait on top, then posts that mention
+ you, then replies in threads you follow. A row is the one of 1.43.5, with its post's label added. With nothing unread: "Nothing needs you."
+ ## Press All, Saved, Snoozed, or Done
+ Sees: those threads in one list, the newest first. A snoozed row says when it comes back.
+ ## Press a row, or move with J, K, or an arrow key and press Return
+ Sees: the thread at the post that put the row there, highlighted, the reply box under it. The
+ row stays, however often it opens, until Jordan replies, reacts, marks it Done, or snoozes it.
+ ## Press ⌘↵ in the reply box
+ Sees: the reply sent under the post it answers, and the next row's thread. With a second question
+ in the same thread, that one is next. After the last: "Nothing needs you."
+ ## Mark Done, with E, the row's menu, or a swipe to the left on a phone
+ Sees: the row leave, and with its thread open, the next one. A row that needs an answer stays,
+ and its menu item and its swipe are grey and say "Answer it first".
+ ## Snooze, with H or the row's menu
+ Sees: the times to pick, then the row leave until then, or until an agent asks again
+ ## Mark unread, with U or the row's menu
+ Sees: the row stay in Unread
```

- **One name each:** "Clear" becomes Done and "Remind me about this" becomes Snooze in every menu.
- **The red number** on Activity, the browser tab, and the app icon counts the threads that wait on Jordan, without the ones Jordan snoozed. A channel's grey number counts its rows in Unread.
- **Catch up goes.** Unread with "open the next" is the same walk.
- **The `inbox` channel goes.**
- **An old link** with a filter that is gone opens Unread.
- **A post taller than the screen** opens at its first line. Today it opens in its middle.

## Architecture

1. **One Precedent?** Yes, Linear's Inbox, for the Board's inbox and the screen.
2. **Do the Modules' Precedents hold?** Yes. T3 Code has no inbox of threads, so Activity differs from it as the channels do. Vercel Board holds for the rest.
3. **First principles?** Three facts, each stored once: a thread's posts, which of them Jordan has read, and what Jordan set by hand. The rest is worked out, as State shows.
4. **Does today's Architecture support it?** No. The Board keeps unread posts inside the inbox item, and a question as a block beside the post that asks it. cmod changes both first.

In the web app:

- `shared/activity.ts` holds the groups, the next row, and the numbers as plain functions.
- A row opens with `at=<its post>`, which a thread already scrolls to and highlights. This settles #th_aghhnbmkgrdf.
- The next row is picked from the list as Jordan saw it, before the current one leaves.

Order: the web app's screen ships first, in 1.44.0, on the Board as it is. It works out `why`, `post`, and `question` from the thread's posts and its block, in `cli/src/server/activity.ts`. cmod's fields replace that file when they ship, then dotfiles changes how agents ask, then cmod removes `--by jordan`. Undo: release v1.43.5.

A question from a block opens at the post the agent links as it asks, then at a labeled post written or edited since Jordan's last reply, then at the agent's last post.

## Verification

- `bun test tests/board.test.ts` in cmod: each row of the State table, and a restart between a post and the read of the inbox.
- `bun test tests/activity.test.ts`: groups and order, the next row, the numbers, an old link.
- In a headless browser at 1440 px and iPhone 15 size, on a test Board with three questions, a tag, a followed thread, and a closed thread:
  - Unread shows five rows in their groups, and Done the closed one.
  - Three answers with <kbd>⌘↵</kbd> and two <kbd>E</kbd> end at "Nothing needs you.", with the list never pressed. The phone does it with the buttons.
  - A row of a 100-reply thread already read opens with its post on screen.
- On the live app: the red number equals `questions` from `cmod/Board`.

## Done when

Each line of Done when in #th_a2fcilq7wtid holds, with a snoozed question out of the red number, and screenshots of Unread, an open question, and a swiped row at both sizes are in that thread beside Linear's Inbox.

## Revisions

1. The first design.
2. Jarvis's eight gaps closed: one source for a question, its states, and what else changes for Jordan.
3. The screen ships before cmod's fields, because Jordan refused the wait.
4. The row and the reply box are the ones of 1.43.5, with the label added. A row stays until a reply or Done, and ⌘Return is a shortcut without a button. Jordan refused the new row, the new button, and a row that leaves once opened.
