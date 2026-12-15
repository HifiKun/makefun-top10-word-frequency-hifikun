# Fastest Top-10 Word Frequency Sprint

Entry for the make.fun bounty
`u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636`:
given ASCII text of lowercase words separated by whitespace, write the
ten most frequent words with their counts, highest count first and
equal counts in ascending lexicographic order.

## How it works

`main.ts` (plain JavaScript, Node.js 22 standard library only) reads the
single file in the input directory (`MAKEFUN_INPUT_DIR`, default
`/input`) and writes the answer beside it in the output directory
(`MAKEFUN_OUTPUT_DIR`, default `/output`).

Counting avoids allocating a string per word occurrence:

- The file is scanned once as raw bytes. Input bytes are only `a`-`z`
  and whitespace, so a byte below `a` is a separator.
- Words of 1-3 letters increment a direct counter array indexed by
  their letters (26 + 26^2 + 26^3 slots).
- Longer words go into an open-addressing hash table over the bytes:
  a slot stores the first occurrence's offset, length, count and hash.
  A hit is counted only after every byte compares equal, so hash
  collisions never merge different words.
- On large files, after an 8-letter head the hash folds in 4 letters
  at a time from a 32-bit load whose bytes are all letters.
- The best ten are kept by insertion over the distinct words only:
  count descending, then word ascending byte by byte, so ties at the
  tenth place resolve lexicographically.

## Run

```sh
MAKEFUN_INPUT_DIR=/input MAKEFUN_OUTPUT_DIR=/output node main.ts
```

## License

MIT

[![make.fun · u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![rank](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/HifiKun/makefun-top10-word-frequency-hifikun/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![reward](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/HifiKun/makefun-top10-word-frequency-hifikun/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
