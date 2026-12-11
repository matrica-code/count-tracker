import { useState } from 'react';
import { fmt } from './utils.js';
import CopyButton from './CopyButton.jsx';

// Keyboard keys for the first tallies, in order.
export const TALLY_KEYS = ['j', 'k', 'l'];

function Tally({ tally, index, onBump, onChange, onDelete }) {
  const lastPlus = tally.events.findLast((ev) => ev.delta > 0);
  return (
    <li className="tally">
      <span className="key" title="Keyboard shortcut">{TALLY_KEYS[index]?.toUpperCase() ?? ''}</span>
      <input
        className="name"
        type="text"
        maxLength={40}
        value={tally.name}
        onChange={(e) => onChange({ name: e.target.value })}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === 'Escape') && e.target.blur()}
      />
      {/* key={count} re-mounts the number so the bump animation replays */}
      <span className="count bump" key={tally.count}>{tally.count}</span>
      <button type="button" className="minus" onClick={() => onBump(-1)} aria-label="Subtract one">−</button>
      <button type="button" className="plus" onClick={() => onBump(1)} aria-label="Add one">+</button>
      <div className="more">
        <span>{lastPlus ? 'last +1 at ' + fmt(lastPlus.timer) : ''}</span>
        <span>
          <button
            type="button"
            className="ghost"
            onClick={() => confirm(`Reset "${tally.name}" to 0?`) && onChange({ count: 0, events: [] })}
          >
            Reset
          </button>{' '}
          <button
            type="button"
            className="ghost danger"
            onClick={() => confirm(`Delete "${tally.name}"?`) && onDelete()}
          >
            Delete
          </button>
        </span>
      </div>
    </li>
  );
}

export default function Tallies({ tallies, setTallies, bump }) {
  const [newName, setNewName] = useState('');

  function add(e) {
    e.preventDefault();
    const name = newName.trim() || 'Tally ' + (tallies.length + 1);
    setTallies((ts) => [...ts, { id: crypto.randomUUID(), name, count: 0, events: [] }]);
    setNewName('');
    e.target.querySelector('input').blur();
  }

  const update = (id, changes) =>
    setTallies((ts) => ts.map((t) => (t.id === id ? { ...t, ...changes } : t)));
  const remove = (id) => setTallies((ts) => ts.filter((t) => t.id !== id));

  function csvRows() {
    const events = tallies
      .flatMap((t) => t.events.map((ev) => ({ name: t.name, ...ev })))
      .sort((a, b) => a.at - b.at);
    return [
      ['Tally', 'Count'],
      ...tallies.map((t) => [t.name, t.count]),
      [],
      ['Event log'],
      ['Tally', 'Change', 'Timer time', 'Timer ms', 'Clock time'],
      ...events.map((ev) => [
        ev.name, ev.delta > 0 ? '+1' : '-1', fmt(ev.timer), ev.timer, new Date(ev.at).toLocaleTimeString(),
      ]),
    ];
  }

  return (
    <section className="card">
      <header className="card-head">
        <h2>Tallies</h2>
        <CopyButton getRows={csvRows} />
      </header>

      <form className="add-tally" onSubmit={add}>
        <input
          type="text"
          placeholder="New tally name"
          maxLength={40}
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
        />
        <button type="submit" className="primary">Add</button>
      </form>

      {tallies.length ? (
        <ul className="tallies">
          {tallies.map((t, i) => (
            <Tally
              key={t.id}
              tally={t}
              index={i}
              onBump={(delta) => bump(t.id, delta)}
              onChange={(changes) => update(t.id, changes)}
              onDelete={() => remove(t.id)}
            />
          ))}
        </ul>
      ) : (
        <p className="empty">No tallies yet. Add one above.</p>
      )}
    </section>
  );
}
