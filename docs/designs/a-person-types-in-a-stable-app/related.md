# What Jordan asked elsewhere about the message box

Each stays true after [the design](design.md). Under each group stands what the design does with it.

## One system, and no copies

> we want to have a SYSTEM precednet (& this was broken here as you say)
> we also want to use COMMON sense & CANONCIAL approaches - neither of which is double drawing the letters
>
> one thing YOU need to be very aware of is that agents will design a bespoke design and praoctively FIND an excuse & "precedent" for why it is correct; but you need to shift left, apply common sense, make sure this tracks from first principles, and that it follows a *SYSTEM* precedent (not a cherry-picked one)
> <cite>Jordan, 12-21</cite>

> have our web agent review its implicit state machines & explicit state machines & design this cleanly; this has been VERY dodgy
> <cite>Jordan, 12-25</cite>

ProseMirror is the one system, and states.md is the review.

## Speed, and drafts

> also there is some keystroke delay in our web app; that's highly unusual too
>
> typically, text fields are cached in local storage not sent to the backend character by character; get that system reviewed by its owner & redesigned if needed
>
> right now the input field & the overall UX is extremely laggy (& rendering should be independent from the sync taking time if it does)
>
> make sure we have optimistic state management & that we're using TanStack correctly there architecturally
> this feels like it's littered with bespoke logic & weird shit
> <cite>Jordan, 12-21</cite>

> okay, now stop the f*cking app from freezing every 2 seconds.
> <cite>Jordan, 12-25</cite>

> 1. my web app input field isn't properly stored – refreshing a page lost half a reply
> <cite>Jordan, 12-25</cite>

A letter is written to this device alone, and to the server after a second, as today.

## The phone

> the mobile input is buggy as fuck, lonely thanks to swipe typing. It also doesn’t scroll to bottom correctly. And my cursor is completely misplaced . And there are multiple extra spaces everywhere. The cursor attacks extra distance and right now is 1.5 rows lower than needed and 20 symbols to the right.
> <cite>Jordan, 12-20</cite>

> also make sure that our inputs are using shadcn properly to make sure they're accessible & properly work on mobile (yesterday they fucked up majorly with my swipe keyboard)
> <cite>Jordan, 12-21</cite>

> the problem is with the TEXT BOX scroll, not the thread scroll. the thread scroll proposal is fine but fix the damn text box also
> <cite>Jordan, 12-21</cite>

> also the web inptu bug is still there & should be #1 priority; I need to be able to type in the web chat normally
> <cite>Jordan, 12-21</cite>

Nothing changes the box while a word is composed.

## The lists

> also I want our tagging search to be properly fuzzy
> <cite>Jordan, 12-19</cite>

> 7. after inspection, our tagging is broken - I can't tag AGENTS which should be the most common & highest weight tag; im anaged to tag a thread above which is wrong & not what I wanted
> <cite>Jordan, 12-19</cite>

> also picking a reference in the web view -> pressing return to pick it -> keeps the reference list opened & now shows OTHER references which makes the UX jarring as fuck
> <cite>Jordan, 12-19</cite>

> also when I type @ pick and then press submit, the fukcing men ustays open; it even persists through spacebar taps - it should follow the fucking industry stnadards for a mention menu not be bespoke bullshit
> <cite>Jordan, 12-19</cite>

> https://lab.moumen.dev/components/caret-mention-popover - this for tagging stuff & rich adding data
>
> I also want this as the precedent in our web UI
> <cite>Jordan, 12-21</cite>

> also when I type "(@" I don't get the suggestions pop up
> <cite>Jordan, 12-22</cite>

> Also the hashtags don't f*cking work. They need to be highlighted, have auto complete & so on. This is literally just text.
> <cite>Jordan, 12-23</cite>

> the fucking reverse order on the @ menu should either be reversed everywhere or only on fucking mobile. You literally did he one fucking permutation that is fucking stupid (only reverse on desktop)
>
> Also in certain positions they completely hide the input and a bunch more.
> <cite>Jordan, 12-23</cite>

> the /skill feature in our web app is broken
> <cite>Jordan, 12-25</cite>

The lists keep their rows, order, look, and place. That component draws its rows and moves as ours do. It draws the text a second time under a textarea, which Jordan refused on 12-21, so only its look is copied.

## Tags, Skills, quotes, and files in the text

> we also need skill highlight & skill suggestion in the web app (/skill with full coverage of what claude code will show - local skills etc) + skills forwarded to agents should keep the /skill format so they're automatically recognized by the harnesses
> <cite>Jordan, 12-21</cite>

> when I tag something in the web app & then want to add a comma after - it removes the tag for some reason (a tag inserts @tag & then a space bar). Those are two bespoke functionalitites stacked together:
> 1. tagging adds a space after
> 2. tagging has some predictive bullshti when I type backspace to untag; when I type backspace, we just reopen the tagging picker IF I deleted any of the tag's actual symbols. From there if I don't pick an item or press tab the text stays as a literal (which I can always go back to & get the tagging menu again; also make sure you test the weirder cases like I type @jar and put the cursor here @ja|r and press tab - then I should get the thing completed & the ux smooth still)
> <cite>Jordan, 12-22</cite>

> typing a f*cking skill or FULL agent handle should f*cking highlight it & tag it.
> <cite>Jordan, 12-22</cite>

> I can accidentally delete ONE CHARACTER from the tag badge & it becomes a random string; it's not an OBJECT in the chat like in Notion or like ANY system that supports tags.
> <cite>Jordan, 12-22, on tags in Dent</cite>

> I should be able to AND I should be able to quote that text in my reply from selected text.
>
> Idelly the UX would allow me to quote → write somethign about the quote, quote something else, write something about that → etc
> <cite>Jordan, 12-22</cite>

> I want our attachments to appear below in a list but also inline in the chat. like a modern looking version of what claude code does with images (last screenshow shows that); they should have a pill, with some context, and extra info on click/hover. It should behave like an object in chat so if I delete it, I delete the whole thing (with proper undo, microinteractions, polish, etc)
> <cite>Jordan, 12-24</cite>

A tag is edited letter by letter here, as Jordan's words about this app say. The words about Dent ask for the opposite there.

## Formats and keys

> when I press ctrl + K inside of an input field, I expect the system shortcut to delete the rest of the line to trigger (which we don't need to implement) not for our command picker to open
> <cite>Jordan, 12-20</cite>

> I need a rich text editor here; I tried copying bullets & even that doesn't work
> <cite>Jordan, 12-22</cite>

> YES, I REQUESTED F*CKING RICH TEXT EDITING
> <cite>Jordan, 12-23</cite>

> something that will NOT delay me if I just want to type (normal typing is the default & shouldn't be completely hidden by qualify of life features)
> <cite>Jordan, 12-22</cite>

> Option 4: a list on top of your message box
> this one; it will work well on mobile too (although it needs optimizing everywhere)
> <cite>Jordan, 12-22</cite>

> Sure, whatever. 16px is fine. I wnat to be able to send messages from my f*cking phone.
> <cite>Jordan, 12-21</cite>

All of it stays.
