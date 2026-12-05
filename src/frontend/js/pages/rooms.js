import { api } from '../shared/api.js';
import * as ui from '../shared/ui.js';
import * as layout from '../shared/layout.js';

const elements = {
  form: document.getElementById('rooms-search-form'),
  checkIn: document.getElementById('rooms-check-in'),
  checkOut: document.getElementById('rooms-check-out'),
  guests: document.getElementById('rooms-guests'),
  searchBtn: document.getElementById('rooms-search-btn'),
  clearBtn: document.getElementById('rooms-clear-btn'),
  alert: document.getElementById('page-alert'),
  summary: document.getElementById('search-summary'),
  container: document.getElementById('rooms-results-container')
};

async function init() {
  layout.render({ activeKey: 'rooms', title: 'Rooms' });

  const params = new URLSearchParams(window.location.search);
  const checkIn = params.get('checkIn') || '';
  const checkOut = params.get('checkOut') || '';
  const guests = params.get('guests') || '1';

  elements.checkIn.value = checkIn;
  elements.checkOut.value = checkOut;
  elements.guests.value = guests;

  elements.form.addEventListener('submit', onSearchSubmit);
  elements.clearBtn.addEventListener('click', onClearSearch);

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
  elements.form.classList.add('was-validated');

  if (!elements.form.checkValidity()) {
    return;
  }

  const checkIn = elements.checkIn.value;
  const checkOut = elements.checkOut.value;
  const guests = Number(elements.guests.value);

  const params = new URLSearchParams({ checkIn, checkOut, guests: String(guests) });
  window.history.replaceState({}, '', `rooms.html?${params.toString()}`);

  await searchAvailability(checkIn, checkOut, guests);
}

async function onClearSearch() {
  elements.form.classList.remove('was-validated');
  ui.clearFieldErrors(elements.form);
  elements.checkIn.value = '';
  elements.checkOut.value = '';
  elements.guests.value = '1';
  window.history.replaceState({}, '', 'rooms.html');
  await loadAllRoomTypes();
}

async function searchAvailability(checkIn, checkOut, guests) {
  elements.alert.innerHTML = '';
  elements.summary.innerHTML = '';
  ui.setLoading(elements.container, true);
  ui.setButtonBusy(elements.searchBtn, true);

  try {
    const data = await api.get('availability', { checkIn, checkOut, guests });
    elements.summary.innerHTML = `
      <p class="text-muted mb-0">
        Showing options for <strong>${data.nights}</strong> night(s) from
        <strong>${ui.escapeHtml(ui.formatDate(data.checkIn))}</strong> to
        <strong>${ui.escapeHtml(ui.formatDate(data.checkOut))}</strong> for
        <strong>${data.guests}</strong> guest(s).
      </p>
    `;
    renderAvailabilityResults(data);
  } catch (err) {
    elements.container.innerHTML = '';
    ui.showAlert(elements.alert, 'danger', err.message || 'Could not search availability.');
    if (err.errors) {
      ui.showFieldErrors(elements.form, err.errors);
    }
  } finally {
    ui.setLoading(elements.container, false);
    ui.setButtonBusy(elements.searchBtn, false);
  }
}

async function loadAllRoomTypes() {
  elements.alert.innerHTML = '';
  elements.summary.innerHTML = '<p class="text-muted mb-0">Choose check-in and check-out dates above to see room availability and total stay price.</p>';
  ui.setLoading(elements.container, true);

  try {
    const roomTypes = await api.get('room-types');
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
      'No room types accommodate this number of guests.',
      '<button type="button" class="btn btn-outline-primary btn-sm" id="empty-reset-btn">View All Room Types</button>'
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
    const name = ui.escapeHtml(rt.name);
    const desc = ui.escapeHtml(rt.description || 'Comfortable accommodation at Nile View Hotel.');
    const isSoldOut = rt.availableRooms <= 0;
    const availBadge = isSoldOut
      ? '<span class="badge status-badge status-cancelled">Sold out</span>'
      : `<span class="badge status-badge status-available">${rt.availableRooms} available</span>`;

    const imgHtml = rt.imageUrl
      ? `<img src="${ui.escapeHtml(rt.imageUrl)}" alt="${name}" class="card-img-top room-card-img">`
      : `<div class="room-card-placeholder">${name}</div>`;

    const bookAction = isSoldOut
      ? '<button type="button" class="btn btn-secondary btn-sm" disabled>Unavailable</button>'
      : `<a href="booking.html?roomTypeId=${rt.roomTypeId}&${query}" class="btn btn-accent btn-sm">Book</a>`;

    return `
      <div class="col-12 col-md-6">
        <article class="card h-100">
          ${imgHtml}
          <div class="card-body d-flex flex-column">
            <div class="d-flex justify-content-between align-items-start gap-2 mb-2">
              <h2 class="h4 card-title mb-0">${name}</h2>
              ${availBadge}
            </div>
            <p class="card-text text-muted small">${desc}</p>
            <p class="small mb-3">
              <strong>Max guests:</strong> ${rt.maxGuests} &middot;
              <strong>Rate:</strong> ${ui.escapeHtml(ui.formatMoney(rt.pricePerNight))} / night
            </p>
            <div class="mt-auto d-flex flex-wrap justify-content-between align-items-center gap-2">
              <span class="price-pill">Total: ${ui.escapeHtml(ui.formatMoney(rt.totalPrice))}</span>
              <div class="d-flex gap-2">
                <a href="room-details.html?id=${rt.roomTypeId}&${query}" class="btn btn-outline-primary btn-sm">Details</a>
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
    ui.showEmpty(elements.container, 'No room types are currently available.', '');
    return;
  }

  elements.container.innerHTML = roomTypes.map((rt) => {
    const name = ui.escapeHtml(rt.name);
    const desc = ui.escapeHtml(rt.description || 'Comfortable accommodation at Nile View Hotel.');
    const imgHtml = rt.imageUrl
      ? `<img src="${ui.escapeHtml(rt.imageUrl)}" alt="${name}" class="card-img-top room-card-img">`
      : `<div class="room-card-placeholder">${name}</div>`;

    return `
      <div class="col-12 col-md-6">
        <article class="card h-100">
          ${imgHtml}
          <div class="card-body d-flex flex-column">
            <h2 class="h4 card-title">${name}</h2>
            <p class="card-text text-muted small">${desc}</p>
            <p class="small mb-3"><strong>Max guests:</strong> ${rt.maxGuests}</p>
            <div class="mt-auto d-flex justify-content-between align-items-center gap-2">
              <span class="price-pill">${ui.escapeHtml(ui.formatMoney(rt.pricePerNight))} / night</span>
              <a href="room-details.html?id=${rt.id}" class="btn btn-outline-primary btn-sm">View Details</a>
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
