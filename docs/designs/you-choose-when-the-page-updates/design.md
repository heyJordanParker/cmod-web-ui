# You choose when the page updates

## Problem
Jordan keeps the web app open for days while new versions come out, 34 in one day. Since #th_o3buondkutkp the page never refreshes itself, as Jordan ordered, and nothing says that a new version is there. So a fix stays unseen, and a part of the page that loads late, such as a flowchart, fails with an error.

Source:
> No f*cking no. That should be f*cking manual. I don't want my fuckign app to be randomly f*cking refreshing. There's modern ways to do that with a little popup that refreshes in the fuckign sidebar. Find a UX precedent & do this in a NON f*cking retarded way.
>
> ALSO THIS IS F*CKING UX. IT'S IN MY F*CKING FACE. IT REQUIRES APPROVAL. FOR FUCKS SAKE.
> ...
> <cite>Jordan, 12-23, #th_6zsttuuik6kv-46t9pj</cite>

> why the f*ck do our F*CKING FLOWCHARTS have F*CKING ERRORS???
> ...
> <cite>Jordan, 12-23, #th_6zsttuuik6kv-4629pj</cite>

## cmod-web-ui
### Capabilities
```diff
+- A person sees in the sidebar that a new version of the web app is ready, and takes it with one press.
```
### Precedent
No change. T3 Code, whose web app ours copies, shows a small pill at the foot of its sidebar: a few words, one underlined action, and a round arrow. Ours has the same place and look, in `SidebarUpdateCapsule.tsx`. T3 Code says "Restart to update", and our page refreshes, so the action is "Refresh".
### API changes
none. `/version.json` is there already.
### Depends on
No change.

## Overlaps
none

## UX changes
```diff
 UX.md
+# Sidebar
+
+## Look at the foot of the sidebar when a new version is out
+Sees: "Update ready" with "Refresh". It covers nothing, and it stays until they press it. On a phone, it is in the sidebar the menu button opens.
+Goes to: stays
+
+## Press "Refresh"
+Sees: the page on the new version, at the same place, with what they were writing still in its box
+Goes to: stays
+
+## Open a flowchart or colored code on a page of an older version
+Sees: it drawn, as on the day the page was opened
+Goes to: stays
```

## Architecture
1. **One Precedent?** Yes, T3 Code.
2. **Do the Modules' Precedents hold?** Yes.
3. **First principles?** Two facts: the version of the page, which is built into it, and the version of the server.
4. **Does today's Architecture support it?** Yes. The page asks for the server's version each time its stream opens. A new version always restarts the server, so the stream always opens anew.
5. **One simple call?** `useIsBehind` in `cli/src/app/lib/version.ts`.

**Late files.** A page loads the files of flowcharts and colored code only when a post needs one, and the server of a new version has not got the old ones. All of them are 19 MB, too much to load ahead. So the server keeps the files of each version it ran in the last 7 days in its data folder, by their names, which hold a hash of what is in them. A file it does not have itself comes from there. That is what Vercel's Skew Protection does for a page of an older deployment.

Drafts are on the server already, and a refresh returns to the same post at the same height.

Undo: publish the version before it again.

## Verification
In a headless browser, at Mac and iPhone size, with a server that turns newer under an open page:
- the pill is there within seconds, the page stays as it was, and "Refresh" brings the new version with a half-written reply still in its box
- a flowchart opened before the press is drawn

## Done when
- The checks above pass on the build, once Jordan has approved the picture.

## Revisions
1. First design.
