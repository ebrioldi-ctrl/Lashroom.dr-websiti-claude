(() => {
  'use strict';

  const form = document.querySelector('#booking-form');
  if (!form) return;

  const config = window.LASHROOM_BOOKING || {};
  const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;
  const hours = config.workingHours || {};
  const validHours = typeof hours.opensAt === 'string' && typeof hours.closesAt === 'string'
    && timePattern.test(hours.opensAt) && timePattern.test(hours.closesAt) && hours.opensAt < hours.closesAt;
  const duration = config.appointmentDurationMinutes || {};
  const validDuration = Number.isInteger(duration.min) && Number.isInteger(duration.max)
    && duration.min > 0 && duration.max >= duration.min;
  const step = config.startTimeStepMinutes;
  const weekdayKeys = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const workingDays = Array.isArray(config.workingDays) ? config.workingDays : [];
  const startTimes = [];
  if (validHours && validDuration && Number.isInteger(step) && step > 0) {
    const minutes = value => Number(value.slice(0, 2)) * 60 + Number(value.slice(3));
    const lastStart = minutes(hours.closesAt) - duration.max;
    for (let minute = minutes(hours.opensAt); minute <= lastStart; minute += step) {
      startTimes.push(`${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`);
    }
  }
  const weeklySlots = weekdayKeys.map(key => workingDays.includes(key) ? startTimes : []);
  const closedDates = new Set(config.closedDates || []);
  const hasSchedule = weeklySlots.some(slots => slots.length);
  const clock = new Intl.DateTimeFormat('en-GB', {
    timeZone: config.timeZone || 'Europe/Tirane',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  });
  const monthFormat = new Intl.DateTimeFormat('sq-AL', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const dateFormat = new Intl.DateTimeFormat('sq-AL', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const days = document.querySelector('#booking-days');
  const monthLabel = document.querySelector('#booking-month');
  const previous = document.querySelector('#booking-previous');
  const next = document.querySelector('#booking-next');
  const selectedLabel = document.querySelector('#booking-selected-date');
  const time = document.querySelector('#booking-time');
  const service = document.querySelector('#booking-service');
  const name = document.querySelector('#booking-name');
  const phone = document.querySelector('#booking-phone');
  const submit = document.querySelector('#booking-submit');
  const status = document.querySelector('#booking-status');
  const error = document.querySelector('#booking-error');
  let selectedDate = '';

  function studioNow() {
    const parts = Object.fromEntries(clock.formatToParts(new Date()).map(part => [part.type, part.value]));
    return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` };
  }

  function dateValue(date) {
    return date.toISOString().slice(0, 10);
  }

  function slotsFor(date, now = studioNow()) {
    if (!date || date < now.date || closedDates.has(date)) return [];
    const weekday = new Date(`${date}T12:00:00Z`).getUTCDay();
    return (weeklySlots[weekday] || []).filter(slot => date !== now.date || slot > now.time);
  }

  let visibleMonth = new Date(`${studioNow().date.slice(0, 7)}-01T12:00:00Z`);

  function renderCalendar() {
    const now = studioNow();
    const currentMonth = `${now.date.slice(0, 7)}-01`;
    if (dateValue(visibleMonth) < currentMonth) visibleMonth = new Date(`${currentMonth}T12:00:00Z`);
    monthLabel.textContent = monthFormat.format(visibleMonth);
    previous.disabled = !hasSchedule || dateValue(visibleMonth) <= currentMonth;
    next.disabled = !hasSchedule;
    const offset = (visibleMonth.getUTCDay() + 6) % 7;
    const count = new Date(Date.UTC(visibleMonth.getUTCFullYear(), visibleMonth.getUTCMonth() + 1, 0)).getUTCDate();
    days.replaceChildren();
    for (let index = 0; index < offset + count; index++) {
      const day = index - offset + 1;
      const date = dateValue(new Date(Date.UTC(visibleMonth.getUTCFullYear(), visibleMonth.getUTCMonth(), day, 12)));
      // Leave past dates blank, preserving weekday alignment without displaying them.
      if (day < 1 || date < now.date) {
        const blank = document.createElement('span');
        blank.setAttribute('aria-hidden', 'true');
        days.append(blank);
        continue;
      }
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'calendar-day';
      button.textContent = day;
      button.dataset.date = date;
      button.disabled = !slotsFor(date, now).length;
      button.setAttribute('aria-label', dateFormat.format(new Date(`${date}T12:00:00Z`)));
      button.setAttribute('aria-pressed', String(date === selectedDate));
      if (date === now.date) button.setAttribute('aria-current', 'date');
      days.append(button);
    }
  }

  function renderTimes() {
    const oldTime = time.value;
    const slots = slotsFor(selectedDate);
    const placeholderText = !selectedDate ? 'Zgjidh datën fillimisht' : slots.length ? 'Zgjidh orën' : 'Nuk ka më orare për këtë datë';
    const labels = [placeholderText, ...slots];
    // Leave an open native mobile picker alone unless its options changed.
    if (time.options.length !== labels.length || labels.some((label, index) => time.options[index]?.text !== label)) {
      const placeholder = new Option(placeholderText, '');
      placeholder.disabled = true;
      time.replaceChildren(placeholder, ...slots.map(slot => new Option(slot, slot)));
    }
    const nextTime = slots.includes(oldTime) ? oldTime : '';
    if (time.value !== nextTime) time.value = nextTime;
    time.disabled = !slots.length;
    submit.disabled = !slots.length;
    selectedLabel.textContent = selectedDate
      ? dateFormat.format(new Date(`${selectedDate}T12:00:00Z`))
      : 'Zgjidh një datë në kalendar';
  }

  function clearError() {
    error.textContent = '';
  }

  days.addEventListener('click', event => {
    const button = event.target.closest('button[data-date]');
    if (!button || button.disabled) return;
    if (!slotsFor(button.dataset.date).length) {
      refresh();
      return;
    }
    selectedDate = button.dataset.date;
    time.value = '';
    clearError();
    // Keep the clicked button mounted so keyboard focus is preserved.
    days.querySelectorAll('button').forEach(day => day.setAttribute('aria-pressed', String(day === button)));
    renderTimes();
  });

  function moveMonth(step) {
    visibleMonth.setUTCMonth(visibleMonth.getUTCMonth() + step);
    renderCalendar();
  }
  previous.addEventListener('click', () => moveMonth(-1));
  next.addEventListener('click', () => moveMonth(1));

  name.addEventListener('input', () => name.setCustomValidity(''));
  phone.addEventListener('input', () => phone.setCustomValidity(''));
  form.addEventListener('input', clearError);

  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!slotsFor(selectedDate).includes(time.value)) {
      refresh();
      error.textContent = 'Zgjidh një datë dhe një orë të vlefshme. Orari i zgjedhur mund të ketë kaluar.';
      return;
    }
    name.setCustomValidity(name.value.trim() ? '' : 'Shkruaj emrin tënd.');
    const digits = phone.value.replace(/\D/g, '');
    const validPhone = /^\+?[\d\s().-]+$/.test(phone.value.trim()) && digits.length >= 7 && digits.length <= 15;
    phone.setCustomValidity(validPhone ? '' : 'Shkruaj një numër telefoni të vlefshëm (7–15 shifra).');
    if (!form.reportValidity()) return;

    const message = [
      'Përshëndetje Lash Room! Do të doja të kërkoja një takim.',
      `Emri: ${name.value.trim()}`,
      `Telefoni: ${phone.value.trim()}`,
      `Data: ${dateFormat.format(new Date(`${selectedDate}T12:00:00Z`))}`,
      `Ora: ${time.value}`,
      `Modeli i qerpikëve: ${service.value}`,
      'Ju lutem, më konfirmoni nëse ky takim është i disponueshëm. Faleminderit!'
    ].join('\n');
    const url = `https://wa.me/355699452589?text=${encodeURIComponent(message)}`;
    // Same-tab navigation works on mobile and avoids popup blockers.
    window.location.assign(url);
  });

  function refresh() {
    const focusedDate = document.activeElement?.dataset.date;
    if (selectedDate && !slotsFor(selectedDate).length) {
      selectedDate = '';
      time.value = '';
    }
    renderCalendar();
    renderTimes();
    if (focusedDate) days.querySelector(`button[data-date="${focusedDate}"]:not(:disabled)`)?.focus({ preventScroll: true });
  }

  if (hasSchedule) {
    status.textContent = 'Zgjidh një datë dhe një orë nga orari i studios. Orët janë sipas Shqipërisë; disponueshmëria verifikohet nga studioja.';
  }
  if (validHours) status.prepend(document.createTextNode(`Orari i studios: ${hours.opensAt}–${hours.closesAt}. `));
  if (validDuration) {
    status.append(document.createTextNode(` Takimet zgjasin ${duration.min / 60}–${duration.max / 60} orë sipas modelit. Orët e fillimit lënë hapësirë për kohëzgjatjen maksimale; studioja konfirmon kohëzgjatjen e saktë.`));
  }
  refresh();
  // Recheck when returning to the tab and while a form is left open.
  window.addEventListener('focus', refresh);
  window.addEventListener('pageshow', refresh);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  window.setInterval(refresh, 30000);
})();
