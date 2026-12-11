# Lap Timer & Tallies

A single-page static app: a stopwatch with laps, plus any number of tally counters.
No build step. Data is saved in the browser's localStorage.

## Deploy to Netlify
- **Drag & drop:** drop this folder on https://app.netlify.com/drop, or
- **From Git:** "Add new site → Import from Git", pick this repo. `netlify.toml` already sets the publish directory to `.`; leave the build command empty.

## Keyboard shortcuts (page must have focus)
| Key | Action |
| --- | --- |
| `S` | Start / pause / resume |
| `Space` or `L` | Record a lap |
| `U` | Undo last lap |
| `1`–`9` | +1 to that tally |
| `Shift`+`1`–`9` | −1 from that tally |

"Copy CSV" copies laps, or tallies plus a timestamped event log, ready to paste into a spreadsheet.
