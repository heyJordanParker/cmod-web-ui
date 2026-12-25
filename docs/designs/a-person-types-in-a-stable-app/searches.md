# How a search over a text ends

For the Builder of [the design](design.md).

## The rule

The code that reads his text goes once through a list it was given. In its files, `eslint.config.js` refuses:
- a function that calls itself, by a rule of our own, `no-self-call`
- a function used above the place it is written, by `no-use-before-define`, so two functions can't call each other
- `while`, `do`, and a `for` that counts, by `no-restricted-syntax`. `for (… of …)` and the methods of an array stay
- a pattern that can go back over its text, by the two rules `no-super-linear-backtracking` and `no-super-linear-move` of `eslint-plugin-regexp`

The files are `shared/known.ts`, `shared/walk.ts`, `shared/mentions.ts`, `shared/answers.ts`, `shared/fence-diff.ts`, `lib/box.ts`, `lib/draft.ts`, `lib/text.ts`, and `lib/selected.ts`. They import our own code from each other alone, by `no-restricted-imports`, so the next search can't stand outside the rule.

`walk.ts` goes through the tree of a text for all of them, and visits each part once. It keeps the parts still to visit in a list, and is the one file that may use `while`.

## The length

A name is matched over its first 128 letters, as in VS Code. The length alone would not have saved him, and [measured.md](measured.md) shows it. The rule makes a search end, and the length makes it end soon.

## What the rule does not reach

- **The libraries that read Markdown and draw code.** Nobody has met a text one of them never finishes. If one comes, it ends one page, and the next page draws it as it was written, as [states.md](states.md) says.
- **A loop that adds to the list it goes through.** The lists come in as `readonly`, so the type check refuses that for each list a function was given.
- **A long text.** Each is drawn with its look, whatever its length, as today.
