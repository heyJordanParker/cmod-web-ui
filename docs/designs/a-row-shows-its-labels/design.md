# An Activity row shows its labels

## Problem

Jordan opens Activity, on his phone and his Mac, to find what needs him. A row says "Mentioned you", which is true of every row, so he opens threads to learn what each one wants and where its work stands.

> also thread labels should be visible in the Activity feed
>
> also we have the "Mentioned you" on all items… but ALL items mention me, always. That would be far more useful if the various interactions had a label & we had a few options besides "mentioend you" that can show me if htere's a question, proposal, etc (again, based on labels & not bespoke logic)
> <cite>Jordan, 12-22, #th_6eusnm22hjh2-3md0pj</cite>

Source: #th_ezcnyamdwk62.

I read his 35 open rows on 12-23, reading only:

| Why the row is there | Rows | Its post's label |
| --- | --- | --- |
| It waits on him | 14 | 8 Proposal, 1 Question, 5 none |
| An agent tagged him | 21 | none |

- The row draws a post's label beside the reason, so a Proposal says "Waits on you" and "Proposal".
- The 21 have no label because none exists for what they are. /board lets an agent tag him for two things only: an answer, or the result he asked for.
- 34 of the 35 threads carry a stage, 20 a verdict, 2 a goal, and some a due date. The row shows none of it.

## cmod-web-ui

### Capabilities
```diff
+ A person sees in an Activity row what its post is, a Proposal, a Question, Options, an Answer, or a Result, and its thread's stage, due date, verdict, and goal.
```

### Precedent
Linear's Inbox and its issue rows, as today: a row names the kind of update, and an issue row shows its status, due date, and project. No new deviation.

### API changes
none. A row already carries its thread's first post, with the labels and the task.

### Depends on
cmod/Board, for the labels.

## cmod

### Capabilities
```diff
+ An agent marks a post that tags a person as an answer or a result, by one hashtag in its text (`cmod board reply`).
```

### Precedent
None is written for its Board. It keeps the hashtag labels it has.

### API changes
`#answer` and `#result` in a post's text set those labels, as `#proposal` does, and an edit that removes the word removes the label. They ask nothing: no question opens, no task waits, and `why` stays `tag`.

### Depends on
none new

## packages/agents

### Capabilities
```diff
- An agent can reach a person in Activity with an answer, by tagging them in it.
+ An agent can reach a person in Activity with an answer or a result, by tagging them in it with the label that says which.
```

### Precedent
Linear, as today.

### API changes
/board, "Tag Jordan as `@[person]`": the reply also holds `#answer` when it answers what he wrote, or `#result` when it gives the finished work he asked for. A reply that does both is a result.

### Depends on
The cmod release with the two labels.

## Overlaps

- **Which hashtags are labels** is written in cmod's `asks.ts` and the web app's `labels.ts`. cmod owns it. The web app's own labeling goes with #th_xhnof36a7kcs. Its list then holds only names, descriptions, and buttons.
- **#th_7pkkw6clfizj** adds "Still waits on you", "You replied", and "You reacted" to a row. They say what changed since the post was written, which its label cannot, so they stay, beside the label. Whichever of the two is built second keeps both.
- **#th_ocqx5rh5di6l** edits the same part of /board, so that a tag may ask. Its three labels ask, and these two do not.
- **#th_a2fcilq7wtid** says the post's label is the one thing added to a row, and that the reason stays. Jordan's words above are newer, and replace both.

## UX changes

```diff
  ## Open Activity
- Sees: ... A row shows its writer's picture, why it is there, its post's label, the channel, its age, the thread's title, two lines of the post, and a dot while it is unread.
+ Sees: ... A row shows its writer's picture, its post's label, the channel, its age, the thread's title, two lines of the post, its thread's labels, and a dot while it is unread. A post's label is orange while it waits on you, and grey once it does not. A post with no label shows why the row is there instead: "Waits on you", "Mentioned you", or "Thread reply".
```

- **The post's label takes the place of "Waits on you", "Mentioned you", and "Thread reply",** which only say why the row came.
- **The label's color says whether it still waits on him.** A Proposal, a Question, or Options is orange until he answers, then grey. An Answer and a Result are always grey. So in All, an answered Proposal does not look like an open one.
- **A row that waits on him shows what he has to decide, never an Answer or a Result.** He asks about a Proposal, an agent answers, and the Proposal still waits: the row stays an orange "Proposal" and opens at the Proposal. The answer is in the thread under it. It stays so when the agent blocks the thread on him again after the answer, however often he asks. Once nothing waits on him, the row is a grey "Answer" and opens at the answer.
- **A waiting row whose post has no label that asks says "Waits on you",** as today.
- **The words of #th_7pkkw6clfizj stand beside the label:** an orange "Proposal" and "Still waits on you", or a grey "Proposal" and "You replied".
- **The thread's labels are under the message,** drawn as the thread itself draws them: Stage, Due, Verdict, Goal. A late due date is red.
- **A goal that does not fit beside the others gets a line of its own,** the full width of the text.
- **A closed thread says Done or Canceled** in place of its last stage and its due date, as the project's Board does.
- A thread with no labels has no such line.
- The order of the rows, the red number, and what leaves the list do not change.

Every row is 107 px high today. On his 170 rows, at the phone's width: 4 have no labels and stay 107 px, 147 become 127 px, and the 19 with a goal become 145 px. A phone then shows just under 6 rows, where it shows 7.

## Architecture

1. **One Precedent?** Yes, Linear.
2. **Do the Modules' Precedents hold?** Yes.
3. **First principles?** What a post is, is known to who writes it, so it is one label on the post. Where a thread stands is on the thread already.
4. **Does today's Architecture support it?** Yes. Both facts are labels in the row's data.

- `LabelChip`, the label names, and `isDone` move from `cli/src/app/screens/thread.tsx` to `cli/src/app/components/label.tsx`, so the thread and the row draw one component.
- `labelDefinitions` in `cli/src/shared/labels.ts` gets the two labels, each definition saying whether it asks. `reachOf` counts only one that asks as a question, so an Answer never goes on top. `askedIn`, which picks the post a waiting row opens at, passes over every Answer and Result, so neither the post nor its label can take the question's place. A post of his that got an Answer is no reply to the question, so `askedIn` passes over it too, and what waited before he asked still waits. A newer post labeled Proposal, Question, or Options takes the question's place. A new question with no label does not, because /board has every question carry one. `LabelPills` draws the two grey in a thread as well. In a row, a label is orange when `why` is `question`, which stays so in All until he answers.

Parts, each its own release:

1. cmod sets the two labels.
2. The web app: the thread's labels, and the post's label in place of the reason. It needs no other part, and ships first if it is ready first.
3. /board, once part 1 runs.

Undo: each part reverts alone. Without part 1 or 3, a tag shows "Mentioned you", as today.

## Verification

A build of part 2 ran on his real Board, reading only, at 393 px and 1440 px. All 170 rows draw, and nothing is wider than the screen. On the phone each of the 19 goals has a line of its own, the full 293 px of the text, and one of them reads "#Goal: every Account gets the same excell…". In revision 2 it read "#Goal: …".

I also ran the rule on his 14 waiting rows, with every tagged reply that has no label marked as an answer, 20 in all. Each row opens at the same post as in the app he runs, #th_6zsttuuik6kv and #th_t2pzmc4hizny too, and none says Answer.

- `bun test` in `cli/`: a Proposal he asked about and an agent answered still opens at the Proposal, whether the agent blocked the thread on him before the answer or again after it. The same row says Answer once nothing waits. A waiting row with no post that asks has no label.
Then I ran the block that follows an answer on the same 14, reading only: he asks, the agent that blocked the thread answers with `answer`, and blocks it on him again, once and then twice, with no edit of the first post. All 14 keep their label and open at the same post as before he asked.

- `bun test` in `cli/`: in a thread with an older note by the same agent, a Proposal and a first post with no label both keep the row after one such round and after two. A newer Question takes it, and so does a new post once he replied and got no Answer.
- `bun test` in `cli/`: a tag with `answer` or `result` is why `tag`, sorts under every question, and leaves on a reply or a reaction. A tag with `proposal` stays a question.
- On a Board of its own, at both widths: a row for each of the five labels, a Proposal he answered beside one he did not, a Proposal that waits with an Answer under it, none, a late due date, a goal, a closed thread, and a thread with no labels.
- cmod: a reply with `@[person] #answer` leaves its task ready and opens no question, and an edit without the word removes the label.
- **One post, the whole way, before part 3 ships.** On a private cmod with parts 1 and 2 and the new /board: a person posts a question, a real agent session answers it, and its row says Answer. The same with asked work, and Result. Neither prompt names a label.

## Done when

- No open row holds both "Waits on you" and a label.
- Each row shows the stage, due date, verdict, and goal its thread has.
- No row that waits on him says Answer or Result, or opens at one while another post asks.
- An answered Proposal is grey in All, and one that waits is orange.
- In the run on the private cmod, the agent's answer says Answer in Activity, and its finished work says Result.

## Revisions

1. The first design.
2. Two counts corrected.
3. The words of #th_7pkkw6clfizj stay beside the label, and the label's color says whether it still waits. A goal can be read on the phone. The refusal of a tag with no label is gone. One post is followed from an agent to the row before the last part ships.
4. A row that waits on him never turns into an Answer. It keeps the label and the post that ask.
5. The same holds when the thread is blocked on him again after an answer, and an older note of the agent never takes the row.
