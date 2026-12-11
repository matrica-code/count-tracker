import { useEffect } from 'react';
import LapTimer, { elapsed, emptyTimer } from './LapTimer.jsx';
import Tallies from './Tallies.jsx';
import { useStoredState } from './utils.js';

const firstTally = [{ id: 'tally-1', name: 'Tally 1', count: 0, events: [] }];

export default function App() {
  const [timer, setTimer] = useStoredState('timer', emptyTimer);
  const [tallies, setTallies] = useStoredState('tallies', firstTally);

  // ----- Timer actions -----
  const startStop = () =>
    setTimer((t) =>
      t.running
        ? { ...t, running: false, accumulated: elapsed(t) }
        : { ...t, running: true, startedAt: Date.now() },
    );
  const lap = () =>
    setTimer((t) => (t.running ? { ...t, laps: [...t.laps, { total: elapsed(t), note: '' }] } : t));
  const undoLap = () => setTimer((t) => ({ ...t, laps: t.laps.slice(0, -1) }));

  // ----- Tally action: +1 / -1, remembering when it happened on the stopwatch -----
  const bump = (id, delta) => {
    const event = { delta, timer: Math.floor(elapsed(timer)), at: Date.now() };
    setTallies((ts) =>
      ts.map((t) =>
        t.id === id && t.count + delta >= 0
          ? { ...t, count: t.count + delta, events: [...t.events, event] }
          : t,
      ),
    );
  };

  // ----- Keyboard shortcuts -----
  useEffect(() => {
    function onKey(e) {
      if (e.target.closest('input, textarea') || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      const k = e.key.toLowerCase();
      if (k === ' ' || k === 'l') { e.preventDefault(); lap(); return; }
      if (k === 's') { e.preventDefault(); startStop(); return; }
      if (k === 'u') { e.preventDefault(); undoLap(); return; }
      // e.code so Shift+1 still means tally 1 (e.key would be "!")
      const m = /^(?:Digit|Numpad)([1-9])$/.exec(e.code);
      const tally = m && tallies[m[1] - 1];
      if (tally) { e.preventDefault(); bump(tally.id, e.shiftKey ? -1 : 1); }
    }
    // After a mouse click, drop focus from the button so Space doesn't click it again.
    function onClick(e) {
      const b = e.target.closest('button');
      if (b && e.detail > 0) b.blur();
    }
    document.addEventListener('keydown', onKey);
    document.addEventListener('click', onClick);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('click', onClick);
    };
  });

  return (
    <main>
      <LapTimer timer={timer} setTimer={setTimer} startStop={startStop} lap={lap} undoLap={undoLap} />
      <Tallies tallies={tallies} setTallies={setTallies} bump={bump} />
      <p className="help">
        Shortcuts (when this page has focus): <kbd>S</kbd> start/pause · <kbd>Space</kbd> or <kbd>L</kbd> lap ·{' '}
        <kbd>U</kbd> undo lap · <kbd>1</kbd>–<kbd>9</kbd> add to tally · <kbd>Shift</kbd>+<kbd>1</kbd>–<kbd>9</kbd>{' '}
        subtract. Everything is saved in this browser.
      </p>
    </main>
  );
}
