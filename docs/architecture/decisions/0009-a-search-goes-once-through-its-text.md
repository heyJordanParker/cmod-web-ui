# A search goes once through its text

A search that called itself for each way to split a text froze the page. The code that reads a text only goes once through a list it was given, and `bun run check` refuses a function that calls itself, a `while`, and a pattern that goes back. This rejects a worker, because Return would wait for it.
