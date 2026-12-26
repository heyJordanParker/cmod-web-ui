# What was measured

For whoever judges [the design](design.md). All of it ran on Jordan's MacBook, over his real posts and files.

- **Letters inside a word:** the index holds each word's letters in threes, so "review" finds `filePreview`. It took 1 to 75 ms of processor time over the 1.5 million words of his files.
- **A look for changed files:** 1.1 s of processor time for 83,429 files, in the background.
- **The pane of 1.79.0:** ten searches in a row, by the clock of the page, at a load of 126 on 12 cores. Files took 11 to 240 ms, with a middle of 38. Posts took 64 to 525 ms, with a middle of 200, and three of the ten took over 300. A search of files uses 8 to 83 ms of processor time.
- **The first filling of the index:** 64,864 files in 85 s, in the background, with 35 s of processor time.

## Posts, by the clock of the page
Ten searches in a row, each typed into the built panel as Jordan sees it, at a load of 41 on 12 cores:
- **Posts:** 128 to 280 ms, with a middle of 209. A tenth of a second of each is the wait for the next letter.
- **Files:** 118 to 227 ms, with the same wait.
- **Over more searches:** 23 of 26 stayed under 0.3 s. The other three took 360, 512, and 593 ms.
- **Against 1.79.0**, both asked by turns for the same 15 searches: a middle of 169 ms where it was 200.

The numbers of 301 to 2,559 ms, measured for revision 4, were a test user's. cmod reads a thread for a test user in 40 to 140 ms, and for Jordan in 1 to 18. My two test pages also filled cmod's queue. With them closed, 9 of 10 small reads came back within 14 ms.

### What each wait is made of
1. **cmod's search:** 20 to 280 ms. A word few posts hold takes the most, because cmod then looks for words close to it. That is what is left of the slow ones, and it is cmod's.
2. **Reading the found threads:** 5 to 70 ms for most, and up to 350 ms when one is very long. Six threads are read where it was twenty, because the panel shows no more at once.
3. **The web server's own work:** 3 to 53 ms of processor time. It checked every part of each post, up to 186 ms for one thread, and checks only what a search reads now.
4. **Once a minute, a second more:** the server listed 88,059 names in the thread that answers every page. The files worker lists them now.
