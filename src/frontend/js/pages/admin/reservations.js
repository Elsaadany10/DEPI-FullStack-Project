import { api } from '../../shared/api.js';
import * as auth from '../../shared/auth.js';
import * as ui from '../../shared/ui.js';
import * as layout from '../../shared/layout.js';

const elements = {
  pageAlert: document.getElementById('page-alert'),
  filterForm: document.getElementById('filter-form'),
  filterStatus: document.getElementById('filter-status'),
  filterFrom: document.getElementById('filter-from'),
  filterTo: document.getElementById('filter-to'),
  filterSearch: document.getElementById('filter-search'),
  filterResetBtn: document.getElementById('filter-reset-btn'),
  reservationsContainer: document.getElementById('reservations-container'),
  modalElement: document.getElementById('reservation-modal'),
  modalTitle: document.getElementById('reservation-modal-title'),
  modalAlert: document.getElementById('modal-alert'),
  modalDetails: document.getElementById('modal-details-container'),
  modalPayments: document.getElementById('modal-payments-container'),
  paymentSection: document.getElementById('record-payment-section'),
  paymentForm: document.getElementById('payment-form'),
  paymentAmount: document.getElementById('payment-amount'),
  paymentMethod: document.getElementById('payment-method'),
  paymentNotes: document.getElementById('payment-notes'),
  paymentSubmitBtn: document.getElementById('payment-submit-btn')
};

let detailsModal = null;
let activeReservationId = null;

async function init() {
  if (!auth.requireRole('Receptionist', 'Admin')) {
    return;
  }

  layout.render({ activeKey: 'reservations', title: 'Reservations' });

  const initialParams = new URLSearchParams(window.location.search);
  const initialStatus = initialParams.get('status');
  if (initialStatus) {
    elements.filterStatus.value = initialStatus;
  }

  if (window.bootstrap?.Modal && elements.modalElement) {
    detailsModal = new window.bootstrap.Modal(elements.modalElement);
  }

  bindEvents();
  await loadReservations();
}

function bindEvents() {
  elements.filterForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    await loadReservations();
  });

  elements.filterResetBtn.addEventListener('click', async () => {
    elements.filterForm.reset();
    await loadReservations();
  });

  elements.reservationsContainer.addEventListener('click', async (event) => {
    const button = event.target.closest('button[data-action]');
    if (!button) {
      return;
    }

    const action = button.dataset.action;
    const id = Number(button.dataset.id);
    const code = button.dataset.code || `#${id}`;

    if (action === 'details') {
      await openDetailsModal(id);
    } else if (action === 'check-in') {
      await handleStatusAction(id, code, 'check-in', 'Check in', button);
    } else if (action === 'check-out') {
      await handleStatusAction(id, code, 'check-out', 'Check out', button);
    } else if (action === 'cancel') {
      await handleStatusAction(id, code, 'cancel', 'Cancel', button);
    }
  });

  elements.paymentForm.addEventListener('submit', onSubmitPayment);
}

function getFilterQuery() {
  const query = {};
  if (elements.filterStatus.value) {
    query.status = elements.filterStatus.value;
  }
  if (elements.filterFrom.value) {
    query.checkInFrom = elements.filterFrom.value;
  }
  if (elements.filterTo.value) {
    query.checkInTo = elements.filterTo.value;
  }
  const search = elements.filterSearch.value.trim();
  if (search) {
    query.search = search;
  }
  return query;
}

async function loadReservations() {
  elements.pageAlert.innerHTML = '';
  ui.setLoading(elements.reservationsContainer, true);

  try {
    const list = await api.get('reservations', getFilterQuery());
    renderReservationsTable(list);
  } catch (err) {
    elements.reservationsContainer.innerHTML = '';
    ui.showAlert(elements.pageAlert, 'danger', err.message || 'Failed to load reservations.');
  } finally {
    ui.setLoading(elements.reservationsContainer, false);
  }
}

function renderReservationsTable(reservations) {
  if (!reservations || reservations.length === 0) {
    ui.showEmpty(elements.reservationsContainer, 'No reservations match the selected filters.', '');
    return;
  }

  const rowsHtml = reservations.map((res) => {
    const code = ui.escapeHtml(res.reservationCode);
    const guestName = ui.escapeHtml(res.guest?.fullName ?? '');
    const guestEmail = ui.escapeHtml(res.guest?.email ?? '');
    const roomNum = ui.escapeHtml(res.room?.roomNumber ?? '');
    const roomType = ui.escapeHtml(res.room?.roomTypeName ?? '');

    const actions = [
      `<button type="button" class="btn btn-sm btn-outline-primary" data-action="details" data-id="${res.id}" data-code="${code}">Details</button>`
    ];

    if (res.status === 'Confirmed') {
      actions.push(
        `<button type="button" class="btn btn-sm btn-primary" data-action="check-in" data-id="${res.id}" data-code="${code}">Check in</button>`,
        `<button type="button" class="btn btn-sm btn-outline-danger" data-action="cancel" data-id="${res.id}" data-code="${code}">Cancel</button>`
      );
    } else if (res.status === 'CheckedIn') {
      actions.push(
        `<button type="button" class="btn btn-sm btn-outline-danger" data-action="check-out" data-id="${res.id}" data-code="${code}">Check out</button>`
      );
    }

    return `
      <tr>
        <td class="fw-semibold">${code}</td>
        <td>
          <div>${guestName}</div>
          <div class="small text-muted">${guestEmail}</div>
        </td>
        <td>
          <div>Room ${roomNum}</div>
          <div class="small text-muted">${roomType}</div>
        </td>
        <td>${ui.escapeHtml(ui.formatDate(res.checkInDate))}</td>
        <td>${ui.escapeHtml(ui.formatDate(res.checkOutDate))}</td>
        <td>${ui.statusBadge(res.status)}</td>
        <td class="text-end">${ui.escapeHtml(ui.formatMoney(res.totalPrice))}</td>
        <td class="text-end">${ui.escapeHtml(ui.formatMoney(res.balance))}</td>
        <td class="text-end">
          <div class="d-inline-flex flex-wrap gap-1 justify-content-end">
            ${actions.join('')}
          </div>
        </td>
      </tr>
    `;
  }).join('');

  elements.reservationsContainer.innerHTML = `
    <div class="table-responsive">
      <table class="table table-hover align-middle mb-0">
        <thead>
          <tr>
            <th scope="col">Code</th>
            <th scope="col">Guest</th>
            <th scope="col">Room</th>
            <th scope="col">Check-in</th>
            <th scope="col">Check-out</th>
            <th scope="col">Status</th>
            <th scope="col" class="text-end">Total</th>
            <th scope="col" class="text-end">Balance</th>
            <th scope="col" class="text-end">Actions</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>
  `;
}

async function handleStatusAction(id, code, endpointAction, label, button) {
  const isDestructive = endpointAction === 'cancel' || endpointAction === 'check-out';
  const confirmed = await ui.confirm(`${label} reservation ${code}?`, {
    title: `${label} Reservation`,
    confirmText: label,
    danger: isDestructive
  });

  if (!confirmed) {
    return;
  }

  elements.pageAlert.innerHTML = '';
  ui.setButtonBusy(button, true);

  try {
    await api.put(`reservations/${id}/${endpointAction}`);
    ui.toast('success', `Reservation ${code} updated.`);
    await loadReservations();
  } catch (err) {
    ui.showAlert(elements.pageAlert, 'danger', err.message || `Could not ${label.toLowerCase()} reservation.`);
  } finally {
    ui.setButtonBusy(button, false);
  }
}

async function openDetailsModal(id) {
  activeReservationId = id;
  elements.modalAlert.innerHTML = '';
  ui.clearFieldErrors(elements.paymentForm);
  elements.paymentForm.classList.remove('was-validated');
  elements.paymentForm.reset();

  ui.setLoading(elements.modalDetails, true);
  elements.modalPayments.innerHTML = '';
  detailsModal?.show();

  try {
    const [reservation, paymentSummary] = await Promise.all([
      api.get(`reservations/${id}`),
      api.get(`reservations/${id}/payments`)
    ]);

    renderModalDetails(reservation);
    renderModalPayments(reservation, paymentSummary);
  } catch (err) {
    elements.modalDetails.innerHTML = '';
    ui.showAlert(elements.modalAlert, 'danger', err.message || 'Failed to load reservation details.');
  } finally {
    ui.setLoading(elements.modalDetails, false);
  }
}

function renderModalDetails(res) {
  const code = ui.escapeHtml(res.reservationCode);
  elements.modalTitle.textContent = `Reservation ${res.reservationCode}`;

  const notesHtml = res.notes
    ? `<div class="col-12"><strong>Notes:</strong> ${ui.escapeHtml(res.notes)}</div>`
    : '';

  elements.modalDetails.innerHTML = `
    <div class="d-flex justify-content-between align-items-center mb-3">
      <span class="fw-semibold fs-5">${code}</span>
      ${ui.statusBadge(res.status)}
    </div>
    <div class="row g-3">
      <div class="col-12 col-md-6">
        <div class="small text-muted">Guest</div>
        <div class="fw-semibold">${ui.escapeHtml(res.guest?.fullName ?? '')}</div>
        <div class="small">${ui.escapeHtml(res.guest?.email ?? '')}</div>
        <div class="small">${ui.escapeHtml(res.guest?.phone ?? 'No phone')}</div>
      </div>
      <div class="col-12 col-md-6">
        <div class="small text-muted">Room &amp; Stay</div>
        <div class="fw-semibold">Room ${ui.escapeHtml(res.room?.roomNumber ?? '')} (${ui.escapeHtml(res.room?.roomTypeName ?? '')})</div>
        <div class="small">${ui.escapeHtml(ui.formatDate(res.checkInDate))} to ${ui.escapeHtml(ui.formatDate(res.checkOutDate))} (${res.nights} nights, ${res.numberOfGuests} guests)</div>
      </div>
      <div class="col-4">
        <div class="small text-muted">Total Price</div>
        <div class="fw-semibold">${ui.escapeHtml(ui.formatMoney(res.totalPrice))}</div>
      </div>
      <div class="col-4">
        <div class="small text-muted">Total Paid</div>
        <div class="fw-semibold">${ui.escapeHtml(ui.formatMoney(res.totalPaid))}</div>
      </div>
      <div class="col-4">
        <div class="small text-muted">Balance</div>
        <div class="fw-semibold">${ui.escapeHtml(ui.formatMoney(res.balance))}</div>
      </div>
      ${notesHtml}
    </div>
  `;
}

function renderModalPayments(reservation, paymentSummary) {
  const payments = paymentSummary?.payments ?? [];

  if (payments.length === 0) {
    ui.showEmpty(elements.modalPayments, 'No payments recorded yet.', '');
  } else {
    const rowsHtml = payments.map((p) => `
      <tr>
        <td>${ui.escapeHtml(ui.formatDate(p.paidAt))}</td>
        <td>${ui.escapeHtml(p.method)}</td>
        <td class="text-end">${ui.escapeHtml(ui.formatMoney(p.amount))}</td>
        <td>${ui.escapeHtml(p.recordedBy?.fullName ?? '')}</td>
        <td>${ui.escapeHtml(p.notes ?? '')}</td>
      </tr>
    `).join('');

    elements.modalPayments.innerHTML = `
      <div class="table-responsive">
        <table class="table table-sm table-hover align-middle mb-0">
          <thead>
            <tr>
              <th scope="col">Date</th>
              <th scope="col">Method</th>
              <th scope="col" class="text-end">Amount</th>
              <th scope="col">Recorded By</th>
              <th scope="col">Notes</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
    `;
  }

  const canRecordPayment = reservation.status !== 'Cancelled' && Number(paymentSummary.balance) > 0;
  elements.paymentSection.classList.toggle('d-none', !canRecordPayment);
  if (canRecordPayment) {
    elements.paymentAmount.max = String(paymentSummary.balance);
  }
}

async function onSubmitPayment(event) {
  event.preventDefault();
  elements.modalAlert.innerHTML = '';
  ui.clearFieldErrors(elements.paymentForm);
  elements.paymentForm.classList.add('was-validated');

  if (!elements.paymentForm.checkValidity() || !activeReservationId) {
    return;
  }

  const payload = {
    amount: Number(elements.paymentAmount.value),
    method: elements.paymentMethod.value,
    notes: elements.paymentNotes.value.trim() || null
  };

  ui.setButtonBusy(elements.paymentSubmitBtn, true);

  try {
    await api.post(`reservations/${activeReservationId}/payments`, payload);
    ui.toast('success', 'Payment recorded.');
    await openDetailsModal(activeReservationId);
    await loadReservations();
  } catch (err) {
    ui.showAlert(elements.modalAlert, 'danger', err.message || 'Could not record payment.');
    if (err.errors) {
      ui.showFieldErrors(elements.paymentForm, err.errors);
    }
  } finally {
    ui.setButtonBusy(elements.paymentSubmitBtn, false);
  }
}

init();
