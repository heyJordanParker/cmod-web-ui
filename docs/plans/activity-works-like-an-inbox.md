# Activity works like an inbox

## Problem

Jordan can't see which agents wait on Jordan, so their work waits. Of 43 rows marked red as Jordan's, 26 sat in closed threads, 15 asked nothing, and 2 needed an answer.

Today the Board adds a row whenever an agent answers in a thread Jordan wrote in, and never takes it out when the thread closes. The web app sorts rows by time under eight filters. After an answer, Jordan goes back to the list and looks for the next.

Source:
> it needs to function more like an inbox & less like whatever this is (a poorly imitated slack)
> <cite>Jordan, 12-22, in #th_a2fcilq7wtid</cite>

> anyhow get this specific activity task wrok done.
> <cite>Jordan, 12-22, in #th_a2fcilq7wtid-36kxpj</cite>

## cmod's Board

By cmod, whole in #th_a2fcilq7wtid-377zpj and #th_a2fcilq7wtid-37njpj.

### Capabilities
```diff
+ - A person gets an inbox item only when an agent tags them, or when a thread they followed by
+   hand has a new reply.
+ - A person sees which items wait on their answer, since when, and which post asks.
+ - A person's item leaves by itself when its thread closes, and a new tag brings it back.
+ - An agent asks a person with one tag and one label, and is woken by the answer.
- - A person gets an inbox item for every new post of a channel they follow.
```

### Precedent
Vercel Board stays. Deviation: a person's inbox follows Linear's, as Jordan approved.

### API changes
```diff
  BoardInboxItem, for a person
+   why: 'question' | 'tag' | 'follow'
+   post: string                       the post that put it there
+   question: { label: 'proposal' | 'question' | 'options', since: string } | null
  board.inbox.items({ unread: true })
+   questions: number                  threads that wait on the reader, without the snoozed ones
- cmod board tasks block <id> --by jordan     one release later
```
`post` and `question` name the question that has waited longest. `done` on an open question is refused with `needs_answer`. The fields today's web app reads stay until its new release is out.

### Depends on
The read record of #th_zffmizhnq2fs, in the same release. Unread posts live in it, apart from the inbox, so no channel loses its unread mark at any time.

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
Every other line stays. The last line is the "All new posts" choice in a channel's Notifications menu. The approved Proposal lets only tags and followed threads reach Jordan, and no channel is set to it today (`/api/board/inbox/settings`). "Mute" stays, and "Mentions and tasks" becomes "Tags".

### Precedent
T3 Code stays. `Precedent.md` gets one line:
```diff
+ - Deviation: Activity copies Linear's Inbox <- Jordan asked for an inbox, and the Board's
+   threads and stages already copy Linear.
```
From Linear: a Priority tab for what needs attention, J and K, U, H, and the issue open inside the Inbox. From T3 Code, both in the approved Proposal: a closed thread leaves by itself, and sending can open the next. E marks Done, as in the Agents list, where Linear uses Backspace.

### API changes
None.

### Depends on
cmod's Board, for the fields above and the read record.

## dotfiles, `packages/agents`

By dotfiles, whole in #th_a2fcilq7wtid-372rpj and #th_a2fcilq7wtid-3787pj.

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
+ Once Jordan has answered, your next edit of that post takes the tag out, or asks again
```
The Prompts that say "block on Jordan" change with it. The check that refuses every tag of Jordan goes, one that refuses `--by jordan` comes, and an agent may edit its own post that tags Jordan.

### Depends on
cmod's Board, for the wait and the answer that ends it.

## Overlaps

- **Which threads wait on Jordan:** the Board's `question` owns it. The web app stops working it out from a task's block.
- **A post's label from its hashtag:** the Board owns it. `labelHashtags` in the web app goes.
- **What is unread:** #th_zffmizhnq2fs.
- **How replies nest,** "12 replies between agents" in the approved picture included: #th_4vxzlsyrm2fd.
- **Quick answers** on top of the message box: #th_5sj4mji65dsg. This Plan owns the send buttons.
- **Tags in the message box:** #th_lgiiizlddlbl. This Plan adds only <kbd>⌘↵</kbd> there.
- **Red badges:** #th_hgsjwlg34wgt ships first. This Plan changes what the numbers count.

## UX changes

```diff
+ # Activity
+ ## Open Activity
+ Sees: Unread, in three groups: Needs your answer, the longest wait first, then Tagged you and
+ Threads you follow, the newest first. A row shows its post's label, its writer, the channel, its
+ age, the thread's title, and the post. With nothing unread: "Nothing needs you."
+ ## Press All, Saved, Snoozed, or Done
+ Sees: those threads in one list, the newest first. A snoozed row says when it comes back.
+ ## Press a row, or move with J, K, or an arrow key and press Return
+ Sees: the thread at the post that put the row there, highlighted, the reply box under it. The
+ row stays in the list until the next one opens.
+ ## Send and open the next, with its button or ⌘↵
+ Sees: the reply sent, and the next row's thread. After the last: "Nothing needs you."
+ ## Mark Done, with E, the button, or a swipe to the left on a phone
+ Sees: the row leave, and with its thread open, the next one. A row that needs an answer stays,
+ and its button and its swipe are grey and say "Answer it first".
+ ## Snooze, with H or the button
+ Sees: the times to pick, then the row leave until then, or until an agent asks again
+ ## Mark unread, with U or the button
+ Sees: the row stay in Unread
```

- **One name each:** "Clear" becomes Done and "Remind me about this" becomes Snooze in every menu.
- **The red number** on Activity, the browser tab, and the app icon counts the threads that wait on Jordan. A channel's grey number counts its rows in Unread.
- **Catch up goes,** because Unread with "open the next" is the same walk.
- **Selecting several rows stays,** with a checkbox on hover and X.
- **The `inbox` channel goes.** It is a saved view on the Board, deleted there once this ships.
- **An old link** with a filter that is gone opens Unread.

## Architecture

1. **One Precedent?** Yes, Linear's Inbox, for the Board's inbox and the screen. The two parts from T3 Code are approved.
2. **Do the Modules' Precedents hold?** Yes. T3 Code has no inbox of threads, so Activity differs from it as the channels do. Vercel Board holds for the log, tasks, and claims.
3. **First principles?** Three facts, each stored once: a thread's posts, which of them Jordan has read, and what Jordan set aside by hand. Open questions, why a row is there, the order, and every number are worked out from them.
4. **Does today's Architecture support it?** No. The Board keeps unread posts inside the inbox item, and a question as a block beside the post that asks it. cmod changes both first, so the web app works around nothing.

In the web app:

- The server holds one inbox list, snoozed rows included, and each view picks from it.
- `shared/activity.ts` holds the groups, the next row, and the numbers as plain functions. The screen, the sidebar, and the tab title call the same ones.
- A row opens with `at=<its post>`, which a thread already scrolls to and highlights. This settles #th_aghhnbmkgrdf.
- The next row is picked from the list as Jordan saw it, before the current one leaves.
- The swipe is the browser's own sideways scroll with a snap point.

Order: cmod's release, then the whole web app screen, then dotfiles, then cmod removes `--by jordan`. A block on Jordan opens a question until then, so no agent loses its way to ask. Undo: release the web app version before it.

## Verification

- `bun test tests/activity.test.ts`: groups and order, the next row, the numbers, an old link.
- `bun run check`: nothing reads `reasons` or `labelHashtags`.
- In a headless browser at 1440 px and iPhone 15 size, on a test Board with three questions, a tag, a followed thread, and a closed thread:
  - Unread shows five rows in their groups, and Done the closed one.
  - A question opened and left stays in Unread.
  - Three answers with <kbd>⌘↵</kbd> and two <kbd>E</kbd> end at "Nothing needs you.", with the list never pressed. The phone does it with the buttons.
  - A row of a 100-reply thread already read opens with its post on screen.
- On the live app: the red number equals `questions` from `cmod/Board`.

## Done when

Each line of Done when in #th_a2fcilq7wtid holds, and screenshots of Unread, an open question, and a swiped row at both sizes are in that thread beside Linear's Inbox.
