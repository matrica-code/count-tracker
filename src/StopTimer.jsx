import { elapsed, useTicker } from './LapTimer.jsx';
import { fmt } from './utils.js';

export const emptyStopTimer = { running: false, startedAt: 0, accumulated: 0 };

// A plain start/stop timer, shown next to the lap timer: each start adds to the running total until Reset.
export default function StopTimer({ timer, toggle, reset }) {
  useTicker(timer.running);
  return (
    <section className="card stop-timer">
      <header className="card-head">
        <h2>Timer</h2>
      </header>
      <div className="clock">{fmt(elapsed(timer))}</div>
      <div className="controls">
        <button type="button" className={timer.running ? 'stop' : 'primary'} onClick={toggle}>
          {timer.running ? 'Stop' : 'Start'} <kbd>F</kbd>
        </button>
        <button
          type="button"
          className="ghost danger"
          onClick={() => (elapsed(timer) === 0 || confirm('Reset this timer?')) && reset()}
        >
          Reset
        </button>
      </div>
    </section>
  );
}
