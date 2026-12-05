import { api } from '../shared/api.js';
import * as ui from '../shared/ui.js';
import * as layout from '../shared/layout.js';

const elements = {
  backLink: document.getElementById('back-to-rooms-link'),
  alert: document.getElementById('page-alert'),
  container: document.getElementById('room-details-container')
};

function toDateInput(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

async function init() {
  layout.render({ activeKey: 'rooms', title: 'Room Details' });

  const params = new URLSearchParams(window.location.search);
  const id = Number(params.get('id'));
  const checkIn = params.get('checkIn') || '';
  const checkOut = params.get('checkOut') || '';
  const guests = params.get('guests') || '1';

  if (checkIn && checkOut) {
    const backParams = new URLSearchParams({ checkIn, checkOut, guests });
    elements.backLink.href = `rooms.html?${backParams.toString()}`;
  }

  if (!id || Number.isNaN(id)) {
    ui.showAlert(elements.alert, 'danger', 'Room type not found.');
    ui.showEmpty(elements.container, 'No room type was selected.', '<a href="rooms.html" class="btn btn-primary btn-sm">Browse Rooms</a>');
    return;
  }

  await loadDetails(id, checkIn, checkOut, Number(guests) || 1);
}

async function loadDetails(id, checkIn, checkOut, guests) {
  ui.setLoading(elements.container, true);

  try {
    const roomType = await api.get(`room-types/${id}`);
    let availabilityMatch = null;
    let nights = null;

    if (checkIn && checkOut) {
      try {
        const availability = await api.get('availability', { checkIn, checkOut, guests });
        nights = availability.nights;
        availabilityMatch = availability.results.find((r) => r.roomTypeId === id) || null;
      } catch {
        // Keep room type visible even if dates in query string are invalid.
      }
    }

    renderDetails(roomType, availabilityMatch, nights, checkIn, checkOut, guests);
  } catch (err) {
    elements.container.innerHTML = '';
    if (err.status === 404) {
      ui.showEmpty(elements.container, 'Not found.', '<a href="rooms.html" class="btn btn-primary btn-sm">Back to Rooms</a>');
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
  const name = ui.escapeHtml(rt.name);
  const desc = ui.escapeHtml(rt.description || 'Comfortable accommodation at Nile View Hotel.');

  const imgHtml = rt.imageUrl
    ? `<img src="${ui.escapeHtml(rt.imageUrl)}" alt="${name}" class="card-img-top room-card-img">`
    : `<div class="room-card-placeholder">${name}</div>`;

  let availabilityBox = '';
  if (availabilityMatch) {
    const isSoldOut = availabilityMatch.availableRooms <= 0;
    const badge = isSoldOut
      ? '<span class="badge status-badge status-cancelled">Sold out for selected dates</span>'
      : `<span class="badge status-badge status-available">${availabilityMatch.availableRooms} room(s) available</span>`;

    availabilityBox = `
      <div class="alert alert-light border mb-3">
        <div class="d-flex flex-wrap justify-content-between align-items-center gap-2">
          <div>${badge}</div>
          <div class="fw-semibold tabular-nums">${nights} night(s): ${ui.escapeHtml(ui.formatMoney(availabilityMatch.totalPrice))}</div>
        </div>
      </div>
    `;
  }

  elements.container.innerHTML = `
    <div class="row g-4">
      <div class="col-12 col-lg-7">
        <article class="card overflow-hidden">
          ${imgHtml}
          <div class="card-body p-3 p-md-4">
            <h1 class="mb-2">${name}</h1>
            <p class="text-muted mb-3">${desc}</p>
            <div class="d-flex flex-wrap align-items-center gap-3">
              <span class="price-pill">${ui.escapeHtml(ui.formatMoney(rt.pricePerNight))} / night</span>
              <span><strong>Maximum guests:</strong> ${rt.maxGuests}</span>
            </div>
          </div>
        </article>
      </div>
      <div class="col-12 col-lg-5">
        <div class="card">
          <div class="card-body p-3 p-md-4">
            <h2 class="h4 mb-3">Reserve This Room Type</h2>
            ${availabilityBox}
            <form id="details-book-form" novalidate>
              <div class="mb-3">
                <label for="book-check-in" class="form-label">Check-in <span class="text-danger">*</span></label>
                <input id="book-check-in" name="checkIn" type="date" class="form-control" value="${ui.escapeHtml(defaultIn)}" required>
                <div class="invalid-feedback">Please select a check-in date.</div>
              </div>
              <div class="mb-3">
                <label for="book-check-out" class="form-label">Check-out <span class="text-danger">*</span></label>
                <input id="book-check-out" name="checkOut" type="date" class="form-control" value="${ui.escapeHtml(defaultOut)}" required>
                <div class="invalid-feedback">Please select a check-out date.</div>
              </div>
              <div class="mb-3">
                <label for="book-guests" class="form-label">Number of guests <span class="text-danger">*</span></label>
                <input id="book-guests" name="guests" type="number" min="1" max="${rt.maxGuests}" class="form-control" value="${Math.min(guests, rt.maxGuests)}" required>
                <div class="form-text">Up to ${rt.maxGuests} guest(s) allowed.</div>
                <div class="invalid-feedback">Enter between 1 and ${rt.maxGuests} guests.</div>
              </div>
              <div class="d-grid">
                <button type="submit" class="btn btn-accent">Book Now</button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  `;

  const img = elements.container.querySelector('img.room-card-img');
  if (img) {
    img.addEventListener('error', () => {
      const placeholder = document.createElement('div');
      placeholder.className = 'room-card-placeholder';
      placeholder.textContent = img.alt || 'Room';
      img.replaceWith(placeholder);
    });
  }

  const form = document.getElementById('details-book-form');
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    form.classList.add('was-validated');
    if (!form.checkValidity()) {
      return;
    }

    const query = new URLSearchParams({
      roomTypeId: String(rt.id),
      checkIn: document.getElementById('book-check-in').value,
      checkOut: document.getElementById('book-check-out').value,
      guests: document.getElementById('book-guests').value
    });

    window.location.href = `booking.html?${query.toString()}`;
  });
}

init();
