import { api } from '../../shared/api.js';
import * as auth from '../../shared/auth.js';
import { createDateRangePicker } from '../../shared/date-picker.js';
import {
  formatGuestsLabel,
  formatNights,
  localizeRoomTypeName,
  localizeVenueName,
  onLangChange,
  t
} from '../../shared/i18n.js';
import * as ui from '../../shared/ui.js';
import * as layout from '../../shared/layout.js';

const elements = {
  pageTitle: document.getElementById('res-page-title'),
  pageSubtitle: document.getElementById('res-page-subtitle'),
  createResBtn: document.getElementById('create-reservation-btn'),
  pageAlert: document.getElementById('page-alert'),
  tabRoomsLabel: document.getElementById('tab-rooms-label'),
  tabDiningLabel: document.getElementById('tab-dining-label'),
  roomsTabCount: document.getElementById('rooms-tab-count'),
  diningTabCount: document.getElementById('dining-tab-count'),
  tabDiningBtn: document.getElementById('tab-dining-btn'),
  filterForm: document.getElementById('filter-form'),
  filterStatusLabel: document.getElementById('filter-status-label'),
  filterStatus: document.getElementById('filter-status'),
  filterFromLabel: document.getElementById('filter-from-label'),
  filterFrom: document.getElementById('filter-from'),
  filterToLabel: document.getElementById('filter-to-label'),
  filterTo: document.getElementById('filter-to'),
  filterSearchLabel: document.getElementById('filter-search-label'),
  filterSearch: document.getElementById('filter-search'),
  filterSubmitBtn: document.getElementById('filter-submit-btn'),
  filterResetBtn: document.getElementById('filter-reset-btn'),
  reservationsContainer: document.getElementById('reservations-container'),
  diningFilterForm: document.getElementById('dining-filter-form'),
  diningFilterStatusLabel: document.getElementById('dining-filter-status-label'),
  diningFilterStatus: document.getElementById('dining-filter-status'),
  diningFilterVenueLabel: document.getElementById('dining-filter-venue-label'),
  diningFilterVenue: document.getElementById('dining-filter-venue'),
  diningFilterSearchLabel: document.getElementById('dining-filter-search-label'),
  diningFilterSearch: document.getElementById('dining-filter-search'),
  diningFilterSubmitBtn: document.getElementById('dining-filter-submit-btn'),
  diningFilterResetBtn: document.getElementById('dining-filter-reset-btn'),
  diningContainer: document.getElementById('dining-reservations-container'),
  modalElement: document.getElementById('reservation-modal'),
  modalTitle: document.getElementById('reservation-modal-title'),
  modalCloseX: document.getElementById('modal-close-x'),
  modalCloseBtn: document.getElementById('modal-close-btn'),
  modalAlert: document.getElementById('modal-alert'),
  modalDetails: document.getElementById('modal-details-container'),
  modalPaymentsHeading: document.getElementById('modal-payments-heading'),
  modalPayments: document.getElementById('modal-payments-container'),
  modalRecordHeading: document.getElementById('modal-record-payment-heading'),
  paymentSection: document.getElementById('record-payment-section'),
  paymentForm: document.getElementById('payment-form'),
  paymentAmountLabel: document.getElementById('payment-amount-label'),
  paymentAmount: document.getElementById('payment-amount'),
  paymentAmountHelp: document.getElementById('payment-amount-help'),
  paymentMethodLabel: document.getElementById('payment-method-label'),
  paymentMethod: document.getElementById('payment-method'),
  paymentNotesLabel: document.getElementById('payment-notes-label'),
  paymentNotes: document.getElementById('payment-notes'),
  paymentSubmitBtn: document.getElementById('payment-submit-btn'),
  createModalEl: document.getElementById('create-reservation-modal'),
  createModalTitle: document.getElementById('create-res-modal-title'),
  createCloseX: document.getElementById('create-res-close-x'),
  createForm: document.getElementById('create-reservation-form'),
  createAlert: document.getElementById('create-res-alert'),
  createGuestLabel: document.getElementById('create-res-guest-label'),
  createGuest: document.getElementById('create-res-guest'),
  createGuestErr: document.getElementById('create-res-guest-err'),
  createRoomTypeLabel: document.getElementById('create-res-room-type-label'),
  createRoomType: document.getElementById('create-res-room-type'),
  createRoomTypeErr: document.getElementById('create-res-room-type-err'),
  createDatesLabel: document.getElementById('create-res-dates-label'),
  createDatePicker: document.getElementById('create-res-date-picker'),
  createGuestsLabel: document.getElementById('create-res-guests-label'),
  createGuests: document.getElementById('create-res-guests'),
  createNotesLabel: document.getElementById('create-res-notes-label'),
  createNotes: document.getElementById('create-res-notes'),
  createSummary: document.getElementById('create-res-summary'),
  createCancelBtn: document.getElementById('create-res-cancel-btn'),
  createSubmitBtn: document.getElementById('create-res-submit-btn')
};

let detailsModal = null;
let createModal = null;
let createPicker = null;
let activeReservationId = null;
let cachedReservations = null;
let cachedDining = null;
let cachedModalState = null;
let cachedGuests = null;
let cachedRoomTypes = null;

function toDateInput(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function renderGuestSelectOptions() {
  if (!elements.createGuest || cachedGuests === null) return;
  const current = elements.createGuest.value;
  if (cachedGuests.length === 0) {
    elements.createGuest.innerHTML = `<option value="">${ui.escapeHtml(t('admin.res.create.noGuests'))}</option>`;
    return;
  }
  const optionsHtml = cachedGuests.map((g) => (
    `<option value="${g.id}">${ui.escapeHtml(g.fullName)} (${ui.escapeHtml(g.email)})</option>`
  )).join('');
  elements.createGuest.innerHTML = `<option value="">${ui.escapeHtml(t('admin.res.create.selectGuest'))}</option>${optionsHtml}`;
  if (current) elements.createGuest.value = current;
}

function renderRoomTypeSelectOptions() {
  if (!elements.createRoomType || cachedRoomTypes === null) return;
  const current = elements.createRoomType.value;
  const optionsHtml = cachedRoomTypes.map((rt) => (
    `<option value="${rt.id}">${ui.escapeHtml(localizeRoomTypeName(rt.name))} — ${ui.escapeHtml(ui.formatMoney(rt.pricePerNight))}</option>`
  )).join('');
  elements.createRoomType.innerHTML = optionsHtml;
  if (current) elements.createRoomType.value = current;
  updateCreateGuestsSelect();
  updateCreateSummary();
}

function updateCreateGuestsSelect() {
  if (!elements.createGuests || !cachedRoomTypes) return;
  const selectedId = Number(elements.createRoomType?.value);
  const rt = cachedRoomTypes.find((r) => r.id === selectedId) || cachedRoomTypes[0];
  const maxGuests = rt?.maxGuests || 1;
  const current = Number(elements.createGuests.value) || 1;
  const clamped = Math.min(Math.max(1, current), maxGuests);
  elements.createGuests.innerHTML = Array.from({ length: maxGuests }, (_, idx) => {
    const n = idx + 1;
    return `<option value="${n}">${ui.escapeHtml(formatGuestsLabel(n))}</option>`;
  }).join('');
  elements.createGuests.value = String(clamped);
}

function updateCreateSummary() {
  if (!elements.createSummary || !cachedRoomTypes) return;
  const selectedId = Number(elements.createRoomType?.value);
  const rt = cachedRoomTypes.find((r) => r.id === selectedId);
  const picked = createPicker ? createPicker.getDates() : { nights: 0 };
  if (!rt || !picked.nights || picked.nights <= 0) {
    elements.createSummary.classList.add('d-none');
    elements.createSummary.textContent = '';
    return;
  }
  const estimated = rt.pricePerNight * picked.nights;
  elements.createSummary.textContent = t('admin.res.create.summary', {
    nights: formatNights(picked.nights),
    total: ui.formatMoney(estimated)
  });
  elements.createSummary.classList.remove('d-none');
}

function applyStaticLabels() {
  if (elements.pageTitle) elements.pageTitle.textContent = t('admin.res.title');
  if (elements.pageSubtitle) elements.pageSubtitle.textContent = t('admin.res.subtitle');
  if (elements.createResBtn) elements.createResBtn.textContent = t('admin.res.newBtn');
  if (elements.tabRoomsLabel) elements.tabRoomsLabel.textContent = t('admin.res.tabRooms');
  if (elements.tabDiningLabel) elements.tabDiningLabel.textContent = t('admin.res.tabDining');

  if (elements.filterStatusLabel) elements.filterStatusLabel.textContent = t('admin.res.filter.status');
  if (elements.filterFromLabel) elements.filterFromLabel.textContent = t('admin.res.filter.checkInFrom');
  if (elements.filterToLabel) elements.filterToLabel.textContent = t('admin.res.filter.checkInTo');
  if (elements.filterSearchLabel) elements.filterSearchLabel.textContent = t('admin.res.filter.search');
  if (elements.filterSearch) elements.filterSearch.placeholder = t('admin.res.filter.searchPlaceholder');
  if (elements.filterSubmitBtn) elements.filterSubmitBtn.textContent = t('admin.filter');
  if (elements.filterResetBtn) elements.filterResetBtn.textContent = t('admin.reset');

  if (elements.filterStatus) {
    for (const opt of elements.filterStatus.options) {
      opt.textContent = opt.value ? t(`status.${opt.value}`) : t('admin.allStatuses');
    }
  }

  if (elements.diningFilterStatusLabel) elements.diningFilterStatusLabel.textContent = t('admin.res.filter.status');
  if (elements.diningFilterVenueLabel) elements.diningFilterVenueLabel.textContent = t('admin.res.filter.venue');
  if (elements.diningFilterSearchLabel) elements.diningFilterSearchLabel.textContent = t('admin.res.filter.search');
  if (elements.diningFilterSearch) elements.diningFilterSearch.placeholder = t('admin.res.filter.diningSearchPlaceholder');
  if (elements.diningFilterSubmitBtn) elements.diningFilterSubmitBtn.textContent = t('admin.filter');
  if (elements.diningFilterResetBtn) elements.diningFilterResetBtn.textContent = t('admin.reset');

  if (elements.diningFilterStatus) {
    for (const opt of elements.diningFilterStatus.options) {
      opt.textContent = opt.value ? t(`status.${opt.value}`) : t('admin.allStatuses');
    }
  }

  if (elements.diningFilterVenue) {
    for (const opt of elements.diningFilterVenue.options) {
      opt.textContent = opt.value ? localizeVenueName(opt.value, opt.textContent) : t('dining.allVenues');
    }
  }

  if (elements.modalCloseX) elements.modalCloseX.setAttribute('aria-label', t('ui.close'));
  if (elements.modalCloseBtn) elements.modalCloseBtn.textContent = t('ui.close');
  if (elements.modalPaymentsHeading) elements.modalPaymentsHeading.textContent = t('admin.res.modal.paymentsTitle');
  if (elements.modalRecordHeading) elements.modalRecordHeading.textContent = t('admin.res.modal.recordPaymentTitle');
  if (elements.paymentAmountLabel) elements.paymentAmountLabel.textContent = t('admin.res.modal.amountLabel');
  if (elements.paymentAmountHelp) elements.paymentAmountHelp.textContent = t('admin.res.modal.amountHelp');
  if (elements.paymentMethodLabel) elements.paymentMethodLabel.textContent = t('admin.res.modal.methodLabel');
  if (elements.paymentNotesLabel) elements.paymentNotesLabel.textContent = t('admin.res.modal.notesLabel');
  if (elements.paymentNotes) elements.paymentNotes.placeholder = t('admin.res.modal.notesPlaceholder');
  if (elements.paymentSubmitBtn) elements.paymentSubmitBtn.textContent = t('admin.res.modal.recordBtn');

  if (elements.paymentMethod) {
    for (const opt of elements.paymentMethod.options) {
      opt.textContent = t(`admin.res.method.${opt.value}`);
    }
  }

  if (elements.createModalTitle) elements.createModalTitle.textContent = t('admin.res.create.title');
  if (elements.createCloseX) elements.createCloseX.setAttribute('aria-label', t('ui.close'));
  if (elements.createGuestLabel) elements.createGuestLabel.textContent = t('admin.res.create.guestLabel');
  if (elements.createGuestErr) elements.createGuestErr.textContent = t('admin.res.create.errGuest');
  if (elements.createRoomTypeLabel) elements.createRoomTypeLabel.textContent = t('admin.res.create.roomTypeLabel');
  if (elements.createRoomTypeErr) elements.createRoomTypeErr.textContent = t('admin.res.create.errRoomType');
  if (elements.createDatesLabel) elements.createDatesLabel.textContent = t('admin.res.create.datesLabel');
  if (elements.createGuestsLabel) elements.createGuestsLabel.textContent = t('admin.res.create.guestsCountLabel');
  if (elements.createNotesLabel) elements.createNotesLabel.textContent = t('admin.res.create.notesLabel');
  if (elements.createNotes) elements.createNotes.placeholder = t('admin.res.create.notesPlaceholder');
  if (elements.createCancelBtn) elements.createCancelBtn.textContent = t('ui.cancel');
  if (elements.createSubmitBtn) {
    elements.createSubmitBtn.textContent = t('admin.res.create.submitBtn');
    elements.createSubmitBtn.dataset.originalText = t('admin.res.create.submitBtn');
  }

  renderGuestSelectOptions();
  renderRoomTypeSelectOptions();
}

async function init() {
  if (!auth.requireRole('Receptionist', 'Admin')) {
    return;
  }

  layout.render({ activeKey: 'reservations', titleKey: 'nav.reservations' });

  const initialParams = new URLSearchParams(window.location.search);
  const initialStatus = initialParams.get('status');
  if (initialStatus) {
    elements.filterStatus.value = initialStatus;
  }

  if (window.location.hash === '#dining' && window.bootstrap?.Tab && elements.tabDiningBtn) {
    new window.bootstrap.Tab(elements.tabDiningBtn).show();
  }

  if (window.bootstrap?.Modal) {
    if (elements.modalElement) {
      detailsModal = new window.bootstrap.Modal(elements.modalElement);
    }
    if (elements.createModalEl) {
      createModal = new window.bootstrap.Modal(elements.createModalEl);
    }
  }

  if (elements.createDatePicker) {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    createPicker = createDateRangePicker({
      container: elements.createDatePicker,
      checkInName: 'checkInDate',
      checkOutName: 'checkOutDate',
      checkInValue: toDateInput(today),
      checkOutValue: toDateInput(tomorrow),
      compact: true,
      maxNights: 30,
      onChange: updateCreateSummary
    });
  }

  applyStaticLabels();

  onLangChange(() => {
    applyStaticLabels();
    if (cachedReservations !== null) {
      renderReservationsTable(cachedReservations);
    }
    if (cachedDining !== null) {
      renderDiningTable(cachedDining);
    }
    if (cachedModalState !== null) {
      renderModalDetails(cachedModalState.reservation);
      renderModalPayments(cachedModalState.reservation, cachedModalState.paymentSummary);
    }
  });

  bindEvents();
  await Promise.all([loadReservations(), loadDiningReservations()]);

  if (initialParams.get('new') === '1') {
    await openCreateReservationModal();
  }
}

function bindEvents() {
  elements.createResBtn?.addEventListener('click', openCreateReservationModal);
  elements.createRoomType?.addEventListener('change', () => {
    updateCreateGuestsSelect();
    updateCreateSummary();
  });
  elements.createForm?.addEventListener('submit', onCreateReservationSubmit);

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
      await handleStatusAction(id, code, 'check-in', button);
    } else if (action === 'check-out') {
      await handleStatusAction(id, code, 'check-out', button);
    } else if (action === 'cancel') {
      await handleStatusAction(id, code, 'cancel', button);
    }
  });

  elements.paymentForm.addEventListener('submit', onSubmitPayment);

  elements.diningFilterForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    await loadDiningReservations();
  });

  elements.diningFilterResetBtn.addEventListener('click', async () => {
    elements.diningFilterForm.reset();
    await loadDiningReservations();
  });

  elements.diningContainer.addEventListener('click', onDiningTableClick);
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
    cachedReservations = list;
    if (elements.roomsTabCount) {
      elements.roomsTabCount.textContent = String(list?.length ?? 0);
    }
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
    ui.showEmpty(elements.reservationsContainer, t('admin.res.emptyRooms'), '');
    return;
  }

  const rowsHtml = reservations.map((res) => {
    const code = ui.escapeHtml(res.reservationCode);
    const guestName = ui.escapeHtml(res.guest?.fullName ?? '');
    const guestEmail = ui.escapeHtml(res.guest?.email ?? '');
    const roomNum = ui.escapeHtml(res.room?.roomNumber ?? '');
    const roomType = ui.escapeHtml(localizeRoomTypeName(res.room?.roomTypeName ?? ''));

    const actions = [
      `<button type="button" class="btn btn-sm btn-outline-primary" data-action="details" data-id="${res.id}" data-code="${code}">${ui.escapeHtml(t('admin.res.action.details'))}</button>`
    ];

    if (res.status === 'Confirmed') {
      actions.push(
        `<button type="button" class="btn btn-sm btn-primary" data-action="check-in" data-id="${res.id}" data-code="${code}">${ui.escapeHtml(t('admin.res.action.checkIn'))}</button>`,
        `<button type="button" class="btn btn-sm btn-outline-danger" data-action="cancel" data-id="${res.id}" data-code="${code}">${ui.escapeHtml(t('admin.res.action.cancel'))}</button>`
      );
    } else if (res.status === 'CheckedIn') {
      actions.push(
        `<button type="button" class="btn btn-sm btn-outline-danger" data-action="check-out" data-id="${res.id}" data-code="${code}">${ui.escapeHtml(t('admin.res.action.checkOut'))}</button>`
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
          <div>${ui.escapeHtml(t('admin.res.roomLabel', { number: roomNum }))}</div>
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
            <th scope="col">${ui.escapeHtml(t('admin.res.col.code'))}</th>
            <th scope="col">${ui.escapeHtml(t('admin.res.col.guest'))}</th>
            <th scope="col">${ui.escapeHtml(t('admin.res.col.room'))}</th>
            <th scope="col">${ui.escapeHtml(t('admin.res.col.checkIn'))}</th>
            <th scope="col">${ui.escapeHtml(t('admin.res.col.checkOut'))}</th>
            <th scope="col">${ui.escapeHtml(t('admin.res.col.status'))}</th>
            <th scope="col" class="text-end">${ui.escapeHtml(t('admin.res.col.total'))}</th>
            <th scope="col" class="text-end">${ui.escapeHtml(t('admin.res.col.balance'))}</th>
            <th scope="col" class="text-end">${ui.escapeHtml(t('admin.res.col.actions'))}</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>
  `;
}

async function handleStatusAction(id, code, endpointAction, button) {
  const isDestructive = endpointAction === 'cancel' || endpointAction === 'check-out';
  const cfg = endpointAction === 'check-in'
    ? {
        title: t('admin.res.confirmCheckInTitle'),
        msg: t('admin.res.confirmCheckInMsg', { code }),
        btn: t('admin.res.action.checkIn'),
        done: t('admin.res.checkInSuccess', { code })
      }
    : endpointAction === 'check-out'
      ? {
          title: t('admin.res.confirmCheckOutTitle'),
          msg: t('admin.res.confirmCheckOutMsg', { code }),
          btn: t('admin.res.action.checkOut'),
          done: t('admin.res.checkOutSuccess', { code })
        }
      : {
          title: t('admin.res.confirmCancelTitle'),
          msg: t('admin.res.confirmCancelMsg', { code }),
          btn: t('admin.res.action.cancel'),
          done: t('admin.res.cancelSuccess', { code })
        };

  const confirmed = await ui.confirm(cfg.msg, {
    title: cfg.title,
    confirmText: cfg.btn,
    danger: isDestructive
  });

  if (!confirmed) {
    return;
  }

  elements.pageAlert.innerHTML = '';
  ui.setButtonBusy(button, true);

  try {
    await api.put(`reservations/${id}/${endpointAction}`);
    ui.toast('success', cfg.done);
    await loadReservations();
  } catch (err) {
    ui.showAlert(elements.pageAlert, 'danger', err.message || 'Action failed.');
  } finally {
    ui.setButtonBusy(button, false);
  }
}

async function openDetailsModal(id) {
  activeReservationId = id;
  cachedModalState = null;
  elements.modalTitle.textContent = t('admin.res.modal.title');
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

    cachedModalState = { reservation, paymentSummary };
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
  elements.modalTitle.textContent = t('admin.res.modal.codeLabel', { code: res.reservationCode });

  const notesHtml = res.notes
    ? `<div class="col-12"><strong>${ui.escapeHtml(t('admin.res.modal.notes'))}</strong> ${ui.escapeHtml(res.notes)}</div>`
    : '';
  const localizedRoomType = localizeRoomTypeName(res.room?.roomTypeName ?? '');
  const roomLine = `${t('admin.res.roomLabel', { number: res.room?.roomNumber ?? '' })} (${localizedRoomType})`;
  const dateLine = t('admin.res.modal.dateRange', {
    from: ui.formatDate(res.checkInDate),
    to: ui.formatDate(res.checkOutDate),
    nights: formatNights(res.nights),
    guests: formatGuestsLabel(res.numberOfGuests)
  });

  elements.modalDetails.innerHTML = `
    <div class="d-flex justify-content-between align-items-center mb-3">
      <span class="fw-semibold fs-5">${code}</span>
      ${ui.statusBadge(res.status)}
    </div>
    <div class="row g-3">
      <div class="col-12 col-md-6">
        <div class="small text-muted">${ui.escapeHtml(t('admin.res.col.guest'))}</div>
        <div class="fw-semibold">${ui.escapeHtml(res.guest?.fullName ?? '')}</div>
        <div class="small">${ui.escapeHtml(res.guest?.email ?? '')}</div>
        <div class="small">${ui.escapeHtml(res.guest?.phone || t('admin.res.modal.noPhone'))}</div>
      </div>
      <div class="col-12 col-md-6">
        <div class="small text-muted">${ui.escapeHtml(t('admin.res.modal.roomStay'))}</div>
        <div class="fw-semibold">${ui.escapeHtml(roomLine)}</div>
        <div class="small">${ui.escapeHtml(dateLine)}</div>
      </div>
      <div class="col-4">
        <div class="small text-muted">${ui.escapeHtml(t('admin.res.modal.total'))}</div>
        <div class="fw-semibold">${ui.escapeHtml(ui.formatMoney(res.totalPrice))}</div>
      </div>
      <div class="col-4">
        <div class="small text-muted">${ui.escapeHtml(t('admin.res.modal.paid'))}</div>
        <div class="fw-semibold">${ui.escapeHtml(ui.formatMoney(res.totalPaid))}</div>
      </div>
      <div class="col-4">
        <div class="small text-muted">${ui.escapeHtml(t('admin.res.modal.balance'))}</div>
        <div class="fw-semibold">${ui.escapeHtml(ui.formatMoney(res.balance))}</div>
      </div>
      ${notesHtml}
    </div>
  `;
}

function renderModalPayments(reservation, paymentSummary) {
  const payments = paymentSummary?.payments ?? [];

  if (payments.length === 0) {
    ui.showEmpty(elements.modalPayments, t('admin.res.modal.noPayments'), '');
  } else {
    const rowsHtml = payments.map((p) => {
      const methodText = t(`admin.res.method.${p.method}`) !== `admin.res.method.${p.method}`
        ? t(`admin.res.method.${p.method}`)
        : p.method;
      return `
        <tr>
          <td>${ui.escapeHtml(ui.formatDate(p.paidAt))}</td>
          <td>${ui.escapeHtml(methodText)}</td>
          <td class="text-end">${ui.escapeHtml(ui.formatMoney(p.amount))}</td>
          <td>${ui.escapeHtml(p.recordedBy?.fullName ?? '')}</td>
          <td>${ui.escapeHtml(p.notes ?? '')}</td>
        </tr>
      `;
    }).join('');

    elements.modalPayments.innerHTML = `
      <div class="table-responsive">
        <table class="table table-sm table-hover align-middle mb-0">
          <thead>
            <tr>
              <th scope="col">${ui.escapeHtml(t('admin.res.modal.colDate'))}</th>
              <th scope="col">${ui.escapeHtml(t('admin.res.modal.colMethod'))}</th>
              <th scope="col" class="text-end">${ui.escapeHtml(t('admin.res.modal.colAmount'))}</th>
              <th scope="col">${ui.escapeHtml(t('admin.res.modal.colRecordedBy'))}</th>
              <th scope="col">${ui.escapeHtml(t('admin.res.modal.colNotes'))}</th>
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
    ui.toast('success', t('admin.res.modal.paymentSuccess'));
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

function getDiningFilterQuery() {
  const query = {};
  if (elements.diningFilterStatus.value) {
    query.status = elements.diningFilterStatus.value;
  }
  if (elements.diningFilterVenue.value) {
    query.venueId = elements.diningFilterVenue.value;
  }
  const search = elements.diningFilterSearch.value.trim();
  if (search) {
    query.search = search;
  }
  return query;
}

async function loadDiningReservations() {
  ui.setLoading(elements.diningContainer, true);

  try {
    const list = await api.get('dining-reservations', getDiningFilterQuery());
    cachedDining = list;
    if (elements.diningTabCount) {
      elements.diningTabCount.textContent = String(list?.length ?? 0);
    }
    renderDiningTable(list);
  } catch (err) {
    elements.diningContainer.innerHTML = '';
    ui.showAlert(elements.pageAlert, 'danger', err.message || 'Failed to load dining reservations.');
  } finally {
    ui.setLoading(elements.diningContainer, false);
  }
}

function renderDiningTable(items) {
  if (!items || items.length === 0) {
    ui.showEmpty(elements.diningContainer, t('dining.myEmpty'), '');
    return;
  }

  const rowsHtml = items.map((item) => {
    const code = ui.escapeHtml(item.reservationCode);
    const venueLabel = ui.escapeHtml(localizeVenueName(item.venueId, item.venueName));
    const guestEmailHtml = item.guestEmail
      ? `<div class="small text-muted">${ui.escapeHtml(item.guestEmail)}</div>`
      : '';

    const actions = [];
    if (item.status === 'Confirmed') {
      actions.push(
        `<button type="button" class="btn btn-sm btn-primary" data-dining-action="seat" data-id="${item.id}" data-code="${code}">${ui.escapeHtml(t('dining.action.seat'))}</button>`,
        `<button type="button" class="btn btn-sm btn-outline-primary" data-dining-action="complete" data-id="${item.id}" data-code="${code}">${ui.escapeHtml(t('dining.action.complete'))}</button>`,
        `<button type="button" class="btn btn-sm btn-outline-danger" data-dining-action="cancel" data-id="${item.id}" data-code="${code}">${ui.escapeHtml(t('myRes.cancelBtn'))}</button>`
      );
    } else if (item.status === 'Seated') {
      actions.push(
        `<button type="button" class="btn btn-sm btn-outline-primary" data-dining-action="complete" data-id="${item.id}" data-code="${code}">${ui.escapeHtml(t('dining.action.complete'))}</button>`
      );
    }

    return `
      <tr>
        <td class="fw-semibold">${code}</td>
        <td>${venueLabel}</td>
        <td>
          <div>${ui.escapeHtml(item.guestName)}</div>
          ${guestEmailHtml}
        </td>
        <td>${ui.escapeHtml(ui.formatDate(item.reservationDate))}</td>
        <td class="tabular-nums">${ui.escapeHtml(item.reservationTime)}</td>
        <td class="text-end tabular-nums">${item.partySize}</td>
        <td>${ui.statusBadge(item.status)}</td>
        <td>${ui.escapeHtml(item.notes || '-')}</td>
        <td class="text-end">
          <div class="d-inline-flex flex-wrap gap-1 justify-content-end">
            ${actions.length > 0 ? actions.join('') : '<span class="text-muted small">-</span>'}
          </div>
        </td>
      </tr>
    `;
  }).join('');

  elements.diningContainer.innerHTML = `
    <div class="table-responsive">
      <table class="table table-hover align-middle mb-0">
        <thead>
          <tr>
            <th scope="col">${ui.escapeHtml(t('myRes.col.code'))}</th>
            <th scope="col">${ui.escapeHtml(t('dining.col.venue'))}</th>
            <th scope="col">${ui.escapeHtml(t('dining.col.guest'))}</th>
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
  `;
}

async function onDiningTableClick(event) {
  const button = event.target.closest('button[data-dining-action]');
  if (!button) {
    return;
  }

  const action = button.dataset.diningAction;
  const id = Number(button.dataset.id);
  const code = button.dataset.code || `#${id}`;

  if (action === 'cancel') {
    const confirmed = await ui.confirm(t('dining.cancelPrompt', { code }), {
      title: t('myRes.cancelTitle'),
      confirmText: t('myRes.cancelBtn'),
      danger: true
    });
    if (!confirmed) {
      return;
    }
  }

  elements.pageAlert.innerHTML = '';
  ui.setButtonBusy(button, true);

  try {
    await api.put(`dining-reservations/${id}/${action}`);
    const toastKey = action === 'seat'
      ? 'dining.seatSuccess'
      : action === 'complete'
        ? 'dining.completeSuccess'
        : 'dining.cancelSuccess';
    ui.toast('success', t(toastKey, { code }));
    await loadDiningReservations();
  } catch (err) {
    ui.showAlert(elements.pageAlert, 'danger', err.message || 'Could not update dining reservation.');
  } finally {
    ui.setButtonBusy(button, false);
  }
}

async function openCreateReservationModal() {
  if (!elements.createModalEl) return;
  elements.createAlert.innerHTML = '';
  ui.clearFieldErrors(elements.createForm);
  elements.createForm.classList.remove('was-validated');
  elements.createForm.reset();
  createPicker?.clearError();

  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  createPicker?.setDates(toDateInput(today), toDateInput(tomorrow));

  createModal?.show();

  try {
    const [guests, roomTypes] = await Promise.all([
      cachedGuests ? Promise.resolve(cachedGuests) : api.get('users/guests'),
      cachedRoomTypes ? Promise.resolve(cachedRoomTypes) : api.get('room-types')
    ]);
    cachedGuests = Array.isArray(guests) ? guests : [];
    cachedRoomTypes = Array.isArray(roomTypes) ? roomTypes : [];
    renderGuestSelectOptions();
    renderRoomTypeSelectOptions();
  } catch (err) {
    ui.showAlert(elements.createAlert, 'danger', err.message || 'Could not load guests or room types.');
  }
}

async function onCreateReservationSubmit(event) {
  event.preventDefault();
  elements.createAlert.innerHTML = '';
  ui.clearFieldErrors(elements.createForm);
  createPicker?.clearError();
  elements.createForm.classList.add('was-validated');

  const picked = createPicker ? createPicker.getDates() : { checkIn: '', checkOut: '' };
  if (!picked.checkIn || !picked.checkOut || picked.checkOut <= picked.checkIn) {
    createPicker?.setError(t('picker.selectCheckOut'));
    return;
  }

  if (!elements.createForm.checkValidity()) {
    return;
  }

  const payload = {
    guestUserId: Number(elements.createGuest.value),
    roomTypeId: Number(elements.createRoomType.value),
    checkInDate: picked.checkIn,
    checkOutDate: picked.checkOut,
    numberOfGuests: Number(elements.createGuests.value),
    notes: elements.createNotes.value.trim() || null
  };

  ui.setButtonBusy(elements.createSubmitBtn, true);

  try {
    const created = await api.post('reservations', payload);
    createModal?.hide();
    ui.toast('success', t('admin.res.create.success', { code: created.reservationCode }));
    await loadReservations();
  } catch (err) {
    ui.showAlert(elements.createAlert, 'danger', err.message || 'Could not create reservation.');
    if (err.errors) {
      ui.showFieldErrors(elements.createForm, err.errors);
      const dateErr = err.errors.checkOutDate || err.errors.checkInDate;
      if (dateErr) {
        createPicker?.setError(Array.isArray(dateErr) ? dateErr.join(' ') : String(dateErr));
      }
    }
  } finally {
    ui.setButtonBusy(elements.createSubmitBtn, false);
  }
}

init();
