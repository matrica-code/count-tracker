import { useEffect, useState } from 'react';
import { fmt } from './utils.js';
import CopyButton from './CopyButton.jsx';

// Total time on the stopwatch, in ms.
export const elapsed = (t) => t.accumulated + (t.running ? Date.now() - t.startedAt : 0);

export const emptyTimer = { running: false, startedAt: 0, accumulated: 0, laps: [] };

// Re-renders the calling component every frame while `running` is true.
export function useTicker(running) {
  const [, setFrame] = useState(0);
  useEffect(() => {
    if (!running) return;
    let id = requestAnimationFrame(function loop() {
      setFrame((f) => f + 1);
      id = requestAnimationFrame(loop);
    });
    return () => cancelAnimationFrame(id);
  }, [running]);
}

// Only the clock redraws every frame; the rest of the page doesn't need to.
function Clock({ timer }) {
  useTicker(timer.running);
  const total = elapsed(timer);
  const lastLap = timer.laps.at(-1)?.total ?? 0;
  return (
    <>
      <div className="clock">{fmt(total)}</div>
      <div className="sub-clock">Current lap: <span>{fmt(total - lastLap)}</span></div>
    </>
  );
}

export default function LapTimer({ timer, setTimer, startStop, lap, undoLap }) {
  const { running, laps } = timer;

  function reset() {
    if ((laps.length || elapsed(timer) > 0) && !confirm('Reset the timer and clear all laps?')) return;
    setTimer(emptyTimer);
  }

  function setNote(index, note) {
    setTimer((t) => ({ ...t, laps: t.laps.map((l, i) => (i === index ? { ...l, note } : l)) }));
  }

  const rows = laps.map((l, i) => ({ ...l, n: i + 1, split: l.total - (i ? laps[i - 1].total : 0) }));

  return (
    <section className="card">
      <header className="card-head">
        <h2>Lap timer</h2>
        <CopyButton
          getRows={() => [
            ['Lap', 'Lap time', 'Total time', 'Lap ms', 'Total ms', 'Note'],
            ...rows.map((r) => [r.n, fmt(r.split), fmt(r.total), r.split, r.total, r.note]),
          ]}
        />
      </header>

      <Clock timer={timer} />

      <div className="controls">
        <button type="button" className="primary" onClick={startStop}>
          {running ? 'Pause' : elapsed(timer) > 0 ? 'Resume' : 'Start'} <kbd>S</kbd>
        </button>
        <button type="button" className="lap" onClick={lap} disabled={!running}>
          Lap <kbd>Space</kbd>
        </button>
        <button type="button" className="ghost" onClick={undoLap} disabled={!laps.length}>
          Undo lap <kbd>U</kbd>
        </button>
        <button type="button" className="ghost danger" onClick={reset}>Reset</button>
      </div>

      {laps.length ? (
        <table className="laps">
          <thead>
            <tr><th>#</th><th>Lap</th><th>Total</th><th>Note</th></tr>
          </thead>
          <tbody>
            {rows.toReversed().map((r) => (
              <tr key={r.n}>
                <td>{r.n}</td>
                <td>{fmt(r.split)}</td>
                <td>{fmt(r.total)}</td>
                <td>
                  <input
                    type="text"
                    placeholder="add note"
                    value={r.note}
                    onChange={(e) => setNote(r.n - 1, e.target.value)}
                    onKeyDown={(e) => (e.key === 'Enter' || e.key === 'Escape') && e.target.blur()}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="empty">No laps yet.</p>
      )}
    </section>
  );
}
