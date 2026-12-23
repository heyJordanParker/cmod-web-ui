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
+## Keep a page open until it can not read what the server sends
+Sees: a notice, "This page is too old to show new posts", with "Refresh", at the top right, or above the message box on a phone. It stays until they press it or dismiss it.
+Goes to: stays
```

## Architecture
1. **One Precedent?** Yes, T3 Code.
2. **Do the Modules' Precedents hold?** Yes.
3. **First principles?** Two facts: the version of the page, which is built into it, and the version of the server.
4. **Does today's Architecture support it?** Yes. The page asks for the server's version each time its stream opens. A new version always restarts the server, so the stream always opens anew.
5. **One simple call?** `useIsBehind` in `cli/src/app/lib/version.ts`.

**Late files.** A page loads the files of flowcharts and colored code only when a post needs one. Each version renamed 302 of its 772 files, 11.6 MB, because those files named the app's main file. The libraries the page opens with will be one file of their own, in `cli/vite.config.ts`. After a change of one line, one file has a new name, measured. So the new server still has every file an old page asks for, and nothing is stored. Only a new version of a library renames its files.

**What he is writing.** The text of a message box is on the server already. The text of a post he edits, an instruction file he changes, and the files he attached will be kept in the tab through a refresh, by `cli/src/app/lib/useKeptState.ts`. A file that is still uploading at that moment is lost.

**An old page and the new server.** The page dropped an event it could not read without a word. Now it asks for the server's version, and shows the notice when it is behind.

Undo: publish the version before it again.

## Verification
In a headless browser, at Mac and iPhone size, with a server that turns newer under an open page:
- the pill is there, and the page stays as it was
- an edit half written and a file attached are both there after "Refresh", in the same thread
- an event the page can not read shows the notice
- two builds that differ in one line of the app share every file but one
- a flowchart first opened on the old page is drawn by the new server

## Done when
- The checks above pass on the build, once Jordan has approved the picture.

## Revisions
1. First design.
2. The pill is T3 Code's own. An edit and attached files outlive a refresh. A page too old to read the server says so. No old files are stored, because they keep their names.
