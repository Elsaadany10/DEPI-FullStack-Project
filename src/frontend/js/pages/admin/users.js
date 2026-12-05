import { api } from '../../shared/api.js';
import * as auth from '../../shared/auth.js';
import * as ui from '../../shared/ui.js';
import * as layout from '../../shared/layout.js';

const elements = {
  createBtn: document.getElementById('create-staff-btn'),
  pageAlert: document.getElementById('page-alert'),
  filterForm: document.getElementById('users-filter-form'),
  filterRole: document.getElementById('filter-role'),
  filterActive: document.getElementById('filter-active'),
  filterResetBtn: document.getElementById('filter-reset-btn'),
  container: document.getElementById('users-container'),
  createModalEl: document.getElementById('create-staff-modal'),
  createModalAlert: document.getElementById('create-modal-alert'),
  createForm: document.getElementById('create-staff-form'),
  staffFullName: document.getElementById('staff-fullname'),
  staffEmail: document.getElementById('staff-email'),
  staffPassword: document.getElementById('staff-password'),
  staffPhone: document.getElementById('staff-phone'),
  staffRole: document.getElementById('staff-role'),
  createSubmitBtn: document.getElementById('create-staff-submit-btn'),
  editModalEl: document.getElementById('edit-user-modal'),
  editModalTitle: document.getElementById('edit-user-title'),
  editModalAlert: document.getElementById('edit-modal-alert'),
  editForm: document.getElementById('edit-user-form'),
  editEmail: document.getElementById('edit-email'),
  editFullName: document.getElementById('edit-fullname'),
  editPhone: document.getElementById('edit-phone'),
  editRole: document.getElementById('edit-role'),
  editActive: document.getElementById('edit-active'),
  editSubmitBtn: document.getElementById('edit-user-submit-btn')
};

let createModal = null;
let editModal = null;
let editingUser = null;
let cachedUsers = [];

async function init() {
  if (!auth.requireRole('Admin')) {
    return;
  }

  layout.render({ activeKey: 'users', title: 'Users & Staff' });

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
    ui.showEmpty(elements.container, 'No users match the selected filters.', '');
    return;
  }

  const currentUser = auth.getUser();

  const rowsHtml = users.map((u) => {
    const isSelf = currentUser && currentUser.id === u.id;
    const statusText = u.isActive ? 'Active' : 'Inactive';
    const quickDeactivate = u.isActive && !isSelf
      ? `<button type="button" class="btn btn-sm btn-outline-danger" data-action="deactivate" data-id="${u.id}" data-name="${ui.escapeHtml(u.fullName)}">Deactivate</button>`
      : '';

    return `
      <tr>
        <td class="fw-semibold">${ui.escapeHtml(u.fullName)}${isSelf ? ' <span class="badge text-bg-light border">You</span>' : ''}</td>
        <td>${ui.escapeHtml(u.email)}</td>
        <td>${ui.escapeHtml(u.phone || '-')}</td>
        <td>${ui.escapeHtml(u.role)}</td>
        <td>${ui.statusBadge(statusText)}</td>
        <td>${ui.escapeHtml(ui.formatDate(u.createdAt))}</td>
        <td class="text-end">
          <div class="d-inline-flex gap-1">
            <button type="button" class="btn btn-sm btn-outline-primary" data-action="edit" data-id="${u.id}">Edit</button>
            ${quickDeactivate}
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
            <th scope="col">Email</th>
            <th scope="col">Phone</th>
            <th scope="col">Role</th>
            <th scope="col">Status</th>
            <th scope="col">Created</th>
            <th scope="col" class="text-end">Actions</th>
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
  elements.editModalTitle.textContent = `Edit ${user.fullName}`;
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
    const confirmed = await ui.confirm(`Deactivate user ${target.fullName}?`, {
      title: 'Deactivate User',
      confirmText: 'Deactivate',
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
      ui.toast('success', `User ${target.fullName} deactivated.`);
      await loadUsers();
    } catch (err) {
      ui.showAlert(elements.pageAlert, 'danger', err.message || 'Could not deactivate user.');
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

    ui.toast('success', 'Staff account created.');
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

    ui.toast('success', 'User updated.');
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
