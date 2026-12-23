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
No change. T3 Code, whose web app ours copies, has a wide pill at the foot of its sidebar while it updates: a few words, then one underlined action (`SidebarUpdateCapsule.tsx`). Ours is that pill.

One part differs. T3 Code shows an update that waits as a round icon, whose words come up under the mouse. A phone has no mouse, so ours shows the pill with its words from the start.

The notice of a page too old copies T3 Code's sign for a server of another version, a banner that says so and carries the action (`useSystemComposerBanners.tsx`). T3 Code puts it at the message box. Activity and the project pages have no message box, so ours is in the app's own notice, which stands right above that box on a phone.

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
+Sees: it drawn, as on a new page
+Goes to: stays
+
+## Keep a page open until it can not read what the server sends, or for more than 7 days
+Sees: a notice, "This page is too old to show everything", with "Refresh", at the top right, or above the message box on a phone. It stays until they press it or dismiss it.
+Goes to: stays
```

## Architecture
1. **One Precedent?** Yes, T3 Code.
2. **Do the Modules' Precedents hold?** Yes.
3. **First principles?** Two facts: the version of the page, which is built into it, and the version of the server.
4. **Does today's Architecture support it?** Yes. The page asks for the server's version each time its stream opens. A new version always restarts the server, so the stream always opens anew.
5. **One simple call?** `useIsBehind` in `cli/src/app/lib/version.ts`.

**Late files.** A page loads the files of flowcharts and colored code only when a post needs one. Their names come out of how the whole app is built, so no split of the files keeps them the same for good. That is why two earlier revisions failed: a page belongs to one version, and the server had only the newest. So the server keeps each version's late files, as Vercel's Skew Protection does for a page of an older deployment.

- `keepLateFiles` in `cli/src/server/assets.ts` copies them into the mod's data folder as the server starts, each under its own name, once. The main file and the styles are not kept, because an open page has them.
- A file is dropped 7 days after the last start of a version that had it.
- `cli/vite.config.ts` puts what late files are built on into one file, `shared`. It only keeps the copies few: of the five steps from 1.50.0 to 1.54.1, four add none, and 1.54.0 to 1.54.1 adds 183 files, 4.7 MB. Without it each release adds about 9 MB.
- At 34 releases a day that is about 230 MB for 7 days, and at most 16 MB when nothing is released.

I opened a page of 1.54.0, put a newer server in its place, and then opened the thread of his picture. Without the kept files it shows his error. With them both flowcharts are drawn.

**After 7 days** a late file can be gone. The page then shows the one notice for a page too old, with "Refresh", and no sign of its own.

**What he is writing.** The text of a message box in the Board is on the server already. The box of a new session and the box of an agent's session will use the same drafts. The text of a post he edits, an instruction file he changes, and the files he attached will be kept in the tab through a refresh, by `cli/src/app/lib/useKeptState.ts`. A file that is still uploading at that moment is lost.

**An old page and the new server.** The page dropped an event it could not read without a word. Now it asks for the server's version, and shows the notice when it is behind.

Undo: publish the version before it again.

## Verification
In a headless browser, at Mac and iPhone size, with a server that turns newer under an open page:
- the pill is there, and the page stays as it was
- an edit half written and a file attached are both there after "Refresh", in the same thread
- an event the page can not read shows the notice
- half a task typed in a new session is there after a refresh
- a flowchart first opened on a page of an older release, after the server changed, with and without the kept files

## Done when
- The checks above pass on the build, once Jordan has approved the picture.

## Revisions
1. First design.
2. The pill is T3 Code's own. An edit and attached files outlive a refresh. A page too old to read the server says so. No old files are stored, because they keep their names.
3. A new icon renames no late file, and a library's update has its own words. The two boxes for sessions keep their text. The notice names its precedent.
4. The server keeps the late files of older versions, because their names can not be kept the same. One notice serves every case of a page too old.
