# A carousel keeps its place

## Problem

Jordan, reading a post with many pictures: "if I'm looking at a carousel zoomed in & then zoom it out, my position should be the same". He opens picture 1 of 14, moves to picture 6 over the screen, and closes it. The carousel shows picture 1 again.

The post holds two places for one carousel. `PictureCarousel` keeps its own in its scroll, and `Attachments` keeps the open picture's place, which turns empty when it closes. [The carousel's commit](https://github.com/heyJordanParker/cmod-web-ui/commit/d22e131) gave it that second place.

Antigravity planned the fix at Jordan's request, and Jordan answered "do what he says". This design is that plan.

## UX

Unchanged, except that closing the open picture leaves the carousel on the picture that was open, with no slide between, and opening it again opens that picture. On the Mac and the phone.

## Architecture

- `Attachments` in `post.tsx` holds one place, `at` (from 0), and `isOpen`, apart.
- `PictureCarousel` takes `at` and `onMove`, and keeps no place of its own. Its slides tell their place by `onMove` as they scroll, and an effect scrolls them at once to a place that changed elsewhere, as over the screen.
- `PictureViewer` takes `open`, `at`, `onMove`, and `onOpenChange`. Closing it leaves `at` as it was.
- `FileOpener` in `pill.tsx` passes the same props.
- `ZoomablePicture` tells `onZoomChange` whether it is zoomed, and `PictureViewer` reads that instead of measuring its frame.

## Proof

On a post with 14 pictures, as a test user, on the Mac and an iPhone: picture 1 opened, moved to 6, closed shows "6 of 14"; opened again shows 6; the carousel's own arrows and strip still move it; a zoomed picture keeps the arrow keys.
