import { api } from '../../shared/api.js';
import * as auth from '../../shared/auth.js';
import { onLangChange, t } from '../../shared/i18n.js';
import * as ui from '../../shared/ui.js';
import * as layout from '../../shared/layout.js';

const elements = {
  pageTitle: document.getElementById('users-page-title'),
  pageSubtitle: document.getElementById('users-page-subtitle'),
  createBtn: document.getElementById('create-staff-btn'),
  pageAlert: document.getElementById('page-alert'),
  filterForm: document.getElementById('users-filter-form'),
  filterRoleLabel: document.getElementById('filter-role-label'),
  filterRole: document.getElementById('filter-role'),
  filterActiveLabel: document.getElementById('filter-active-label'),
  filterActive: document.getElementById('filter-active'),
  filterSubmitBtn: document.getElementById('filter-submit-btn'),
  filterResetBtn: document.getElementById('filter-reset-btn'),
  container: document.getElementById('users-container'),
  createModalEl: document.getElementById('create-staff-modal'),
  createStaffTitle: document.getElementById('create-staff-title'),
  createModalCloseX: document.getElementById('create-modal-close-x'),
  createModalAlert: document.getElementById('create-modal-alert'),
  createForm: document.getElementById('create-staff-form'),
  staffFullNameLabel: document.getElementById('staff-fullname-label'),
  staffFullName: document.getElementById('staff-fullname'),
  staffFullNameErr: document.getElementById('staff-fullname-err'),
  staffEmailLabel: document.getElementById('staff-email-label'),
  staffEmail: document.getElementById('staff-email'),
  staffEmailErr: document.getElementById('staff-email-err'),
  staffPasswordLabel: document.getElementById('staff-password-label'),
  staffPassword: document.getElementById('staff-password'),
  staffPasswordHelp: document.getElementById('staff-password-help'),
  staffPasswordErr: document.getElementById('staff-password-err'),
  staffPhoneLabel: document.getElementById('staff-phone-label'),
  staffPhone: document.getElementById('staff-phone'),
  staffRoleLabel: document.getElementById('staff-role-label'),
  staffRole: document.getElementById('staff-role'),
  createCancelBtn: document.getElementById('create-staff-cancel-btn'),
  createSubmitBtn: document.getElementById('create-staff-submit-btn'),
  editModalEl: document.getElementById('edit-user-modal'),
  editModalTitle: document.getElementById('edit-user-title'),
  editModalCloseX: document.getElementById('edit-modal-close-x'),
  editModalAlert: document.getElementById('edit-modal-alert'),
  editForm: document.getElementById('edit-user-form'),
  editEmailLabel: document.getElementById('edit-email-label'),
  editEmail: document.getElementById('edit-email'),
  editFullNameLabel: document.getElementById('edit-fullname-label'),
  editFullName: document.getElementById('edit-fullname'),
  editFullNameErr: document.getElementById('edit-fullname-err'),
  editPhoneLabel: document.getElementById('edit-phone-label'),
  editPhone: document.getElementById('edit-phone'),
  editRoleLabel: document.getElementById('edit-role-label'),
  editRole: document.getElementById('edit-role'),
  editActiveLabel: document.getElementById('edit-active-label'),
  editActive: document.getElementById('edit-active'),
  editCancelBtn: document.getElementById('edit-user-cancel-btn'),
  editSubmitBtn: document.getElementById('edit-user-submit-btn')
};

let createModal = null;
let editModal = null;
let editingUser = null;
let cachedUsers = [];

function localizeRole(role) {
  const key = `role.${role}`;
  const translated = t(key);
  return translated !== key ? translated : role;
}

function applyStaticLabels() {
  if (elements.pageTitle) elements.pageTitle.textContent = t('admin.users.title');
  if (elements.pageSubtitle) elements.pageSubtitle.textContent = t('admin.users.subtitle');
  if (elements.createBtn) elements.createBtn.textContent = t('admin.users.newStaffBtn');
  if (elements.filterRoleLabel) elements.filterRoleLabel.textContent = t('admin.users.filter.role');
  if (elements.filterActiveLabel) elements.filterActiveLabel.textContent = t('admin.users.filter.status');
  if (elements.filterSubmitBtn) elements.filterSubmitBtn.textContent = t('admin.filter');
  if (elements.filterResetBtn) elements.filterResetBtn.textContent = t('admin.reset');

  if (elements.filterRole) {
    for (const opt of elements.filterRole.options) {
      opt.textContent = opt.value ? localizeRole(opt.value) : t('admin.users.filter.allRoles');
    }
  }
  if (elements.filterActive) {
    for (const opt of elements.filterActive.options) {
      if (opt.value === 'true') opt.textContent = t('admin.users.filter.active');
      else if (opt.value === 'false') opt.textContent = t('admin.users.filter.inactive');
      else opt.textContent = t('admin.allStatuses');
    }
  }

  if (elements.createStaffTitle) elements.createStaffTitle.textContent = t('admin.users.modal.newTitle');
  if (elements.createModalCloseX) elements.createModalCloseX.setAttribute('aria-label', t('ui.close'));
  if (elements.staffFullNameLabel) elements.staffFullNameLabel.textContent = t('admin.users.modal.fullName');
  if (elements.staffFullNameErr) elements.staffFullNameErr.textContent = t('admin.users.modal.errName');
  if (elements.staffEmailLabel) elements.staffEmailLabel.textContent = t('admin.users.modal.email');
  if (elements.staffEmailErr) elements.staffEmailErr.textContent = t('validation.invalidEmail');
  if (elements.staffPasswordLabel) elements.staffPasswordLabel.textContent = t('admin.users.modal.password');
  if (elements.staffPasswordHelp) elements.staffPasswordHelp.textContent = t('admin.users.modal.passwordHelp');
  if (elements.staffPasswordErr) elements.staffPasswordErr.textContent = t('admin.users.modal.errPassword');
  if (elements.staffPhoneLabel) elements.staffPhoneLabel.textContent = t('admin.users.modal.phone');
  if (elements.staffRoleLabel) elements.staffRoleLabel.textContent = t('admin.users.modal.role');
  if (elements.createCancelBtn) elements.createCancelBtn.textContent = t('ui.cancel');
  if (elements.createSubmitBtn) elements.createSubmitBtn.textContent = t('admin.users.modal.createBtn');

  if (elements.staffRole) {
    for (const opt of elements.staffRole.options) {
      opt.textContent = localizeRole(opt.value);
    }
  }

  if (elements.editModalCloseX) elements.editModalCloseX.setAttribute('aria-label', t('ui.close'));
  if (elements.editEmailLabel) elements.editEmailLabel.textContent = t('admin.users.modal.email');
  if (elements.editFullNameLabel) elements.editFullNameLabel.textContent = t('admin.users.modal.fullName');
  if (elements.editFullNameErr) elements.editFullNameErr.textContent = t('admin.users.modal.errName');
  if (elements.editPhoneLabel) elements.editPhoneLabel.textContent = t('admin.users.modal.phone');
  if (elements.editRoleLabel) elements.editRoleLabel.textContent = t('admin.users.modal.role');
  if (elements.editActiveLabel) elements.editActiveLabel.textContent = t('admin.users.modal.editActive');
  if (elements.editCancelBtn) elements.editCancelBtn.textContent = t('ui.cancel');
  if (elements.editSubmitBtn) elements.editSubmitBtn.textContent = t('admin.users.modal.saveBtn');

  if (elements.editRole) {
    for (const opt of elements.editRole.options) {
      opt.textContent = localizeRole(opt.value);
    }
  }
  if (editingUser && elements.editModalTitle) {
    elements.editModalTitle.textContent = t('admin.users.modal.editTitle', { name: editingUser.fullName });
  }
}

async function init() {
  if (!auth.requireRole('Admin')) {
    return;
  }

  layout.render({ activeKey: 'users', titleKey: 'nav.users' });
  applyStaticLabels();

  if (window.bootstrap?.Modal) {
    createModal = new window.bootstrap.Modal(elements.createModalEl);
    editModal = new window.bootstrap.Modal(elements.editModalEl);
  }

  elements.filterForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    await loadUsers();
  });

  elements.filterResetBtn.addEventListener('click', async () => {
    elements.filterForm.reset();
    await loadUsers();
  });

  elements.createBtn.addEventListener('click', openCreateModal);
  elements.createForm.addEventListener('submit', onCreateStaff);
  elements.editForm.addEventListener('submit', onEditUser);
  elements.container.addEventListener('click', onTableClick);

  onLangChange(() => {
    applyStaticLabels();
    if (cachedUsers.length > 0 || elements.container.innerHTML) {
      renderTable(cachedUsers);
    }
  });

  await loadUsers();
}

async function loadUsers() {
  elements.pageAlert.innerHTML = '';
  ui.setLoading(elements.container, true);

  const query = {};
  if (elements.filterRole.value) {
    query.role = elements.filterRole.value;
  }
  if (elements.filterActive.value) {
    query.isActive = elements.filterActive.value;
  }

  try {
    cachedUsers = await api.get('users', query);
    renderTable(cachedUsers);
  } catch (err) {
    elements.container.innerHTML = '';
    ui.showAlert(elements.pageAlert, 'danger', err.message || 'Could not load users.');
  } finally {
    ui.setLoading(elements.container, false);
  }
}

function renderTable(users) {
  if (!users || users.length === 0) {
    ui.showEmpty(elements.container, t('admin.users.empty'), '');
    return;
  }

  const currentUser = auth.getUser();

  const rowsHtml = users.map((u) => {
    const isSelf = currentUser && currentUser.id === u.id;
    const statusText = u.isActive ? 'Active' : 'Inactive';
    const quickDeactivate = u.isActive && !isSelf
      ? `<button type="button" class="btn btn-sm btn-outline-secondary" data-action="deactivate" data-id="${u.id}" data-name="${ui.escapeHtml(u.fullName)}">${ui.escapeHtml(t('admin.deactivate'))}</button>`
      : '';
    const quickDelete = !isSelf
      ? `<button type="button" class="btn btn-sm btn-outline-danger" data-action="delete" data-id="${u.id}" data-name="${ui.escapeHtml(u.fullName)}">${ui.escapeHtml(t('admin.delete'))}</button>`
      : '';

    return `
      <tr>
        <td class="fw-semibold">${ui.escapeHtml(u.fullName)}${isSelf ? ` <span class="badge text-bg-light border">${ui.escapeHtml(t('admin.youBadge'))}</span>` : ''}</td>
        <td>${ui.escapeHtml(u.email)}</td>
        <td>${ui.escapeHtml(u.phone || '-')}</td>
        <td>${ui.escapeHtml(localizeRole(u.role))}</td>
        <td>${ui.statusBadge(statusText)}</td>
        <td>${ui.escapeHtml(ui.formatDate(u.createdAt))}</td>
        <td class="text-end">
          <div class="d-inline-flex gap-1">
            <button type="button" class="btn btn-sm btn-outline-primary" data-action="edit" data-id="${u.id}">${ui.escapeHtml(t('admin.edit'))}</button>
            ${quickDeactivate}
            ${quickDelete}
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
            <th scope="col">${ui.escapeHtml(t('admin.users.col.name'))}</th>
            <th scope="col">${ui.escapeHtml(t('admin.users.col.email'))}</th>
            <th scope="col">${ui.escapeHtml(t('admin.users.col.phone'))}</th>
            <th scope="col">${ui.escapeHtml(t('admin.users.col.role'))}</th>
            <th scope="col">${ui.escapeHtml(t('admin.users.col.status'))}</th>
            <th scope="col">${ui.escapeHtml(t('admin.users.col.created'))}</th>
            <th scope="col" class="text-end">${ui.escapeHtml(t('admin.actions'))}</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>
  `;
}

function openCreateModal() {
  elements.createModalAlert.innerHTML = '';
  ui.clearFieldErrors(elements.createForm);
  elements.createForm.classList.remove('was-validated');
  elements.createForm.reset();
  elements.staffRole.value = 'Receptionist';
  createModal?.show();
}

function openEditModal(user) {
  editingUser = user;
  elements.editModalTitle.textContent = t('admin.users.modal.editTitle', { name: user.fullName });
  elements.editModalAlert.innerHTML = '';
  ui.clearFieldErrors(elements.editForm);
  elements.editForm.classList.remove('was-validated');

  elements.editEmail.value = user.email;
  elements.editFullName.value = user.fullName;
  elements.editPhone.value = user.phone || '';
  elements.editRole.value = user.role;
  elements.editActive.checked = Boolean(user.isActive);

  // A12: Guest accounts cannot become staff and staff cannot become Guest.
  const guestOption = elements.editRole.querySelector('option[value="Guest"]');
  const isGuest = user.role === 'Guest';
  elements.editRole.disabled = isGuest;
  if (guestOption) {
    guestOption.disabled = !isGuest;
  }

  editModal?.show();
}

async function onTableClick(event) {
  const button = event.target.closest('button[data-action]');
  if (!button) {
    return;
  }

  const action = button.dataset.action;
  const id = Number(button.dataset.id);
  const target = cachedUsers.find((u) => u.id === id);
  if (!target) {
    return;
  }

  if (action === 'edit') {
    openEditModal(target);
  } else if (action === 'deactivate') {
    const confirmed = await ui.confirm(t('admin.users.deactivatePrompt', { name: target.fullName }), {
      title: t('admin.users.deactivateTitle'),
      confirmText: t('admin.deactivate'),
      danger: true
    });
    if (!confirmed) {
      return;
    }

    elements.pageAlert.innerHTML = '';
    ui.setButtonBusy(button, true);
    try {
      await api.put(`users/${target.id}`, {
        fullName: target.fullName,
        phone: target.phone,
        role: target.role,
        isActive: false
      });
      ui.toast('success', t('admin.users.deactivated', { name: target.fullName }));
      await loadUsers();
    } catch (err) {
      ui.showAlert(elements.pageAlert, 'danger', err.message || 'Could not deactivate user.');
    } finally {
      ui.setButtonBusy(button, false);
    }
  } else if (action === 'delete') {
    const confirmed = await ui.confirm(
      t('admin.users.deletePrompt', { name: target.fullName, email: target.email }),
      {
        title: t('admin.users.deleteTitle'),
        confirmText: t('admin.delete'),
        danger: true
      }
    );
    if (!confirmed) {
      return;
    }

    elements.pageAlert.innerHTML = '';
    ui.setButtonBusy(button, true);
    try {
      await api.delete(`users/${target.id}`);
      ui.toast('success', t('admin.users.deleted', { name: target.fullName }));
      await loadUsers();
    } catch (err) {
      const alertType = err.status === 409 ? 'warning' : 'danger';
      ui.showAlert(elements.pageAlert, alertType, err.message || 'Could not delete user.');
    } finally {
      ui.setButtonBusy(button, false);
    }
  }
}

async function onCreateStaff(event) {
  event.preventDefault();
  elements.createModalAlert.innerHTML = '';
  ui.clearFieldErrors(elements.createForm);
  elements.createForm.classList.add('was-validated');

  if (!elements.createForm.checkValidity()) {
    return;
  }

  ui.setButtonBusy(elements.createSubmitBtn, true);

  try {
    await api.post('users', {
      fullName: elements.staffFullName.value.trim(),
      email: elements.staffEmail.value.trim(),
      password: elements.staffPassword.value,
      phone: elements.staffPhone.value.trim() || null,
      role: elements.staffRole.value
    });

    ui.toast('success', t('admin.users.created'));
    createModal?.hide();
    await loadUsers();
  } catch (err) {
    ui.showAlert(elements.createModalAlert, 'danger', err.message || 'Could not create staff account.');
    if (err.errors) {
      ui.showFieldErrors(elements.createForm, err.errors);
    }
  } finally {
    ui.setButtonBusy(elements.createSubmitBtn, false);
  }
}

async function onEditUser(event) {
  event.preventDefault();
  if (!editingUser) {
    return;
  }

  elements.editModalAlert.innerHTML = '';
  ui.clearFieldErrors(elements.editForm);
  elements.editForm.classList.add('was-validated');

  if (!elements.editForm.checkValidity()) {
    return;
  }

  ui.setButtonBusy(elements.editSubmitBtn, true);

  try {
    await api.put(`users/${editingUser.id}`, {
      fullName: elements.editFullName.value.trim(),
      phone: elements.editPhone.value.trim() || null,
      role: elements.editRole.value,
      isActive: elements.editActive.checked
    });

    ui.toast('success', t('admin.users.updated'));
    editModal?.hide();
    await loadUsers();
  } catch (err) {
    ui.showAlert(elements.editModalAlert, 'danger', err.message || 'Could not update user.');
    if (err.errors) {
      ui.showFieldErrors(elements.editForm, err.errors);
    }
  } finally {
    ui.setButtonBusy(elements.editSubmitBtn, false);
  }
}

init();
