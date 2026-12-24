# A person tags anyone by name, and a reference draws as its name alone

## Request

> I still can't tag some agents in the web app; the same agent is tagged right above ... but I can't tag it. That is an architectural smell to me too; there shouldn't be bespoke logic for this sort of stuff. We SHOULD prioritize orchestrator agents & so on AND have a pretty list when I type just @ that proposes just those (we have that) but everything should be addressable for everyone, not some stuff for agents & other stuff for me; that smells like bespoke logic & bad architecture
> <cite>Jordan, 12-21, as Jarvis carried it</cite>

- The @ list will read the Board's one directory of names, as every chip and every agent's post does. The app's own rule goes.
- A bare @ will list the agents that run. What he picked most stays first, then orchestrators, then builders.

> copy & pasted references don't work (a bug for after; @jarvis should work and any copied reference between chats should work)
> <cite>Jordan, 12-21</cite>

- `@jarvis` will tag the jarvis that runs now, whichever of its sessions is the newest.
- A copied chip will paste as the reference it was.

> hashtags are suposed to be HASHTAGS, not references. references to things should be done using @ & not show the @ sign inside the reference's render
> <cite>Jordan, 12-22</cite>

The app will write each reference with `@`, and draw it as its name alone.

> sure, this is fine
> <cite>Jordan, 12-22, to cmod's Proposal that everyone has a name on the Board</cite>

That Proposal holds the tag by name, the names with no sign, and `@` for threads and channels. This design is the web app's half of it.

## Related requests

> after inspection, our tagging is broken - I can't tag AGENTS which should be the most common & highest weight tag
> <cite>Jordan, 12-19</cite>

> ALL tagging should work EVERYWHERE
> <cite>Jordan, 12-20</cite>

> typing a f*cking skill or FULL agent handle should f*cking highlight it & tag it.
> <cite>Jordan, 12-22</cite>

> https://lab.moumen.dev/components/caret-mention-popover - this for tagging stuff & rich adding data ( @jarvis I also want this as the precedent in our web UI)
> <cite>Jordan, 12-22</cite>

The list has each row's name, icon, project, and machine since then. Its place was settled later: right above the whole box, first suggestion at the bottom, as UX.md says. This design keeps that place.

## Problem

Jordan tags agents in most posts. The @ list holds only the sessions that run, named by session title, and keeps one agent for each title. The Board names agents by another rule. So a tag he reads in a post can be missing from his list: `@design` offered only "Independent design review of totalrecall rework". A chip he copies pastes as plain words, which reach nobody. A thread draws with a `#`, the sign he keeps for hashtags.

### Cause

Two rules name an agent: `agentsOf` in the app, and the directory in cmod.
With the app's rule taken away: the list finds each of the 2,766 names the Board knows, and all 30 running agents are among them.
With it back: an agent that ended has no row.
A chip has no written form on it, so the browser copies only its words.

## Why

A person who reads a name can call it, from any device, and no tag is lost in silence.

## Goal

Jordan works from a normal inbox project in the web app.

## Current state

The @ list shows running sessions only. `@Jarvis` with a capital J tags nobody from the app. A copied chip is plain text. A thread and a channel draw with `#`.

## Solution

The app drops its own rule and reads the Board's directory everywhere it names someone. Chips lose their sign and carry their written form, which a copy takes along.

## User's perspective

They tag any agent by the name they see, in any letter case, and themselves or another person too. They copy a reference between chats. The order by picks and the box stay as they are. In the message box a chip still opens with `@`, because it can be edited there as typed text.

## UX

1. Jordan types `@design`. The first row, next to the box, is design, with its project and machine.
2. When design has ended, the same row says "Not running". A tag wakes it, as the Board does for any ended agent.
3. He reads `jarvis: Context: last night…` in a post, with no `#`, selects it, copies it, and pastes it in another thread. It is the same chip.

```diff
 UX.md, Message box, Type @
~ a list of the agents that run, projects, and channels, narrowed as they type.
+ Once they type a word, also threads, people, and up to five agents that do not run, each marked "Not running".
+ Among agents never picked, a project's orchestrator before its builders.
 UX.md, Thread
~ Read a tag or a link to a thread, a channel, or a project in a post: its name alone, with no @ or #
+ Copy a text that holds a chip: the chip again where they paste it. Part of a chip's name pastes as plain words.
```

Five, because 2,736 of the 2,766 names are of ended agents, and more rows would push projects and channels out of reach. They show only when the typed words are in their name, the closest first, so the whole name always finds its agent.

## Architecture

```text
cmod/Board labels()          the one directory: name -> agent or person
  └ server/names.ts          + keeps it until label.changed says a name moved
      └ GET /api/board/names + { id, name } for each name
          └ useDirectory()   + read by all four below
              ├ choicesFor      the @ list
              ├ partsOf         the chip of a typed name
              ├ encodeMentions  the tag a post sends
              └ cmd+K           Assign to
- agentsOf, typedMentions    the app's own rule, deleted
Reference (each chip)        + data-written: @th_…, @channel:…, @[person+…]
  └ lib/copied.ts            + puts it on the clipboard for a chip selected whole
```

1. **One Precedent?** Slack, which the Board copies: one member directory for the list and the post.
2. **Do the Precedents hold?** Yes, with one new deviation below.
3. **First principles?** One fact, which agent a name means, stored once in cmod.
4. **Does today's Architecture support it?** Yes, from cmod 34.2.0, which the plugin will ask for.
5. **One call for each action?** Yes, one read of names.

**Both signs are read.** Older posts hold `#th_…`, so the app reads both and writes only `@`.

**A quote tags nobody.** A quoted tag stays its name as words, as today. A copied one tags, because Jordan asked for that.

**Cost, measured on this Mac's directory.** The first read takes 0.6 s on the server and later ones 4 ms, 79 kB compressed, kept on the device between visits. One letter typed takes 1 to 14 ms to rank. Finding the names in a post of 2,100 letters takes 3 ms. Names that change together are told to the page once in 2 seconds.

## cmod-web-ui, `cli`

### Capabilities

```diff
+ A person can tag any agent the Board knows by its name, also one that runs no session now, and any person.
+ A person can copy a reference from a post and paste it anywhere as a working reference.
```
Every other line of Capabilities.md stays.

### Precedent

T3 Code's web app, with Slack for the Board.

```diff
+ Deviation: a thread, a channel, and a project are written with @ and drawn as their name alone, where Slack writes and draws #channel <- a # only ever starts a hashtag.
```

### API

`cmod-web-ui serve`, `cmod/Opener`, and `cmod-web-ui/Files` stay as they are. The page's own API gains one call:

```diff
+ GET /api/board/names    every name, with the agent or person it means
```

### Depends on

cmod serve from 34.2.0, anyhost, oneclaude, and roles.

## Related work

- [a-typed-name-is-a-tag](../a-typed-name-is-a-tag/design.md): a whole typed name is a chip. It stays, and reads the directory.
- [the-list-stands-on-the-box](../the-list-stands-on-the-box/design.md): where the list stands. Unchanged.
- [one-renderer-for-every-text](../one-renderer-for-every-text/design.md): titles and previews lose the signs in the same one place. A preview drops the names a post is sent to, as its title does, so it opens with what the post says.

## Overlaps

Which agent a name means was decided by cmod and by the app. cmod owns it now.

## Plan

1. The server's directory, and every reader of it. A person tags anyone by name.
2. The signs, the `@` forms, and the copy.
3. The release, then cmod stores new posts with `@`.

## Verification

- `bun test tests/directory.test.ts tests/typed-names.test.ts tests/mentions.test.ts` in `cli/`: an ended agent, the cap of five, orchestrators first, a person, letter case, both signs, and a title that opens with a reference. All pass.
- In a headless browser at 1440 px and iPhone 15 size, with every write held back: `@design` lists design first, and `@design and @Jarvis, @jordan` sends three tags.
- There too: copy a whole chip, part of one, and a post, then paste. The chip is a chip again, and the part is words.

## Done when

- Typing the name of any chip in a post finds that agent in the @ list, on the Mac and the phone.
- `@jarvis`, typed or pasted, tags jarvis.
- A copied reference is one where it is pasted.
- Jordan's post about a tag that stayed a short id draws jarvis there, and no reference has an @ or # before it.

## Revisions

1. The first design.
