# A page says it stopped updating

## Problem
Jordan reads Activity to know which agents answered. When the page loses its server, it keeps the old rows on the screen, and the one sign of it is a dot of 6 pixels beside "cmod", grey in place of green, with the word in a tooltip. On the phone that dot is inside the closed sidebar, and a finger opens no tooltip.

How often: the server of the web app restarts at every release and every restart of cmod, 34 times in 23 hours by #th_o3buondkutkp. A restart, timed once on this Mac, takes the server away for less than 1 second, and a page of 1.56.0 follows again after 3, because the browser waits that long. How often a page stays cut for longer is not known. Jordan met one of half an hour on 12-23, and #th_o3buondkutkp fixed its cause.

Source: Jordan refused the red dot, and Jarvis told Jordan in #th_r5x3egun4icv-45w0pj that a clear sign comes as its own Proposal.
> why the F*CK do I have ANOTHER f*cking red f*cking badge? I explicitly asked you to REMOVE those. We have ONE fcuking red badge, next to the f*cking activity.
> <cite>Jordan, 12-23, #th_r5x3egun4icv</cite>

### Cause of the red line in a cut
When Jordan comes back to the window during a cut, the page reads its lists again. The tailnet's proxy answers 502 in place of the server. The page takes that for a refusal of the server, and prints "502 Bad Gateway" in red above the channels it still holds. Reproduced on 1.56.0, at Mac and at iPhone size, 7 seconds into a cut.

### Cause of a second fault, found while the first was measured
A line that goes silent without closing, as after a sleep or a change of network, is never noticed. The server sends a ping every 15 seconds, and the page does not listen to it.
- 1.56.0, at Mac size, with its events held back and nothing closed: still "Live" 37 seconds later, with no new row reaching it.
- The prototype, the same run: it opens the line again after 35 seconds. With still no answer, it says so after 45.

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
- it leaves by itself when the line is back

Three things differ:
- **The wait is 10 seconds, not 2.** T3 Code holds its banner back while its server updates, because the person started that update. Here agents release all day, so each restart is an update Jordan did not start. The wait is longer than one, so a release says nothing.
- **It stands where every other notice of this app does.** T3 Code draws it on top of the message box, and Activity has none.
- **It has a Dismiss, as every notice of this app.** It lies over a row, where T3 Code's covers nothing. The next cut says it again.
### API changes
none
### Depends on
No change.

## Overlaps
none. #th_f5pbse6dlfnb made the dot grey, and this design takes the dot out.

## UX changes
```diff
 UX.md, a new place "Every screen"
+## Look at a page that lost its server for more than 10 seconds
+Sees: a notice, "cmod is reconnecting", with "This page is not updating", "Retry now", and a Dismiss. It stands at the top right on a Mac, and at the bottom on a phone, above the message box. What was on the page stays, and no line says the server failed. A list the page does not hold yet shows its outline. It leaves by itself once the page updates again.
+Goes to: stays
+
+## Press "Retry now"
+Sees: the notice leave as soon as the server answers, and what changed meanwhile. With no answer, it stays.
+Goes to: stays
```
- The dot beside "cmod" goes, on the Mac and on the phone.
- A release shows nothing.
- "502 Bad Gateway" no longer shows in red. A refusal the server itself gives still shows its reason, and so does a press it did not answer.
- On the Mac the notice covers the age and the dot of the first row until it is dismissed.
- On the phone it covers part of the last row on the screen, which scrolls.

## Architecture
1. **One Precedent?** Yes, T3 Code.
2. **Do the Modules' Precedents hold?** Yes.
3. **First principles?** One fact, whether the page follows its server. The page holds it already, and it becomes true to the line.
4. **Does today's Architecture support it?** Yes. The server's ping is there, and nothing read it.
5. **One simple call?** Yes. `followStream` returns the call that tries again now.

- `cli/src/app/lib/stream.ts`: 35 seconds with no event and no ping make the line lost, and it is opened again at once. A closed line is opened again after 1 second, then 2, 4, 8, and 16, where the browser waited 3 first.
- `cli/src/app/lib/api.ts`: an answer that is not JSON is not from the server, so it counts as no answer.
- `cli/src/app/lib/query.ts`: a read with no answer is asked again until there is one, each half second for 10 seconds and then every 2 seconds, and only while the window is in front. Today it gives up after 10 seconds and draws an error. This one rule covers every screen.
- `cli/src/app/components/notice.tsx`: the notice, from the state `lib/events.ts` holds.
- `cli/src/app/components/shell.tsx`: the dot goes.

It adds no request while the server answers. Undo: publish 1.56.0 again.

## Verification
- `cli/tests/stream.test.ts`: a server that answers with an error twice is followed again, and a line silent for 35 seconds is lost and opened again. 
- `cli/tests/unanswered.test.ts`: the proxy's 502 is no answer, a refusal of the server keeps its reason, and a list read through a minute without a server draws no error and then draws itself. The whole suite: 316 pass.
- In a headless browser, through a proxy that cuts the line, logged every 100 ms:

| Cut | What the page showed |
| --- | --- |
| 1 second, Mac size | nothing |
| 6 seconds, Mac size | nothing |
| 13 seconds, Activity at Mac and at iPhone size, coming back to the window after 6 | the notice after 10 seconds, no red line, all rows and channels, gone within a second of "Retry now" with the server back |
| The same on 1.56.0 | "502 Bad Gateway" in red after 7 seconds, and no notice |
| 13 seconds, a thread at iPhone size | the notice after 10 seconds |
| Silent, Mac size | the notice after 45 seconds |
| Dismissed, then cut a second time | gone for the first cut, back after 10 seconds of the second |

Not tested: a real iPhone that slept or changed its network.

## Done when
Jordan has picked it from the picture, and the checks pass on the build.

## Revisions
1. First design.
2. A cut draws no red line, a restart says nothing, and the notice can be dismissed. From Jarvis's review.
