import { api } from '../shared/api.js';
import * as ui from '../shared/ui.js';
import * as layout from '../shared/layout.js';

const elements = {
  form: document.getElementById('home-search-form'),
  checkIn: document.getElementById('search-check-in'),
  checkOut: document.getElementById('search-check-out'),
  guests: document.getElementById('search-guests'),
  alert: document.getElementById('page-alert'),
  container: document.getElementById('featured-rooms-container')
};

function toDateInput(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

async function init() {
  layout.render({ activeKey: 'home', title: 'Home' });

  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  elements.checkIn.min = toDateInput(today);
  elements.checkIn.value = toDateInput(today);
  elements.checkOut.min = toDateInput(tomorrow);
  elements.checkOut.value = toDateInput(tomorrow);

  elements.form.addEventListener('submit', onSearchSubmit);
  await loadFeaturedRoomTypes();
}

function onSearchSubmit(event) {
  event.preventDefault();
  elements.form.classList.add('was-validated');
  if (!elements.form.checkValidity()) {
    return;
  }

  const params = new URLSearchParams({
    checkIn: elements.checkIn.value,
    checkOut: elements.checkOut.value,
    guests: elements.guests.value
  });

  window.location.href = `rooms.html?${params.toString()}`;
}

async function loadFeaturedRoomTypes() {
  elements.alert.innerHTML = '';
  ui.setLoading(elements.container, true);

  try {
    const roomTypes = await api.get('room-types');
    renderRoomTypes(roomTypes);
  } catch (err) {
    elements.container.innerHTML = '';
    ui.showAlert(elements.alert, 'danger', err.message || 'Could not load room types.');
  } finally {
    ui.setLoading(elements.container, false);
  }
}

function renderRoomTypes(roomTypes) {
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
      <div class="col-12 col-md-6 col-lg-3">
        <article class="card h-100">
          ${imgHtml}
          <div class="card-body d-flex flex-column">
            <h3 class="h5 card-title">${name}</h3>
            <p class="card-text text-muted small">${desc}</p>
            <p class="small mb-3"><strong>Max guests:</strong> ${rt.maxGuests}</p>
            <div class="mt-auto d-flex justify-content-between align-items-center gap-2">
              <span class="price-pill small">${ui.escapeHtml(ui.formatMoney(rt.pricePerNight))} / night</span>
              <a href="room-details.html?id=${rt.id}" class="btn btn-outline-primary btn-sm">Details</a>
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
