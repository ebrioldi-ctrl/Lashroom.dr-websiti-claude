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
  const density = document.querySelector('#booking-density');
  const densityField = document.querySelector('#booking-density-field');
  const priceValue = document.querySelector('#booking-price-value');
  const priceSummary = document.querySelector('#booking-price-summary');
  const catalog = config.serviceCatalog || {};
  const services = Array.isArray(catalog.services) ? catalog.services : [];
  const densities = new Map((Array.isArray(catalog.densities) ? catalog.densities : []).map(item => [item.id, item]));
  const numberFormat = new Intl.NumberFormat('sq-AL');
  const name = document.querySelector('#booking-name');
  const phone = document.querySelector('#booking-phone');
  const submit = document.querySelector('#booking-submit');
  const error = document.querySelector('#booking-error');
  let selectedDate = '';

  function priceLabel(price) {
    return Number.isFinite(price) && price >= 0 ? `${numberFormat.format(price)} L` : 'Çmimi nuk është përcaktuar ende';
  }

  function serviceSelection() {
    const chosen = services.find(item => item.id === service.value);
    if (!chosen) return null;
    if (Array.isArray(chosen.densities)) {
      const chosenDensity = densities.get(density.value);
      if (!chosenDensity || !chosen.densities.includes(chosenDensity.id)) return null;
      return { label: `${chosenDensity.label} ${chosen.label}`, price: chosenDensity.price };
    }
    return { label: chosen.label, price: chosen.price };
  }

  function renderPrice() {
    const selection = serviceSelection();
    priceValue.textContent = selection
      ? priceLabel(selection.price)
      : service.value ? 'Zgjidh dendësinë për të parë çmimin' : 'Zgjidh shërbimin për të parë çmimin';
    priceSummary.textContent = selection?.label || '';
    priceSummary.hidden = !selection;
  }

  function renderDensities() {
    const chosen = services.find(item => item.id === service.value);
    const allowed = Array.isArray(chosen?.densities) ? chosen.densities : [];
    const placeholder = new Option('Zgjidh dendësinë', '');
    placeholder.disabled = true;
    density.replaceChildren(placeholder, ...allowed.filter(id => densities.has(id)).map(id => {
      const item = densities.get(id);
      return new Option(`${item.label} — ${priceLabel(item.price)}`, item.id);
    }));
    density.value = '';
    densityField.hidden = !allowed.length;
    density.disabled = !allowed.length;
    density.required = Boolean(allowed.length);
    renderPrice();
  }

  function renderServices() {
    const placeholder = new Option('Zgjidh modelin ose shërbimin', '');
    placeholder.disabled = true;
    service.replaceChildren(placeholder);
    for (const [label, hasDensity] of [['Modele qerpikësh', true], ['Shërbime të tjera', false]]) {
      const group = document.createElement('optgroup');
      group.label = label;
      services.filter(item => Array.isArray(item.densities) === hasDensity).forEach(item => {
        const label = hasDensity || item.price == null ? item.label : `${item.label} — ${priceLabel(item.price)}`;
        group.append(new Option(label, item.id));
      });
      if (group.children.length) service.append(group);
    }
    service.value = '';
    renderDensities();
  }

  service.addEventListener('change', () => { clearError(); renderDensities(); });
  density.addEventListener('change', renderPrice);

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
    submit.disabled = !slots.length || !services.length;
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
    const selection = serviceSelection();
    if (!selection) {
      error.textContent = 'Zgjidh shërbimin dhe, për qerpikët, dendësinë përkatëse.';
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
      `Shërbimi: ${selection.label}`,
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

  renderServices();
  refresh();
  // Recheck when returning to the tab and while a form is left open.
  window.addEventListener('focus', refresh);
  window.addEventListener('pageshow', refresh);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  window.setInterval(refresh, 30000);
})();
