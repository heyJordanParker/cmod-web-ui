# The Board says why a row is in Activity

## Problem

Jordan follows a thread he posted, and none of its replies reach Activity. The web app cannot tell that follow from an automatic one, so it hides both. It also reads every thread of his inbox to work out for itself why a row is there, which post put it there, and what it asks. cmod 33.13.0 says all of it now, so the same rule stands in two programs, and they can drift apart.

Source: #th_xhnof36a7kcs, from the Proposal Jordan approved in #th_a2fcilq7wtid-363lpj.

They agree today. I read his whole inbox both ways on 33.13.0, on 12-23:

| | The web app's own rule | cmod |
| --- | --- | --- |
| Rows that are not Done | 37 | 37 |
| Unread | 15 | 15, the same threads |
| Why, and the post a row opens at | | The same for all 168 rows both list |
| Done rows | 131 | 132. The one more is a thread that once tagged him |

So the switch moves no row he sees now. Two things differ, and this design keeps the web app's way in both: for 12 of the 40 open rows cmod's time is not the time of the post shown, and a reaction to a question asked with a tag takes the row out of Unread only in the web app.

## cmod-web-ui

### Capabilities
none. "A thread they follow has a new reply" becomes true for a thread he posted.

### Precedent
Linear's Inbox, as today. No deviation.

### API changes
The app's own `/api/board/activity` keeps its shape. No other program reads it.

### Depends on

- cmod 33.13.0 or later, for `why`, `post`, `isUnread`, and `question` of an inbox item and the event `inbox.changed`.
- #th_sqnfpbqteerx: the Board says whether the person follows a thread by hand, before any reply comes. Today an item exists only once something reached him, so the bell would say Follow right after he pressed it.
- #th_7pkkw6clfizj: Jordan's answer on what a reaction does to a question, built in cmod. Until then this switch would take away what a reaction does today.

The build starts once both are in a release of cmod, and `.claude-plugin/plugin.json` will ask for that release.

## Overlaps

- #th_7pkkw6clfizj changes how a question leaves Unread. That rule is then cmod's alone, and this waits for it.
- cmod's design `person-inbox` names the rules the web app deletes: `reachOf`, `askedIn`, `questionIn`, and `labelHashtags`.

## UX changes
none. The rows, their order, and the reply box look the same: a row is sorted by the time of the post it shows, as today, and not by cmod's `at`. A question in a post with no label shows no label, as today, though cmod names it `question`.

## Architecture

1. **One Precedent?** Yes.
2. **Do the Modules' Precedents hold?** Yes.
3. **First principles?** The Board holds the threads and the person's acts, so it alone can say why a row is there.
4. **Does today's Architecture support it?** Yes. The held list stays, and only what fills it changes.

Deleted:

- `cli/src/server/activity.ts`: the reading of every thread, what it remembers, and the half of `settleClosed` that moves a closed thread to Done, which cmod does itself.
- `reachOf`, `askedIn`, `mayReach`, and `isFollowed` in `cli/src/shared/activity.ts`, and `questionIn` in `blockers.ts`, with their tests. cmod has the rules and their tests.
- `labelHashtags`, once a test post shows that cmod sets the label itself.

Changed:

- `cli/src/shared/board.ts`: the inbox item gains cmod's four fields, checked with zod.
- `cli/src/server/routes/board.ts`: reads the pages of a list and gives each item as a row. The label is the one on the post.
- `cli/src/app/screens/thread.tsx`: the question card opens the post of the thread's row in the All list, which holds the snoozed and the cleared rows too. So a question he snoozed or cleared without an answer keeps its link.
- "Following" is what the Board says of the thread itself, and not a reason of its row.
- `cli/src/server/live.ts`: a thread that closes is still read whole, so its dot goes and its channel turns grey. cmod does not do that.
- `cli/src/server/live.ts`: `inbox.changed` reads the held Activity and the read marks again, so a press in one page shows in another.

Undo: revert the commit, and publish the version before. cmod keeps every field the old version reads.

## Verification

On a Board of its own, never on Jordan's:

- the person posts a thread and follows it, an agent replies with no tag: a row in Unread. After an unfollow, the next reply gives none
- the person follows a thread whose replies are all older: the bell says Following at once, and Stop following works
- a thread with an unread reply is closed: its dot goes
- a question is snoozed, and one is cleared: "Go to the question" opens it in both
- a tag, a question by label, a question by block, a reaction, a reply, Done, a snooze, and a closed thread: the row before and after, in two open pages
- a post with `#question` in its text carries the label

On Jordan's Board, reading only: both ways again before the switch, for every row, as in the table above, with the time each one is sorted by.

## Done when

- Jordan follows a thread he posted, an agent replies with no tag, and Unread shows a row for it. After an unfollow it shows none.
- `cli/src/server/activity.ts` is gone, and every row comes from the fields of the inbox item.
- A row marked Done or read in one open page changes in another by the event of the Board.

## Revisions

1. The first design.
2. The bell, the dot of a closed thread, the card of a snoozed question, the order, and a reaction keep what they do today. It waits for two parts of cmod.
