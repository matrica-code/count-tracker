# Lap Timer & Tallies

A React (Vite) app: a stopwatch with laps, plus any number of tally counters.
Data is saved in the browser's localStorage.

## Run locally
```
npm install
npm run dev
```

## Code layout
- `src/App.jsx` – holds the timer and tally data, the actions, and keyboard shortcuts
- `src/LapTimer.jsx` – stopwatch display, buttons and laps table
- `src/Tallies.jsx` – tally list
- `src/utils.js` – time formatting, saved-in-browser state hook, CSV copy

## Deploy to Netlify
In Netlify, link this GitHub repo (Import from Git). `netlify.toml` already sets the
build command (`npm run build`) and publish folder (`dist`), so every push redeploys.

## Keyboard shortcuts (page must have focus)
| Key | Action |
| --- | --- |
| `S` | Start / pause / resume |
| `Space` or `L` | Record a lap |
| `U` | Undo last lap |
| `1`–`9` | +1 to that tally |
| `Shift`+`1`–`9` | −1 from that tally |

"Copy CSV" copies laps, or tallies plus a timestamped event log, ready to paste into a spreadsheet.
