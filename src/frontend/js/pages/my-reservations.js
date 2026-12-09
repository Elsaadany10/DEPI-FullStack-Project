import { api } from '../shared/api.js';
import * as auth from '../shared/auth.js';
import { localizeRoomType, localizeVenueName, onLangChange, t } from '../shared/i18n.js';
import * as layout from '../shared/layout.js';
import * as ui from '../shared/ui.js';

const elements = {
  title: document.getElementById('my-res-title'),
  subtitle: document.getElementById('my-res-subtitle'),
  bookBtn: document.getElementById('my-res-book-btn'),
  diningHeading: document.getElementById('my-dining-heading'),
  diningExploreBtn: document.getElementById('my-dining-explore-btn'),
  alert: document.getElementById('page-alert'),
  container: document.getElementById('my-reservations-container'),
  diningContainer: document.getElementById('my-dining-container')
};

let cachedReservations = null;
let cachedDining = null;

function getTodayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function renderStaticTexts() {
  elements.title.textContent = t('myRes.title');
  elements.subtitle.textContent = t('myRes.subtitle');
  elements.bookBtn.textContent = t('myRes.bookNew');
  elements.diningHeading.textContent = t('dining.myTitle');
  elements.diningExploreBtn.textContent = t('dining.exploreDining');
}

async function init() {
  if (!auth.requireLogin()) {
    return;
  }

  layout.render({ activeKey: 'my-reservations', titleKey: 'myRes.title' });
  renderStaticTexts();

  elements.container.addEventListener('click', onRoomTableClick);
  elements.diningContainer.addEventListener('click', onDiningTableClick);

  onLangChange(() => {
    renderStaticTexts();
    if (cachedReservations !== null) {
      renderReservations(cachedReservations);
    }
    if (cachedDining !== null) {
      renderDiningReservations(cachedDining);
    }
  });

  await loadAll();
}

async function loadAll() {
  elements.alert.innerHTML = '';
  ui.setLoading(elements.container, true);
  ui.setLoading(elements.diningContainer, true);

  try {
    const [roomsList, diningList] = await Promise.all([
      api.get('reservations/my'),
      api.get('dining-reservations/my')
    ]);
    cachedReservations = roomsList;
    cachedDining = diningList;
    renderReservations(cachedReservations);
    renderDiningReservations(cachedDining);
  } catch (err) {
    elements.container.innerHTML = '';
    elements.diningContainer.innerHTML = '';
    ui.showAlert(elements.alert, 'danger', err.message || 'Could not load your reservations.');
  } finally {
    ui.setLoading(elements.container, false);
    ui.setLoading(elements.diningContainer, false);
  }
}

function renderReservations(reservations) {
  if (!reservations || reservations.length === 0) {
    ui.showEmpty(
      elements.container,
      t('myRes.empty'),
      `<a href="rooms.html" class="btn btn-primary btn-sm">${ui.escapeHtml(t('myRes.findRoom'))}</a>`
    );
    return;
  }

  const todayIso = getTodayIso();

  const rowsHtml = reservations.map((res) => {
    const code = ui.escapeHtml(res.reservationCode);
    const roomNum = ui.escapeHtml(res.room?.roomNumber ?? '');
    const loc = localizeRoomType({ name: res.room?.roomTypeName ?? '' });
    const checkInIso = String(res.checkInDate || '').slice(0, 10);
    const canCancel = res.status === 'Confirmed' && (auth.isStaff() || checkInIso >= todayIso);

    const actionHtml = canCancel
      ? `<button type="button" class="btn btn-outline-danger btn-sm" data-action="cancel" data-id="${res.id}" data-code="${code}">${ui.escapeHtml(t('myRes.cancelBtn'))}</button>`
      : '<span class="text-muted small">-</span>';

    return `
      <tr>
        <td class="fw-semibold">${code}</td>
        <td>
          <div>${ui.escapeHtml(loc.name)}</div>
          <div class="small text-muted">#${roomNum}</div>
        </td>
        <td>${ui.escapeHtml(ui.formatDate(res.checkInDate))}</td>
        <td>${ui.escapeHtml(ui.formatDate(res.checkOutDate))}</td>
        <td>${ui.statusBadge(res.status)}</td>
        <td class="notes-cell">${ui.escapeHtml(res.notes || '-')}</td>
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
                <th scope="col">${ui.escapeHtml(t('myRes.col.code'))}</th>
                <th scope="col">${ui.escapeHtml(t('myRes.col.room'))}</th>
                <th scope="col">${ui.escapeHtml(t('myRes.col.checkIn'))}</th>
                <th scope="col">${ui.escapeHtml(t('myRes.col.checkOut'))}</th>
                <th scope="col">${ui.escapeHtml(t('myRes.col.status'))}</th>
                <th scope="col">${ui.escapeHtml(t('myRes.col.notes'))}</th>
                <th scope="col" class="text-end">${ui.escapeHtml(t('myRes.col.total'))}</th>
                <th scope="col" class="text-end">${ui.escapeHtml(t('myRes.col.paid'))}</th>
                <th scope="col" class="text-end">${ui.escapeHtml(t('myRes.col.balance'))}</th>
                <th scope="col" class="text-end">${ui.escapeHtml(t('myRes.col.action'))}</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

function renderDiningReservations(items) {
  if (!items || items.length === 0) {
    ui.showEmpty(
      elements.diningContainer,
      t('dining.myEmpty'),
      `<a href="index.html#dining" class="btn btn-outline-primary btn-sm">${ui.escapeHtml(t('dining.exploreDining'))}</a>`
    );
    return;
  }

  const rowsHtml = items.map((item) => {
    const code = ui.escapeHtml(item.reservationCode);
    const venueLabel = ui.escapeHtml(localizeVenueName(item.venueId, item.venueName));
    const canCancel = item.status === 'Confirmed';

    const actionHtml = canCancel
      ? `<button type="button" class="btn btn-outline-danger btn-sm" data-dining-cancel data-id="${item.id}" data-code="${code}">${ui.escapeHtml(t('myRes.cancelBtn'))}</button>`
      : '<span class="text-muted small">-</span>';

    return `
      <tr>
        <td class="fw-semibold">${code}</td>
        <td>${venueLabel}</td>
        <td>${ui.escapeHtml(ui.formatDate(item.reservationDate))}</td>
        <td class="tabular-nums">${ui.escapeHtml(item.reservationTime)}</td>
        <td class="text-end tabular-nums">${item.partySize}</td>
        <td>${ui.statusBadge(item.status)}</td>
        <td class="notes-cell">${ui.escapeHtml(item.notes || '-')}</td>
        <td class="text-end">${actionHtml}</td>
      </tr>
    `;
  }).join('');

  elements.diningContainer.innerHTML = `
    <div class="card">
      <div class="card-body p-3 p-md-4">
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th scope="col">${ui.escapeHtml(t('myRes.col.code'))}</th>
                <th scope="col">${ui.escapeHtml(t('dining.col.venue'))}</th>
                <th scope="col">${ui.escapeHtml(t('dining.col.date'))}</th>
                <th scope="col">${ui.escapeHtml(t('dining.col.time'))}</th>
                <th scope="col" class="text-end">${ui.escapeHtml(t('dining.col.party'))}</th>
                <th scope="col">${ui.escapeHtml(t('myRes.col.status'))}</th>
                <th scope="col">${ui.escapeHtml(t('dining.col.notes'))}</th>
                <th scope="col" class="text-end">${ui.escapeHtml(t('myRes.col.action'))}</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

async function onRoomTableClick(event) {
  const button = event.target.closest('button[data-action="cancel"]');
  if (!button) {
    return;
  }

  const id = Number(button.dataset.id);
  const code = button.dataset.code || `#${id}`;

  const confirmed = await ui.confirm(t('myRes.cancelPrompt', { code }), {
    title: t('myRes.cancelTitle'),
    confirmText: t('myRes.cancelBtn'),
    danger: true
  });

  if (!confirmed) {
    return;
  }

  elements.alert.innerHTML = '';
  ui.setButtonBusy(button, true);

  try {
    await api.put(`reservations/${id}/cancel`);
    ui.toast('success', t('myRes.cancelSuccess', { code }));
    await loadAll();
  } catch (err) {
    ui.showAlert(elements.alert, 'danger', err.message || 'Could not cancel reservation.');
  } finally {
    ui.setButtonBusy(button, false);
  }
}

async function onDiningTableClick(event) {
  const button = event.target.closest('button[data-dining-cancel]');
  if (!button) {
    return;
  }

  const id = Number(button.dataset.id);
  const code = button.dataset.code || `#${id}`;

  const confirmed = await ui.confirm(t('dining.cancelPrompt', { code }), {
    title: t('myRes.cancelTitle'),
    confirmText: t('myRes.cancelBtn'),
    danger: true
  });

  if (!confirmed) {
    return;
  }

  elements.alert.innerHTML = '';
  ui.setButtonBusy(button, true);

  try {
    await api.put(`dining-reservations/${id}/cancel`);
    ui.toast('success', t('dining.cancelSuccess', { code }));
    await loadAll();
  } catch (err) {
    ui.showAlert(elements.alert, 'danger', err.message || 'Could not cancel dining reservation.');
  } finally {
    ui.setButtonBusy(button, false);
  }
}

init();
