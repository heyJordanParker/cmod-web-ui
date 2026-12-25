# What a member changes in cmod's Board

For the Agent that builds cmod's part of [the design](design.md).

## Unread
Today `takesPart` in `cli/src/board/inbox.ts` counts a thread only when the person wrote in it, follows it, or is tagged. An agent's new message is none of these, so its name would never turn white.
A member takes part in every post of the channel. This adds no row in Activity, because the Board decides apart whether a post reaches the inbox, and that stays at mentions for the person.

## An agent hears every post
The agent gets each post because it is a member, and the Board stores no follow for it. So nobody mutes a direct message by accident, and a cleared inbox does not end it.

## A tagged message
A question, an answer to theirs, and a report tag the person, because the Board adds a row only for a tagged post.
Today `isAnsweredSince` in `cli/src/board/asks.ts` and `isAnswer` in `cli/src/board/blockers.ts` look for the answer inside the question's own thread. In a direct message each message starts a thread, so an answer written as the next message leaves the question waiting.
There, the person's next message is their reply to every message before it, as their next reply is in a thread. It ends each question, and the rows of the others count as answered. A reply under the question still answers it. The Board decides this, so every app shows the same.

## Closing a conversation
Closed is the Board's archive mark, and a post takes it off a direct message.

## An agent that never ran
It is 1 of today's 26 agent files. The call takes its type and folder, and writes the session's record before its first message.

## Verification
On a Board of its own: a post by each member reaches the other with no tag, a third agent's `channels` leaves it out, and a post opens a closed one. A tagged question there adds an Inbox item, and the person's next message ends its wait.
