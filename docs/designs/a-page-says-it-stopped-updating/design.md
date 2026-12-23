# A page says it stopped updating

## Problem
Jordan reads Activity to know which agents answered. When the page loses its server, it keeps the old rows on the screen, and the one sign of it is a dot of 6 pixels beside "cmod", grey in place of green, with the word in a tooltip. On the phone that dot is inside the closed sidebar, and a finger opens no tooltip.

How often: the server of the web app restarts at every release and every restart of cmod, 34 times in 23 hours by #th_o3buondkutkp. Each one cuts every open page for some seconds. How often a page stays cut for longer is not known. Jordan met one of half an hour on 12-23, and #th_o3buondkutkp fixed its cause.

Source: Jordan refused the red dot, and Jarvis told Jordan in #th_r5x3egun4icv-45w0pj that a clear sign comes as its own Proposal.
> why the F*CK do I have ANOTHER f*cking red f*cking badge? I explicitly asked you to REMOVE those. We have ONE fcuking red badge, next to the f*cking activity.
> <cite>Jordan, 12-23, #th_r5x3egun4icv</cite>

### Cause of a second fault, found while the first was measured
A line that goes silent without closing, as after a sleep or a change of network, is never noticed. The server sends a ping every 15 seconds, and the page does not listen to it.
- 1.56.0, at Mac size, with its events held back and nothing closed: still "Live" 37 seconds later, with no new row reaching it.
- The prototype, the same run: it says so 39 seconds after the last event, and follows again.

Nobody reported this one. It is in this design because a sign that says "Live" on a dead page is not a sign.

## cmod-web-ui
### Capabilities
```diff
+ - A person sees on every screen when the page has stopped updating, and has it try again.
```
### Precedent
No change. It copies T3 Code's banner for a lost server, in `apps/web/src/components/chat/useSystemComposerBanners.tsx`:
- its words, "<name> is reconnecting", and its button, "Retry now"
- its icon, a crossed-out Wi-Fi sign
- its wait of 2 seconds, so a line that is back at once says nothing
- no way to dismiss it, because it goes when the line is back

One thing differs. T3 Code draws it on top of the message box. Activity has no message box, so ours stands where every other notice of this app does.
### API changes
none
### Depends on
No change.

## Overlaps
none. #th_f5pbse6dlfnb made the dot grey, and this design takes the dot out.

## UX changes
```diff
 UX.md, a new place "Every screen"
+## Look at a page that lost its server for more than 2 seconds
+Sees: a notice, "cmod is reconnecting", with "This page is not updating" and "Retry now". It stands at the top right on a Mac, and at the bottom on a phone, above the message box. Nothing in it is red. What was on the page stays readable. It leaves by itself once the page updates again.
+Goes to: stays
+
+## Press "Retry now"
+Sees: the notice leave as soon as the server answers, and what changed meanwhile. With no answer, it stays.
+Goes to: stays
```
- The dot beside "cmod" goes, on the Mac and on the phone.
- While Jordan has the page open during a release, the notice can show for some seconds.
- On the phone it covers part of the last row on the screen, which scrolls.

## Architecture
1. **One Precedent?** Yes, T3 Code.
2. **Do the Modules' Precedents hold?** Yes.
3. **First principles?** One fact, whether the page follows its server. The page holds it already, and it becomes true to the line.
4. **Does today's Architecture support it?** Yes. The server's ping is there, and nothing read it.
5. **One simple call?** Yes. `followStream` returns the call that tries again now.

- `cli/src/app/lib/stream.ts`: 35 seconds with no event and no ping make the line lost, and it is opened again at once.
- `cli/src/app/components/notice.tsx`: the notice, from the state `lib/events.ts` holds.
- `cli/src/app/components/shell.tsx`: the dot goes.

It adds no request while the line is up. Undo: publish 1.56.0 again.

## Verification
- `cli/tests/stream.test.ts`: a server that answers with an error twice is followed again, and a line silent for 35 seconds is lost and opened again. The whole suite: 313 pass.
- In a headless browser, through a proxy that cuts the line, at Mac size on Activity, and at iPhone size on Activity and in a thread: nothing after 1 second, the notice by the fourth, gone 1.5 seconds after "Retry now" with the server back.
- With the line silent, at Mac size: the notice by 39 seconds.

Not tested: a real iPhone that slept or changed its network.

## Done when
Jordan has picked it from the picture, and the checks pass on the build.

## Revisions
1. First design.
