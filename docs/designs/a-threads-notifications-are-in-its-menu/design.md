# A thread's notifications are in its menu

## Problem
Jordan sees a bell above every open thread. Slack, which the Board copies, has none there. The bell says what it does only in a tooltip, and a phone has no hover. On a thread Jordan started it says "Follow" even after the press.

Source:
> @jarvis & @cmod-web-uithe f*cking notifications button is half-assed, has terrible UX & has nothing to do with either Slack, Discord, or any sensible fukcing system. Which part of SYSTEM PRECEDENT isn't f*cking clear? and which part of COPY and STOP BEING F*CKING CREATIVE is not f*cking clear?
> <cite>Jordan, 12-23, #th_mb2hfv5aofcw</cite>

## cmod-web-ui

### Capabilities
none. "A person saves a thread for later, follows it, snoozes it, or marks it Done until it needs them again" stays.

### Precedent
Slack, as `Precedent.md` says, and one deviation from it goes. [Slack's help](https://slack.com/help/articles/115000769927-Use-threads-to-organize-discussions-): "Click the three dots icon." and "Select Get notified about new replies or Turn off notifications for replies." On a phone: "Tap the three dots icon below the original message."

| Control | Slack | Here, once built |
| --- | --- | --- |
| A bell above a thread | none | none |
| The three dots of the first post | holds the item | holds the item |
| The words | the two above | the same two |

### API changes
none

### Depends on
cmod's Board. Since 33.13.0 its reason `thread` names only a thread Jordan follows by hand. #th_sqnfpbqteerx adds the read for a followed thread with no new reply, in 33.16.0.

## Overlaps
The Done button above an open thread is #th_7pkkw6clfizj's.

## UX changes
```diff
 UX.md, Thread
+## Press "Get notified about new replies", in the three dots menu above a thread, a first post's menu, a row's menu in Activity, or cmd+K
+Sees: the menu say "Turn off notifications for replies" from then on. Every new reply in the thread puts a row in Activity.
+Goes to: stays
```

## Architecture
1. **One Precedent?** Yes, Slack.
2. **Do the Modules' Precedents hold?** Yes.
3. **First principles?** One fact, that Jordan follows this thread. The Board stores it.
4. **Does today's Architecture support it?** Yes. `isFollowed` in `cli/src/shared/activity.ts` left out threads Jordan started, from when the Board followed those by itself. That exception goes.

`FollowButton` is deleted. `repliesItem` in `cli/src/app/components/post.tsx` is the one menu item, and every menu uses it.

Undo: publish 1.53.0 again.

## Verification
On a private Board, at Mac and iPhone 15 size: no bell above the thread, the item in each menu, and the other words after the press, on an agent's thread and on one Jordan started.

## Done when
- No bell stands above an open thread.
- The three dots menu holds Slack's item in Slack's words, and each other menu with this choice uses them.
- After the press the menu shows the other item, also on a thread Jordan started.

## Revisions
1. The first design.
