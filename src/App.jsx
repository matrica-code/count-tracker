import { useEffect } from 'react';
import LapTimer, { elapsed, emptyTimer } from './LapTimer.jsx';
import StopTimer, { emptyStopTimer } from './StopTimer.jsx';
import Tallies, { TALLY_KEYS } from './Tallies.jsx';
import { useStoredState } from './utils.js';

const firstTally = [{ id: 'tally-1', name: 'Tally 1', count: 0, events: [] }];

export default function App() {
  const [timer, setTimer] = useStoredState('timer', emptyTimer);
  const [tallies, setTallies] = useStoredState('tallies', firstTally);
  const [stopTimer, setStopTimer] = useStoredState('stopTimer', emptyStopTimer);

  // ----- Start/stop timer -----
  const toggleStopTimer = () =>
    setStopTimer((t) =>
      t.running
        ? { running: false, startedAt: 0, accumulated: elapsed(t) }
        : { ...t, running: true, startedAt: Date.now() },
    );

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
      if (k === ' ') { e.preventDefault(); lap(); return; }
      if (k === 'f') { e.preventDefault(); toggleStopTimer(); return; }
      if (k === 's') { e.preventDefault(); startStop(); return; }
      if (k === 'u') { e.preventDefault(); undoLap(); return; }
      // J, K, L = first three tallies (Shift subtracts)
      const i = TALLY_KEYS.indexOf(k);
      const tally = i >= 0 && tallies[i];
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
      <div className="timers">
        <StopTimer timer={stopTimer} toggle={toggleStopTimer} reset={() => setStopTimer(emptyStopTimer)} />
        <LapTimer timer={timer} setTimer={setTimer} startStop={startStop} lap={lap} undoLap={undoLap} />
      </div>
      <Tallies tallies={tallies} setTallies={setTallies} bump={bump} />
      <p className="help">
        Shortcuts (when this page has focus): <kbd>F</kbd> start/stop timer · <kbd>S</kbd> start/pause lap
        timer · <kbd>Space</kbd> lap · <kbd>U</kbd> undo lap · <kbd>J</kbd> <kbd>K</kbd> <kbd>L</kbd> add to first
        three tallies · <kbd>Shift</kbd>+<kbd>J</kbd>/<kbd>K</kbd>/<kbd>L</kbd> subtract. Everything is saved in this
        browser.
      </p>
    </main>
  );
}
