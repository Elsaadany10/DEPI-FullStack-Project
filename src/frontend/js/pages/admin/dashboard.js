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
  rangeTodayBtn: document.getElementById('dash-range-today'),
  rangeLast7Btn: document.getElementById('dash-range-last7'),
  rangeMonthBtn: document.getElementById('dash-range-month'),
  dateLabel: document.getElementById('dash-date-label'),
  dateInput: document.getElementById('dash-date-input'),
  alert: document.getElementById('page-alert'),
  statsContainer: document.getElementById('dashboard-stats-container'),
  activityTitle: document.getElementById('activity-title'),
  activitySubtitle: document.getElementById('activity-subtitle'),
  activityViewAll: document.getElementById('activity-view-all'),
  activityContainer: document.getElementById('today-activity-container'),
  diningTodayTitle: document.getElementById('dining-today-title'),
  diningTodaySubtitle: document.getElementById('dining-today-subtitle'),
  diningTodayViewAll: document.getElementById('dining-today-view-all'),
  diningContainer: document.getElementById('today-dining-container'),
  recentTitle: document.getElementById('recent-past-title'),
  recentSubtitle: document.getElementById('recent-past-subtitle'),
  recentTabPast: document.getElementById('recent-tab-past'),
  recentTabRange: document.getElementById('recent-tab-range'),
  recentViewAll: document.getElementById('recent-past-view-all'),
  recentContainer: document.getElementById('recent-past-container'),
  shortcutsTitle: document.getElementById('shortcuts-title'),
  shortcutsSubtitle: document.getElementById('shortcuts-subtitle'),
  shortcutArrivals: document.getElementById('shortcut-arrivals'),
  shortcutCheckedIn: document.getElementById('shortcut-checked-in'),
  shortcutDining: document.getElementById('shortcut-dining'),
  shortcutRooms: document.getElementById('shortcut-rooms'),
  quickLinks: document.getElementById('quick-links')
};

const ICONS = {
  frontDesk: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><polyline points="16 11 18 13 22 9"/></svg>',
  available: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>',
  occupancy: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01"/><path d="M16 6h.01"/><path d="M8 10h.01"/><path d="M16 10h.01"/><path d="M8 14h.01"/><path d="M16 14h.01"/></svg>',
  revenue: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>',
  dining: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/></svg>',
  calendar: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
  users: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
  list: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>',
  layers: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>'
};

const state = {
  selectedDate: '',
  activeRange: 'day',
  recentTab: 'past',
  lastData: null
};

function setShortcutContent(el, iconSvg, text) {
  if (!el) return;
  el.innerHTML = `${iconSvg}<span>${ui.escapeHtml(text)}</span>`;
}

function updateFilterButtons() {
  const buttons = [
    { el: elements.rangeTodayBtn, range: 'day' },
    { el: elements.rangeLast7Btn, range: 'last7days' },
    { el: elements.rangeMonthBtn, range: 'month' }
  ];

  for (const item of buttons) {
    if (!item.el) continue;
    const isActive = item.range === state.activeRange;
    item.el.classList.toggle('active', isActive);
    item.el.setAttribute('aria-pressed', isActive ? 'true' : 'false');
  }
}

function updateRecentTabButtons() {
  const isPast = state.recentTab === 'past';
  if (elements.recentTabPast) {
    elements.recentTabPast.classList.toggle('btn-primary', isPast);
    elements.recentTabPast.classList.toggle('btn-outline-primary', !isPast);
  }
  if (elements.recentTabRange) {
    elements.recentTabRange.classList.toggle('btn-primary', !isPast);
    elements.recentTabRange.classList.toggle('btn-outline-primary', isPast);
  }
}

function applyStaticLabels() {
  if (elements.title) elements.title.textContent = t('admin.dashboard.title');
  if (elements.refreshBtn) {
    elements.refreshBtn.textContent = t('admin.refresh');
    elements.refreshBtn.dataset.originalText = t('admin.refresh');
  }
  if (elements.newResLink) elements.newResLink.textContent = t('admin.res.newBtn');
  if (elements.manageResLink) elements.manageResLink.textContent = t('admin.dashboard.manageReservations');
  if (elements.viewRoomsLink) elements.viewRoomsLink.textContent = t('admin.dashboard.viewRooms');

  if (elements.rangeTodayBtn) elements.rangeTodayBtn.textContent = t('admin.dashboard.filter.today');
  if (elements.rangeLast7Btn) elements.rangeLast7Btn.textContent = t('admin.dashboard.filter.last7');
  if (elements.rangeMonthBtn) elements.rangeMonthBtn.textContent = t('admin.dashboard.filter.month');
  if (elements.dateLabel) elements.dateLabel.textContent = t('admin.dashboard.filter.dateLabel');

  if (elements.activityViewAll) elements.activityViewAll.textContent = t('admin.dashboard.activity.viewAll');
  if (elements.diningTodayViewAll) elements.diningTodayViewAll.textContent = t('admin.dashboard.diningToday.viewAll');

  if (elements.recentTitle) elements.recentTitle.textContent = t('admin.dashboard.recent.title');
  if (elements.recentSubtitle) elements.recentSubtitle.textContent = t('admin.dashboard.recent.subtitle');
  if (elements.recentTabPast) elements.recentTabPast.textContent = t('admin.dashboard.recent.tabPast');
  if (elements.recentTabRange) elements.recentTabRange.textContent = t('admin.dashboard.recent.tabRange');
  if (elements.recentViewAll) elements.recentViewAll.textContent = t('admin.dashboard.activity.viewAll');

  if (elements.shortcutsTitle) elements.shortcutsTitle.textContent = t('admin.dashboard.shortcutsTitle');
  if (elements.shortcutsSubtitle) elements.shortcutsSubtitle.textContent = t('admin.dashboard.shortcutsSubtitle');

  setShortcutContent(elements.shortcutArrivals, ICONS.calendar, t('admin.dashboard.shortcut.arrivals'));
  setShortcutContent(elements.shortcutCheckedIn, ICONS.list, t('admin.dashboard.shortcut.checkedIn'));
  setShortcutContent(elements.shortcutDining, ICONS.dining, t('admin.dashboard.shortcut.dining'));
  setShortcutContent(elements.shortcutRooms, ICONS.list, t('admin.dashboard.shortcut.rooms'));
  setShortcutContent(document.getElementById('shortcut-room-types'), ICONS.layers, t('admin.dashboard.shortcut.roomTypes'));
  setShortcutContent(document.getElementById('shortcut-users'), ICONS.users, t('admin.dashboard.shortcut.users'));

  updateFilterButtons();
  updateRecentTabButtons();

  if (state.lastData) {
    renderAll(state.lastData);
  } else {
    if (elements.dateSubtitle) elements.dateSubtitle.textContent = t('admin.dashboard.subtitle');
    if (elements.activityTitle) elements.activityTitle.textContent = t('admin.dashboard.activity.title');
    if (elements.activitySubtitle) elements.activitySubtitle.textContent = t('admin.dashboard.activity.subtitle');
    if (elements.diningTodayTitle) elements.diningTodayTitle.textContent = t('admin.dashboard.diningToday.title');
    if (elements.diningTodaySubtitle) elements.diningTodaySubtitle.textContent = t('admin.dashboard.diningToday.subtitleClean');
  }
}

async function init() {
  if (!auth.requireRole('Receptionist', 'Admin')) {
    return;
  }

  layout.render({ activeKey: 'dashboard', titleKey: 'nav.dashboard' });

  // Restrict Admin-only management links strictly to Admin accounts.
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

  elements.rangeTodayBtn?.addEventListener('click', async () => {
    state.activeRange = 'day';
    state.selectedDate = state.lastData?.summary?.today
      ? String(state.lastData.summary.today).slice(0, 10)
      : '';
    updateFilterButtons();
    await loadDashboard();
  });

  elements.rangeLast7Btn?.addEventListener('click', async () => {
    state.activeRange = 'last7days';
    updateFilterButtons();
    await loadDashboard();
  });

  elements.rangeMonthBtn?.addEventListener('click', async () => {
    state.activeRange = 'month';
    updateFilterButtons();
    await loadDashboard();
  });

  elements.dateInput?.addEventListener('change', async () => {
    state.selectedDate = elements.dateInput.value || '';
    await loadDashboard();
  });

  elements.recentTabPast?.addEventListener('click', () => {
    state.recentTab = 'past';
    updateRecentTabButtons();
    if (state.lastData) {
      renderRecentReservations(state.lastData.summary, state.lastData.reservations);
    }
  });

  elements.recentTabRange?.addEventListener('click', () => {
    state.recentTab = 'range';
    updateRecentTabButtons();
    if (state.lastData) {
      renderRecentReservations(state.lastData.summary, state.lastData.reservations);
    }
  });

  await loadDashboard();
}

async function loadDashboard() {
  elements.alert.innerHTML = '';
  ui.setLoading(elements.statsContainer, true);
  ui.setButtonBusy(elements.refreshBtn, true);

  const summaryQuery = { range: state.activeRange };
  if (state.selectedDate) {
    summaryQuery.date = state.selectedDate;
  }

  try {
    const [summary, reservations, diningReservations] = await Promise.all([
      api.get('dashboard/summary', summaryQuery),
      api.get('reservations').catch(() => []),
      api.get('dining-reservations').catch(() => [])
    ]);

    const resolvedDate = String(summary.selectedDate || summary.today || '').slice(0, 10);
    state.selectedDate = resolvedDate;
    if (elements.dateInput && resolvedDate) {
      elements.dateInput.value = resolvedDate;
    }

    state.lastData = {
      summary,
      reservations: Array.isArray(reservations) ? reservations : [],
      diningReservations: Array.isArray(diningReservations) ? diningReservations : []
    };

    renderAll(state.lastData);
  } catch (err) {
    elements.statsContainer.innerHTML = '';
    ui.showAlert(elements.alert, 'danger', err.message || 'Could not load dashboard summary.');
  } finally {
    ui.setLoading(elements.statsContainer, false);
    ui.setButtonBusy(elements.refreshBtn, false);
  }
}

function renderAll({ summary, reservations, diningReservations }) {
  const selectedIso = String(summary.selectedDate || summary.today || '').slice(0, 10);
  const formattedSelected = ui.formatDate(selectedIso);
  const rangeStartIso = String(summary.rangeStart || selectedIso).slice(0, 10);
  const rangeEndIso = String(summary.rangeEnd || selectedIso).slice(0, 10);

  if (summary.activeRange && summary.activeRange !== 'day') {
    elements.dateSubtitle.textContent = t('admin.dashboard.periodSnapshot', {
      date: formattedSelected,
      from: ui.formatDate(rangeStartIso),
      to: ui.formatDate(rangeEndIso)
    });
  } else {
    elements.dateSubtitle.textContent = t('admin.dashboard.snapshotFor', { date: formattedSelected });
  }

  if (elements.activityTitle) {
    elements.activityTitle.textContent = t('admin.dashboard.activity.titleDate', { date: formattedSelected });
  }
  if (elements.activitySubtitle) {
    elements.activitySubtitle.textContent = t('admin.dashboard.activity.subtitleDate');
  }
  if (elements.diningTodayTitle) {
    elements.diningTodayTitle.textContent = t('admin.dashboard.diningToday.titleDate', { date: formattedSelected });
  }
  if (elements.diningTodaySubtitle) {
    elements.diningTodaySubtitle.textContent = t('admin.dashboard.diningToday.subtitleClean');
  }

  renderConsolidatedCards(summary);
  renderSelectedDateActivity(summary, reservations);
  renderSelectedDateDining(summary, diningReservations);
  renderRecentReservations(summary, reservations);
}

function renderConsolidatedCards(summary) {
  const selectedIso = String(summary.selectedDate || summary.today || '').slice(0, 10);
  const todayIso = String(summary.today || selectedIso).slice(0, 10);
  const isPastDate = selectedIso < todayIso;

  const total = Math.max(0, Number(summary.totalRooms) || 0);
  const avail = Math.max(0, Number(summary.roomsAvailableTonight) || 0);
  const occ = Math.max(0, Number(summary.roomsOccupiedTonight) || 0);
  const maint = Math.max(0, Number(summary.roomsInMaintenance) || 0);
  const occupancyRate = total > 0 ? Math.min(100, Math.round((occ / total) * 100)) : 0;

  const availPct = total > 0 ? Math.round((avail / total) * 100) : 0;
  const occPct = total > 0 ? Math.round((occ / total) * 100) : 0;
  const maintPct = total > 0 ? Math.max(0, 100 - availPct - occPct) : 0;

  const typeRows = Array.isArray(summary.availableRoomsByType) && summary.availableRoomsByType.length > 0
    ? summary.availableRoomsByType.map((rt) => `
      <div class="kpi-type-row">
        <span class="fw-semibold text-truncate">${ui.escapeHtml(localizeRoomTypeName(rt.roomTypeName))}</span>
        <span class="badge rounded-pill text-bg-light border text-dark tabular-nums">
          ${ui.escapeHtml(t('admin.dashboard.metric.availCountLabel', { available: rt.availableRooms, total: rt.totalRooms }))}
        </span>
      </div>
    `).join('')
    : `<div class="small text-muted">${ui.escapeHtml(t('admin.dashboard.metric.noActiveRoomTypes'))}</div>`;

  const inHouseLabel = isPastDate ? t('admin.dashboard.metric.inHousePast') : t('admin.dashboard.metric.inHouse');

  const isMultiDay = summary.activeRange && summary.activeRange !== 'day';
  const heroRevenue = isMultiDay ? summary.periodRevenue : summary.paymentsCollectedToday;
  const heroRevenueLabel = isMultiDay
    ? t('admin.dashboard.metric.periodRevenue')
    : t('admin.dashboard.metric.collectedOnDate');
  const secondaryRevenue = isMultiDay ? summary.paymentsCollectedToday : summary.monthlyRevenue;
  const secondaryRevenueLabel = isMultiDay
    ? t('admin.dashboard.metric.collectedOnDate')
    : t('admin.dashboard.metric.monthlyRevenue');
  const diningCount = isMultiDay ? summary.diningReservationsInRange : summary.diningReservationsSelectedDate;
  const diningLabel = isMultiDay
    ? t('admin.dashboard.metric.diningInPeriod')
    : t('admin.dashboard.metric.diningOnDate');

  elements.statsContainer.innerHTML = `
    <div class="row g-3">
      <div class="col-12 col-md-6 col-xl-3">
        <article class="kpi-card-panel kpi-blue h-100">
          <div class="card-body p-3 p-md-4 d-flex flex-column h-100">
            <div class="d-flex justify-content-between align-items-start gap-2 mb-3">
              <div class="stat-label">${ui.escapeHtml(t('admin.dashboard.card.frontDesk'))}</div>
              <span class="kpi-icon-badge">${ICONS.frontDesk}</span>
            </div>
            <div class="kpi-metric-grid mb-3">
              <a href="reservations.html?status=Confirmed" class="kpi-metric-cell">
                <div class="stat-number fs-4">${summary.arrivalsToday}</div>
                <div class="small text-muted">${ui.escapeHtml(t('admin.dashboard.metric.arrivals'))}</div>
              </a>
              <a href="reservations.html?status=CheckedIn" class="kpi-metric-cell">
                <div class="stat-number fs-4">${summary.departuresToday}</div>
                <div class="small text-muted">${ui.escapeHtml(t('admin.dashboard.metric.departures'))}</div>
              </a>
              <a href="reservations.html?status=CheckedIn" class="kpi-metric-cell">
                <div class="stat-number fs-4">${summary.currentlyCheckedIn}</div>
                <div class="small text-muted">${ui.escapeHtml(inHouseLabel)}</div>
              </a>
            </div>
            <div class="mt-auto pt-2 border-top d-flex justify-content-between align-items-center small">
              <a href="reservations.html?status=Confirmed" class="text-decoration-none fw-semibold">
                ${ui.escapeHtml(t('admin.dashboard.upcomingChip', { count: summary.upcomingConfirmed }))}
              </a>
            </div>
          </div>
        </article>
      </div>

      <div class="col-12 col-md-6 col-xl-3">
        <article class="kpi-card-panel kpi-green h-100">
          <div class="card-body p-3 p-md-4 d-flex flex-column h-100">
            <div class="d-flex justify-content-between align-items-start gap-2 mb-2">
              <div>
                <div class="stat-label">${ui.escapeHtml(t('admin.dashboard.card.availableByType'))}</div>
                <a href="rooms.html?status=Available" class="text-decoration-none">
                  <div class="stat-number mt-1">${avail}</div>
                </a>
              </div>
              <span class="kpi-icon-badge">${ICONS.available}</span>
            </div>
            <div class="kpi-type-list mt-auto pt-2">${typeRows}</div>
          </div>
        </article>
      </div>

      <div class="col-12 col-md-6 col-xl-3">
        <article class="kpi-card-panel kpi-navy h-100">
          <div class="card-body p-3 p-md-4 d-flex flex-column h-100">
            <div class="d-flex justify-content-between align-items-start gap-2 mb-2">
              <div>
                <div class="stat-label">${ui.escapeHtml(t('admin.dashboard.card.occupancyStatus'))}</div>
                <div class="stat-number mt-1">${occupancyRate}%</div>
              </div>
              <span class="kpi-icon-badge">${ICONS.occupancy}</span>
            </div>
            <div class="mt-2 mb-3">
              <div class="d-flex justify-content-between align-items-center small text-muted mb-1">
                <span>${ui.escapeHtml(t('admin.dashboard.occupancyLabel', { rate: occupancyRate }))}</span>
                <span class="tabular-nums">${occ} / ${total}</span>
              </div>
              <div class="room-breakdown-bar" aria-label="${ui.escapeHtml(t('admin.dashboard.breakdown.title'))}">
                <div class="room-seg-available" style="width: ${availPct}%"></div>
                <div class="room-seg-occupied" style="width: ${occPct}%"></div>
                <div class="room-seg-maintenance" style="width: ${maintPct}%"></div>
              </div>
            </div>
            <div class="mt-auto pt-2 border-top d-flex flex-wrap justify-content-between gap-2 small text-muted">
              <span class="d-inline-flex align-items-center gap-1">
                <span class="breakdown-dot room-seg-occupied"></span>
                <span>${ui.escapeHtml(t('admin.dashboard.breakdown.occupied'))}: <strong class="text-dark">${occ}</strong></span>
              </span>
              <span class="d-inline-flex align-items-center gap-1">
                <span class="breakdown-dot room-seg-maintenance"></span>
                <span>${ui.escapeHtml(t('admin.dashboard.breakdown.maintenance'))}: <strong class="text-dark">${maint}</strong></span>
              </span>
              <span>${ui.escapeHtml(t('admin.dashboard.kpi.totalRooms'))}: <strong class="text-dark">${total}</strong></span>
            </div>
          </div>
        </article>
      </div>

      <div class="col-12 col-md-6 col-xl-3">
        <article class="kpi-card-panel kpi-gold h-100">
          <div class="card-body p-3 p-md-4 d-flex flex-column h-100">
            <div class="d-flex justify-content-between align-items-start gap-2 mb-2">
              <div>
                <div class="stat-label">${ui.escapeHtml(heroRevenueLabel)}</div>
                <div class="stat-number mt-1">${ui.escapeHtml(ui.formatMoney(heroRevenue))}</div>
              </div>
              <span class="kpi-icon-badge">${ICONS.revenue}</span>
            </div>
            <div class="mt-auto pt-2 border-top d-flex flex-column gap-2 small">
              <div class="d-flex justify-content-between align-items-center">
                <span class="text-muted">${ui.escapeHtml(secondaryRevenueLabel)}</span>
                <strong class="text-dark tabular-nums">${ui.escapeHtml(ui.formatMoney(secondaryRevenue))}</strong>
              </div>
              <a href="reservations.html#dining" class="d-flex justify-content-between align-items-center text-decoration-none">
                <span class="text-muted">${ui.escapeHtml(diningLabel)}</span>
                <span class="badge rounded-pill text-bg-light border text-dark tabular-nums">${diningCount ?? 0}</span>
              </a>
            </div>
          </div>
        </article>
      </div>
    </div>
  `;
}

function renderSelectedDateActivity(summary, reservations) {
  if (!elements.activityContainer) return;

  const selectedIso = String(summary.selectedDate || summary.today || '').slice(0, 10);
  const todayIso = String(summary.today || selectedIso).slice(0, 10);
  const isPastDate = selectedIso < todayIso;
  const rows = [];

  for (const res of reservations) {
    const checkIn = String(res.checkInDate || '').slice(0, 10);
    const checkOut = String(res.checkOutDate || '').slice(0, 10);

    if (isPastDate) {
      if (res.status !== 'Cancelled' && checkIn === selectedIso) {
        rows.push({ kind: 'arrival', res });
      } else if ((res.status === 'CheckedIn' || res.status === 'CheckedOut') && checkOut === selectedIso) {
        rows.push({ kind: 'departure', res });
      }
    } else if (res.status === 'Confirmed' && checkIn === selectedIso) {
      rows.push({ kind: 'arrival', res });
    } else if (res.status === 'CheckedIn' && checkOut === selectedIso) {
      rows.push({ kind: 'departure', res });
    }
  }

  if (rows.length === 0) {
    ui.showEmpty(
      elements.activityContainer,
      t('admin.dashboard.activity.emptyDate', { date: ui.formatDate(selectedIso) }),
      ''
    );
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

    let actionBtn = '';
    if (kind === 'arrival' && res.status === 'Confirmed') {
      actionBtn = `<button type="button" class="btn btn-sm btn-primary" data-dash-action="check-in" data-id="${res.id}" data-code="${code}">${ui.escapeHtml(t('admin.res.action.checkIn'))}</button>`;
    } else if (kind === 'departure' && res.status === 'CheckedIn') {
      actionBtn = `<button type="button" class="btn btn-sm btn-outline-danger" data-dash-action="check-out" data-id="${res.id}" data-code="${code}">${ui.escapeHtml(t('admin.res.action.checkOut'))}</button>`;
    } else {
      actionBtn = `<a href="reservations.html" class="btn btn-sm btn-outline-secondary">${ui.escapeHtml(t('admin.res.action.details'))}</a>`;
    }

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

function renderSelectedDateDining(summary, diningReservations) {
  if (!elements.diningContainer) return;

  const selectedIso = String(summary.selectedDate || summary.today || '').slice(0, 10);
  const items = diningReservations
    .filter((d) => String(d.reservationDate || '').slice(0, 10) === selectedIso && d.status !== 'Cancelled')
    .sort((a, b) => String(a.reservationTime || '').localeCompare(String(b.reservationTime || '')));

  if (items.length === 0) {
    ui.showEmpty(
      elements.diningContainer,
      t('admin.dashboard.diningToday.emptyDate', { date: ui.formatDate(selectedIso) }),
      ''
    );
    return;
  }

  const listHtml = items.slice(0, 6).map((item) => {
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

function renderRecentReservations(summary, reservations) {
  if (!elements.recentContainer) return;

  const selectedIso = String(summary.selectedDate || summary.today || '').slice(0, 10);
  const rangeStartIso = String(summary.rangeStart || selectedIso).slice(0, 10);
  const rangeEndIso = String(summary.rangeEnd || selectedIso).slice(0, 10);

  let filtered = [];
  if (state.recentTab === 'range') {
    filtered = reservations.filter((res) => {
      const checkIn = String(res.checkInDate || '').slice(0, 10);
      const checkOut = String(res.checkOutDate || '').slice(0, 10);
      return checkIn <= rangeEndIso && checkOut >= rangeStartIso;
    });
  } else {
    filtered = reservations.filter((res) => {
      const checkIn = String(res.checkInDate || '').slice(0, 10);
      return checkIn < selectedIso || res.status === 'CheckedOut' || res.status === 'Cancelled';
    });
  }

  const sorted = [...filtered]
    .sort((a, b) => String(b.checkInDate || '').localeCompare(String(a.checkInDate || '')))
    .slice(0, 8);

  if (sorted.length === 0) {
    ui.showEmpty(elements.recentContainer, t('admin.dashboard.recent.empty'), '');
    return;
  }

  const rowsHtml = sorted.map((res) => {
    const code = ui.escapeHtml(res.reservationCode);
    const guestName = ui.escapeHtml(res.guest?.fullName ?? '');
    const roomNum = ui.escapeHtml(res.room?.roomNumber ?? '');
    const roomType = ui.escapeHtml(localizeRoomTypeName(res.room?.roomTypeName ?? ''));
    const stayText = `${ui.formatDate(res.checkInDate)} → ${ui.formatDate(res.checkOutDate)}`;

    return `
      <tr>
        <td class="fw-semibold text-nowrap">${code}</td>
        <td>${guestName}</td>
        <td>
          <div>${ui.escapeHtml(t('admin.res.roomLabel', { number: roomNum }))}</div>
          <div class="small text-muted">${roomType}</div>
        </td>
        <td class="text-nowrap small">${ui.escapeHtml(stayText)}</td>
        <td class="tabular-nums text-nowrap">${ui.escapeHtml(ui.formatMoney(res.totalPrice))}</td>
        <td>${ui.statusBadge(res.status)}</td>
      </tr>
    `;
  }).join('');

  elements.recentContainer.innerHTML = `
    <div class="table-responsive">
      <table class="table table-hover align-middle mb-0">
        <thead>
          <tr>
            <th scope="col">${ui.escapeHtml(t('admin.res.col.code'))}</th>
            <th scope="col">${ui.escapeHtml(t('admin.res.col.guest'))}</th>
            <th scope="col">${ui.escapeHtml(t('admin.res.col.room'))}</th>
            <th scope="col">${ui.escapeHtml(t('admin.dashboard.recent.colStay'))}</th>
            <th scope="col">${ui.escapeHtml(t('admin.res.col.total'))}</th>
            <th scope="col">${ui.escapeHtml(t('admin.res.col.status'))}</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>
  `;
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
