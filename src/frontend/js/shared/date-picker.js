import { formatDisplayDate, formatNights, getLang, isRtl, onLangChange, t } from './i18n.js';
import { escapeHtml } from './ui.js';

function toIsoDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseIsoDate(str) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(str || '').slice(0, 10));
  if (!m) {
    return null;
  }
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

function addDays(date, days) {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  copy.setDate(copy.getDate() + days);
  return copy;
}

function diffNights(inIso, outIso) {
  const d1 = parseIsoDate(inIso);
  const d2 = parseIsoDate(outIso);
  if (!d1 || !d2) {
    return 0;
  }
  return Math.round((d2 - d1) / 86400000);
}

const CALENDAR_SVG = `
  <svg class="drp-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <rect x="3" y="4" width="18" height="18" rx="2"></rect>
    <line x1="16" y1="2" x2="16" y2="6"></line>
    <line x1="8" y1="2" x2="8" y2="6"></line>
    <line x1="3" y1="10" x2="21" y2="10"></line>
  </svg>
`;

const CHEVRON_LEFT_SVG = `
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <polyline points="15 18 9 12 15 6"></polyline>
  </svg>
`;

const CHEVRON_RIGHT_SVG = `
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <polyline points="9 18 15 12 9 6"></polyline>
  </svg>
`;

export function createDateRangePicker({
  container,
  checkInName = 'checkIn',
  checkOutName = 'checkOut',
  checkInValue = '',
  checkOutValue = '',
  allowPast = false,
  maxNights = 30,
  compact = false,
  onChange = null
}) {
  if (!container) {
    return null;
  }

  const today = new Date();
  const todayMidnight = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const minIso = allowPast ? '' : toIsoDate(todayMidnight);

  let checkIn = checkInValue || '';
  let checkOut = checkOutValue || '';
  let hoverIso = '';
  let selectingEnd = false;
  let isOpen = false;
  let hintText = '';

  const initialDate = parseIsoDate(checkIn) || todayMidnight;
  let viewYear = initialDate.getFullYear();
  let viewMonth = initialDate.getMonth();

  container.classList.add('drp-root');
  if (compact) {
    container.classList.add('drp-compact');
  }

  function buildSkeleton() {
    container.innerHTML = `
      <div class="drp-trigger-wrap">
        <button type="button" class="drp-trigger" aria-expanded="false" aria-haspopup="dialog">
          <span class="drp-segment drp-seg-in">
            ${CALENDAR_SVG}
            <span class="drp-seg-text">
              <span class="drp-seg-label"></span>
              <span class="drp-seg-value"></span>
            </span>
          </span>
          <span class="drp-divider" aria-hidden="true"></span>
          <span class="drp-segment drp-seg-out">
            ${CALENDAR_SVG}
            <span class="drp-seg-text">
              <span class="drp-seg-label"></span>
              <span class="drp-seg-value"></span>
            </span>
          </span>
          <span class="drp-nights-badge d-none"></span>
        </button>
        <input type="hidden" name="${escapeHtml(checkInName)}" value="${escapeHtml(checkIn)}" required>
        <input type="hidden" name="${escapeHtml(checkOutName)}" value="${escapeHtml(checkOut)}" required>
        <div class="invalid-feedback drp-feedback"></div>
      </div>
      <div class="drp-popover d-none" role="dialog" aria-modal="false">
        <div class="drp-header">
          <button type="button" class="drp-nav-btn drp-prev-btn" aria-label="Previous month"></button>
          <div class="drp-months-titles"></div>
          <button type="button" class="drp-nav-btn drp-next-btn" aria-label="Next month"></button>
        </div>
        <div class="drp-months-grid"></div>
        <div class="drp-footer">
          <span class="drp-hint small"></span>
          <div class="d-flex gap-2">
            <button type="button" class="btn btn-sm btn-outline-secondary drp-clear-btn"></button>
            <button type="button" class="btn btn-sm btn-primary drp-done-btn"></button>
          </div>
        </div>
      </div>
    `;
  }

  buildSkeleton();

  const triggerBtn = container.querySelector('.drp-trigger');
  const inLabelEl = container.querySelector('.drp-seg-in .drp-seg-label');
  const inValEl = container.querySelector('.drp-seg-in .drp-seg-value');
  const outLabelEl = container.querySelector('.drp-seg-out .drp-seg-label');
  const outValEl = container.querySelector('.drp-seg-out .drp-seg-value');
  const nightsBadgeEl = container.querySelector('.drp-nights-badge');
  const inInput = container.querySelector(`input[name="${CSS.escape(checkInName)}"]`);
  const outInput = container.querySelector(`input[name="${CSS.escape(checkOutName)}"]`);
  const feedbackEl = container.querySelector('.drp-feedback');
  const popoverEl = container.querySelector('.drp-popover');
  const prevBtn = container.querySelector('.drp-prev-btn');
  const nextBtn = container.querySelector('.drp-next-btn');
  const monthsTitlesEl = container.querySelector('.drp-months-titles');
  const monthsGridEl = container.querySelector('.drp-months-grid');
  const hintEl = container.querySelector('.drp-hint');
  const clearBtn = container.querySelector('.drp-clear-btn');
  const doneBtn = container.querySelector('.drp-done-btn');

  function syncInputs() {
    inInput.value = checkIn;
    outInput.value = checkOut;
  }

  function renderTrigger() {
    inLabelEl.textContent = t('picker.checkIn');
    outLabelEl.textContent = t('picker.checkOut');

    inValEl.textContent = checkIn ? formatDisplayDate(checkIn) : t('picker.selectDate');
    inValEl.classList.toggle('is-placeholder', !checkIn);

    if (checkOut) {
      outValEl.textContent = formatDisplayDate(checkOut);
      outValEl.classList.remove('is-placeholder');
    } else {
      outValEl.textContent = selectingEnd ? t('picker.selectCheckOut') : t('picker.selectDate');
      outValEl.classList.add('is-placeholder');
    }

    const nights = diffNights(checkIn, checkOut);
    if (nights > 0) {
      nightsBadgeEl.textContent = formatNights(nights);
      nightsBadgeEl.classList.remove('d-none');
    } else {
      nightsBadgeEl.classList.add('d-none');
    }

    triggerBtn.classList.toggle('is-open', isOpen);
    triggerBtn.setAttribute('aria-expanded', String(isOpen));
  }

  function getWeekdayNames() {
    const locale = getLang() === 'ar' ? 'ar-EG-u-nu-latn' : 'en-US';
    // Sunday-first week
    const baseSunday = new Date(2026, 0, 4);
    const names = [];
    for (let i = 0; i < 7; i++) {
      names.push(addDays(baseSunday, i).toLocaleDateString(locale, { weekday: 'narrow' }));
    }
    return names;
  }

  function renderMonth(year, month) {
    const locale = getLang() === 'ar' ? 'ar-EG-u-nu-latn' : 'en-US';
    const firstOfMonth = new Date(year, month, 1);
    const monthTitle = firstOfMonth.toLocaleDateString(locale, { month: 'long', year: 'numeric' });
    const startWeekday = firstOfMonth.getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const weekdays = getWeekdayNames();

    const previewEnd = selectingEnd && hoverIso && hoverIso > checkIn ? hoverIso : checkOut;

    let daysHtml = '';
    for (let i = 0; i < startWeekday; i++) {
      daysHtml += '<span class="drp-day-empty" aria-hidden="true"></span>';
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const iso = toIsoDate(new Date(year, month, day));
      const isDisabled = Boolean(minIso && iso < minIso);
      const isStart = Boolean(checkIn && iso === checkIn);
      const isEnd = Boolean(previewEnd && iso === previewEnd);
      const isInRange = Boolean(checkIn && previewEnd && iso > checkIn && iso < previewEnd);
      const isToday = iso === toIsoDate(todayMidnight);

      const classes = ['drp-day'];
      if (isDisabled) classes.push('is-disabled');
      if (isStart) classes.push('is-start');
      if (isEnd) classes.push('is-end');
      if (isInRange) classes.push('is-in-range');
      if (isToday) classes.push('is-today');

      daysHtml += `
        <button type="button"
                class="${classes.join(' ')}"
                data-date="${iso}"
                ${isDisabled ? 'disabled tabindex="-1"' : ''}
                aria-label="${escapeHtml(formatDisplayDate(iso))}"
                aria-pressed="${isStart || isEnd}">
          ${day}
        </button>
      `;
    }

    return `
      <div class="drp-month">
        <div class="drp-month-name">${escapeHtml(monthTitle)}</div>
        <div class="drp-weekdays" aria-hidden="true">
          ${weekdays.map((w) => `<span>${escapeHtml(w)}</span>`).join('')}
        </div>
        <div class="drp-days">${daysHtml}</div>
      </div>
    `;
  }

  function renderCalendar() {
    const rtl = isRtl();
    const prevSvg = rtl ? CHEVRON_RIGHT_SVG : CHEVRON_LEFT_SVG;
    const nextSvg = rtl ? CHEVRON_LEFT_SVG : CHEVRON_RIGHT_SVG;
    if (prevBtn.dataset.dir !== (rtl ? 'rtl' : 'ltr')) {
      prevBtn.innerHTML = prevSvg;
      nextBtn.innerHTML = nextSvg;
      prevBtn.dataset.dir = rtl ? 'rtl' : 'ltr';
    }
    prevBtn.setAttribute('aria-label', t('picker.prevMonth'));
    nextBtn.setAttribute('aria-label', t('picker.nextMonth'));
    clearBtn.textContent = t('picker.clear');
    doneBtn.textContent = t('picker.done');

    const showDual = !compact && window.innerWidth >= 768;
    const months = [renderMonth(viewYear, viewMonth)];
    if (showDual) {
      const nextMonthDate = new Date(viewYear, viewMonth + 1, 1);
      months.push(renderMonth(nextMonthDate.getFullYear(), nextMonthDate.getMonth()));
    }

    monthsTitlesEl.textContent = '';
    monthsGridEl.classList.toggle('drp-dual', showDual);
    monthsGridEl.innerHTML = months.join('');

    if (hintText) {
      hintEl.textContent = hintText;
      hintEl.classList.add('text-danger');
    } else if (selectingEnd) {
      hintEl.textContent = t('picker.selectCheckOut');
      hintEl.classList.remove('text-danger');
    } else {
      const nights = diffNights(checkIn, checkOut);
      hintEl.textContent = nights > 0 ? formatNights(nights) : '';
      hintEl.classList.remove('text-danger');
    }
  }

  function setHostElevation(elevated) {
    container.classList.toggle('is-open', elevated);
    const cardHost = container.closest('.card, .booking-bar-glass');
    const heroHost = container.closest('.hotel-hero');
    if (cardHost) cardHost.classList.toggle('drp-host-open', elevated);
    if (heroHost) heroHost.classList.toggle('drp-host-open', elevated);
  }

  function open() {
    isOpen = true;
    hintText = '';
    setHostElevation(true);
    popoverEl.classList.remove('d-none');
    renderTrigger();
    renderCalendar();
  }

  function close() {
    isOpen = false;
    hoverIso = '';
    setHostElevation(false);
    popoverEl.classList.add('d-none');
    renderTrigger();
  }

  function notifyChange() {
    syncInputs();
    renderTrigger();
    if (typeof onChange === 'function') {
      onChange({ checkIn, checkOut, nights: diffNights(checkIn, checkOut) });
    }
  }

  function onDayClick(iso) {
    hintText = '';
    if (!selectingEnd || !checkIn || iso <= checkIn) {
      checkIn = iso;
      checkOut = '';
      selectingEnd = true;
      hoverIso = '';
      notifyChange();
      renderCalendar();
      return;
    }

    const nights = diffNights(checkIn, iso);
    if (maxNights && nights > maxNights) {
      hintText = t('picker.maxNightsHint');
      renderCalendar();
      return;
    }

    checkOut = iso;
    selectingEnd = false;
    hoverIso = '';
    notifyChange();
    renderCalendar();
    close();
  }

  popoverEl.addEventListener('click', (e) => {
    e.stopPropagation();
  });

  triggerBtn.addEventListener('click', (e) => {
    e.preventDefault();
    if (isOpen) {
      close();
    } else {
      open();
    }
  });

  prevBtn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    const prev = new Date(viewYear, viewMonth - 1, 1);
    viewYear = prev.getFullYear();
    viewMonth = prev.getMonth();
    renderCalendar();
  });

  nextBtn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    const next = new Date(viewYear, viewMonth + 1, 1);
    viewYear = next.getFullYear();
    viewMonth = next.getMonth();
    renderCalendar();
  });

  monthsGridEl.addEventListener('click', (e) => {
    e.stopPropagation();
    const btn = e.target.closest('.drp-day');
    if (!btn || btn.disabled) {
      return;
    }
    onDayClick(btn.dataset.date);
  });

  monthsGridEl.addEventListener('mouseover', (e) => {
    if (!selectingEnd) {
      return;
    }
    const btn = e.target.closest('.drp-day');
    if (!btn || btn.disabled) {
      return;
    }
    const nextHover = btn.dataset.date;
    if (nextHover !== hoverIso) {
      hoverIso = nextHover;
      renderCalendar();
    }
  });

  clearBtn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    checkIn = '';
    checkOut = '';
    selectingEnd = false;
    hoverIso = '';
    hintText = '';
    notifyChange();
    renderCalendar();
  });

  doneBtn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    close();
  });

  const onOutsideClick = (e) => {
    if (!isOpen) {
      return;
    }
    if (!e.target || !document.body.contains(e.target)) {
      return;
    }
    if (!container.contains(e.target)) {
      close();
    }
  };

  const onKeyDown = (e) => {
    if (isOpen && e.key === 'Escape') {
      close();
      triggerBtn.focus();
    }
  };

  document.addEventListener('click', onOutsideClick);
  document.addEventListener('keydown', onKeyDown);

  const unsubscribeLang = onLangChange(() => {
    renderTrigger();
    if (isOpen) {
      renderCalendar();
    }
  });

  syncInputs();
  renderTrigger();

  return {
    getDates() {
      return { checkIn, checkOut, nights: diffNights(checkIn, checkOut) };
    },
    setDates(nextIn, nextOut) {
      checkIn = nextIn || '';
      checkOut = nextOut || '';
      selectingEnd = false;
      hoverIso = '';
      hintText = '';
      if (checkIn) {
        const parsed = parseIsoDate(checkIn);
        if (parsed) {
          viewYear = parsed.getFullYear();
          viewMonth = parsed.getMonth();
        }
      }
      syncInputs();
      renderTrigger();
      if (isOpen) {
        renderCalendar();
      }
    },
    setError(message) {
      triggerBtn.classList.add('is-invalid');
      feedbackEl.textContent = message || '';
      feedbackEl.style.display = message ? 'block' : '';
    },
    clearError() {
      triggerBtn.classList.remove('is-invalid');
      feedbackEl.textContent = '';
      feedbackEl.style.display = '';
    },
    destroy() {
      setHostElevation(false);
      document.removeEventListener('click', onOutsideClick);
      document.removeEventListener('keydown', onKeyDown);
      unsubscribeLang();
    }
  };
}
