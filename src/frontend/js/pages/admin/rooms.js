import { api } from '../../shared/api.js';
import * as auth from '../../shared/auth.js';
import { localizeRoomTypeName, onLangChange, t } from '../../shared/i18n.js';
import * as ui from '../../shared/ui.js';
import * as layout from '../../shared/layout.js';

const elements = {
  title: document.getElementById('rooms-title'),
  subtitle: document.getElementById('rooms-subtitle'),
  createBtn: document.getElementById('create-room-btn'),
  pageAlert: document.getElementById('page-alert'),
  filterForm: document.getElementById('rooms-filter-form'),
  filterTypeLabel: document.getElementById('filter-room-type-label'),
  filterType: document.getElementById('filter-room-type'),
  filterStatusLabel: document.getElementById('filter-room-status-label'),
  filterStatus: document.getElementById('filter-room-status'),
  filterSubmitBtn: document.getElementById('filter-submit-btn'),
  filterResetBtn: document.getElementById('filter-reset-btn'),
  container: document.getElementById('rooms-container'),
  modalEl: document.getElementById('room-modal'),
  modalTitle: document.getElementById('room-modal-title'),
  modalCloseX: document.getElementById('room-modal-close-x'),
  modalAlert: document.getElementById('modal-alert'),
  form: document.getElementById('room-form'),
  roomNumberLabel: document.getElementById('room-number-label'),
  roomNumber: document.getElementById('room-number'),
  roomNumberErr: document.getElementById('room-number-err'),
  floorLabel: document.getElementById('room-floor-label'),
  floor: document.getElementById('room-floor'),
  floorErr: document.getElementById('room-floor-err'),
  roomTypeLabel: document.getElementById('room-type-label'),
  roomTypeId: document.getElementById('room-type-id'),
  roomTypeErr: document.getElementById('room-type-err'),
  statusLabel: document.getElementById('room-status-label'),
  status: document.getElementById('room-status'),
  statusErr: document.getElementById('room-status-err'),
  notesLabel: document.getElementById('room-notes-label'),
  notes: document.getElementById('room-notes'),
  cancelBtn: document.getElementById('room-cancel-btn'),
  submitBtn: document.getElementById('room-submit-btn')
};

let modal = null;
let canEdit = false;
let editingId = null;
let cachedRooms = [];
let cachedTypes = [];

function applyStaticLabels() {
  if (elements.title) elements.title.textContent = t('admin.rooms.title');
  if (elements.subtitle) {
    elements.subtitle.textContent = canEdit ? t('admin.rooms.subtitleAdmin') : t('admin.rooms.subtitleStaff');
  }
  if (elements.createBtn) elements.createBtn.textContent = t('admin.rooms.newBtn');
  if (elements.filterTypeLabel) elements.filterTypeLabel.textContent = t('admin.rooms.filter.roomType');
  if (elements.filterStatusLabel) elements.filterStatusLabel.textContent = t('admin.status');
  if (elements.filterSubmitBtn) elements.filterSubmitBtn.textContent = t('admin.filter');
  if (elements.filterResetBtn) elements.filterResetBtn.textContent = t('admin.reset');

  if (elements.filterStatus) {
    for (const opt of elements.filterStatus.options) {
      opt.textContent = opt.value ? t(`status.${opt.value}`) : t('admin.allStatuses');
    }
  }
  if (elements.status) {
    for (const opt of elements.status.options) {
      opt.textContent = t(`status.${opt.value}`);
    }
  }

  if (elements.modalCloseX) elements.modalCloseX.setAttribute('aria-label', t('ui.close'));
  if (elements.roomNumberLabel) elements.roomNumberLabel.textContent = t('admin.rooms.modal.roomNumber');
  if (elements.roomNumberErr) elements.roomNumberErr.textContent = t('admin.rooms.errNumber');
  if (elements.floorLabel) elements.floorLabel.textContent = t('admin.rooms.modal.floor');
  if (elements.floorErr) elements.floorErr.textContent = t('admin.rooms.errFloor');
  if (elements.roomTypeLabel) elements.roomTypeLabel.textContent = t('admin.rooms.modal.roomType');
  if (elements.roomTypeErr) elements.roomTypeErr.textContent = t('admin.rooms.errType');
  if (elements.statusLabel) elements.statusLabel.textContent = t('admin.rooms.modal.status');
  if (elements.statusErr) elements.statusErr.textContent = t('admin.rooms.errStatus');
  if (elements.notesLabel) elements.notesLabel.textContent = t('admin.rooms.modal.notes');
  if (elements.cancelBtn) elements.cancelBtn.textContent = t('ui.cancel');
  if (elements.submitBtn) elements.submitBtn.textContent = t('admin.rooms.saveBtn');

  renderTypeSelects();
}

function renderTypeSelects() {
  if (!cachedTypes.length) return;
  const selectedFilter = elements.filterType.value;
  const selectedModal = elements.roomTypeId.value;
  const optionsHtml = cachedTypes
    .map((rt) => {
      const inactiveSuffix = rt.isActive ? '' : ` (${t('status.Inactive')})`;
      return `<option value="${rt.id}">${ui.escapeHtml(localizeRoomTypeName(rt.name))}${ui.escapeHtml(inactiveSuffix)}</option>`;
    })
    .join('');

  elements.filterType.innerHTML = `<option value="">${ui.escapeHtml(t('admin.rooms.filter.allTypes'))}</option>${optionsHtml}`;
  elements.roomTypeId.innerHTML = optionsHtml;
  elements.filterType.value = selectedFilter;
  if (selectedModal) elements.roomTypeId.value = selectedModal;
}

async function init() {
  if (!auth.requireRole('Receptionist', 'Admin')) {
    return;
  }

  canEdit = auth.hasRole('Admin');
  layout.render({ activeKey: 'rooms', titleKey: 'nav.rooms' });

  const initialStatus = new URLSearchParams(window.location.search).get('status');
  if (initialStatus && elements.filterStatus) {
    elements.filterStatus.value = initialStatus;
  }

  if (canEdit) {
    elements.createBtn.classList.remove('d-none');
  }

  applyStaticLabels();

  if (window.bootstrap?.Modal && elements.modalEl) {
    modal = new window.bootstrap.Modal(elements.modalEl);
  }

  elements.filterForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    await loadRooms();
  });

  elements.filterResetBtn.addEventListener('click', async () => {
    elements.filterForm.reset();
    await loadRooms();
  });

  if (canEdit) {
    elements.createBtn.addEventListener('click', () => openModal(null));
    elements.form.addEventListener('submit', onSubmit);
    elements.container.addEventListener('click', onTableClick);
  }

  onLangChange(() => {
    applyStaticLabels();
    if (cachedRooms.length > 0 || elements.container.innerHTML) {
      renderTable(cachedRooms);
    }
  });

  await loadRoomTypeOptions();
  await loadRooms();
}

async function loadRoomTypeOptions() {
  try {
    cachedTypes = await api.get('room-types', canEdit ? { includeInactive: true } : null);
    renderTypeSelects();
  } catch (err) {
    ui.showAlert(elements.pageAlert, 'danger', err.message || 'Could not load room types.');
  }
}

async function loadRooms() {
  elements.pageAlert.innerHTML = '';
  ui.setLoading(elements.container, true);

  const query = {};
  if (elements.filterType.value) {
    query.roomTypeId = elements.filterType.value;
  }
  if (elements.filterStatus.value) {
    query.status = elements.filterStatus.value;
  }

  try {
    cachedRooms = await api.get('rooms', query);
    renderTable(cachedRooms);
  } catch (err) {
    elements.container.innerHTML = '';
    ui.showAlert(elements.pageAlert, 'danger', err.message || 'Could not load rooms.');
  } finally {
    ui.setLoading(elements.container, false);
  }
}

function renderTable(rooms) {
  if (!rooms || rooms.length === 0) {
    ui.showEmpty(elements.container, t('admin.rooms.empty'), '');
    return;
  }

  const actionsHeader = canEdit ? `<th scope="col" class="text-end">${ui.escapeHtml(t('admin.actions'))}</th>` : '';

  const rowsHtml = rooms.map((room) => {
    const roomNum = ui.escapeHtml(room.roomNumber);
    const actionsCell = canEdit
      ? `
        <td class="text-end">
          <div class="d-inline-flex gap-1">
            <button type="button" class="btn btn-sm btn-outline-primary" data-action="edit" data-id="${room.id}">${ui.escapeHtml(t('admin.edit'))}</button>
            <button type="button" class="btn btn-sm btn-outline-danger" data-action="delete" data-id="${room.id}" data-number="${roomNum}">${ui.escapeHtml(t('admin.delete'))}</button>
          </div>
        </td>
      `
      : '';

    return `
      <tr>
        <td class="fw-semibold">${roomNum}</td>
        <td class="text-end tabular-nums">${room.floor}</td>
        <td>${ui.escapeHtml(localizeRoomTypeName(room.roomTypeName))}</td>
        <td>${ui.statusBadge(room.status)}</td>
        <td>${ui.escapeHtml(room.notes || '')}</td>
        ${actionsCell}
      </tr>
    `;
  }).join('');

  elements.container.innerHTML = `
    <div class="table-responsive">
      <table class="table table-hover align-middle mb-0">
        <thead>
          <tr>
            <th scope="col">${ui.escapeHtml(t('admin.rooms.col.number'))}</th>
            <th scope="col" class="text-end">${ui.escapeHtml(t('admin.rooms.col.floor'))}</th>
            <th scope="col">${ui.escapeHtml(t('admin.rooms.col.type'))}</th>
            <th scope="col">${ui.escapeHtml(t('admin.rooms.col.status'))}</th>
            <th scope="col">${ui.escapeHtml(t('admin.rooms.col.notes'))}</th>
            ${actionsHeader}
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>
  `;
}

function openModal(room) {
  editingId = room ? room.id : null;
  elements.modalTitle.textContent = room
    ? t('admin.rooms.modal.editTitle', { number: room.roomNumber })
    : t('admin.rooms.modal.newTitle');
  elements.modalAlert.innerHTML = '';
  ui.clearFieldErrors(elements.form);
  elements.form.classList.remove('was-validated');

  if (room) {
    elements.roomNumber.value = room.roomNumber;
    elements.floor.value = room.floor;
    elements.roomTypeId.value = String(room.roomTypeId);
    elements.status.value = room.status;
    elements.notes.value = room.notes || '';
  } else {
    elements.form.reset();
    elements.status.value = 'Available';
  }

  modal?.show();
}

async function onTableClick(event) {
  const button = event.target.closest('button[data-action]');
  if (!button || !canEdit) {
    return;
  }

  const action = button.dataset.action;
  const id = Number(button.dataset.id);

  if (action === 'edit') {
    const target = cachedRooms.find((r) => r.id === id) || null;
    if (target) {
      openModal(target);
    }
  } else if (action === 'delete') {
    const number = button.dataset.number || `#${id}`;
    const confirmed = await ui.confirm(t('admin.rooms.deletePrompt', { number }), {
      title: t('admin.rooms.deleteTitle'),
      confirmText: t('admin.delete'),
      danger: true
    });
    if (!confirmed) {
      return;
    }

    elements.pageAlert.innerHTML = '';
    ui.setButtonBusy(button, true);
    try {
      await api.delete(`rooms/${id}`);
      ui.toast('success', t('admin.rooms.deleted', { number }));
      await loadRooms();
    } catch (err) {
      ui.showAlert(elements.pageAlert, 'danger', err.message || 'Could not delete room.');
    } finally {
      ui.setButtonBusy(button, false);
    }
  }
}

async function onSubmit(event) {
  event.preventDefault();
  elements.modalAlert.innerHTML = '';
  ui.clearFieldErrors(elements.form);
  elements.form.classList.add('was-validated');

  if (!elements.form.checkValidity()) {
    return;
  }

  const payload = {
    roomNumber: elements.roomNumber.value.trim(),
    floor: Number(elements.floor.value),
    roomTypeId: Number(elements.roomTypeId.value),
    status: elements.status.value,
    notes: elements.notes.value.trim() || null
  };

  ui.setButtonBusy(elements.submitBtn, true);

  try {
    if (editingId) {
      await api.put(`rooms/${editingId}`, payload);
      ui.toast('success', t('admin.rooms.updated'));
    } else {
      await api.post('rooms', payload);
      ui.toast('success', t('admin.rooms.created'));
    }

    modal?.hide();
    await loadRooms();
  } catch (err) {
    ui.showAlert(elements.modalAlert, 'danger', err.message || 'Could not save room.');
    if (err.errors) {
      ui.showFieldErrors(elements.form, err.errors);
    }
  } finally {
    ui.setButtonBusy(elements.submitBtn, false);
  }
}

init();
