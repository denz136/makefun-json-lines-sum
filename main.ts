// SPDX-License-Identifier: MIT
// JSON Lines Sum Sprint: strict byte-scanning parser, exact BigInt sum.
// Reads /input/<id>.in, writes /output/<id>.out: "<sum> <count>" of lines
// whose `amount` field is an integer JSON number.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

const inDir = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const dir = readdirSync(inDir, { withFileTypes: true }).find(d => d.isFile())?.name ?? '';
const buf = readFileSync(inDir + '/' + dir);
const n = buf.length;
let sum = 0n;
let count = 0;

const BEFORE = 0, BETWEEN = 1, INSTR = 2, AFTERKEY = 3, AFTERCOLON = 4,
      NUM = 5, LITERAL = 6, AFTERVAL = 7;
let st = BEFORE;
let inKey = false;      // the string we are inside is a key
let esc = false;        // backslash escape inside string
let hexd = 0;           // \uXXXX remaining hex digits
let keyLen = 0;         // matched prefix length of "amount"
let keyExact = false;   // key string so far is exactly "amount"
let wantAmt = false;    // current value is the amount field
let neg = false;
let intOK = false;      // number has only digits after optional '-'
let isNum = false;      // current value token is a number
let mag = 0n;
let amtLine = false;    // line's amount found (integer)
let amtVal = 0n;

const KEY = [0x61, 0x6d, 0x6f, 0x75, 0x6e, 0x74]; // a m o u n t

function closeLine() {
  if (amtLine) { sum += amtVal; count++; }
  st = BEFORE; inKey = false; esc = false; hexd = 0; keyLen = 0; keyExact = false;
  wantAmt = false; neg = false; intOK = false; isNum = false; mag = 0n; amtLine = false;
}

for (let i = 0; i < n; i++) {
  const c = buf[i];
  if (st === INSTR) {
    if (esc) {
      esc = false;
      if (hexd > 0) { hexd--; }
      else if (c === 0x75) hexd = 4;
    } else if (c === 0x5c) { esc = true; keyExact = false; }
    else if (c === 0x22) {
      if (inKey) {
        if (keyExact && keyLen === 6 && !amtLine) wantAmt = true;
        st = AFTERKEY;
      } else {
        st = AFTERVAL;
      }
      inKey = false; keyExact = false; keyLen = 0;
    } else {
      if (inKey && keyExact) {
        if (keyLen < 6 && c === KEY[keyLen]) keyLen++;
        else keyExact = false;
      }
    }
    continue;
  }
  switch (st) {
    case BEFORE:
      if (c === 0x7b) { st = BETWEEN; keyLen = 0; keyExact = false; }
      else if (c === 0x0a) closeLine(); // empty line
      break;
    case BETWEEN:
      if (c === 0x22) { st = INSTR; inKey = true; keyLen = 0; keyExact = true; }
      else if (c === 0x7d) closeLine();
      break;
    case AFTERKEY:
      if (c === 0x3a) st = AFTERCOLON;
      else if (c === 0x2c) { wantAmt = false; st = BETWEEN; }
      break;
    case AFTERCOLON:
      if (c === 0x22) { st = INSTR; inKey = false; }
      else if (c === 0x2d) { st = NUM; neg = true; intOK = true; isNum = true; mag = 0n; }
      else if (c >= 0x30 && c <= 0x39) { st = NUM; neg = false; intOK = true; isNum = true; mag = BigInt(c - 0x30); }
      else if (c === 0x74 || c === 0x66 || c === 0x6e) { st = LITERAL; isNum = false; }
      break;
    case NUM:
      if (c >= 0x30 && c <= 0x39) { if (intOK) mag = mag * 10n + BigInt(c - 0x30); }
      else if (c === 0x2e || c === 0x65 || c === 0x45) { intOK = false; }
      else {
        if (isNum && intOK && wantAmt) { amtVal = neg ? -mag : mag; amtLine = true; wantAmt = false; }
        isNum = false;
        st = AFTERVAL;
        i--;
      }
      break;
    case LITERAL:
      if (!(c === 0x72 || c === 0x75 || c === 0x61 || c === 0x6c || c === 0x65 || c === 0x73)) { st = AFTERVAL; i--; }
      break;
    case AFTERVAL:
      if (c === 0x2c) { wantAmt = false; st = BETWEEN; }
      else if (c === 0x7d) closeLine();
      break;
  }
}
// final line without trailing LF
if (st !== BEFORE) {
  if (st === NUM && isNum && intOK && wantAmt) { amtVal = neg ? -mag : mag; amtLine = true; }
  closeLine();
}
const outName = dir.replace(/\.in$/, '.out');
writeFileSync(outDir + '/' + outName, sum.toString() + ' ' + count + '\n');
