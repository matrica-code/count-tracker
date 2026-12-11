(() => {
  'use strict';

  const STORE_KEY = 'lap-timer-tallies-v1';

  // ---------- State ----------
  const defaults = () => ({
    timer: { running: false, startedAt: 0, accumulated: 0, laps: [] },
    tallies: [],
  });

  let state;
  try {
    state = Object.assign(defaults(), JSON.parse(localStorage.getItem(STORE_KEY)) || {});
  } catch {
    state = defaults();
  }

  const save = () => localStorage.setItem(STORE_KEY, JSON.stringify(state));
  const $ = (id) => document.getElementById(id);

  // ---------- Formatting ----------
  function fmt(ms) {
    ms = Math.max(0, Math.floor(ms));
    const cs = Math.floor((ms % 1000) / 10);
    const s = Math.floor(ms / 1000) % 60;
    const m = Math.floor(ms / 60000) % 60;
    const h = Math.floor(ms / 3600000);
    const pad = (n) => String(n).padStart(2, '0');
    return (h ? h + ':' + pad(m) : pad(m)) + ':' + pad(s) + '.' + pad(cs);
  }

  const csvCell = (v) => {
    const s = String(v ?? '');
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  const toCsv = (rows) => rows.map((r) => r.map(csvCell).join(',')).join('\n');

  async function copyText(text, btn) {
    try {
      await navigator.clipboard.writeText(text);
      flash(btn, 'Copied!');
    } catch {
      // Fallback: show text so it can be copied manually
      window.prompt('Copy this:', text);
    }
  }
  function flash(btn, msg) {
    const old = btn.textContent;
    btn.textContent = msg;
    setTimeout(() => (btn.textContent = old), 1200);
  }

  // ---------- Timer ----------
  const t = state.timer;
  const elapsed = () => t.accumulated + (t.running ? Date.now() - t.startedAt : 0);
  const lastLapTotal = () => (t.laps.length ? t.laps[t.laps.length - 1].total : 0);

  const clockEl = $('clock');
  const lapClockEl = $('lap-clock');
  const startBtn = $('start');
  const lapBtn = $('lap');
  const undoBtn = $('undo-lap');
  const lapsBody = $('laps-body');

  function startStop() {
    if (t.running) {
      t.accumulated = elapsed();
      t.running = false;
    } else {
      t.startedAt = Date.now();
      t.running = true;
    }
    save();
    renderTimerControls();
  }

  function lap() {
    if (!t.running) return;
    t.laps.push({ total: elapsed(), note: '' });
    save();
    renderLaps();
    lapBtn.classList.remove('bump'); void lapBtn.offsetWidth; lapBtn.classList.add('bump');
  }

  function undoLap() {
    if (!t.laps.length) return;
    t.laps.pop();
    save();
    renderLaps();
  }

  function resetTimer() {
    if ((t.laps.length || elapsed() > 0) && !confirm('Reset the timer and clear all laps?')) return;
    Object.assign(t, defaults().timer);
    save();
    renderTimerControls();
    renderLaps();
    tick();
  }

  function renderTimerControls() {
    startBtn.innerHTML = (t.running ? 'Pause' : elapsed() > 0 ? 'Resume' : 'Start') + ' <kbd>S</kbd>';
    lapBtn.disabled = !t.running;
    undoBtn.disabled = !t.laps.length;
  }

  function renderLaps() {
    lapsBody.textContent = '';
    for (let i = t.laps.length - 1; i >= 0; i--) {
      const l = t.laps[i];
      const prev = i ? t.laps[i - 1].total : 0;
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${i + 1}</td><td>${fmt(l.total - prev)}</td><td>${fmt(l.total)}</td><td></td>`;
      const note = document.createElement('input');
      note.type = 'text';
      note.placeholder = 'add note';
      note.value = l.note || '';
      note.addEventListener('input', () => { l.note = note.value; save(); });
      note.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === 'Escape') note.blur(); });
      tr.lastChild.appendChild(note);
      lapsBody.appendChild(tr);
    }
    $('laps-table').hidden = !t.laps.length;
    $('laps-empty').hidden = !!t.laps.length;
    undoBtn.disabled = !t.laps.length;
  }

  function tick() {
    const e = elapsed();
    clockEl.textContent = fmt(e);
    lapClockEl.textContent = fmt(e - lastLapTotal());
  }
  (function loop() { tick(); requestAnimationFrame(loop); })();

  startBtn.addEventListener('click', startStop);
  lapBtn.addEventListener('click', lap);
  undoBtn.addEventListener('click', undoLap);
  $('reset').addEventListener('click', resetTimer);
  $('copy-laps').addEventListener('click', (e) => {
    const rows = [['Lap', 'Lap time', 'Total time', 'Lap ms', 'Total ms', 'Note']];
    t.laps.forEach((l, i) => {
      const prev = i ? t.laps[i - 1].total : 0;
      rows.push([i + 1, fmt(l.total - prev), fmt(l.total), l.total - prev, l.total, l.note]);
    });
    copyText(toCsv(rows), e.currentTarget);
  });

  // ---------- Tallies ----------
  const talliesEl = $('tallies');
  const uid = () => Math.random().toString(36).slice(2, 10);

  function addTally(name) {
    state.tallies.push({ id: uid(), name: name || 'Tally ' + (state.tallies.length + 1), count: 0, events: [] });
    save();
    renderTallies();
  }

  function bumpTally(tally, delta) {
    if (delta < 0 && tally.count <= 0) return;
    tally.count += delta;
    // Record when it happened, both on the stopwatch and on the wall clock
    tally.events.push({ delta, timer: Math.floor(elapsed()), at: Date.now() });
    save();
    const li = talliesEl.querySelector(`[data-id="${tally.id}"]`);
    if (li) updateTallyRow(li, tally, true);
  }

  function updateTallyRow(li, tally, animate) {
    const countEl = li.querySelector('.count');
    countEl.textContent = tally.count;
    const last = [...tally.events].reverse().find((ev) => ev.delta > 0);
    li.querySelector('.last').textContent = last ? 'last +1 at ' + fmt(last.timer) : '';
    if (animate) { countEl.classList.remove('bump'); void countEl.offsetWidth; countEl.classList.add('bump'); }
  }

  function renderTallies() {
    talliesEl.textContent = '';
    state.tallies.forEach((tally, i) => {
      const li = document.createElement('li');
      li.className = 'tally';
      li.dataset.id = tally.id;
      li.innerHTML = `
        <span class="key" title="Keyboard shortcut">${i < 9 ? i + 1 : ''}</span>
        <input class="name" type="text" maxlength="40" aria-label="Tally name">
        <span class="count" aria-live="polite"></span>
        <button type="button" class="minus" aria-label="Subtract one">−</button>
        <button type="button" class="plus" aria-label="Add one">+</button>
        <div class="more">
          <span class="last"></span>
          <span>
            <button type="button" class="ghost zero">Reset</button>
            <button type="button" class="ghost danger del">Delete</button>
          </span>
        </div>`;
      const name = li.querySelector('.name');
      name.value = tally.name;
      name.addEventListener('input', () => { tally.name = name.value; save(); });
      name.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === 'Escape') name.blur(); });
      li.querySelector('.plus').addEventListener('click', () => bumpTally(tally, 1));
      li.querySelector('.minus').addEventListener('click', () => bumpTally(tally, -1));
      li.querySelector('.zero').addEventListener('click', () => {
        if (!confirm(`Reset "${tally.name}" to 0?`)) return;
        tally.count = 0; tally.events = []; save(); updateTallyRow(li, tally);
      });
      li.querySelector('.del').addEventListener('click', () => {
        if (!confirm(`Delete "${tally.name}"?`)) return;
        state.tallies = state.tallies.filter((x) => x !== tally);
        save(); renderTallies();
      });
      updateTallyRow(li, tally);
      talliesEl.appendChild(li);
    });
    $('tallies-empty').hidden = !!state.tallies.length;
  }

  $('add-tally').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = $('tally-name');
    addTally(input.value.trim());
    input.value = '';
    input.blur();
  });

  $('copy-tallies').addEventListener('click', (e) => {
    const rows = [['Tally', 'Count']];
    state.tallies.forEach((x) => rows.push([x.name, x.count]));
    rows.push([], ['Event log'], ['Tally', 'Change', 'Timer time', 'Timer ms', 'Clock time']);
    state.tallies
      .flatMap((x) => x.events.map((ev) => ({ name: x.name, ...ev })))
      .sort((a, b) => a.at - b.at)
      .forEach((ev) => rows.push([
        ev.name, ev.delta > 0 ? '+1' : '-1', fmt(ev.timer), ev.timer, new Date(ev.at).toLocaleTimeString(),
      ]));
    copyText(toCsv(rows), e.currentTarget);
  });

  // ---------- Keyboard ----------
  document.addEventListener('keydown', (e) => {
    if (e.target.closest('input, textarea') || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
    const k = e.key.toLowerCase();

    if (k === ' ' || k === 'l') { e.preventDefault(); lap(); return; }
    if (k === 's') { e.preventDefault(); startStop(); return; }
    if (k === 'u') { e.preventDefault(); undoLap(); return; }

    // Digit keys: use e.code so Shift+1 still maps to tally 1 (e.key would be "!")
    const m = /^(?:Digit|Numpad)([1-9])$/.exec(e.code);
    if (m) {
      const tally = state.tallies[+m[1] - 1];
      if (tally) { e.preventDefault(); bumpTally(tally, e.shiftKey ? -1 : 1); }
    }
  });

  // After a mouse click, drop focus from buttons so Space/Enter don't re-click them.
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b && e.detail > 0) b.blur();
  });

  // ---------- Init ----------
  if (!state.tallies.length) addTally('Tally 1');
  renderTimerControls();
  renderLaps();
  renderTallies();
})();
