import { api } from '../shared/api.js';
import { createDateRangePicker } from '../shared/date-picker.js';
import { formatGuestsLabel, formatNights, localizeRoomType, onLangChange, t } from '../shared/i18n.js';
import * as layout from '../shared/layout.js';
import * as ui from '../shared/ui.js';

const elements = {
  backLink: document.getElementById('back-to-rooms-link'),
  alert: document.getElementById('page-alert'),
  container: document.getElementById('room-details-container')
};

let detailsPicker = null;
let loadedRoomType = null;
let loadedAvailMatch = null;
let loadedNights = null;
let stateDates = { checkIn: '', checkOut: '', guests: 1 };

function toDateInput(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

async function init() {
  layout.render({ activeKey: 'rooms', title: t('nav.rooms') });
  elements.backLink.textContent = t('details.back');

  const params = new URLSearchParams(window.location.search);
  const id = Number(params.get('id'));
  const checkIn = params.get('checkIn') || '';
  const checkOut = params.get('checkOut') || '';
  const guests = Number(params.get('guests')) || 1;

  stateDates = { checkIn, checkOut, guests };

  if (checkIn && checkOut) {
    const backParams = new URLSearchParams({ checkIn, checkOut, guests: String(guests) });
    elements.backLink.href = `rooms.html?${backParams.toString()}`;
  }

  onLangChange(() => {
    elements.backLink.textContent = t('details.back');
    if (loadedRoomType) {
      const current = detailsPicker ? detailsPicker.getDates() : stateDates;
      const guestEl = document.getElementById('book-guests');
      const currentGuests = guestEl ? Number(guestEl.value) : stateDates.guests;
      renderDetails(loadedRoomType, loadedAvailMatch, loadedNights, current.checkIn, current.checkOut, currentGuests);
    }
  });

  if (!id || Number.isNaN(id)) {
    ui.showAlert(elements.alert, 'danger', t('ui.notFound'));
    ui.showEmpty(
      elements.container,
      t('details.noSelection'),
      `<a href="rooms.html" class="btn btn-primary btn-sm">${ui.escapeHtml(t('details.browseRooms'))}</a>`
    );
    return;
  }

  await loadDetails(id, checkIn, checkOut, guests);
}

async function loadDetails(id, checkIn, checkOut, guests) {
  ui.setLoading(elements.container, true);

  try {
    loadedRoomType = await api.get(`room-types/${id}`);
    loadedAvailMatch = null;
    loadedNights = null;

    if (checkIn && checkOut) {
      try {
        const availability = await api.get('availability', { checkIn, checkOut, guests });
        loadedNights = availability.nights;
        loadedAvailMatch = availability.results.find((r) => r.roomTypeId === id) || null;
      } catch {
        // Keep room type visible if query dates are invalid.
      }
    }

    renderDetails(loadedRoomType, loadedAvailMatch, loadedNights, checkIn, checkOut, guests);
  } catch (err) {
    elements.container.innerHTML = '';
    if (err.status === 404) {
      ui.showEmpty(
        elements.container,
        t('ui.notFound'),
        `<a href="rooms.html" class="btn btn-primary btn-sm">${ui.escapeHtml(t('details.browseRooms'))}</a>`
      );
    } else {
      ui.showAlert(elements.alert, 'danger', err.message || 'Failed to load room details.');
    }
  } finally {
    ui.setLoading(elements.container, false);
  }
}

function renderDetails(rt, availabilityMatch, nights, checkIn, checkOut, guests) {
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const defaultIn = checkIn || toDateInput(today);
  const defaultOut = checkOut || toDateInput(tomorrow);
  const selectedGuests = Math.min(Math.max(guests || 1, 1), rt.maxGuests);

  const loc = localizeRoomType(rt);
  const name = ui.escapeHtml(loc.name);
  const desc = ui.escapeHtml(loc.description || '');

  const imgHtml = rt.imageUrl
    ? `<div class="card-img-wrap"><img src="${ui.escapeHtml(rt.imageUrl)}" alt="${name}" class="room-card-img"></div>`
    : `<div class="room-card-placeholder">${name}</div>`;

  let availabilityBox = '';
  if (availabilityMatch) {
    const isSoldOut = availabilityMatch.availableRooms <= 0;
    const badge = isSoldOut
      ? `<span class="badge status-badge status-cancelled">${ui.escapeHtml(t('details.soldOutBox'))}</span>`
      : `<span class="badge status-badge status-available">${ui.escapeHtml(t('details.availableBox', { count: availabilityMatch.availableRooms }))}</span>`;

    availabilityBox = `
      <div class="alert alert-light border mb-3">
        <div class="d-flex flex-wrap justify-content-between align-items-center gap-2">
          <div>${badge}</div>
          <div class="fw-semibold tabular-nums">${ui.escapeHtml(formatNights(nights))}: ${ui.escapeHtml(ui.formatMoney(availabilityMatch.totalPrice))}</div>
        </div>
      </div>
    `;
  }

  const guestOptions = Array.from({ length: rt.maxGuests }, (_, i) => {
    const n = i + 1;
    const selected = n === selectedGuests ? ' selected' : '';
    return `<option value="${n}"${selected}>${ui.escapeHtml(formatGuestsLabel(n))}</option>`;
  }).join('');

  elements.container.innerHTML = `
    <div class="row g-4">
      <div class="col-12 col-lg-7">
        <article class="card overflow-hidden">
          ${imgHtml}
          <div class="card-body p-3 p-md-4">
            <h1 class="mb-2">${name}</h1>
            <div class="gold-rule mb-3"></div>
            <p class="text-muted mb-4">${desc}</p>
            <div class="d-flex flex-wrap align-items-center gap-3">
              <span class="price-pill">${ui.escapeHtml(ui.formatMoney(rt.pricePerNight))} / ${ui.escapeHtml(t('ui.perNight'))}</span>
              <span class="fw-medium">${ui.escapeHtml(t('ui.maxGuests', { count: rt.maxGuests }))}</span>
            </div>
          </div>
        </article>
      </div>
      <div class="col-12 col-lg-5">
        <div class="card">
          <div class="card-body p-3 p-md-4">
            <h2 class="h4 mb-3">${ui.escapeHtml(t('details.reserveHeading'))}</h2>
            ${availabilityBox}
            <form id="details-book-form" novalidate>
              <div class="mb-3" id="details-date-picker"></div>
              <div class="mb-3">
                <label for="book-guests" class="form-label fw-semibold small">${ui.escapeHtml(t('booking.guestsLabel'))} <span class="text-danger">*</span></label>
                <select id="book-guests" name="guests" class="form-select" required>${guestOptions}</select>
                <div class="form-text">${ui.escapeHtml(t('ui.maxGuests', { count: rt.maxGuests }))}</div>
              </div>
              <div class="d-grid">
                <button type="submit" class="btn btn-accent">${ui.escapeHtml(t('ui.bookNow'))}</button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  `;

  detailsPicker?.destroy();
  detailsPicker = createDateRangePicker({
    container: document.getElementById('details-date-picker'),
    checkInName: 'checkIn',
    checkOutName: 'checkOut',
    checkInValue: defaultIn,
    checkOutValue: defaultOut,
    compact: true,
    maxNights: 30
  });

  const img = elements.container.querySelector('img.room-card-img');
  if (img) {
    img.addEventListener('error', () => {
      const placeholder = document.createElement('div');
      placeholder.className = 'room-card-placeholder';
      placeholder.textContent = img.alt || 'Room';
      img.replaceWith(placeholder);
    });
  }

  document.getElementById('details-book-form').addEventListener('submit', (event) => {
    event.preventDefault();
    detailsPicker?.clearError();
    const dates = detailsPicker.getDates();
    if (!dates.checkIn || !dates.checkOut || dates.checkOut <= dates.checkIn) {
      detailsPicker.setError(t('picker.selectCheckOut'));
      return;
    }

    const query = new URLSearchParams({
      roomTypeId: String(rt.id),
      checkIn: dates.checkIn,
      checkOut: dates.checkOut,
      guests: document.getElementById('book-guests').value
    });

    window.location.href = `booking.html?${query.toString()}`;
  });
}

init();
