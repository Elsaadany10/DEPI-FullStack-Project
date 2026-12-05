import { api } from '../../shared/api.js';
import * as auth from '../../shared/auth.js';
import * as ui from '../../shared/ui.js';
import * as layout from '../../shared/layout.js';

const elements = {
  subtitle: document.getElementById('rooms-subtitle'),
  createBtn: document.getElementById('create-room-btn'),
  pageAlert: document.getElementById('page-alert'),
  filterForm: document.getElementById('rooms-filter-form'),
  filterType: document.getElementById('filter-room-type'),
  filterStatus: document.getElementById('filter-room-status'),
  filterResetBtn: document.getElementById('filter-reset-btn'),
  container: document.getElementById('rooms-container'),
  modalEl: document.getElementById('room-modal'),
  modalTitle: document.getElementById('room-modal-title'),
  modalAlert: document.getElementById('modal-alert'),
  form: document.getElementById('room-form'),
  roomNumber: document.getElementById('room-number'),
  floor: document.getElementById('room-floor'),
  roomTypeId: document.getElementById('room-type-id'),
  status: document.getElementById('room-status'),
  notes: document.getElementById('room-notes'),
  submitBtn: document.getElementById('room-submit-btn')
};

let modal = null;
let canEdit = false;
let editingId = null;
let cachedRooms = [];
let cachedTypes = [];

async function init() {
  if (!auth.requireRole('Receptionist', 'Admin')) {
    return;
  }

  canEdit = auth.hasRole('Admin');
  layout.render({ activeKey: 'rooms', title: 'Rooms' });

  if (canEdit) {
    elements.createBtn.classList.remove('d-none');
    elements.subtitle.textContent = 'Create, edit, delete rooms, or set Maintenance status.';
  } else {
    elements.subtitle.textContent = 'Read-only view of hotel rooms and current status.';
  }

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

  await loadRoomTypeOptions();
  await loadRooms();
}

async function loadRoomTypeOptions() {
  try {
    cachedTypes = await api.get('room-types', canEdit ? { includeInactive: true } : null);
    const optionsHtml = cachedTypes
      .map((rt) => `<option value="${rt.id}">${ui.escapeHtml(rt.name)}${rt.isActive ? '' : ' (Inactive)'}</option>`)
      .join('');

    elements.filterType.innerHTML = `<option value="">All room types</option>${optionsHtml}`;
    elements.roomTypeId.innerHTML = optionsHtml;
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
    ui.showEmpty(elements.container, 'No rooms match the selected filters.', '');
    return;
  }

  const actionsHeader = canEdit ? '<th scope="col" class="text-end">Actions</th>' : '';

  const rowsHtml = rooms.map((room) => {
    const roomNum = ui.escapeHtml(room.roomNumber);
    const actionsCell = canEdit
      ? `
        <td class="text-end">
          <div class="d-inline-flex gap-1">
            <button type="button" class="btn btn-sm btn-outline-primary" data-action="edit" data-id="${room.id}">Edit</button>
            <button type="button" class="btn btn-sm btn-outline-danger" data-action="delete" data-id="${room.id}" data-number="${roomNum}">Delete</button>
          </div>
        </td>
      `
      : '';

    return `
      <tr>
        <td class="fw-semibold">${roomNum}</td>
        <td class="text-end tabular-nums">${room.floor}</td>
        <td>${ui.escapeHtml(room.roomTypeName)}</td>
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
            <th scope="col">Room #</th>
            <th scope="col" class="text-end">Floor</th>
            <th scope="col">Room Type</th>
            <th scope="col">Status</th>
            <th scope="col">Notes</th>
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
  elements.modalTitle.textContent = room ? `Edit Room ${room.roomNumber}` : 'New Room';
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
    const confirmed = await ui.confirm(`Delete room ${number}?`, {
      title: 'Delete Room',
      confirmText: 'Delete',
      danger: true
    });
    if (!confirmed) {
      return;
    }

    elements.pageAlert.innerHTML = '';
    ui.setButtonBusy(button, true);
    try {
      await api.delete(`rooms/${id}`);
      ui.toast('success', `Room ${number} deleted.`);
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
      ui.toast('success', 'Room updated.');
    } else {
      await api.post('rooms', payload);
      ui.toast('success', 'Room created.');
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
