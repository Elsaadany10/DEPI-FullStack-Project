import { api } from '../shared/api.js';
import * as auth from '../shared/auth.js';
import * as ui from '../shared/ui.js';
import * as layout from '../shared/layout.js';

const elements = {
  backLink: document.getElementById('back-to-search-link'),
  alert: document.getElementById('page-alert'),
  content: document.getElementById('booking-content')
};

let currentRoomType = null;

function calculateNights(checkIn, checkOut) {
  if (!checkIn || !checkOut) {
    return 0;
  }
  const start = new Date(`${checkIn}T00:00:00`);
  const end = new Date(`${checkOut}T00:00:00`);
  const diff = Math.round((end - start) / 86400000);
  return diff > 0 ? diff : 0;
}

function toDateInput(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

async function init() {
  if (!auth.requireLogin()) {
    return;
  }

  layout.render({ activeKey: 'rooms', title: 'Confirm Booking' });

  const params = new URLSearchParams(window.location.search);
  const roomTypeId = Number(params.get('roomTypeId'));
  const checkIn = params.get('checkIn') || '';
  const checkOut = params.get('checkOut') || '';
  const guests = Number(params.get('guests')) || 1;

  if (checkIn && checkOut) {
    const searchQuery = new URLSearchParams({ checkIn, checkOut, guests: String(guests) });
    elements.backLink.href = `rooms.html?${searchQuery.toString()}`;
  }

  if (!roomTypeId || Number.isNaN(roomTypeId)) {
    ui.showEmpty(
      elements.content,
      'No room type selected for booking.',
      '<a href="rooms.html" class="btn btn-primary btn-sm">Find a Room</a>'
    );
    return;
  }

  ui.setLoading(elements.content, true);

  try {
    currentRoomType = await api.get(`room-types/${roomTypeId}`);
    renderBookingForm(currentRoomType, checkIn, checkOut, guests);
  } catch (err) {
    elements.content.innerHTML = '';
    if (err.status === 404) {
      ui.showEmpty(elements.content, 'Not found.', '<a href="rooms.html" class="btn btn-primary btn-sm">Back to Rooms</a>');
    } else {
      ui.showAlert(elements.alert, 'danger', err.message || 'Could not load room type.');
    }
  } finally {
    ui.setLoading(elements.content, false);
  }
}

function renderBookingForm(rt, checkIn, checkOut, guests) {
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const initialIn = checkIn || toDateInput(today);
  const initialOut = checkOut || toDateInput(tomorrow);
  const initialGuests = Math.min(Math.max(guests, 1), rt.maxGuests);

  elements.content.innerHTML = `
    <div class="row g-4">
      <div class="col-12 col-lg-7">
        <div class="card">
          <div class="card-body p-3 p-md-4">
            <h2 class="h4 mb-3">Stay Details</h2>
            <form id="booking-form" novalidate>
              <div class="row g-3">
                <div class="col-12 col-md-6">
                  <label for="booking-check-in" class="form-label">Check-in Date <span class="text-danger">*</span></label>
                  <input id="booking-check-in" name="checkInDate" type="date" class="form-control" value="${ui.escapeHtml(initialIn)}" required>
                  <div class="invalid-feedback">Please choose a check-in date.</div>
                </div>
                <div class="col-12 col-md-6">
                  <label for="booking-check-out" class="form-label">Check-out Date <span class="text-danger">*</span></label>
                  <input id="booking-check-out" name="checkOutDate" type="date" class="form-control" value="${ui.escapeHtml(initialOut)}" required>
                  <div class="invalid-feedback">Please choose a check-out date.</div>
                </div>
                <div class="col-12 col-md-6">
                  <label for="booking-guests" class="form-label">Number of Guests <span class="text-danger">*</span></label>
                  <input id="booking-guests" name="numberOfGuests" type="number" min="1" max="${rt.maxGuests}" class="form-control" value="${initialGuests}" required>
                  <div class="form-text">Maximum ${rt.maxGuests} guest(s) for ${ui.escapeHtml(rt.name)}.</div>
                  <div class="invalid-feedback">Enter 1 to ${rt.maxGuests} guests.</div>
                </div>
                <div class="col-12">
                  <label for="booking-notes" class="form-label">Special Requests / Notes</label>
                  <textarea id="booking-notes" name="notes" rows="3" maxlength="300" class="form-control" placeholder="Optional arrival notes"></textarea>
                  <div class="invalid-feedback"></div>
                </div>
              </div>
              <div class="d-grid mt-4">
                <button id="confirm-booking-btn" type="submit" class="btn btn-accent">Confirm Reservation</button>
              </div>
            </form>
          </div>
        </div>
      </div>

      <div class="col-12 col-lg-5">
        <aside class="card" aria-label="Booking summary">
          <div class="card-body p-3 p-md-4">
            <h2 class="h4 mb-3">Summary</h2>
            <p class="fw-semibold mb-1">${ui.escapeHtml(rt.name)}</p>
            <p class="small text-muted mb-3">${ui.escapeHtml(rt.description || '')}</p>
            <dl class="row mb-0">
              <dt class="col-6 text-muted fw-normal">Nightly rate</dt>
              <dd class="col-6 text-end tabular-nums">${ui.escapeHtml(ui.formatMoney(rt.pricePerNight))}</dd>
              <dt class="col-6 text-muted fw-normal">Nights</dt>
              <dd class="col-6 text-end tabular-nums" id="summary-nights">-</dd>
              <dt class="col-6 border-top pt-2">Total Price</dt>
              <dd class="col-6 border-top pt-2 text-end fw-bold tabular-nums" id="summary-total">-</dd>
            </dl>
          </div>
        </aside>
      </div>
    </div>
  `;

  const form = document.getElementById('booking-form');
  const checkInInput = document.getElementById('booking-check-in');
  const checkOutInput = document.getElementById('booking-check-out');

  const updateSummary = () => {
    const nights = calculateNights(checkInInput.value, checkOutInput.value);
    document.getElementById('summary-nights').textContent = nights > 0 ? String(nights) : '-';
    document.getElementById('summary-total').textContent = nights > 0
      ? ui.formatMoney(nights * rt.pricePerNight)
      : '-';
  };

  updateSummary();
  checkInInput.addEventListener('change', updateSummary);
  checkOutInput.addEventListener('change', updateSummary);
  form.addEventListener('submit', onConfirmBooking);
}

async function onConfirmBooking(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const submitBtn = document.getElementById('confirm-booking-btn');

  elements.alert.innerHTML = '';
  ui.clearFieldErrors(form);
  form.classList.add('was-validated');

  if (!form.checkValidity() || !currentRoomType) {
    return;
  }

  const checkInDate = document.getElementById('booking-check-in').value;
  const checkOutDate = document.getElementById('booking-check-out').value;
  const numberOfGuests = Number(document.getElementById('booking-guests').value);
  const notes = document.getElementById('booking-notes').value.trim() || null;

  ui.setButtonBusy(submitBtn, true);

  try {
    const reservation = await api.post('reservations', {
      roomTypeId: currentRoomType.id,
      checkInDate,
      checkOutDate,
      numberOfGuests,
      notes
    });

    ui.toast('success', `Reservation ${reservation.reservationCode} confirmed!`);
    renderConfirmation(reservation);
  } catch (err) {
    if (err.status === 409) {
      const searchParams = new URLSearchParams({
        checkIn: checkInDate,
        checkOut: checkOutDate,
        guests: String(numberOfGuests)
      });
      elements.alert.innerHTML = `
        <div class="alert alert-warning" role="alert">
          <strong>Room Unavailable:</strong> ${ui.escapeHtml(err.message || 'No room of this type is available for the selected dates.')}
          <div class="mt-2">
            <a href="rooms.html?${searchParams.toString()}" class="btn btn-primary btn-sm">Search Again</a>
          </div>
        </div>
      `;
    } else {
      ui.showAlert(elements.alert, 'danger', err.message || 'Could not complete booking.');
      if (err.errors) {
        ui.showFieldErrors(form, err.errors);
      }
    }
  } finally {
    ui.setButtonBusy(submitBtn, false);
  }
}

function renderConfirmation(res) {
  elements.alert.innerHTML = '';
  elements.content.innerHTML = `
    <div class="card border-success">
      <div class="card-body p-4">
        <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
          <h2 class="h3 mb-0">Reservation Confirmed</h2>
          ${ui.statusBadge(res.status)}
        </div>
        <p class="mb-3">Your reservation code is <strong class="fs-4 text-accent">${ui.escapeHtml(res.reservationCode)}</strong>.</p>
        <dl class="row mb-4">
          <dt class="col-sm-4 text-muted fw-normal">Room</dt>
          <dd class="col-sm-8">Room ${ui.escapeHtml(res.room?.roomNumber)} (${ui.escapeHtml(res.room?.roomTypeName)}, Floor ${res.room?.floor})</dd>
          <dt class="col-sm-4 text-muted fw-normal">Dates</dt>
          <dd class="col-sm-8">${ui.escapeHtml(ui.formatDate(res.checkInDate))} to ${ui.escapeHtml(ui.formatDate(res.checkOutDate))} (${res.nights} nights)</dd>
          <dt class="col-sm-4 text-muted fw-normal">Guests</dt>
          <dd class="col-sm-8">${res.numberOfGuests}</dd>
          <dt class="col-sm-4 text-muted fw-normal">Total Price</dt>
          <dd class="col-sm-8 fw-bold tabular-nums">${ui.escapeHtml(ui.formatMoney(res.totalPrice))}</dd>
        </dl>
        <div class="d-flex flex-wrap gap-2">
          <a href="my-reservations.html" class="btn btn-primary">View My Reservations</a>
          <a href="rooms.html" class="btn btn-outline-primary">Browse More Rooms</a>
        </div>
      </div>
    </div>
  `;
}

init();
