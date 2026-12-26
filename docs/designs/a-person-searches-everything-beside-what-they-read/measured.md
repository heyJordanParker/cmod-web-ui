# What was measured

For whoever judges [the design](design.md). All of it ran on Jordan's MacBook, over his real posts and files.

- **Letters inside a word:** the index holds each word's letters in threes, so "review" finds `filePreview`. It took 1 to 75 ms of processor time over the 1.5 million words of his files.
- **Posts:** cmod gives 20 threads, and the server reads each whole for its lines. On his Mac, with nothing kept and at a load of 60 to 150, a whole page with every line took 99 ms for "the" with 1,003 posts, 174 for "review", 235 for "breadgy", and 347 for "the pool pace", the slowest of eight. Read earlier, 12 threads took 570 ms, before cmod's search and reads were made faster. A page goes on over more threads until it is full, so Match Case or a channel leaves no page nearly empty.
- **A look for changed files:** 1.1 s of processor time for 83,429 files, in the background.
- **The built pane:** ten searches in a row, by the clock of the page, at a load of 126 on 12 cores. Files took 11 to 240 ms, with a middle of 38. Posts took 64 to 525 ms, with a middle of 200, and three of the ten took over 300. A search of files uses 8 to 83 ms of processor time.
- **The first filling of the index:** 64,864 files in 85 s, in the background, with 35 s of processor time.

## After revision 3
What made posts slow lay in the web server, and not in cmod's search:
- **Listing the files, once a minute:** 88,059 names held the thread that answers every page for 0.9 s in all, so the first search of each minute took over 1 s for its posts. The files worker lists them now.
- **Checking a whole thread:** up to 186 ms for one thread, and 0.2 ms with only the parts a search reads.
- **Twenty threads for a page:** up to 3.5 MB of posts, read in 381 ms for "review". Six take 88 ms, and the panel shows no more at once.
