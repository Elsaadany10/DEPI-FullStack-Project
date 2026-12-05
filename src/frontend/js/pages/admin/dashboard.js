import { api } from '../../shared/api.js';
import * as auth from '../../shared/auth.js';
import * as ui from '../../shared/ui.js';
import * as layout from '../../shared/layout.js';

const elements = {
  dateSubtitle: document.getElementById('dashboard-date-subtitle'),
  refreshBtn: document.getElementById('refresh-dashboard-btn'),
  alert: document.getElementById('page-alert'),
  statsContainer: document.getElementById('dashboard-stats-container'),
  quickLinks: document.getElementById('quick-links')
};

async function init() {
  if (!auth.requireRole('Receptionist', 'Admin')) {
    return;
  }

  layout.render({ activeKey: 'dashboard', title: 'Dashboard' });

  if (auth.hasRole('Admin') && elements.quickLinks) {
    elements.quickLinks.insertAdjacentHTML(
      'beforeend',
      `
        <a href="room-types.html" class="btn btn-outline-secondary btn-sm">Room Types</a>
        <a href="users.html" class="btn btn-outline-secondary btn-sm">Users &amp; Staff</a>
      `
    );
  }

  elements.refreshBtn.addEventListener('click', loadSummary);
  await loadSummary();
}

async function loadSummary() {
  elements.alert.innerHTML = '';
  ui.setLoading(elements.statsContainer, true);
  ui.setButtonBusy(elements.refreshBtn, true);

  try {
    const summary = await api.get('dashboard/summary');
    elements.dateSubtitle.textContent = `Snapshot for ${ui.formatDate(summary.today)}`;
    renderCards(summary);
  } catch (err) {
    elements.statsContainer.innerHTML = '';
    ui.showAlert(elements.alert, 'danger', err.message || 'Could not load dashboard summary.');
  } finally {
    ui.setLoading(elements.statsContainer, false);
    ui.setButtonBusy(elements.refreshBtn, false);
  }
}

function renderCards(summary) {
  const cards = [
    { label: 'Arrivals Today', value: String(summary.arrivalsToday) },
    { label: 'Departures Today', value: String(summary.departuresToday) },
    { label: 'Currently Checked In', value: String(summary.currentlyCheckedIn) },
    { label: 'Payments Collected Today', value: ui.formatMoney(summary.paymentsCollectedToday) },
    { label: 'Rooms Available Tonight', value: String(summary.roomsAvailableTonight) },
    { label: 'Rooms Occupied Tonight', value: String(summary.roomsOccupiedTonight) },
    { label: 'Rooms in Maintenance', value: String(summary.roomsInMaintenance) },
    { label: 'Total Rooms', value: String(summary.totalRooms) },
    { label: 'Upcoming Confirmed', value: String(summary.upcomingConfirmed) }
  ];

  elements.statsContainer.innerHTML = `
    <div class="row g-3">
      ${cards.map((card) => `
        <div class="col-12 col-sm-6 col-lg-4">
          <article class="card stat-card h-100">
            <div class="card-body p-3 p-md-4">
              <div class="stat-number">${ui.escapeHtml(card.value)}</div>
              <div class="stat-label">${ui.escapeHtml(card.label)}</div>
            </div>
          </article>
        </div>
      `).join('')}
    </div>
  `;
}

init();
