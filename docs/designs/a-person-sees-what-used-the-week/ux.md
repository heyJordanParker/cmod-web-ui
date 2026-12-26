# The Usage page in UX.md

For the Builder of [the design](design.md). These lines of `UX.md` change.

```diff
-Sees: each Claude and Codex account with its plan, what it used, its pace, its next refill, and the agents on it. One that is refused, signed out, or blocked says so in red.
+Sees: each Claude and Codex account in a row, with its plan, what it used of its week and its pace, its week on a calendar of eight days with the point where it runs out at this pace, its next refill, the agents on it, and its requests of 7 days with how many failed. One that is refused, signed out, or blocked says so in red. On a phone the calendar, the agents, and the requests stand under the account's name.
-## Look at Weekly resets
-Sees: a calendar of eight days with a line for each account: its week, what it used, and when it runs out at this pace
+## Look at what was spent
+Sees: under the week, the total of the last 7 days, with its input, output, cache writes, cache reads, and the part of the input that came from the cache. Then a column for each of the last 30 days, split by project in colors, with the days of the period bright. Then each project with its total, its share, and its cached part. What names no session is "Not recorded", in grey.
-## Pick a period, a breakdown, or a unit over the table
-Sees: input, output, and cache for today, yesterday, or 7, 30, or 90 days, by account, model, agent type, project, or time, in API prices or tokens, with a chart per day for the last 30 days
+## Pick a period, a breakdown, or a unit
+Sees: the same numbers, columns, and rows for today, yesterday, or 7, 30, or 90 days, by project, worktree, model, agent type, account, or time, in API prices or tokens. Time is in hours for one day, in weeks for 90, and else in days
+Goes to: stays
+
+## Point at a day
+Sees: its date, its total, and what each color of it is
+Goes to: stays
+
+## Press a project
+Sees: its worktrees in the columns and the rows, after "All projects", which goes back
-## Look at the Log under the table
-Sees: what the pool did last, each with its time
+## Look at Requests
+Sees: a column for each hour of the last 7 days, with how many requests there were, and how many were refused, failed, or stopped. Pointing at an hour shows its own.
+Goes to: stays
+
+## Look at the Log at the end
+Sees: what the pool did in the last 7 days, the newest first, each with its time
```
