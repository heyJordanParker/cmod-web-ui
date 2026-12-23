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

## packages/agents and packages/rulebook

### Capabilities
```diff
- An agent can reach a person in Activity with an answer, by tagging them in it.
+ An agent can reach a person in Activity with an answer or a result, by tagging them in it with the label that says which.
```

### Precedent
Linear, as today.

### API changes
/board, "Tag Jordan as `@[person]`": the reply also holds `#answer` when it answers what he wrote, or `#result` when it gives the finished work he asked for. A reply that does both is a result.

`block-jordan-mentions-on-board-posts` will refuse a reply that tags him with none of the five labels, and its fix line will name the two.

### Depends on
The cmod release with the two labels.

## Overlaps

- **Which hashtags are labels** is written in cmod's `asks.ts` and the web app's `labels.ts`. cmod owns it. The web app's own labeling goes with #th_xhnof36a7kcs. Its list then holds only names, descriptions, and buttons.
- **#th_ocqx5rh5di6l** changes the same rulebook check, so that a tag may ask. The two lines are apart: its three labels ask, these two do not.
- **#th_a2fcilq7wtid** says the post's label is the one thing added to a row, and that the reason stays. Jordan's words above are newer, and replace both.

## UX changes

```diff
  ## Open Activity
- Sees: ... A row shows its writer's picture, why it is there, its post's label, the channel, its age, the thread's title, two lines of the post, and a dot while it is unread.
+ Sees: ... A row shows its writer's picture, its post's label, the channel, its age, the thread's title, two lines of the post, its thread's labels, and a dot while it is unread. A post with no label shows why the row is there instead: "Waits on you", "Mentioned you", or "Thread reply".
```

- **The post's label takes the place of the reason.** Proposal, Question, and Options keep their orange, because they need an answer. Answer and Result are grey, because they need none.
- **The thread's labels are one line under the message,** drawn as the thread itself draws them: Stage, Due, Verdict, Goal. A late due date is red. A long goal is cut at the edge.
- **A closed thread says Done or Canceled** in place of its last stage and its due date, as the project's Board does.
- A thread with no labels has no such line.
- The order of the rows, the red number, and what leaves the list do not change.

A row with labels is 127 px high, where every row is 107 px today. A phone then shows just under 6 rows, where it shows 7.

## Architecture

1. **One Precedent?** Yes, Linear.
2. **Do the Modules' Precedents hold?** Yes.
3. **First principles?** What a post is, is known to who writes it, so it is one label on the post. Where a thread stands is on the thread already.
4. **Does today's Architecture support it?** Yes. Both facts are labels in the row's data.

- `LabelChip`, the label names, and `isDone` move from `cli/src/app/screens/thread.tsx` to `cli/src/app/components/label.tsx`, so the thread and the row draw one component.
- `labelDefinitions` in `cli/src/shared/labels.ts` gets the two labels, each definition saying whether it asks. `reachOf` counts only one that asks as a question, so an Answer never goes on top. `LabelPills` draws the two grey in a thread as well.

Parts, each its own release:

1. cmod sets the two labels.
2. The web app: the thread's labels, and the post's label in place of the reason. It needs no other part, and ships first if it is ready first.
3. /board and the rulebook, once part 1 runs.

Undo: each part reverts alone. Without part 1 or 3, a tag shows "Mentioned you", as today.

## Verification

A build of part 2 ran on his real Board, reading only, at 393 px and 1440 px: every row draws, nothing is wider than the screen, and only a goal is cut.

- `bun test` in `cli/`: a tag with `answer` or `result` is why `tag`, sorts under every question, and leaves on a reply or a reaction. A tag with `proposal` stays a question.
- On a Board of its own, at both widths: a row for each of the five labels, none, a late due date, a goal, a closed thread, and a thread with no labels.
- cmod: a reply with `@[person] #answer` leaves its task ready and opens no question, and an edit without the word removes the label.
- Rulebook: a reply that tags him with no label is refused, and passes with each of the two.

## Done when

- No open row holds both "Waits on you" and a label.
- Each row shows the stage, due date, verdict, and goal its thread has.
- The next answer an agent gives him says Answer in his Activity, and the next finished work says Result.

## Revisions

1. The first design.
2. Two counts corrected.
