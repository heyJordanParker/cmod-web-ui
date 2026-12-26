# The index of files

For the Builder of [the design](design.md).

- **The index** is an FTS5 table of words, in `files.sqlite` in the app's own data folder. It can be deleted and made again. It holds which file holds which words, each word's letters in threes, and no text. The lines are read from the file as it is now, so no result shows an old line.
- **What it holds:** the files git lists in each main checkout, up to 1 MB each, without binary files.
- **How it stays fresh:** the pane's opening compares the time and size of every listed file with the index, and reads the changed ones. Searches do it again, at most once a minute. For the 83,429 files on his Mac that takes 1.1 s of processor time, in the background. A search meanwhile uses what is there.
- **Speed:** a search takes 1 to 75 ms of processor time over 450 MB of files. A search the page no longer waits for is dropped before it starts.
- **Typos:** `startsNear` in `shared/near.ts`, the rule of ⌘P. It is asked only when no file holds the words.
- **Posts:** cmod's `threads` with the text, 20 at a time, and `postsOf`, which already holds the threads it read. Every post with the words is listed, not only the first.

## Why a worker
[0009](../../architecture/decisions/0009-a-search-goes-once-through-its-text.md) rejects a worker in the page, where Return would wait for it. This one is in the server, and no typed letter waits for it.
