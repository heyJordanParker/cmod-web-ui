# A person uses an agent's live page inside its post

## Request

> our artifacts should be more like live widgets […] not just file embeds. File embeds are fine but they are the exception, not the TYPICAL usecase.
> <cite>Jordan, 12-22</cite>

A page will stand in the post, live, with no file name and no file size. An attached file keeps its box.

> why the f*ck does it scroll inside?
> <cite>Jordan, 12-22</cite>

The page will show whole, as tall as its content.

> make sure that artifacts are not just drawn BELOW a post; they're elements to be used INSIDE the post; images too
> <cite>Jordan, 12-22</cite>

It will draw at the line that places it. Pictures already do.

> as long as we're getting T3 code's capability for that, I don't mind
>
> go ahead
> <cite>Jordan, 12-23, to cmod's Proposal, which shows every state of this design in a picture</cite>

This is the web app's half of that Proposal.

## Related requests

> Sure just make sure that inline error messages are not 20 lines.
>
> also don't use f*cking sentences as loading state; just show a modern loading indicator; and the error should replace the artifact render & have a retry button
> <cite>Jordan, 12-22</cite>

> make sure this proposal takes in to account that we have TWO f*cking consumers of artifacts & how can we best serve BOTH
> <cite>Jordan, 12-23</cite>

## Problem

An agent that explains a slow search can attach an HTML page. Jordan opened one in a php# thread. It stood under the whole post, away from its sentence, in a frame 320 pixels tall, under a bar with `bound-class-services.html` and `5 KB`. He scrolled inside it to see one drawing. It never changes after it is posted. cmod 34.3.0 lets an agent publish a page and place it, and the web app shows nothing there.

## Why

A person understands a chart or a control beside its sentence at a glance, and answers from it.

## Goal

none

## Current state

`![title](artifact:<id>)` in a post draws as a broken picture.

## Solution

The app draws the artifact at that line, live and whole, and redraws it when the agent publishes again.

## User's perspective

They read, press, and answer in one place. They open nothing and scroll nothing inside a post. Attached files, pictures, and diagrams stay as they are. A press in a page reaches the page, so holding or swiping a post works beside the page and not on it. A new version starts the page anew, so what they set in the old one is gone then, but never while they work in it.

## UX

1. Jordan reads "This is what the last hour looks like." Right under it stands a chart, with "Contacts search, last hour" above it.
2. He presses "Show the slow ones". The slow bars turn yellow.
3. He presses the full screen icon. The same chart fills the screen, still yellow. Esc brings it back, still yellow.
4. The agent publishes again while he types in the chart's search field. His chart stays. He presses "Add the index", and "Add an index on the phone number" stands in his reply box. Now the chart is the new one. He sends his reply.
5. In a terminal, he presses the same icon. The web app opens that conversation with the chart over it. "Add the index" closes the chart and writes in that session's box.

```diff
 UX.md, Thread
+ Read a post or a reply with an artifact in it
+ Press, type, or drag in an artifact
+ Have an agent publish a new version of an artifact they look at
+ Look at a post in a channel whose fold falls in an artifact
+ Wait for an artifact
+ Reach an artifact that can't be read
+ Have an agent delete an artifact they look at
+ Press the full screen icon of an artifact
+ Press a button of an artifact that answers
+ Press the full screen icon of an artifact in a terminal
```

## Architecture

```text
cmod/Board artifactRead, and its event artifact.published
  ├ GET /api/board/artifacts/:id   + the newest version, whole
  └ server/live.ts                 + tells the page which artifact changed
      └ ArtifactView               + title line, Retry, full screen
          ├ framedPage             + cmod's artifactPage, and a policy
          │   └ a sandboxed frame  + sends its height, a press, a button's words
          ├ Markdown               the app's own drawing, for a .md artifact
          └ FillProvider           + the message box beside the text
cmod/Opener                        + artifact: /sessions/<session>?artifact=<id>
```

1. **One Precedent?** T3 Code's visual replies, in `HtmlRenderFrame.tsx`, with two deviations below.
2. **Do the Precedents hold?** Yes. The title line is Slack's, which names a file above it.
3. **First principles?** cmod stores the page and its versions once. The app keeps only the last height, so a page holds its place while it loads.
4. **Does today's Architecture support it?** Yes. Every text is drawn by one `Markdown`, so posts, replies, channels, and conversations gain it together.
5. **One call for each action?** Yes: one read, one event.

**Full screen moves nothing.** A frame that moves in the page's tree loads again and loses what the person set. So the frame sits in a `dialog`, and `showModal` lifts that same element over the app.

**A new version leaves no blank.** It draws hidden behind the old one, and takes its place once it has sent its height. A page he pressed waits with that until the focus is elsewhere, and full screen counts as the same place. The page can't hand its state on, because cmod gives a page no way to save any.

**A folded post never cuts a page.** A channel folds a post after twelve lines. When a page stands across that line, the fold moves under it.

**A page opened from a terminal.** Its address names the conversation it is in, so its buttons have a box. The terminal passes `session` to `cmod/Opener`, which cmod's `open` hands on as it is. Without one, the page opens over the Board, and its buttons write nowhere.

**What a page may reach.** Its frame is sandboxed, so it reads nothing of the app. Its policy names public domains only: `.com`, `.org`, `.io`, and ten more, with jsDelivr and CloudFront for `.net`. So it loads public scripts, fonts, and pictures, and reaches no number address and no `ts.net` name, his own web app included. A browser's policy can't name what to refuse, so a public page under another ending stays out too. A button's words count only within 5 seconds of a press in that same page, so a page never writes in his box by itself.

**When it can't be read.** cmod names the computer that holds the page and doesn't answer. That line has Retry. A deleted page says "This was deleted" at once, with no Retry.

**Light and dark.** A switch loads the page again in the new colors, and what was set in it is lost. cmod's page takes its colors only when it is made.

**Speed.** A page loads once it is within 800 pixels of the screen.

## cmod-web-ui, `cli`

### Capabilities

```diff
+ A person can use a page an agent places in a post or a reply, at the line it explains, where it shows whole and changes in place when the agent changes it.
+ A person can see an artifact full screen, with what they set in it kept.
+ A person can answer with a button in an artifact, which writes the answer in their message box and sends nothing.
```
Every other line of Capabilities.md stays.

### Precedent

T3 Code's web app, with Slack for the Board.

```diff
+ Deviation: an artifact stands at the line of the text that places it, where T3 Code draws a visual reply above the agent's text <- a person reads the page beside the words about it.
+ Deviation: full screen shows the artifact's own frame, where T3 Code loads the page a second time <- what a person set in it is still set.
```

### API

`cmod-web-ui serve` and `cmod-web-ui/Files` stay.

```diff
~ cmod/Opener    opens a thread, channel, or project reference, or an artifact full screen, over the `session` it names
+ GET /api/board/artifacts/:id    an artifact's newest version
```

### Depends on

cmod serve from the release that refuses a page sized by its window, anyhost, oneclaude, and roles. cmod-claude-code passes the `session` of an artifact it opens.

## Related work

- cmod's design of artifacts: what an artifact is, and every state Jordan approved.
- [a-reply-quotes-a-post](../a-reply-quotes-a-post/design.md): a button's words go to the box a quote goes to.

## Overlaps

none

## Plan

1. The read, the event, and the opener.
2. The view in every text, then the release.

## Verification

- `bun test tests/artifacts.test.ts tests/opener.test.ts` in `cli/`: placing, titles, the policy, the messages, and the short reason.
- In a headless browser at desktop and phone width, on a separate test Board: the steps of UX, a version published while he types and while the page is full screen, a page deleted on the screen, a page whose file is gone and then back, a fold that falls in a page, what a page reaches, a press in a channel and in a conversation, and light to dark.
- There too, a post with 30 pages: only those near the screen load, and typing keeps 60 frames a second.

## Done when

- A page placed in a post stands at its line, whole, on the Mac and the phone.
- What he pressed stays in full screen and after it.
- A button's words stand in the reply box, unsent.
- A second publish changes the page in place, and never while he works in it.
- A page opened from a terminal writes its answer in that session's box.

## Revisions

1. The first design.
2. An answer from a terminal's page has a box, a page he works in is not replaced, a fold cuts no page, a page reaches public domains only, and a deleted page says so.
