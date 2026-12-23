# The bell above a thread has three choices

## Problem
Jordan controls what each thread sends him with the bell above it. Today a press turns something on or off, and no word says what, or which one is on. On a thread he started it still says Follow after the press. He can not silence a thread at all.

Source:
> the f*cking notifications button is half-assed, has terrible UX & has nothing to do with either Slack, Discord, or any sensible fukcing system.
> <cite>Jordan, 12-23, #th_mb2hfv5aofcw</cite>

> HOW THE F*CK DO I CONTROL MY THREAD F*CKING SUBSCRIPTION & MOVE BETWEEN THE DIFFERENT TYPES?
> <cite>Jordan, 12-23, #th_mb2hfv5aofcw-45jspj</cite>

> make sure it's not a 300 f*cking click thing.
> And directly implement it FOLLOWING A F*CKING PRECEDENT FOR THE UX. I dont' want to babysit this. I want a useful f*cking button. Plus options in the right click & context menus where it makes sense (again, don't be f*cking overzealous, but put those in the places where I'd generally click - main thread, activity inbox items, etc)
> <cite>Jordan, 12-23, #th_mb2hfv5aofcw-4688pj</cite>

> the right click should show this as a menu (on the bell; touch & hold on mobile)
> a normal tap should just cycle between the states
> <cite>Jordan, 12-23, #th_ewb6uya6ikmx-4az1pj</cite>

## cmod-web-ui
### Capabilities
```diff
- A person saves a thread for later, follows it, snoozes it, or marks it Done until it needs them again.
+ A person saves a thread for later, snoozes it, or marks it Done until it needs them again.
+ A person sets what a thread notifies them about: all messages, only @mentions, or nothing.
```
### Precedent
```diff
+- Deviation: what a thread notifies about copies Discord's three choices for a thread <- Jordan asked to move between the types, and Slack has only on and off.
```
### API changes
none for others. The app's own `PUT /api/board/inbox/:id/level` takes the place of its `follow` and `unfollow`.
### Depends on
- #th_sqnfpbqteerx, for `board.inbox.level` on a thread. It goes out in cmod 33.17.0, and `.claude-plugin/plugin.json` will ask for that version.

## Overlaps
- #th_xhnof36a7kcs takes the web app's own rule for a followed thread out. On a thread Jordan started, "All messages" shows untagged replies already without it.

## UX changes
The two sections on the bell, and "Pick Notifications in a thread's menu", are in `UX.md` on the branch.

| A press goes from | to | The bell | What reaches Activity |
| --- | --- | --- | --- |
| Only @mentions, where every thread starts | All messages | rings | every new reply |
| All messages | Nothing | crossed out | nothing |
| Nothing | Only @mentions | stands still | a post that tags him or asks him something |

- Each press shows a notice for two seconds, "Notifications: All messages", because a phone has no tooltip.
- **The three bells are YouTube's,** for the same three choices on a channel: ringing, still, and crossed out. So no two choices look alike.
- The menus of a thread in its channel, of its first post, of a row in Activity, and cmd+K have the same three choices under Notifications.
- A question in a thread on Nothing stays open for its agent and does not reach him.

## Architecture
1. **One Precedent?** Discord, for this one control, with YouTube's icons.
2. **Do the Modules' Precedents hold?** Yes.
3. **First principles?** One fact per thread, its level, which the Board holds.
4. **Does today's Architecture support it?** Yes. The page reads all levels once, with the levels of the channels, and a press draws at once.
5. **One simple call?** `notifyAboutThread(thread, level)`.

Undo: publish the version before it again. The Board keeps `all` as a follow, which that version reads.

## Verification
On a Board of its own, with cmod's `main`, at Mac and iPhone size:
- three presses go through the three choices, and the Board holds each one after its press
- a right click, and a hold on the phone, open the three choices with a check on the one that is on, and a pick sets it
- on "All messages", an untagged reply in a thread the person started is in Unread

## Done when
The checks above pass, and it is in a release after cmod 33.17.0.

## Revisions
1. First design.
