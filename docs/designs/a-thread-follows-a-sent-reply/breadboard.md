# A thread follows a sent reply to its end: Breadboard

| # | Place | Description |
| --- | --- | --- |
| P1 | A thread | its posts in the thread pane, the box at the end |
| P2 | A direct message | its conversation, the box under it |

| # | Place | Component | UI affordance | Control | Wires Out | Returns To |
| --- | --- | --- | --- | --- | --- | --- |
| U1 | P1 | `ThreadComposer` | Return or Reply | click | N1 | |
| U2 | P1 | `ThreadPane` | the thread's scroller | render | N3, N5 | |
| U3 | P2 | `DirectComposer` | Return or Send | click | N8 | |
| U4 | P2 | `BoardStream` | the conversation's scroller | render | N3, N9 | |

| # | Place | Component | Code affordance | Control | Wires Out | Returns To |
| --- | --- | --- | --- | --- | --- | --- |
| N1 | P1 | `useHeldPost` | `toEnd` | call | N4 `followEnd`, N7 | S1, S4 |
| N2 | P1 | `useHeldPost` | `stay` | call | N4 `hold` | S1 |
| N3 | P1, P2 | `lib/follow.ts` | `watchPerson` | observe | N4 `navigated` | |
| N4 | P1, P2 | `lib/follow.ts` | `follow` | call | | S2 |
| N5 | P1 | `useHeldPost` | `keep` | observe | N4 `reachedEnd`, `leftEnd` | S1, S3 |
| N6 | P1 | `useHeldPost` | `settle` | observe | | U2 |
| N7 | P1 | `useHeldPost` | the check 2.5 s after a send | call | `tellFault` | |
| N8 | P2 | `useAtEnd` | `toEnd` | call | N4 `followEnd` | U4 |
| N9 | P2 | `useAtEnd` | `stay` on growth, `keep` on scroll | observe | N4 | U4 |

| # | Place | Store | Description |
| --- | --- | --- | --- |
| S1 | P1 | `held` | the end or a post and its distance from the top, read by N6 |
| S2 | P1, P2 | the `Follow` of a scroller | following, holding, or released, read by N5, N6, N9 |
| S3 | P1 | `sessionStorage` `cmod-web-ui:post:<place>` | the place for a refresh, read at opening |
| S4 | P1 | the trail | the last ten changes of S2, read by N7 |
