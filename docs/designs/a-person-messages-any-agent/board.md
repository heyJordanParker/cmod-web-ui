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
A conversation holds several topics, so the next message can be about another one, and the Board can't tell. Only the agent that asked can. So a question there ends in one of two ways:
- The person replies under it, or presses one of its answers. This is today's rule, and it ends the question at once.
- The person writes the answer as a message of its own. The agent that asked reads it and calls `markAnswer(as, question, message)`, as GitHub Discussions marks a comment as the answer.

`markAnswer` ends that one question, counts its row as answered, and ends a task's wait on it. The Board refuses it from any agent but the one that asked, and for a message that is not the person's or is older than the question. Any other message leaves every question open, and so does an agent that forgets the call. The question then still waits in Activity, where a reply or Done ends it.
A message of the person reaches the agent with each question it still has open in that conversation, and the command that marks one, so no agent has to remember them.
An answer to theirs and a report ask nothing. Their rows behave as in a channel.

## In the one app
The Board and the web app move there in its second part, and members, unread, and answers become rules of its `board` module. The Capabilities, the screens, and the Prompts stay as they are. cmod's code for all of it is written again, as all of its Board is. So this step stays small: one fact and three rules. Which session runs an agent, and how one starts, belongs to `sessions`. The Board already sends an agent's post to the session that runs it, and starts one when none does. This design only calls that, and stores nothing about it.

## Closing a conversation
Closed is the Board's archive mark, and a post takes it off a direct message.

## An agent that never ran
It is 1 of today's 26 agent files. The call takes its type and folder, and writes the session's record before its first message.

## Verification
On a Board of its own: a post by each member reaches the other with no tag, a third agent's `channels` leaves it out, and a post opens a closed one. A tagged question there adds an Inbox item. With two open, a message about something else ends neither, `markAnswer` ends the one it names, and a reply under the other ends that one. A third agent's `markAnswer` is refused.
