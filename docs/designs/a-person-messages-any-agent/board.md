# What a member changes in cmod's Board

For the Agent that builds cmod's part of [the design](design.md).

## Unread
Today `takesPart` in `cli/src/board/inbox.ts` counts a thread only when the person wrote in it, follows it, or is tagged. An agent's new message is none of these, so its name would never turn white.
A member takes part in every post of the channel. This adds no row in Activity, because the Board decides apart whether a post reaches the inbox, and that stays at mentions for the person.

## An agent hears every post
The agent gets each post because it is a member, and the Board stores no follow for it. So nobody mutes a direct message by accident, and a cleared inbox does not end it.

## A tagged message
A question, an answer to theirs, and a report tag the person, because the Board adds a row only for a tagged post.
A question there ends by the one rule cmod's accepted design [one answer, one question](/Users/jordan/Developer/cmod/docs/designs/one-answer-one-question/design.md) gives every channel. This design adds no rule to it:
- The person's message names the question it answers, in the field `answers` of `post` and `reply`. That question ends at once, in Activity too, and its agent is woken.
- The app always sends the field from the box of a conversation: the question the box showed, or an empty list, which answers none.
- A reply under a question ends that one.

No agent marks an answer, so Activity never waits on an agent that remembers a call.
Today the Board looks for an answer only inside the question's own thread. In a direct message each message starts a thread, so `answers` may name a question of the same conversation.

**A message about something else, sent without a look at the question over the box,** ends that question. Three things keep it from being lost. The box says what is being answered, before Return. The message shows it afterwards. And the agent's turn holds both the question and the message, so it asks again when it got no answer.
An answer to theirs and a report ask nothing. Their rows behave as in a channel.

## In the one app
The Board and the web app move there in its second part, and members, unread, and answers become rules of its `board` module. The Capabilities, the screens, and the Prompts stay as they are. cmod's code for all of it is written again, as all of its Board is. So this step stays small: one fact and three rules. Which session runs an agent, and how one starts, belongs to `sessions`. The Board already sends an agent's post to the session that runs it, and starts one when none does. This design only calls that, and stores nothing about it.

## Closing a conversation
Closed is the Board's archive mark, and a post takes it off a direct message.

## An agent that never ran
It is 1 of today's 26 agent files. The call takes its type and folder, and writes the session's record before its first message.

## Verification
On a Board of its own: a post by each member reaches the other with no tag, a third agent's `channels` leaves it out, and a post opens a closed one. A tagged question there adds an Inbox item. With two open, a message with an empty `answers` ends neither, one that names the first ends it alone, and a reply under the second ends that one.
