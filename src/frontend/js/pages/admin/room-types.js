import { api } from '../../shared/api.js';
import * as auth from '../../shared/auth.js';
import { localizeRoomType, onLangChange, t } from '../../shared/i18n.js';
import * as ui from '../../shared/ui.js';
import * as layout from '../../shared/layout.js';

const elements = {
  pageTitle: document.getElementById('rt-page-title'),
  pageSubtitle: document.getElementById('rt-page-subtitle'),
  createBtn: document.getElementById('create-room-type-btn'),
  pageAlert: document.getElementById('page-alert'),
  container: document.getElementById('room-types-container'),
  modalEl: document.getElementById('room-type-modal'),
  modalTitle: document.getElementById('room-type-modal-title'),
  modalCloseX: document.getElementById('rt-modal-close-x'),
  modalAlert: document.getElementById('modal-alert'),
  form: document.getElementById('room-type-form'),
  nameLabel: document.getElementById('rt-name-label'),
  name: document.getElementById('rt-name'),
  nameErr: document.getElementById('rt-name-err'),
  priceLabel: document.getElementById('rt-price-label'),
  price: document.getElementById('rt-price'),
  priceErr: document.getElementById('rt-price-err'),
  guestsLabel: document.getElementById('rt-guests-label'),
  guests: document.getElementById('rt-guests'),
  guestsErr: document.getElementById('rt-guests-err'),
  imageLabel: document.getElementById('rt-image-label'),
  image: document.getElementById('rt-image'),
  descriptionLabel: document.getElementById('rt-description-label'),
  description: document.getElementById('rt-description'),
  isActiveLabel: document.getElementById('rt-active-label'),
  isActive: document.getElementById('rt-active'),
  cancelBtn: document.getElementById('rt-cancel-btn'),
  submitBtn: document.getElementById('rt-submit-btn')
};

let modal = null;
let editingId = null;
let cachedTypes = [];

function applyStaticLabels() {
  if (elements.pageTitle) elements.pageTitle.textContent = t('admin.roomTypes.title');
  if (elements.pageSubtitle) elements.pageSubtitle.textContent = t('admin.roomTypes.subtitle');
  if (elements.createBtn) elements.createBtn.textContent = t('admin.roomTypes.newBtn');
  if (elements.modalCloseX) elements.modalCloseX.setAttribute('aria-label', t('ui.close'));
  if (elements.nameLabel) elements.nameLabel.textContent = t('admin.roomTypes.modal.name');
  if (elements.nameErr) elements.nameErr.textContent = t('admin.roomTypes.errName');
  if (elements.priceLabel) elements.priceLabel.textContent = t('admin.roomTypes.modal.price');
  if (elements.priceErr) elements.priceErr.textContent = t('admin.roomTypes.errPrice');
  if (elements.guestsLabel) elements.guestsLabel.textContent = t('admin.roomTypes.modal.maxGuests');
  if (elements.guestsErr) elements.guestsErr.textContent = t('admin.roomTypes.errGuests');
  if (elements.imageLabel) elements.imageLabel.textContent = t('admin.roomTypes.modal.imageUrl');
  if (elements.descriptionLabel) elements.descriptionLabel.textContent = t('admin.roomTypes.modal.description');
  if (elements.isActiveLabel) elements.isActiveLabel.textContent = t('admin.roomTypes.modal.activeCheck');
  if (elements.cancelBtn) elements.cancelBtn.textContent = t('ui.cancel');
  if (elements.submitBtn) elements.submitBtn.textContent = t('admin.roomTypes.saveBtn');
}

async function init() {
  if (!auth.requireRole('Admin')) {
    return;
  }

  layout.render({ activeKey: 'room-types', titleKey: 'nav.roomTypes' });
  applyStaticLabels();

  if (window.bootstrap?.Modal && elements.modalEl) {
    modal = new window.bootstrap.Modal(elements.modalEl);
  }

  elements.createBtn.addEventListener('click', () => openModal(null));
  elements.form.addEventListener('submit', onSubmit);
  elements.container.addEventListener('click', onTableClick);

  onLangChange(() => {
    applyStaticLabels();
    if (cachedTypes.length > 0 || elements.container.innerHTML) {
      renderTable(cachedTypes);
    }
  });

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
    ui.showEmpty(elements.container, t('admin.roomTypes.empty'), '');
    return;
  }

  const rowsHtml = types.map((rt) => {
    const localized = localizeRoomType(rt);
    const displayName = ui.escapeHtml(localized.name);
    const statusText = rt.isActive ? 'Active' : 'Inactive';
    const deactivateBtn = rt.isActive
      ? `<button type="button" class="btn btn-sm btn-outline-danger" data-action="deactivate" data-id="${rt.id}" data-name="${displayName}">${ui.escapeHtml(t('admin.deactivate'))}</button>`
      : '';

    return `
      <tr>
        <td>
          <div class="fw-semibold">${displayName}</div>
          <div class="small text-muted">${ui.escapeHtml(localized.description || '')}</div>
        </td>
        <td class="text-end tabular-nums">${ui.escapeHtml(ui.formatMoney(rt.pricePerNight))}</td>
        <td class="text-end tabular-nums">${rt.maxGuests}</td>
        <td>${ui.statusBadge(statusText)}</td>
        <td class="text-end">
          <div class="d-inline-flex gap-1">
            <button type="button" class="btn btn-sm btn-outline-primary" data-action="edit" data-id="${rt.id}">${ui.escapeHtml(t('admin.edit'))}</button>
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
            <th scope="col">${ui.escapeHtml(t('admin.roomTypes.col.name'))}</th>
            <th scope="col" class="text-end">${ui.escapeHtml(t('admin.roomTypes.col.price'))}</th>
            <th scope="col" class="text-end">${ui.escapeHtml(t('admin.roomTypes.col.maxGuests'))}</th>
            <th scope="col">${ui.escapeHtml(t('admin.roomTypes.col.status'))}</th>
            <th scope="col" class="text-end">${ui.escapeHtml(t('admin.actions'))}</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>
  `;
}

function openModal(roomType) {
  editingId = roomType ? roomType.id : null;
  elements.modalTitle.textContent = roomType
    ? t('admin.roomTypes.modal.editTitle', { name: localizeRoomType(roomType).name })
    : t('admin.roomTypes.modal.newTitle');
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
    const target = cachedTypes.find((item) => item.id === id) || null;
    if (target) {
      openModal(target);
    }
  } else if (action === 'deactivate') {
    const name = button.dataset.name || `#${id}`;
    const confirmed = await ui.confirm(t('admin.roomTypes.deactivatePrompt', { name }), {
      title: t('admin.roomTypes.deactivateTitle'),
      confirmText: t('admin.deactivate'),
      danger: true
    });
    if (!confirmed) {
      return;
    }

    elements.pageAlert.innerHTML = '';
    ui.setButtonBusy(button, true);
    try {
      await api.delete(`room-types/${id}`);
      ui.toast('success', t('admin.roomTypes.deactivated', { name }));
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
      ui.toast('success', t('admin.roomTypes.updated'));
    } else {
      await api.post('room-types', payload);
      ui.toast('success', t('admin.roomTypes.created'));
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
