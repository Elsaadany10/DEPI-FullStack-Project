import { api } from '../shared/api.js';
import { createDateRangePicker } from '../shared/date-picker.js';
import { formatGuestsLabel, formatNights, localizeRoomType, onLangChange, t } from '../shared/i18n.js';
import * as layout from '../shared/layout.js';
import * as ui from '../shared/ui.js';

const elements = {
  title: document.getElementById('rooms-page-title'),
  subtitle: document.getElementById('rooms-page-subtitle'),
  guestsLabel: document.getElementById('rooms-guests-label'),
  form: document.getElementById('rooms-search-form'),
  pickerContainer: document.getElementById('rooms-date-picker'),
  guests: document.getElementById('rooms-guests'),
  searchBtn: document.getElementById('rooms-search-btn'),
  clearBtn: document.getElementById('rooms-clear-btn'),
  alert: document.getElementById('page-alert'),
  summary: document.getElementById('search-summary'),
  container: document.getElementById('rooms-results-container')
};

let datePicker = null;
let lastAvailability = null;
let lastRoomTypes = null;

function populateGuestSelect() {
  const current = elements.guests.value || '1';
  elements.guests.innerHTML = Array.from({ length: 10 }, (_, i) => {
    const n = i + 1;
    return `<option value="${n}">${ui.escapeHtml(formatGuestsLabel(n))}</option>`;
  }).join('');
  elements.guests.value = current;
}

function renderStaticTexts() {
  elements.title.textContent = t('rooms.title');
  elements.subtitle.textContent = t('rooms.subtitle');
  elements.guestsLabel.textContent = t('home.search.guests');
  elements.searchBtn.textContent = t('rooms.searchBtn');
  elements.searchBtn.dataset.originalText = t('rooms.searchBtn');
  elements.clearBtn.textContent = t('rooms.showAll');
  populateGuestSelect();
}

async function init() {
  layout.render({ activeKey: 'rooms', title: t('nav.rooms') });

  const params = new URLSearchParams(window.location.search);
  const checkIn = params.get('checkIn') || '';
  const checkOut = params.get('checkOut') || '';
  const guests = params.get('guests') || '1';

  populateGuestSelect();
  elements.guests.value = guests;
  renderStaticTexts();

  datePicker = createDateRangePicker({
    container: elements.pickerContainer,
    checkInName: 'checkIn',
    checkOutName: 'checkOut',
    checkInValue: checkIn,
    checkOutValue: checkOut,
    maxNights: 30
  });

  elements.form.addEventListener('submit', onSearchSubmit);
  elements.clearBtn.addEventListener('click', onClearSearch);

  onLangChange(() => {
    renderStaticTexts();
    if (lastAvailability) {
      renderSummary(lastAvailability);
      renderAvailabilityResults(lastAvailability);
    } else if (lastRoomTypes) {
      elements.summary.innerHTML = `<p class="text-muted mb-0">${ui.escapeHtml(t('rooms.promptDates'))}</p>`;
      renderRoomTypeList(lastRoomTypes);
    }
  });

  if (checkIn && checkOut) {
    await searchAvailability(checkIn, checkOut, Number(guests) || 1);
  } else {
    await loadAllRoomTypes();
  }
}

async function onSearchSubmit(event) {
  event.preventDefault();
  elements.alert.innerHTML = '';
  ui.clearFieldErrors(elements.form);
  datePicker?.clearError();

  const { checkIn, checkOut } = datePicker ? datePicker.getDates() : { checkIn: '', checkOut: '' };
  if (!checkIn || !checkOut || checkOut <= checkIn) {
    datePicker?.setError(t('picker.selectCheckOut'));
    return;
  }

  const guests = Number(elements.guests.value) || 1;
  const params = new URLSearchParams({ checkIn, checkOut, guests: String(guests) });
  window.history.replaceState({}, '', `rooms.html?${params.toString()}`);

  await searchAvailability(checkIn, checkOut, guests);
}

async function onClearSearch() {
  ui.clearFieldErrors(elements.form);
  datePicker?.clearError();
  datePicker?.setDates('', '');
  elements.guests.value = '1';
  window.history.replaceState({}, '', 'rooms.html');
  await loadAllRoomTypes();
}

function renderSummary(data) {
  elements.summary.innerHTML = `
    <p class="text-muted mb-0">
      ${ui.escapeHtml(t('rooms.summary', {
        nights: formatNights(data.nights),
        checkIn: ui.formatDate(data.checkIn),
        checkOut: ui.formatDate(data.checkOut),
        guests: formatGuestsLabel(data.guests)
      }))}
    </p>
  `;
}

async function searchAvailability(checkIn, checkOut, guests) {
  elements.alert.innerHTML = '';
  elements.summary.innerHTML = '';
  ui.setLoading(elements.container, true);
  ui.setButtonBusy(elements.searchBtn, true);

  try {
    const data = await api.get('availability', { checkIn, checkOut, guests });
    lastAvailability = data;
    lastRoomTypes = null;
    renderSummary(data);
    renderAvailabilityResults(data);
  } catch (err) {
    elements.container.innerHTML = '';
    ui.showAlert(elements.alert, 'danger', err.message || 'Could not search availability.');
    if (err.errors) {
      ui.showFieldErrors(elements.form, err.errors);
      const dateErr = err.errors.checkOut || err.errors.checkIn;
      if (dateErr) {
        datePicker?.setError(Array.isArray(dateErr) ? dateErr.join(' ') : String(dateErr));
      }
    }
  } finally {
    ui.setLoading(elements.container, false);
    ui.setButtonBusy(elements.searchBtn, false);
  }
}

async function loadAllRoomTypes() {
  elements.alert.innerHTML = '';
  elements.summary.innerHTML = `<p class="text-muted mb-0">${ui.escapeHtml(t('rooms.promptDates'))}</p>`;
  ui.setLoading(elements.container, true);

  try {
    const roomTypes = await api.get('room-types');
    lastRoomTypes = roomTypes;
    lastAvailability = null;
    renderRoomTypeList(roomTypes);
  } catch (err) {
    elements.container.innerHTML = '';
    ui.showAlert(elements.alert, 'danger', err.message || 'Could not load room types.');
  } finally {
    ui.setLoading(elements.container, false);
  }
}

function renderAvailabilityResults(data) {
  const results = data?.results || [];
  if (results.length === 0) {
    ui.showEmpty(
      elements.container,
      t('rooms.emptyGuests'),
      `<button type="button" class="btn btn-outline-primary btn-sm" id="empty-reset-btn">${ui.escapeHtml(t('rooms.viewAllBtn'))}</button>`
    );
    document.getElementById('empty-reset-btn')?.addEventListener('click', onClearSearch);
    return;
  }

  const query = new URLSearchParams({
    checkIn: data.checkIn,
    checkOut: data.checkOut,
    guests: String(data.guests)
  }).toString();

  elements.container.innerHTML = results.map((rt) => {
    const loc = localizeRoomType(rt);
    const name = ui.escapeHtml(loc.name);
    const desc = ui.escapeHtml(loc.description || '');
    const isSoldOut = rt.availableRooms <= 0;
    const availBadge = isSoldOut
      ? `<span class="badge status-badge status-cancelled">${ui.escapeHtml(t('ui.soldOut'))}</span>`
      : `<span class="badge status-badge status-available">${ui.escapeHtml(t('ui.availableCount', { count: rt.availableRooms }))}</span>`;

    const imgHtml = rt.imageUrl
      ? `<div class="card-img-wrap"><img src="${ui.escapeHtml(rt.imageUrl)}" alt="${name}" class="room-card-img"></div>`
      : `<div class="room-card-placeholder">${name}</div>`;

    const bookAction = isSoldOut
      ? `<button type="button" class="btn btn-secondary btn-sm" disabled>${ui.escapeHtml(t('ui.unavailable'))}</button>`
      : `<a href="booking.html?roomTypeId=${rt.roomTypeId}&${query}" class="btn btn-accent btn-sm">${ui.escapeHtml(t('ui.bookNow'))}</a>`;

    return `
      <div class="col-12 col-md-6">
        <article class="card luxury-card h-100">
          ${imgHtml}
          <div class="card-body d-flex flex-column p-3 p-md-4">
            <div class="d-flex justify-content-between align-items-start gap-2 mb-2">
              <h2 class="h4 card-title mb-0">${name}</h2>
              ${availBadge}
            </div>
            <p class="card-text text-muted small">${desc}</p>
            <p class="small mb-3">
              ${ui.escapeHtml(t('ui.maxGuests', { count: rt.maxGuests }))} &middot;
              ${ui.escapeHtml(ui.formatMoney(rt.pricePerNight))} / ${ui.escapeHtml(t('ui.perNight'))}
            </p>
            <div class="mt-auto d-flex flex-wrap justify-content-between align-items-center gap-2 pt-3 border-top">
              <span class="price-pill">${ui.escapeHtml(t('rooms.totalPrefix'))} ${ui.escapeHtml(ui.formatMoney(rt.totalPrice))}</span>
              <div class="d-flex gap-2">
                <a href="room-details.html?id=${rt.roomTypeId}&${query}" class="btn btn-outline-primary btn-sm">${ui.escapeHtml(t('ui.details'))}</a>
                ${bookAction}
              </div>
            </div>
          </div>
        </article>
      </div>
    `;
  }).join('');

  attachImageFallbacks();
}

function renderRoomTypeList(roomTypes) {
  if (!roomTypes || roomTypes.length === 0) {
    ui.showEmpty(elements.container, t('home.rooms.empty'), '');
    return;
  }

  elements.container.innerHTML = roomTypes.map((rt) => {
    const loc = localizeRoomType(rt);
    const name = ui.escapeHtml(loc.name);
    const desc = ui.escapeHtml(loc.description || '');
    const imgHtml = rt.imageUrl
      ? `<div class="card-img-wrap"><img src="${ui.escapeHtml(rt.imageUrl)}" alt="${name}" class="room-card-img"></div>`
      : `<div class="room-card-placeholder">${name}</div>`;

    return `
      <div class="col-12 col-md-6">
        <article class="card luxury-card h-100">
          ${imgHtml}
          <div class="card-body d-flex flex-column p-3 p-md-4">
            <h2 class="h4 card-title">${name}</h2>
            <p class="card-text text-muted small">${desc}</p>
            <p class="small mb-3">${ui.escapeHtml(t('ui.maxGuests', { count: rt.maxGuests }))}</p>
            <div class="mt-auto d-flex justify-content-between align-items-center gap-2 pt-3 border-top">
              <span class="price-pill">${ui.escapeHtml(ui.formatMoney(rt.pricePerNight))} / ${ui.escapeHtml(t('ui.perNight'))}</span>
              <a href="room-details.html?id=${rt.id}" class="btn btn-outline-primary btn-sm">${ui.escapeHtml(t('ui.viewDetails'))}</a>
            </div>
          </div>
        </article>
      </div>
    `;
  }).join('');

  attachImageFallbacks();
}

function attachImageFallbacks() {
  elements.container.querySelectorAll('img.room-card-img').forEach((img) => {
    img.addEventListener('error', () => {
      const placeholder = document.createElement('div');
      placeholder.className = 'room-card-placeholder';
      placeholder.textContent = img.alt || 'Room';
      img.replaceWith(placeholder);
    });
  });
}

init();
