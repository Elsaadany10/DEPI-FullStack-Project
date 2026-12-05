import { api } from '../../shared/api.js';
import * as auth from '../../shared/auth.js';
import * as ui from '../../shared/ui.js';
import * as layout from '../../shared/layout.js';

const elements = {
  createBtn: document.getElementById('create-room-type-btn'),
  pageAlert: document.getElementById('page-alert'),
  container: document.getElementById('room-types-container'),
  modalEl: document.getElementById('room-type-modal'),
  modalTitle: document.getElementById('room-type-modal-title'),
  modalAlert: document.getElementById('modal-alert'),
  form: document.getElementById('room-type-form'),
  name: document.getElementById('rt-name'),
  price: document.getElementById('rt-price'),
  guests: document.getElementById('rt-guests'),
  image: document.getElementById('rt-image'),
  description: document.getElementById('rt-description'),
  isActive: document.getElementById('rt-active'),
  submitBtn: document.getElementById('rt-submit-btn')
};

let modal = null;
let editingId = null;
let cachedTypes = [];

async function init() {
  if (!auth.requireRole('Admin')) {
    return;
  }

  layout.render({ activeKey: 'room-types', title: 'Room Types' });

  if (window.bootstrap?.Modal && elements.modalEl) {
    modal = new window.bootstrap.Modal(elements.modalEl);
  }

  elements.createBtn.addEventListener('click', () => openModal(null));
  elements.form.addEventListener('submit', onSubmit);
  elements.container.addEventListener('click', onTableClick);

  await loadRoomTypes();
}

async function loadRoomTypes() {
  elements.pageAlert.innerHTML = '';
  ui.setLoading(elements.container, true);

  try {
    cachedTypes = await api.get('room-types', { includeInactive: true });
    renderTable(cachedTypes);
  } catch (err) {
    elements.container.innerHTML = '';
    ui.showAlert(elements.pageAlert, 'danger', err.message || 'Could not load room types.');
  } finally {
    ui.setLoading(elements.container, false);
  }
}

function renderTable(types) {
  if (!types || types.length === 0) {
    ui.showEmpty(elements.container, 'No room types created yet.', '');
    return;
  }

  const rowsHtml = types.map((rt) => {
    const name = ui.escapeHtml(rt.name);
    const statusText = rt.isActive ? 'Active' : 'Inactive';
    const deactivateBtn = rt.isActive
      ? `<button type="button" class="btn btn-sm btn-outline-danger" data-action="deactivate" data-id="${rt.id}" data-name="${name}">Deactivate</button>`
      : '';

    return `
      <tr>
        <td>
          <div class="fw-semibold">${name}</div>
          <div class="small text-muted">${ui.escapeHtml(rt.description || '')}</div>
        </td>
        <td class="text-end tabular-nums">${ui.escapeHtml(ui.formatMoney(rt.pricePerNight))}</td>
        <td class="text-end tabular-nums">${rt.maxGuests}</td>
        <td>${ui.statusBadge(statusText)}</td>
        <td class="text-end">
          <div class="d-inline-flex gap-1">
            <button type="button" class="btn btn-sm btn-outline-primary" data-action="edit" data-id="${rt.id}">Edit</button>
            ${deactivateBtn}
          </div>
        </td>
      </tr>
    `;
  }).join('');

  elements.container.innerHTML = `
    <div class="table-responsive">
      <table class="table table-hover align-middle mb-0">
        <thead>
          <tr>
            <th scope="col">Name</th>
            <th scope="col" class="text-end">Price / Night</th>
            <th scope="col" class="text-end">Max Guests</th>
            <th scope="col">Status</th>
            <th scope="col" class="text-end">Actions</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>
  `;
}

function openModal(roomType) {
  editingId = roomType ? roomType.id : null;
  elements.modalTitle.textContent = roomType ? `Edit ${roomType.name}` : 'New Room Type';
  elements.modalAlert.innerHTML = '';
  ui.clearFieldErrors(elements.form);
  elements.form.classList.remove('was-validated');

  if (roomType) {
    elements.name.value = roomType.name;
    elements.price.value = roomType.pricePerNight;
    elements.guests.value = roomType.maxGuests;
    elements.image.value = roomType.imageUrl || '';
    elements.description.value = roomType.description || '';
    elements.isActive.checked = Boolean(roomType.isActive);
  } else {
    elements.form.reset();
    elements.isActive.checked = true;
  }

  modal?.show();
}

async function onTableClick(event) {
  const button = event.target.closest('button[data-action]');
  if (!button) {
    return;
  }

  const action = button.dataset.action;
  const id = Number(button.dataset.id);

  if (action === 'edit') {
    const target = cachedTypes.find((t) => t.id === id) || null;
    if (target) {
      openModal(target);
    }
  } else if (action === 'deactivate') {
    const name = button.dataset.name || `#${id}`;
    const confirmed = await ui.confirm(`Deactivate room type ${name}?`, {
      title: 'Deactivate Room Type',
      confirmText: 'Deactivate',
      danger: true
    });
    if (!confirmed) {
      return;
    }

    elements.pageAlert.innerHTML = '';
    ui.setButtonBusy(button, true);
    try {
      await api.delete(`room-types/${id}`);
      ui.toast('success', `Room type ${name} deactivated.`);
      await loadRoomTypes();
    } catch (err) {
      ui.showAlert(elements.pageAlert, 'danger', err.message || 'Could not deactivate room type.');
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
    name: elements.name.value.trim(),
    pricePerNight: Number(elements.price.value),
    maxGuests: Number(elements.guests.value),
    imageUrl: elements.image.value.trim() || null,
    description: elements.description.value.trim() || null,
    isActive: elements.isActive.checked
  };

  ui.setButtonBusy(elements.submitBtn, true);

  try {
    if (editingId) {
      await api.put(`room-types/${editingId}`, payload);
      ui.toast('success', 'Room type updated.');
    } else {
      await api.post('room-types', payload);
      ui.toast('success', 'Room type created.');
    }

    modal?.hide();
    await loadRoomTypes();
  } catch (err) {
    ui.showAlert(elements.modalAlert, 'danger', err.message || 'Could not save room type.');
    if (err.errors) {
      ui.showFieldErrors(elements.form, err.errors);
    }
  } finally {
    ui.setButtonBusy(elements.submitBtn, false);
  }
}

init();
