import { api } from '../shared/api.js';
import * as auth from '../shared/auth.js';
import * as ui from '../shared/ui.js';
import * as layout from '../shared/layout.js';

const elements = {
  alert: document.getElementById('page-alert'),
  container: document.getElementById('my-reservations-container')
};

function getTodayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

async function init() {
  if (!auth.requireLogin()) {
    return;
  }

  layout.render({ activeKey: 'my-reservations', title: 'My Reservations' });

  elements.container.addEventListener('click', onTableClick);
  await loadReservations();
}

async function loadReservations() {
  elements.alert.innerHTML = '';
  ui.setLoading(elements.container, true);

  try {
    const reservations = await api.get('reservations/my');
    renderReservations(reservations);
  } catch (err) {
    elements.container.innerHTML = '';
    ui.showAlert(elements.alert, 'danger', err.message || 'Could not load your reservations.');
  } finally {
    ui.setLoading(elements.container, false);
  }
}

function renderReservations(reservations) {
  if (!reservations || reservations.length === 0) {
    ui.showEmpty(
      elements.container,
      'No reservations yet.',
      '<a href="rooms.html" class="btn btn-primary btn-sm">Find a room</a>'
    );
    return;
  }

  const todayIso = getTodayIso();

  const rowsHtml = reservations.map((res) => {
    const code = ui.escapeHtml(res.reservationCode);
    const roomNum = ui.escapeHtml(res.room?.roomNumber ?? '');
    const roomType = ui.escapeHtml(res.room?.roomTypeName ?? '');
    const canCancel = res.status === 'Confirmed' && res.checkInDate > todayIso;

    const actionHtml = canCancel
      ? `<button type="button" class="btn btn-outline-danger btn-sm" data-action="cancel" data-id="${res.id}" data-code="${code}">Cancel</button>`
      : '<span class="text-muted small">-</span>';

    return `
      <tr>
        <td class="fw-semibold">${code}</td>
        <td>
          <div>${roomType}</div>
          <div class="small text-muted">Room ${roomNum}</div>
        </td>
        <td>${ui.escapeHtml(ui.formatDate(res.checkInDate))}</td>
        <td>${ui.escapeHtml(ui.formatDate(res.checkOutDate))}</td>
        <td>${ui.statusBadge(res.status)}</td>
        <td class="text-end tabular-nums">${ui.escapeHtml(ui.formatMoney(res.totalPrice))}</td>
        <td class="text-end tabular-nums">${ui.escapeHtml(ui.formatMoney(res.totalPaid))}</td>
        <td class="text-end tabular-nums fw-semibold">${ui.escapeHtml(ui.formatMoney(res.balance))}</td>
        <td class="text-end">${actionHtml}</td>
      </tr>
    `;
  }).join('');

  elements.container.innerHTML = `
    <div class="card">
      <div class="card-body p-3 p-md-4">
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th scope="col">Code</th>
                <th scope="col">Room</th>
                <th scope="col">Check-in</th>
                <th scope="col">Check-out</th>
                <th scope="col">Status</th>
                <th scope="col" class="text-end">Total</th>
                <th scope="col" class="text-end">Paid</th>
                <th scope="col" class="text-end">Balance</th>
                <th scope="col" class="text-end">Action</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

async function onTableClick(event) {
  const button = event.target.closest('button[data-action="cancel"]');
  if (!button) {
    return;
  }

  const id = Number(button.dataset.id);
  const code = button.dataset.code || `#${id}`;

  const confirmed = await ui.confirm(`Cancel reservation ${code}?`, {
    title: 'Cancel Reservation',
    confirmText: 'Cancel Reservation',
    danger: true
  });

  if (!confirmed) {
    return;
  }

  elements.alert.innerHTML = '';
  ui.setButtonBusy(button, true);

  try {
    await api.put(`reservations/${id}/cancel`);
    ui.toast('success', `Reservation ${code} cancelled.`);
    await loadReservations();
  } catch (err) {
    ui.showAlert(elements.alert, 'danger', err.message || 'Could not cancel reservation.');
  } finally {
    ui.setButtonBusy(button, false);
  }
}

init();
