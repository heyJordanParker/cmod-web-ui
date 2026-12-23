# Hashtags are picked from a list

## Problem
Jordan writes a hashtag, such as `#proposal`, to say what a post is. In a message box, @ and / open a list, and # opens none, so nobody learns which hashtags exist. A typed one stays plain text in the box. The hashtag for finished work is called a Result on screen, a word Jordan never asked for.

Source:
> ...
> Also the hashtags don't f*cking work. They need to be highlighted, have auto complete & so on. This is literally just text.
> <cite>Jordan, 12-23, #th_r5x3egun4icv</cite>

> Whatever. Fix it.
> <cite>Jordan, 12-23, #th_r5x3egun4icv-46kxpj</cite>

> 1 what hte F*CK is a #result. I want REPORTS not results
> ...
> <cite>Jordan, 12-23, #th_ahw2afwpu2qf-46p2pj</cite>

The parts left out are in #th_f5pbse6dlfnb, #th_rwzw72iygzy7, and #th_ahw2afwpu2qf. The second part, Report, is #th_xcq6zke6wuxz.

## cmod-web-ui
### Capabilities
```diff
+- A person types # in a message to the Board to pick the hashtag that says what it is.
-- A person finds what they pick most and latest first in the @ and / menus, on every device.
+- A person finds what they pick most and latest first in the @, /, and # menus, on every device.
```
### Precedent
```diff
+- Deviation: typing # lists hashtags, where Slack's # lists channels <- Jordan asked for hashtags, and @ lists the channels already.
```
The list, its keys, its chips, and its order are the ones @ and / have. The icon is Lucide's `tag`, from the set the whole app uses.
### API changes
none
### Depends on
No change.

## Overlaps
none. `labelDefinitions` in `cli/src/shared/labels.ts` stays the one place that says which hashtags exist. /board tells agents which to write.

## UX changes
```diff
 UX.md, Message box
+## Type # at the start, or after a space, ( or "
+Sees: a list at the cursor of the hashtags that say what a post is, each with what it means, narrowed as they type, in the same direction as the @ list. In a session's box, no list, because a hashtag labels only a post on the Board.
+Goes to: stays

 ## Pick a row, with Return, Tab, or a click
-Sees: its name as a chip, opened by @, or by / for a Skill, ...
+Sees: its name as a chip, opened by @, by / for a Skill, or by # for a hashtag, ...

-## Type the whole name of an agent or a Skill
-Sees: it as a chip at once, with nothing picked. The post tags it.
+## Type the whole name of an agent, a Skill, or a hashtag
+Sees: it as a chip at once, with nothing picked. The post tags it, or takes the hashtag as its label.
```

The list holds five rows: #proposal "A proposal to approve", #options "Options to pick from", #question "A question to answer", #answer "An answer to a question", and #report "Finished work".

- **A heading or a number:** the list opens at the #, and closes at the space or the first digit. Nothing turns into a chip.
- **#result:** a post that holds it shows Report, and the list does not offer it.
- **The color** in the box is the one a hashtag has in a sent post.

## Architecture
1. **One Precedent?** Yes. The third trigger of the same list.
2. **Do the Modules' Precedents hold?** Yes, with the one deviation.
3. **First principles?** One fact, which hashtags exist and what each means. The list, the chip, the post, and the Activity row read it.
4. **Does today's Architecture support it?** Yes. `typedAt` takes a trigger, `partsOf` finds tags, and `hashtagChoices` is the list.
5. **One simple call?** Yes.

A typed # costs no read, because the hashtags are in the page.

A sent post draws a known hashtag in color since 1.51.0, and the live app does so for the posts in Jordan's picture. Why the page in that picture did not is unknown.

Undo: publish the version before it again.

## Verification
Real keys in a headless browser, at Mac and iPhone 15 size, on a private copy with sends blocked:
- "Here is a #" opens the list with five rows, and "#pro" leaves one.
- Return puts `#proposal` in as a chip. A whole typed `#answer` is a chip with nothing picked.
- "# A heading #12" opens nothing that stays, and holds no chip.
- `/new`, a session's box, opens no list.

## Done when
- Each check above passes on the live app.
- In Activity, a post that holds #report or #result says Report.

## Revisions
1. First design.
