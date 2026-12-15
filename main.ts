const fs = require('node:fs');
const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const name = fs.readdirSync(inDir)[0];
const buf = fs.readFileSync(inDir + '/' + name);
const n = buf.length;

// Words of 1-3 letters get a direct counter slot: 26 + 26*26 + 26*26*26.
const shortCounts = new Int32Array(18278);
const shortDistinct = new Int32Array(18278); // packed (start << 2) | len
let shortN = 0;

// Longer words go into an open-addressing table over the raw bytes.
// A slot stores the first occurrence's offset; a hit is only counted
// after every byte compares equal, so hash collisions never merge words.
let cap = 131072;
let mask = cap - 1;
let starts = new Int32Array(cap).fill(-1);
let lens = new Int32Array(cap);
let counts = new Int32Array(cap);
let hashes = new Int32Array(cap);
let distinctSlots = new Int32Array(cap);
let distinctN = 0;

function grow() {
  const oldStarts = starts, oldLens = lens, oldCounts = counts, oldHashes = hashes, oldSlots = distinctSlots;
  cap <<= 1;
  mask = cap - 1;
  starts = new Int32Array(cap).fill(-1);
  lens = new Int32Array(cap);
  counts = new Int32Array(cap);
  hashes = new Int32Array(cap);
  distinctSlots = new Int32Array(cap);
  let dn = 0;
  for (let j = 0; j < distinctN; j++) {
    const os = oldSlots[j];
    let x = oldHashes[os];
    x ^= x >>> 16;
    let slot = x & mask;
    while (starts[slot] !== -1) slot = (slot + 1) & mask;
    starts[slot] = oldStarts[os];
    lens[slot] = oldLens[os];
    counts[slot] = oldCounts[os];
    hashes[slot] = oldHashes[os];
    distinctSlots[dn++] = slot;
  }
  distinctN = dn;
}

// On a large file the words tend to be long, so after an 8-letter head
// the hash takes 4 letters at a time: a 32-bit load whose bytes are all
// letters (each at least 'a') folds into the hash in one multiply.
const chunked = n > 2097152;
let i = 0;
while (i < n) {
  while (i < n && buf[i] < 97) i++;
  if (i >= n) break;
  const start = i;
  let h = 0x811c9dc5 | 0;
  const headEnd = chunked ? (start + 8 < n ? start + 8 : n) : n;
  while (i < headEnd) {
    const c = buf[i];
    if (c < 97) break;
    h = Math.imul(h ^ c, 16777619);
    i++;
  }
  if (i === headEnd && i < n && buf[i] > 96) {
    while (i + 4 <= n) {
      const x = buf.readUInt32LE(i);
      if (((x - 0x61616161) & 0x80808080) !== 0) break;
      h = Math.imul(h ^ x, 16777619);
      i += 4;
    }
    while (i < n) {
      const c = buf[i];
      if (c < 97) break;
      h = Math.imul(h ^ c, 16777619);
      i++;
    }
  }
  const len = i - start;
  if (len <= 3) {
    let idx;
    if (len === 1) idx = buf[start] - 97;
    else if (len === 2) idx = 26 + (buf[start] - 97) * 26 + (buf[start + 1] - 97);
    else idx = 702 + ((buf[start] - 97) * 26 + (buf[start + 1] - 97)) * 26 + (buf[start + 2] - 97);
    if (shortCounts[idx]++ === 0) shortDistinct[shortN++] = (start << 2) | len;
    continue;
  }
  let x = h;
  x ^= x >>> 16;
  let slot = x & mask;
  for (;;) {
    const s = starts[slot];
    if (s === -1) {
      starts[slot] = start;
      lens[slot] = len;
      counts[slot] = 1;
      hashes[slot] = h;
      distinctSlots[distinctN++] = slot;
      if (distinctN > (cap * 7) / 10) grow();
      break;
    }
    if (hashes[slot] === h && lens[slot] === len) {
      let k = 0;
      while (k < len && buf[s + k] === buf[start + k]) k++;
      if (k === len) { counts[slot]++; break; }
    }
    slot = (slot + 1) & mask;
  }
}

// Keep the best ten: count descending, then word ascending byte by byte.
const topStart = new Int32Array(10);
const topLen = new Int32Array(10);
const topCount = new Int32Array(10);
let topN = 0;

function lexLess(aStart, aLen, bStart, bLen) {
  const m = aLen < bLen ? aLen : bLen;
  for (let k = 0; k < m; k++) {
    const d = buf[aStart + k] - buf[bStart + k];
    if (d !== 0) return d < 0;
  }
  return aLen < bLen;
}

function consider(start, len, count) {
  if (topN === 10) {
    if (count < topCount[9]) return;
    if (count === topCount[9] && !lexLess(start, len, topStart[9], topLen[9])) return;
  }
  let pos = topN < 10 ? topN : 9;
  while (pos > 0) {
    const pc = topCount[pos - 1];
    if (pc > count) break;
    if (pc === count && lexLess(topStart[pos - 1], topLen[pos - 1], start, len)) break;
    if (pos < 10) {
      topStart[pos] = topStart[pos - 1];
      topLen[pos] = topLen[pos - 1];
      topCount[pos] = pc;
    }
    pos--;
  }
  topStart[pos] = start;
  topLen[pos] = len;
  topCount[pos] = count;
  if (topN < 10) topN++;
}

for (let j = 0; j < shortN; j++) {
  const packed = shortDistinct[j];
  const len = packed & 3;
  const start = packed >> 2;
  let idx;
  if (len === 1) idx = buf[start] - 97;
  else if (len === 2) idx = 26 + (buf[start] - 97) * 26 + (buf[start + 1] - 97);
  else idx = 702 + ((buf[start] - 97) * 26 + (buf[start + 1] - 97)) * 26 + (buf[start + 2] - 97);
  const c = shortCounts[idx];
  if (topN < 10 || c >= topCount[9]) consider(start, len, c);
}
for (let j = 0; j < distinctN; j++) {
  const slot = distinctSlots[j];
  const c = counts[slot];
  if (topN < 10 || c >= topCount[9]) consider(starts[slot], lens[slot], c);
}

let out = '';
for (let j = 0; j < topN; j++) {
  out += buf.toString('latin1', topStart[j], topStart[j] + topLen[j]) + ' ' + topCount[j] + '\n';
}
fs.writeFileSync(outDir + '/' + name.replace(/\.in$/, '.out'), out);
