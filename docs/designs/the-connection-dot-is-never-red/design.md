# The connection dot is never red

## Problem
Jordan reads red in the sidebar as something that needs an answer. The dot beside "cmod" turns red when the page loses its connection.

Source:
> ...
>  why the F*CK do I have ANOTHER f*cking red f*cking badge? I explicitly asked you to REMOVE those. We have ONE fcuking red badge, next to the f*cking activity. Not 30000 F*CKING RED BADGES. JESUS F*CKING CHRIST.
> ...
> <cite>Jordan, 12-23, #th_r5x3egun4icv</cite>

The rest of that post is #th_rwzw72iygzy7's.

## cmod-web-ui
### Capabilities
none
### Precedent
No change.
### API changes
none
### Depends on
No change.

## Overlaps
How the page says it lost its connection is #th_3blxiwrnkfpt's, and goes to Jordan as a Proposal. Until then the dot stays, grey while the page reconnects, because it is the only sign that the page stopped updating.

## UX changes
none in UX.md, which has no line for the dot.

## Architecture
1. **One Precedent?** Yes, no change.
2. **Do the Modules' Precedents hold?** Yes.
3. **First principles?** No fact changes, only a color.
4. **Does today's Architecture support it?** Yes, one class in `cli/src/app/components/shell.tsx`.

Undo: publish 1.53.0 again.

## Verification
The dot's color comes from two cases in the code now: green while live, grey in every other state.

## Done when
- With the connection up, lost, and coming back, Activity's number is the only red badge in the sidebar.

## Revisions
1. The first design, built in 6b368af.
