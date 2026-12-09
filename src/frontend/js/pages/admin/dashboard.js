import { api } from '../../shared/api.js';
import * as auth from '../../shared/auth.js';
import { localizeRoomTypeName, localizeVenueName, onLangChange, t } from '../../shared/i18n.js';
import * as ui from '../../shared/ui.js';
import * as layout from '../../shared/layout.js';

const elements = {
  title: document.getElementById('dashboard-title'),
  dateSubtitle: document.getElementById('dashboard-date-subtitle'),
  refreshBtn: document.getElementById('refresh-dashboard-btn'),
  newResLink: document.getElementById('new-reservation-link'),
  manageResLink: document.getElementById('manage-reservations-link'),
  viewRoomsLink: document.getElementById('view-rooms-link'),
  alert: document.getElementById('page-alert'),
  statsContainer: document.getElementById('dashboard-stats-container'),
  activityTitle: document.getElementById('activity-title'),
  activitySubtitle: document.getElementById('activity-subtitle'),
  activityViewAll: document.getElementById('activity-view-all'),
  activityContainer: document.getElementById('today-activity-container'),
  diningTodayTitle: document.getElementById('dining-today-title'),
  diningTodaySubtitle: document.getElementById('dining-today-subtitle'),
  diningTodayViewAll: document.getElementById('dining-today-view-all'),
  breakdownContainer: document.getElementById('room-breakdown-container'),
  diningContainer: document.getElementById('today-dining-container'),
  shortcutsTitle: document.getElementById('shortcuts-title'),
  shortcutsSubtitle: document.getElementById('shortcuts-subtitle'),
  shortcutArrivals: document.getElementById('shortcut-arrivals'),
  shortcutCheckedIn: document.getElementById('shortcut-checked-in'),
  shortcutDining: document.getElementById('shortcut-dining'),
  shortcutRooms: document.getElementById('shortcut-rooms'),
  quickLinks: document.getElementById('quick-links')
};

const ICONS = {
  arrival: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" y1="12" x2="3" y2="12"/></svg>',
  departure: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>',
  checkedIn: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><polyline points="16 11 18 13 22 9"/></svg>',
  payments: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>',
  available: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>',
  occupied: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 4v16"/><path d="M2 8h18a2 2 0 0 1 2 2v10"/><path d="M2 17h20"/><path d="M6 8v9"/></svg>',
  maintenance: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>',
  totalRooms: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01"/><path d="M16 6h.01"/><path d="M8 10h.01"/><path d="M16 10h.01"/><path d="M8 14h.01"/><path d="M16 14h.01"/></svg>',
  dining: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/></svg>',
  calendar: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
  users: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
  list: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>',
  layers: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>'
};

let lastData = null;

function setShortcutContent(el, iconSvg, text) {
  if (!el) return;
  el.innerHTML = `${iconSvg}<span>${ui.escapeHtml(text)}</span>`;
}

function applyStaticLabels() {
  if (elements.title) elements.title.textContent = t('admin.dashboard.title');
  if (elements.refreshBtn) elements.refreshBtn.textContent = t('admin.refresh');
  if (elements.newResLink) elements.newResLink.textContent = t('admin.res.newBtn');
  if (elements.manageResLink) elements.manageResLink.textContent = t('admin.dashboard.manageReservations');
  if (elements.viewRoomsLink) elements.viewRoomsLink.textContent = t('admin.dashboard.viewRooms');

  if (elements.activityTitle) elements.activityTitle.textContent = t('admin.dashboard.activity.title');
  if (elements.activitySubtitle) elements.activitySubtitle.textContent = t('admin.dashboard.activity.subtitle');
  if (elements.activityViewAll) elements.activityViewAll.textContent = t('admin.dashboard.activity.viewAll');

  if (elements.diningTodayTitle) elements.diningTodayTitle.textContent = t('admin.dashboard.diningToday.title');
  if (elements.diningTodaySubtitle) elements.diningTodaySubtitle.textContent = t('admin.dashboard.diningToday.subtitle');
  if (elements.diningTodayViewAll) elements.diningTodayViewAll.textContent = t('admin.dashboard.diningToday.viewAll');

  if (elements.shortcutsTitle) elements.shortcutsTitle.textContent = t('admin.dashboard.shortcutsTitle');
  if (elements.shortcutsSubtitle) elements.shortcutsSubtitle.textContent = t('admin.dashboard.shortcutsSubtitle');

  setShortcutContent(elements.shortcutArrivals, ICONS.calendar, t('admin.dashboard.shortcut.arrivals'));
  setShortcutContent(elements.shortcutCheckedIn, ICONS.list, t('admin.dashboard.shortcut.checkedIn'));
  setShortcutContent(elements.shortcutDining, ICONS.dining, t('admin.dashboard.shortcut.dining'));
  setShortcutContent(elements.shortcutRooms, ICONS.list, t('admin.dashboard.shortcut.rooms'));
  setShortcutContent(document.getElementById('shortcut-room-types'), ICONS.layers, t('admin.dashboard.shortcut.roomTypes'));
  setShortcutContent(document.getElementById('shortcut-users'), ICONS.users, t('admin.dashboard.shortcut.users'));

  if (lastData) {
    renderAll(lastData);
  } else if (elements.dateSubtitle) {
    elements.dateSubtitle.textContent = t('admin.dashboard.subtitle');
  }
}

async function init() {
  if (!auth.requireRole('Receptionist', 'Admin')) {
    return;
  }

  layout.render({ activeKey: 'dashboard', titleKey: 'nav.dashboard' });

  if (auth.hasRole('Admin') && elements.quickLinks) {
    elements.quickLinks.insertAdjacentHTML(
      'beforeend',
      `
        <a id="shortcut-room-types" href="room-types.html" class="shortcut-pill-btn"></a>
        <a id="shortcut-users" href="users.html" class="shortcut-pill-btn"></a>
      `
    );
  }

  applyStaticLabels();
  onLangChange(applyStaticLabels);

  elements.refreshBtn.addEventListener('click', loadDashboard);
  elements.activityContainer?.addEventListener('click', onActivityAction);
  elements.diningContainer?.addEventListener('click', onDiningAction);

  await loadDashboard();
}

async function loadDashboard() {
  elements.alert.innerHTML = '';
  ui.setLoading(elements.statsContainer, true);
  ui.setButtonBusy(elements.refreshBtn, true);

  try {
    const [summary, reservations, diningReservations] = await Promise.all([
      api.get('dashboard/summary'),
      api.get('reservations').catch(() => []),
      api.get('dining-reservations').catch(() => [])
    ]);

    lastData = {
      summary,
      reservations: Array.isArray(reservations) ? reservations : [],
      diningReservations: Array.isArray(diningReservations) ? diningReservations : []
    };

    renderAll(lastData);
  } catch (err) {
    elements.statsContainer.innerHTML = '';
    ui.showAlert(elements.alert, 'danger', err.message || 'Could not load dashboard summary.');
  } finally {
    ui.setLoading(elements.statsContainer, false);
    ui.setButtonBusy(elements.refreshBtn, false);
  }
}

function renderAll({ summary, reservations, diningReservations }) {
  elements.dateSubtitle.textContent = t('admin.dashboard.snapshotFor', { date: ui.formatDate(summary.today) });
  renderCards(summary);
  renderTodayActivity(summary, reservations);
  renderRoomBreakdown(summary);
  renderTodayDining(summary, diningReservations);
}

function renderCardMarkup(card) {
  const extraHtml = card.progress !== undefined
    ? `
      <div class="mt-2 pt-1">
        <div class="d-flex justify-content-between align-items-center small text-muted mb-1">
          <span>${ui.escapeHtml(card.progressLabel)}</span>
        </div>
        <div class="kpi-progress" role="progressbar" aria-valuenow="${card.progress}" aria-valuemin="0" aria-valuemax="100">
          <div class="kpi-progress-bar" style="width: ${card.progress}%"></div>
        </div>
      </div>
    `
    : '';

  return `
    <div class="col-12 col-sm-6 col-xl-3">
      <a href="${card.href}" class="kpi-card ${card.tone} h-100">
        <div class="card-body p-3 p-md-4 d-flex flex-column h-100">
          <div class="d-flex justify-content-between align-items-start gap-2 mb-2">
            <div class="stat-label">${ui.escapeHtml(card.label)}</div>
            <span class="kpi-icon-badge">${card.icon}</span>
          </div>
          <div class="stat-number mt-auto">${ui.escapeHtml(card.value)}</div>
          ${extraHtml}
        </div>
      </a>
    </div>
  `;
}

function renderCards(summary) {
  const occupancyRate = summary.totalRooms > 0
    ? Math.min(100, Math.round((summary.roomsOccupiedTonight / summary.totalRooms) * 100))
    : 0;

  const frontDeskRow = [
    {
      label: t('admin.dashboard.kpi.arrivals'),
      value: String(summary.arrivalsToday),
      tone: 'kpi-blue',
      icon: ICONS.arrival,
      href: 'reservations.html?status=Confirmed'
    },
    {
      label: t('admin.dashboard.kpi.departures'),
      value: String(summary.departuresToday),
      tone: 'kpi-amber',
      icon: ICONS.departure,
      href: 'reservations.html?status=CheckedIn'
    },
    {
      label: t('admin.dashboard.kpi.checkedIn'),
      value: String(summary.currentlyCheckedIn),
      tone: 'kpi-green',
      icon: ICONS.checkedIn,
      href: 'reservations.html?status=CheckedIn'
    },
    {
      label: t('admin.dashboard.kpi.payments'),
      value: ui.formatMoney(summary.paymentsCollectedToday),
      tone: 'kpi-gold',
      icon: ICONS.payments,
      href: 'reservations.html'
    }
  ];

  const inventoryRow = [
    {
      label: t('admin.dashboard.kpi.available'),
      value: String(summary.roomsAvailableTonight),
      tone: 'kpi-green',
      icon: ICONS.available,
      href: 'rooms.html?status=Available'
    },
    {
      label: t('admin.dashboard.kpi.occupied'),
      value: String(summary.roomsOccupiedTonight),
      tone: 'kpi-blue',
      icon: ICONS.occupied,
      href: 'reservations.html?status=CheckedIn'
    },
    {
      label: t('admin.dashboard.kpi.maintenance'),
      value: String(summary.roomsInMaintenance),
      tone: 'kpi-amber',
      icon: ICONS.maintenance,
      href: 'rooms.html?status=Maintenance'
    },
    {
      label: t('admin.dashboard.kpi.totalRooms'),
      value: String(summary.totalRooms),
      tone: 'kpi-navy',
      icon: ICONS.totalRooms,
      href: 'rooms.html',
      progress: occupancyRate,
      progressLabel: t('admin.dashboard.occupancyLabel', { rate: occupancyRate })
    }
  ];

  elements.statsContainer.innerHTML = `
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
      <div class="dashboard-row-label">${ui.escapeHtml(t('admin.dashboard.rowFrontDesk'))}</div>
      <a href="reservations.html?status=Confirmed" class="badge rounded-pill text-bg-light border text-dark text-decoration-none px-3 py-2">
        ${ui.escapeHtml(t('admin.dashboard.upcomingChip', { count: summary.upcomingConfirmed }))}
      </a>
    </div>
    <div class="row g-3 mb-4">
      ${frontDeskRow.map(renderCardMarkup).join('')}
    </div>

    <div class="dashboard-row-label mb-2">${ui.escapeHtml(t('admin.dashboard.rowInventory'))}</div>
    <div class="row g-3">
      ${inventoryRow.map(renderCardMarkup).join('')}
    </div>
  `;
}

function renderTodayActivity(summary, reservations) {
  if (!elements.activityContainer) return;

  const todayIso = String(summary.today || '').slice(0, 10);
  const rows = [];

  for (const res of reservations) {
    const checkIn = String(res.checkInDate || '').slice(0, 10);
    const checkOut = String(res.checkOutDate || '').slice(0, 10);
    if (res.status === 'Confirmed' && checkIn === todayIso) {
      rows.push({ kind: 'arrival', res });
    } else if (res.status === 'CheckedIn' && checkOut === todayIso) {
      rows.push({ kind: 'departure', res });
    }
  }

  if (rows.length === 0) {
    ui.showEmpty(elements.activityContainer, t('admin.dashboard.activity.empty'), '');
    return;
  }

  const rowsHtml = rows.map(({ kind, res }) => {
    const code = ui.escapeHtml(res.reservationCode);
    const guestName = ui.escapeHtml(res.guest?.fullName ?? '');
    const roomNum = ui.escapeHtml(res.room?.roomNumber ?? '');
    const roomType = ui.escapeHtml(localizeRoomTypeName(res.room?.roomTypeName ?? ''));
    const moveTag = kind === 'arrival'
      ? `<span class="badge status-badge status-confirmed">${ui.escapeHtml(t('admin.dashboard.activity.arrivalTag'))}</span>`
      : `<span class="badge status-badge status-maintenance">${ui.escapeHtml(t('admin.dashboard.activity.departureTag'))}</span>`;
    const actionBtn = kind === 'arrival'
      ? `<button type="button" class="btn btn-sm btn-primary" data-dash-action="check-in" data-id="${res.id}" data-code="${code}">${ui.escapeHtml(t('admin.res.action.checkIn'))}</button>`
      : `<button type="button" class="btn btn-sm btn-outline-danger" data-dash-action="check-out" data-id="${res.id}" data-code="${code}">${ui.escapeHtml(t('admin.res.action.checkOut'))}</button>`;

    return `
      <tr>
        <td>
          <div class="fw-semibold">${guestName}</div>
          <div class="small text-muted">${code}</div>
        </td>
        <td>
          <div>${ui.escapeHtml(t('admin.res.roomLabel', { number: roomNum }))}</div>
          <div class="small text-muted">${roomType}</div>
        </td>
        <td>${moveTag}</td>
        <td>${ui.statusBadge(res.status)}</td>
        <td class="text-end">${actionBtn}</td>
      </tr>
    `;
  }).join('');

  elements.activityContainer.innerHTML = `
    <div class="table-responsive">
      <table class="table table-hover align-middle mb-0">
        <thead>
          <tr>
            <th scope="col">${ui.escapeHtml(t('admin.res.col.guest'))}</th>
            <th scope="col">${ui.escapeHtml(t('admin.res.col.room'))}</th>
            <th scope="col">${ui.escapeHtml(t('admin.dashboard.activity.colType'))}</th>
            <th scope="col">${ui.escapeHtml(t('admin.res.col.status'))}</th>
            <th scope="col" class="text-end">${ui.escapeHtml(t('admin.res.col.actions'))}</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>
  `;
}

function renderRoomBreakdown(summary) {
  if (!elements.breakdownContainer) return;
  const total = Math.max(0, Number(summary.totalRooms) || 0);
  const avail = Math.max(0, Number(summary.roomsAvailableTonight) || 0);
  const occ = Math.max(0, Number(summary.roomsOccupiedTonight) || 0);
  const maint = Math.max(0, Number(summary.roomsInMaintenance) || 0);

  const availPct = total > 0 ? Math.round((avail / total) * 100) : 0;
  const occPct = total > 0 ? Math.round((occ / total) * 100) : 0;
  const maintPct = total > 0 ? Math.max(0, 100 - availPct - occPct) : 0;

  elements.breakdownContainer.innerHTML = `
    <div class="p-3 rounded-3 border bg-light bg-opacity-50">
      <div class="d-flex justify-content-between align-items-center mb-2">
        <span class="small fw-semibold text-dark">${ui.escapeHtml(t('admin.dashboard.breakdown.title'))}</span>
        <span class="small text-muted tabular-nums">${occ} / ${total}</span>
      </div>
      <div class="room-breakdown-bar mb-2" aria-label="${ui.escapeHtml(t('admin.dashboard.breakdown.title'))}">
        <div class="room-seg-available" style="width: ${availPct}%"></div>
        <div class="room-seg-occupied" style="width: ${occPct}%"></div>
        <div class="room-seg-maintenance" style="width: ${maintPct}%"></div>
      </div>
      <div class="d-flex flex-wrap gap-3 small text-muted">
        <span class="d-inline-flex align-items-center gap-1">
          <span class="breakdown-dot room-seg-available"></span>
          <span>${ui.escapeHtml(t('admin.dashboard.breakdown.available'))}: <strong class="text-dark">${avail}</strong></span>
        </span>
        <span class="d-inline-flex align-items-center gap-1">
          <span class="breakdown-dot room-seg-occupied"></span>
          <span>${ui.escapeHtml(t('admin.dashboard.breakdown.occupied'))}: <strong class="text-dark">${occ}</strong></span>
        </span>
        <span class="d-inline-flex align-items-center gap-1">
          <span class="breakdown-dot room-seg-maintenance"></span>
          <span>${ui.escapeHtml(t('admin.dashboard.breakdown.maintenance'))}: <strong class="text-dark">${maint}</strong></span>
        </span>
      </div>
    </div>
  `;
}

function renderTodayDining(summary, diningReservations) {
  if (!elements.diningContainer) return;

  const todayIso = String(summary.today || '').slice(0, 10);
  const items = diningReservations
    .filter((d) => String(d.reservationDate || '').slice(0, 10) === todayIso && d.status !== 'Cancelled')
    .sort((a, b) => String(a.reservationTime || '').localeCompare(String(b.reservationTime || '')));

  if (items.length === 0) {
    ui.showEmpty(elements.diningContainer, t('admin.dashboard.diningToday.empty'), '');
    return;
  }

  const listHtml = items.slice(0, 5).map((item) => {
    const code = ui.escapeHtml(item.reservationCode);
    const venue = ui.escapeHtml(localizeVenueName(item.venueId, item.venueName));
    const quickBtn = item.status === 'Confirmed'
      ? `<button type="button" class="btn btn-sm btn-primary" data-dining-action="seat" data-id="${item.id}" data-code="${code}">${ui.escapeHtml(t('dining.action.seat'))}</button>`
      : item.status === 'Seated'
        ? `<button type="button" class="btn btn-sm btn-outline-primary" data-dining-action="complete" data-id="${item.id}" data-code="${code}">${ui.escapeHtml(t('dining.action.complete'))}</button>`
        : '';

    return `
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 py-2 border-bottom">
        <div>
          <div class="fw-semibold small">${ui.escapeHtml(item.guestName)} · <span class="tabular-nums">${ui.escapeHtml(item.reservationTime)}</span></div>
          <div class="small text-muted">${venue} · ${ui.escapeHtml(t('dining.col.party'))}: ${item.partySize}</div>
        </div>
        <div class="d-inline-flex align-items-center gap-2">
          ${ui.statusBadge(item.status)}
          ${quickBtn}
        </div>
      </div>
    `;
  }).join('');

  elements.diningContainer.innerHTML = `<div>${listHtml}</div>`;
}

async function onActivityAction(event) {
  const button = event.target.closest('button[data-dash-action]');
  if (!button) return;

  const action = button.dataset.dashAction;
  const id = Number(button.dataset.id);
  const code = button.dataset.code || `#${id}`;
  const isCheckIn = action === 'check-in';

  const confirmed = await ui.confirm(
    t(isCheckIn ? 'admin.res.confirmCheckInMsg' : 'admin.res.confirmCheckOutMsg', { code }),
    {
      title: t(isCheckIn ? 'admin.res.confirmCheckInTitle' : 'admin.res.confirmCheckOutTitle'),
      confirmText: t(isCheckIn ? 'admin.res.action.checkIn' : 'admin.res.action.checkOut'),
      danger: !isCheckIn
    }
  );
  if (!confirmed) return;

  elements.alert.innerHTML = '';
  ui.setButtonBusy(button, true);

  try {
    await api.put(`reservations/${id}/${action}`);
    ui.toast('success', t(isCheckIn ? 'admin.res.checkInSuccess' : 'admin.res.checkOutSuccess', { code }));
    await loadDashboard();
  } catch (err) {
    ui.showAlert(elements.alert, 'danger', err.message || 'Action failed.');
  } finally {
    ui.setButtonBusy(button, false);
  }
}

async function onDiningAction(event) {
  const button = event.target.closest('button[data-dining-action]');
  if (!button) return;

  const action = button.dataset.diningAction;
  const id = Number(button.dataset.id);
  const code = button.dataset.code || `#${id}`;

  elements.alert.innerHTML = '';
  ui.setButtonBusy(button, true);

  try {
    await api.put(`dining-reservations/${id}/${action}`);
    const toastKey = action === 'seat' ? 'dining.seatSuccess' : 'dining.completeSuccess';
    ui.toast('success', t(toastKey, { code }));
    await loadDashboard();
  } catch (err) {
    ui.showAlert(elements.alert, 'danger', err.message || 'Could not update dining reservation.');
  } finally {
    ui.setButtonBusy(button, false);
  }
}

init();
