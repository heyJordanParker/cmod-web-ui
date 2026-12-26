# What was measured

For whoever judges [the design](design.md). All of it ran on Jordan's MacBook, over his real posts and files.

- **Letters inside a word:** the index holds each word's letters in threes, so "review" finds `filePreview`. It took 1 to 75 ms of processor time over the 1.5 million words of his files.
- **Posts:** cmod gives 20 threads, and the server reads each whole for its lines. On his Mac, with nothing kept and at a load of 60 to 150, a whole page with every line took 99 ms for "the" with 1,003 posts, 174 for "review", 235 for "breadgy", and 347 for "the pool pace", the slowest of eight. Read earlier, 12 threads took 570 ms, before cmod's search and reads were made faster. A page goes on over more threads until it is full, so Match Case or a channel leaves no page nearly empty.
- **A look for changed files:** 1.1 s of processor time for 83,429 files, in the background.
