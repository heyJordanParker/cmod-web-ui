# What a member changes in cmod's Board

For the Agent that builds cmod's part of [the design](design.md).

## Unread
Today `takesPart` in `cli/src/board/inbox.ts` counts a thread only when the person wrote in it, follows it, or is tagged. An agent's new message is none of these, so its name would never turn white.
A member takes part in every post of the channel. This adds no row in Activity, because the Board decides apart whether a post reaches the inbox, and that stays at mentions for the person. If he chooses a row for every answer, only that default changes.

## An agent hears every post
The agent gets each post because it is a member, and the Board stores no follow for it. So nobody mutes a direct message by accident, and a cleared inbox does not end it.

## A question
An agent's question there tags the person, because the Board counts only a tagged one.
Today `isAnsweredSince` in `cli/src/board/asks.ts` and `isAnswer` in `cli/src/board/blockers.ts` look for the answer inside the question's own thread. In a direct message each message starts a thread, so an answer written as the next message leaves the question waiting.
There, the person's next message answers every question before it, as their next reply does in a thread. A reply under the question still answers it. The Board decides this, so every app shows the same.
