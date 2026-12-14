/* ISHARA – schedule table + bookable slots for request.html pages.
   Load AFTER request-provider.js / request-interpreter.js. */
(function () {
  const params = new URLSearchParams(location.search);
  const isProvider = !!document.getElementById('provider_name');
  const userId = params.get(isProvider ? 'provider' : 'interpreter');
  const form = document.getElementById('request_form');
  const dateInput = document.getElementById('date');
  const timeInput = document.getElementById('start_time');
  const durationInput = document.getElementById('expected_duration'); // interpreter only
  if (!form || !userId) return;

  const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  const NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const pick = (o, keys) => keys.map(k => o && o[k]).find(v => v !== undefined && v !== null);
  const pad = n => String(n).padStart(2, '0');
  const clock = m => pad(Math.floor(m / 60)) + ':' + pad(m % 60);
  const mins = t => /^\d{1,2}:\d{2}/.test(t || '') ? t.split(':')[0] * 60 + parseInt(t.split(':')[1], 10) : NaN;
  const dayIndex = d => typeof d === 'number' ? d % 7 : DAYS.indexOf(String(d).slice(0, 3).toLowerCase());

  /* ---- 1. Read the schedule (adjust here if your field names differ) ---- */
  const source = ISHARA.seed?.availability || ISHARA.seed?.availabilities || [];
  const rows = (Array.isArray(source) ? source : Object.values(source)).filter(r =>
    ['user_id', 'owner_id', 'provider_id', 'serv_id', 'inter_id', 'interpreter_id'].some(k => r?.[k] === userId));
  const record = rows[0] || {};

  function readWeek() {
    const week = DAYS.map(() => []);
    const add = (day, v) => {
      const i = dayIndex(day);
      if (i < 0 || !v) return;
      if (Array.isArray(v)) return v.forEach(x => add(day, x));
      if ([v.enabled, v.active, v.is_available, v.available].includes(false)) return;
      if (v.slots || v.ranges) return add(day, v.slots || v.ranges);
      const s = mins(pick(v, ['start', 'start_time', 'from', 'open']));
      const e = mins(pick(v, ['end', 'end_time', 'to', 'close']));
      if (e > s) week[i].push([s, e]);
    };
    const keys = ['weekly_schedule', 'weekly_hours', 'working_hours', 'schedule', 'weekly', 'days'];
    const s = pick(record, keys);
    if (record.working_days) {
      record.working_days.forEach(d => add(d, pick(record, ['working_hours', 'hours']) || record));
    } else if (Array.isArray(s)) {
      s.forEach(x => add(pick(x, ['day', 'weekday', 'day_of_week']), x));
    } else if (s) {
      Object.entries(s).forEach(([d, v]) => add(d, v));
    } else {
      rows.forEach(x => add(pick(x, ['day', 'weekday', 'day_of_week']), x));
    }
    return week;
  }

  const week = readWeek();
  const known = week.some(d => d.length);
  const slotLength = Number(pick(record, ['slot_duration_minutes', 'slot_length_minutes', 'slot_minutes', 'slot_duration', 'slot_length'])) || 60;
  const capacity = Number(pick(record, ['capacity_per_slot', 'slot_capacity', 'capacity', 'per_slot'])) || 1;
  const zone = pick(record, ['timezone', 'time_zone']) || Intl.DateTimeFormat().resolvedOptions().timeZone;
  const blocked = pick(record, ['unavailable_dates', 'blocked_dates', 'exceptions']) || [];

  /* ---- 2. Time helpers (slots are in the provider's time zone) ---- */
  function epoch(date, minutes) {
    const guess = Date.parse(date + 'T' + clock(minutes) + ':00Z');
    const p = {};
    new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
      .formatToParts(guess).forEach(x => { p[x.type] = x.value; });
    return guess - (Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - guess);
  }

  function neededMinutes() {
    const t = (durationInput?.value || '').trim().toLowerCase();
    if (t === 'half day') return 240;
    if (t === 'one day') return 480;
    return parseInt(t, 10) * (t.includes('hour') ? 60 : 1) || slotLength;
  }

  function bookings() {
    const key = isProvider ? 'ishara_new_service_requests' : 'ishara_new_interpreter_requests';
    let saved = [];
    try { saved = JSON.parse(localStorage.getItem(key) || '[]'); } catch (e) { /* storage unavailable */ }
    const seeded = (isProvider ? ISHARA.seed?.serviceRequests : ISHARA.seed?.interpreterRequests) || [];
    const all = new Map(seeded.concat(saved).map(r => [r.request_id, r]));
    return [...all.values()]
      .filter(r => (isProvider ? r.serv_id : r.inter_id) === userId && ['pending', 'accepted'].includes(r.status))
      .map(r => {
        const start = Date.parse(r.requested_datetime || r.appointment_datetime);
        return [start, start + (r.expected_duration || slotLength) * 60000];
      });
  }

  function slotsFor(date) {
    if (!date || blocked.some(b => (b.date || b) === date)) return [];
    const taken = bookings();
    const need = neededMinutes();
    const out = [];
    week[new Date(date + 'T12:00').getDay()].forEach(([from, to]) => {
      for (let m = from; m + need <= to; m += slotLength) {
        const start = epoch(date, m);
        const used = taken.filter(([a, b]) => start < b && start + need * 60000 > a).length;
        if (start > Date.now()) out.push({ time: clock(m), start, left: Math.max(0, capacity - used) });
      }
    });
    return out;
  }

  /* ---- 3. Interface ---- */
  const style = document.createElement('style');
  style.textContent = `
  .avail{margin-top:22px;padding-top:20px;border-top:1px dashed var(--border)}
  .avail h3{font-size:16px;margin-bottom:10px}
  .avail table{width:100%;border-collapse:separate;border-spacing:0;font-size:14px;border:1.5px solid var(--border);border-radius:var(--radius-sm);overflow:hidden;background:var(--surface-soft)}
  .avail th,.avail td{padding:9px 16px;text-align:left;border-bottom:1px solid var(--border-soft)}
  .avail tr:last-child>*{border-bottom:0}
  .avail td{text-align:right;font-weight:700;font-variant-numeric:tabular-nums}
  .avail tr.closed>*{color:#9a928b;background:var(--border-soft);font-weight:400}
  .avail tr.selected>*{background:var(--primary-soft);color:var(--primary-dark)}
  .chips{display:flex;flex-wrap:wrap;gap:10px;margin:0 0 6px}
  .slot{font:inherit;font-size:14px;font-weight:700;color:var(--text);padding:9px 18px;background:var(--surface);border:1.5px solid var(--border);border-radius:var(--radius-pill);cursor:pointer}
  .slot:hover:enabled{border-color:var(--primary)}
  .slot[aria-pressed="true"]{background:var(--primary);border-color:var(--primary);color:#fff}
  .slot:disabled{opacity:.45;cursor:not-allowed;text-decoration:line-through}
  .avail .hint{margin:8px 0}
  .avail .avail-error{color:var(--declined-text);font-weight:700}`;
  document.head.appendChild(style);

  const box = document.createElement('div');
  box.className = 'avail';
  box.innerHTML = '<h3>Weekly schedule</h3><table aria-label="Weekly schedule"><tbody></tbody></table>' +
    '<p class="hint" id="avail_zone"></p><h3>Next available dates</h3><div class="chips" id="avail_dates"></div>' +
    '<p class="hint" id="avail_status" role="status"></p><div class="chips" id="avail_slots" role="group" aria-label="Start time"></div>';
  document.querySelector('.when-grid').after(box);
  const $ = id => box.querySelector('#' + id);

  if (!known) {
    box.innerHTML = '<p class="hint">No published schedule was found. Choose any time and wait for confirmation.</p>';
    console.warn('ISHARA availability: no readable schedule for', userId, rows);
    return;
  }
  timeInput.closest('.field').hidden = true;

  function chip(label, pressed, disabled, onClick) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'slot';
    b.textContent = label;
    b.setAttribute('aria-pressed', pressed);
    b.disabled = disabled;
    b.addEventListener('click', onClick);
    return b;
  }

  function nextDates() {
    const found = [];
    const d = new Date();
    for (let i = 0; i < 60 && found.length < 5; i++, d.setDate(d.getDate() + 1)) {
      const iso = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
      if (slotsFor(iso).some(s => s.left)) found.push([iso, d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })]);
    }
    return found;
  }

  function render() {
    const date = dateInput.value;
    const chosenDay = date ? new Date(date + 'T12:00').getDay() : -1;
    box.querySelector('tbody').innerHTML = [1, 2, 3, 4, 5, 6, 0].map(i =>
      `<tr class="${week[i].length ? '' : 'closed'} ${i === chosenDay ? 'selected' : ''}"><th scope="row">${NAMES[i]}</th><td>${week[i].map(r => clock(r[0]) + ' – ' + clock(r[1])).join(', ') || 'Closed'}</td></tr>`).join('');
    $('avail_zone').textContent = 'Times are in ' + zone + '.';
    $('avail_dates').replaceChildren(...nextDates().map(([iso, label]) =>
      chip(label, iso === date, false, () => { dateInput.value = iso; dateInput.dispatchEvent(new Event('input')); })));

    const slots = slotsFor(date);
    const chosen = slots.find(s => s.time === timeInput.value && s.left);
    if (!chosen) timeInput.value = '';
    ISHARA.slotStart = chosen ? chosen.start : null;
    $('avail_status').className = 'hint';
    $('avail_status').textContent = !date ? 'Choose a date to see start times.'
      : slots.some(s => s.left) ? 'Choose a start time.'
      : 'No times are available on this date. Pick one of the dates above.';
    $('avail_slots').replaceChildren(...slots.map(s =>
      chip(s.time, s === chosen, !s.left, () => { timeInput.value = s.time; render(); })));
  }

  dateInput.addEventListener('input', render);
  durationInput?.addEventListener('input', render);
  form.addEventListener('reset', () => setTimeout(render));

  // Runs before the page's own submit handler
  document.addEventListener('submit', event => {
    if (event.target !== form) return;
    render(); // re-check: a slot may have been taken meanwhile
    if (ISHARA.slotStart) return;
    event.preventDefault();
    event.stopPropagation();
    $('avail_status').textContent = 'Please choose an available date and start time.';
    $('avail_status').className = 'hint avail-error';
    box.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, true);

  render();
})();