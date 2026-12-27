#!/bin/zsh
# Drags a picture into a development copy of the app in Ardia, as Jordan drags a screenshot from his desktop, and checks where each drop lands.
# Usage: checks/drop.sh <port> <thread> <thread with an artifact in view as it opens> <picture> <pdf in a checkout> <folder for screenshots>
# It signs in as a new test user, so nothing it does reaches a person.
set -u
port=$1 thread=$2 artifactThread=$3 picture=$4 pdf=$5 shots=$6
app=http://localhost:$port
failed=0

b() { ardia browse "$@" 2>&1 | grep -v UNTRUSTED; }
js() { b eval "$1" | tail -1 | tr -d '"'; }
drag() { for kind in ${@:3}; do printf '{"type":"%s","x":%s,"y":%s,"data":{"items":[],"files":["%s"],"dragOperationsMask":1}}' $kind $1 $2 $picture | ardia browse cdp Input.dispatchDragEvent --params - >/dev/null 2>&1; done }
# A drop at a point. Chromium now and then lets a dispatched drag reach no page at all, so a drag the page never heard of is sent again, and a tab the picture opened still counts.
drop() {
  for try in 1 2 3; do
    js 'if (window.heard === undefined) { addEventListener("dragenter", () => (window.heard += 1), true); addEventListener("message", (event) => event.data?.type === "artifact.drag" && (window.heard += 1)) } window.heard = 0' >/dev/null
    drag $1 $2 dragEnter dragOver drop
    [[ $(js 'window.heard') == 0 && $(tabs) == 0 ]] || return
  done
}
move() { printf '{"type":"mouseMoved","x":%s,"y":%s}' $1 $2 | ardia browse cdp Input.dispatchMouseEvent --params - >/dev/null 2>&1 }
pills() { js '[...document.querySelectorAll("[data-message-card] ul[aria-label=\"Attached files\"] li")].length' }
tabs() { ardia tabs 2>&1 | grep -c "${picture:t}" }
wheel() { printf '{"type":"mouseWheel","x":%s,"y":%s,"deltaX":0,"deltaY":%s}' $1 $2 $3 | ardia browse cdp Input.dispatchMouseEvent --params - >/dev/null 2>&1 }
# The middle of an element, once it stands still in view. It scrolls there with the wheel, as a person does, because a thread holds the post being read in place against a scroll by script.
centre() {
  local point="const e = document.querySelector('$1'), r = e.getBoundingClientRect(), x = Math.round(r.left + r.width / 2), y = Math.round(r.top + ${2:-r.height / 2})"
  local last="" now
  for try in {1..12}; do
    now=$(js "(() => { $point; return x + ' ' + y + ' ' + (document.elementFromPoint(x, y)?.closest('$1') === e) + ' ' + Math.round(r.top + r.height / 2 - innerHeight / 2) })()")
    local parts=(${=now})
    if [[ $parts[3] == true && "$now" == "$last" ]]; then echo "$parts[1] $parts[2]"; return; fi
    [[ $parts[3] == true ]] || wheel $(( parts[1] < 0 ? 10 : parts[1] )) 400 $parts[4]
    last=$now
  done
  echo "$parts[1] $parts[2]"
}
expect() {
  if [[ $2 == $3 ]]; then echo "pass  $1"; else echo "FAIL  $1: $2, expected $3"; failed=1; fi
}
land() {
  local name=$1 before=$2 at=$3
  b wait --fn "document.querySelectorAll('[data-message-card] ul[aria-label=\"Attached files\"] li').length > $before" --timeout 5000 >/dev/null
  expect "$name: one more file in a box" $(pills) $((before + 1))
  expect "$name: the app stays" "$(js 'location.pathname + location.search')" "$at"
  expect "$name: no tab opened the picture" $(tabs) 0
  closeTabs
}

closeTabs() { for tab in $(ardia tabs 2>&1 | grep "${picture:t}" | grep -o 'tab-[a-z0-9-]*'); do ardia tabs close $tab >/dev/null 2>&1; done }
# A test user of its own each run, so its drafts hold only this run's files: the app keeps a test user's drafts under its name.
user=drop-check-$(date +%s)
cmod board accounts create $user >/dev/null 2>&1
closeTabs
b open "$app/sign-in/test+$user" >/dev/null
b open "$app/board?thread=$thread" >/dev/null
b wait '[data-pane="thread"] [data-message-card]' >/dev/null
at="/board?thread=$thread"

before=$(pills); xy=($(centre '[data-pane="thread"]' 160))
drag $xy dragEnter dragOver
b screenshot "$shots/mid-drag.png" >/dev/null
expect "over the posts: the overlay shows" "$(js 'document.querySelector("[data-drop-overlay]")?.textContent')" "Drop files to attach"
drag $xy dragOver drop
land "over the posts" $before "$at"

before=$(pills); drop $(centre '[data-pane="thread"] [data-message-card]')
land "on the box" $before "$at"

before=$(pills); b press Meta+k >/dev/null; b wait '[role=dialog]' >/dev/null
drop $(centre '[role=dialog]')
expect "over ⌘K: nothing taken" $(pills) $before
expect "over ⌘K: the app stays" $(tabs) 0
b press Escape >/dev/null

b open "$app/board?thread=$artifactThread" >/dev/null
b wait '[data-artifact]' --timeout 10000 >/dev/null
at="/board?thread=$artifactThread"
# A page loads once it comes near the screen, and the thread may move as replies arrive, so the check brings the artifact into view and waits for its page.
js "document.querySelector('[data-artifact]').setAttribute('data-check-target', '')" >/dev/null
centre '[data-check-target]' >/dev/null
b wait --fn "document.querySelector('[data-check-target] iframe')?.style.height.endsWith('px') === true" --timeout 10000 >/dev/null
before=$(pills); drop $(centre '[data-check-target] iframe')
land "straight over an artifact" $before "$at"

b open "$app/board?thread=$thread&file=${pdf}" >/dev/null
frame="iframe[title=\"${pdf:t}\"]"
b wait "$frame" >/dev/null
xy=($(centre "$frame"))
at="$(js 'location.pathname + location.search')"
before=$(pills); drop $xy
land "straight over a PDF" $before "$at"
for side in "-20 $xy[2]" "$xy[1] -20" "$xy[1] 3000"; do
  before=$(pills); move $xy; move ${=side}
  b wait --fn "document.querySelector('$frame').nextElementSibling !== null" --timeout 5000 >/dev/null
  drop $xy
  land "over a PDF after leaving the window at ${side}" $before "$at"
done

b open "$app/usage" >/dev/null
b wait 'main' >/dev/null
drop $(centre 'main')
b wait '[data-message-card]' >/dev/null
b wait --fn 'document.querySelectorAll("[data-message-card] ul[aria-label=\"Attached files\"] li").length > 0' --timeout 5000 >/dev/null
expect "on Usage: a new box with the file" $(( $(pills) > 0 )) 1
expect "on Usage: no tab opened the picture" $(tabs) 0
b screenshot "$shots/usage-drop.png" >/dev/null

b close >/dev/null
cmod board accounts delete $user >/dev/null 2>&1
exit $failed
