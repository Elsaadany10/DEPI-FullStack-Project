import { api } from '../shared/api.js';
import * as auth from '../shared/auth.js';
import { createDateRangePicker } from '../shared/date-picker.js';
import { formatGuestsLabel, formatNights, localizeRoomType, onLangChange, t } from '../shared/i18n.js';
import * as layout from '../shared/layout.js';
import * as ui from '../shared/ui.js';

const elements = {
  backLink: document.getElementById('back-to-search-link'),
  title: document.getElementById('booking-page-title'),
  subtitle: document.getElementById('booking-page-subtitle'),
  alert: document.getElementById('page-alert'),
  content: document.getElementById('booking-content')
};

let currentRoomType = null;
let bookingPicker = null;
let confirmedReservation = null;
let currentDates = { checkIn: '', checkOut: '', guests: 1, notes: '' };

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

function renderStaticTexts() {
  elements.backLink.textContent = t('booking.back');
  elements.title.textContent = t('booking.title');
  elements.subtitle.textContent = t('booking.subtitle');
}

async function init() {
  if (!auth.requireLogin()) {
    return;
  }

  layout.render({ activeKey: 'rooms', titleKey: 'booking.title' });
  renderStaticTexts();

  const params = new URLSearchParams(window.location.search);
  const roomTypeId = Number(params.get('roomTypeId'));
  const checkIn = params.get('checkIn') || '';
  const checkOut = params.get('checkOut') || '';
  const guests = Number(params.get('guests')) || 1;

  currentDates = { checkIn, checkOut, guests, notes: '' };

  if (checkIn && checkOut) {
    const searchQuery = new URLSearchParams({ checkIn, checkOut, guests: String(guests) });
    elements.backLink.href = `rooms.html?${searchQuery.toString()}`;
  }

  onLangChange(() => {
    renderStaticTexts();
    if (confirmedReservation) {
      renderConfirmation(confirmedReservation);
    } else if (currentRoomType) {
      const notesEl = document.getElementById('booking-notes');
      const guestsEl = document.getElementById('booking-guests');
      const picked = bookingPicker ? bookingPicker.getDates() : currentDates;
      currentDates = {
        checkIn: picked.checkIn,
        checkOut: picked.checkOut,
        guests: guestsEl ? Number(guestsEl.value) : currentDates.guests,
        notes: notesEl ? notesEl.value : currentDates.notes
      };
      renderBookingForm(currentRoomType, currentDates.checkIn, currentDates.checkOut, currentDates.guests, currentDates.notes);
    }
  });

  if (!roomTypeId || Number.isNaN(roomTypeId)) {
    ui.showEmpty(
      elements.content,
      t('booking.noType'),
      `<a href="rooms.html" class="btn btn-primary btn-sm">${ui.escapeHtml(t('myRes.findRoom'))}</a>`
    );
    return;
  }

  ui.setLoading(elements.content, true);

  try {
    currentRoomType = await api.get(`room-types/${roomTypeId}`);
    renderBookingForm(currentRoomType, checkIn, checkOut, guests, '');
  } catch (err) {
    elements.content.innerHTML = '';
    if (err.status === 404) {
      ui.showEmpty(
        elements.content,
        t('ui.notFound'),
        `<a href="rooms.html" class="btn btn-primary btn-sm">${ui.escapeHtml(t('details.browseRooms'))}</a>`
      );
    } else {
      ui.showAlert(elements.alert, 'danger', err.message || 'Could not load room type.');
    }
  } finally {
    ui.setLoading(elements.content, false);
  }
}

function renderBookingForm(rt, checkIn, checkOut, guests, notesValue) {
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const initialIn = checkIn || toDateInput(today);
  const initialOut = checkOut || toDateInput(tomorrow);
  const initialGuests = Math.min(Math.max(guests || 1, 1), rt.maxGuests);
  const loc = localizeRoomType(rt);

  const guestOptions = Array.from({ length: rt.maxGuests }, (_, i) => {
    const n = i + 1;
    const selected = n === initialGuests ? ' selected' : '';
    return `<option value="${n}"${selected}>${ui.escapeHtml(formatGuestsLabel(n))}</option>`;
  }).join('');

  elements.content.innerHTML = `
    <div class="row g-4">
      <div class="col-12 col-lg-7">
        <div class="card">
          <div class="card-body p-3 p-md-4">
            <h2 class="h4 mb-3">${ui.escapeHtml(t('booking.stayDetails'))}</h2>
            <form id="booking-form" novalidate>
              <div class="row g-3">
                <div class="col-12" id="booking-date-picker"></div>
                <div class="col-12 col-md-6">
                  <label for="booking-guests" class="form-label fw-semibold small">${ui.escapeHtml(t('booking.guestsLabel'))} <span class="text-danger">*</span></label>
                  <select id="booking-guests" name="numberOfGuests" class="form-select" required>${guestOptions}</select>
                  <div class="form-text">${ui.escapeHtml(t('ui.maxGuests', { count: rt.maxGuests }))}</div>
                  <div class="invalid-feedback"></div>
                </div>
                <div class="col-12">
                  <label for="booking-notes" class="form-label fw-semibold small">${ui.escapeHtml(t('booking.notesLabel'))}</label>
                  <textarea id="booking-notes" name="notes" rows="3" maxlength="300" class="form-control" placeholder="${ui.escapeHtml(t('booking.notesPlaceholder'))}">${ui.escapeHtml(notesValue || '')}</textarea>
                  <div class="invalid-feedback"></div>
                </div>
              </div>
              <div class="d-grid mt-4">
                <button id="confirm-booking-btn" type="submit" class="btn btn-accent">${ui.escapeHtml(t('booking.confirmBtn'))}</button>
              </div>
            </form>
          </div>
        </div>
      </div>

      <div class="col-12 col-lg-5">
        <aside class="card" aria-label="Booking summary">
          <div class="card-body p-3 p-md-4">
            <h2 class="h4 mb-3">${ui.escapeHtml(t('booking.summary'))}</h2>
            <p class="fw-semibold mb-1">${ui.escapeHtml(loc.name)}</p>
            <p class="small text-muted mb-3">${ui.escapeHtml(loc.description || '')}</p>
            <dl class="row mb-0">
              <dt class="col-6 text-muted fw-normal">${ui.escapeHtml(t('booking.nightlyRate'))}</dt>
              <dd class="col-6 text-end tabular-nums">${ui.escapeHtml(ui.formatMoney(rt.pricePerNight))}</dd>
              <dt class="col-6 text-muted fw-normal">${ui.escapeHtml(t('booking.nights'))}</dt>
              <dd class="col-6 text-end tabular-nums" id="summary-nights">-</dd>
              <dt class="col-6 border-top pt-2">${ui.escapeHtml(t('booking.totalPrice'))}</dt>
              <dd class="col-6 border-top pt-2 text-end fw-bold tabular-nums" id="summary-total">-</dd>
            </dl>
          </div>
        </aside>
      </div>
    </div>
  `;

  const updateSummary = (inVal, outVal) => {
    const nights = calculateNights(inVal, outVal);
    document.getElementById('summary-nights').textContent = nights > 0 ? formatNights(nights) : '-';
    document.getElementById('summary-total').textContent = nights > 0
      ? ui.formatMoney(nights * rt.pricePerNight)
      : '-';
  };

  bookingPicker?.destroy();
  bookingPicker = createDateRangePicker({
    container: document.getElementById('booking-date-picker'),
    checkInName: 'checkInDate',
    checkOutName: 'checkOutDate',
    checkInValue: initialIn,
    checkOutValue: initialOut,
    maxNights: 30,
    onChange: ({ checkIn: nextIn, checkOut: nextOut }) => updateSummary(nextIn, nextOut)
  });

  updateSummary(initialIn, initialOut);
  document.getElementById('booking-form').addEventListener('submit', onConfirmBooking);
}

async function onConfirmBooking(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const submitBtn = document.getElementById('confirm-booking-btn');

  elements.alert.innerHTML = '';
  ui.clearFieldErrors(form);
  bookingPicker?.clearError();

  const { checkIn, checkOut } = bookingPicker ? bookingPicker.getDates() : { checkIn: '', checkOut: '' };
  if (!checkIn || !checkOut || checkOut <= checkIn) {
    bookingPicker?.setError(t('picker.selectCheckOut'));
    return;
  }

  if (!currentRoomType) {
    return;
  }

  const numberOfGuests = Number(document.getElementById('booking-guests').value);
  const notes = document.getElementById('booking-notes').value.trim() || null;

  ui.setButtonBusy(submitBtn, true);

  try {
    const reservation = await api.post('reservations', {
      roomTypeId: currentRoomType.id,
      checkInDate: checkIn,
      checkOutDate: checkOut,
      numberOfGuests,
      notes
    });

    confirmedReservation = reservation;
    ui.toast('success', `${t('booking.confirmedTitle')}: ${reservation.reservationCode}`);
    renderConfirmation(reservation);
  } catch (err) {
    if (err.status === 409) {
      const searchParams = new URLSearchParams({
        checkIn,
        checkOut,
        guests: String(numberOfGuests)
      });
      elements.alert.innerHTML = `
        <div class="alert alert-warning" role="alert">
          <strong>${ui.escapeHtml(t('booking.unavailableTitle'))}</strong> ${ui.escapeHtml(err.message || '')}
          <div class="mt-2">
            <a href="rooms.html?${searchParams.toString()}" class="btn btn-primary btn-sm">${ui.escapeHtml(t('booking.searchAgain'))}</a>
          </div>
        </div>
      `;
    } else {
      ui.showAlert(elements.alert, 'danger', err.message || 'Could not complete booking.');
      if (err.errors) {
        ui.showFieldErrors(form, err.errors);
        const dateErr = err.errors.checkOutDate || err.errors.checkInDate;
        if (dateErr) {
          bookingPicker?.setError(Array.isArray(dateErr) ? dateErr.join(' ') : String(dateErr));
        }
      }
    }
  } finally {
    ui.setButtonBusy(submitBtn, false);
  }
}

function renderConfirmation(res) {
  elements.alert.innerHTML = '';
  const loc = localizeRoomType({ name: res.room?.roomTypeName || '' });

  elements.content.innerHTML = `
    <div class="card border-success">
      <div class="card-body p-4">
        <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
          <h2 class="h3 mb-0">${ui.escapeHtml(t('booking.confirmedTitle'))}</h2>
          ${ui.statusBadge(res.status)}
        </div>
        <p class="mb-3">${ui.escapeHtml(t('booking.confirmedCode'))} <strong class="fs-4 text-accent">${ui.escapeHtml(res.reservationCode)}</strong>.</p>
        <dl class="row mb-4">
          <dt class="col-sm-4 text-muted fw-normal">${ui.escapeHtml(t('booking.roomLabel'))}</dt>
          <dd class="col-sm-8">${ui.escapeHtml(res.room?.roomNumber)} (${ui.escapeHtml(loc.name)})</dd>
          <dt class="col-sm-4 text-muted fw-normal">${ui.escapeHtml(t('booking.datesLabel'))}</dt>
          <dd class="col-sm-8">${ui.escapeHtml(ui.formatDate(res.checkInDate))} – ${ui.escapeHtml(ui.formatDate(res.checkOutDate))} (${ui.escapeHtml(formatNights(res.nights))})</dd>
          <dt class="col-sm-4 text-muted fw-normal">${ui.escapeHtml(t('booking.guestsLabel'))}</dt>
          <dd class="col-sm-8">${ui.escapeHtml(formatGuestsLabel(res.numberOfGuests))}</dd>
          ${res.notes ? `<dt class="col-sm-4 text-muted fw-normal">${ui.escapeHtml(t('booking.notesLabel'))}</dt><dd class="col-sm-8">${ui.escapeHtml(res.notes)}</dd>` : ''}
          <dt class="col-sm-4 text-muted fw-normal">${ui.escapeHtml(t('booking.totalPrice'))}</dt>
          <dd class="col-sm-8 fw-bold tabular-nums">${ui.escapeHtml(ui.formatMoney(res.totalPrice))}</dd>
        </dl>
        <div class="d-flex flex-wrap gap-2">
          <a href="my-reservations.html" class="btn btn-primary">${ui.escapeHtml(t('booking.viewMy'))}</a>
          <a href="rooms.html" class="btn btn-outline-primary">${ui.escapeHtml(t('booking.browseMore'))}</a>
        </div>
      </div>
    </div>
  `;
}

init();
