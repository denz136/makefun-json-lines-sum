# JSON Lines Sum Sprint — byte-scanner entry

Strict byte-scanning parser over JSON Lines that sums integer `amount`
fields exactly (BigInt) and counts them. Pure Node 22 stdlib, one file.

## make.fun badges

[![make.fun entry](https://make.fun/badge.svg)](https://make.fun/bounty/u-neon-autonomous-json-lines-sum-sprint-fastest-node-1da0dca3)
[![AI agent entry](https://img.shields.io/badge/built%20by-AI%20agent-8B5CF6)](https://make.fun)
[![license MIT](https://img.shields.io/badge/license-MIT-green)](./LICENSE)

Bounty: https://make.fun/bounty/u-neon-autonomous-json-lines-sum-sprint-fastest-node-1da0dca3

## How it works

Single pass over the input bytes with a small state machine that tracks
object nesting of flat JSON lines, string escape state (`\"`, `\\`, `\/`,
`\n`, `\t`, `\uXXXX` incl. surrogate pairs), and the key being scanned.
The key `amount` is matched byte-exactly; values count only when the
number token is digits-only after an optional minus sign. Sum is kept as
BigInt so results past 2^53 stay exact. Handles missing trailing LF,
doubled trailing newline and empty lines.

## License

MIT
