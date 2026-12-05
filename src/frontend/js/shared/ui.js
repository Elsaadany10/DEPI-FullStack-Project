export function escapeHtml(text) {
  if (text === null || text === undefined) {
    return '';
  }

  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function showAlert(container, type, message) {
  if (!container) {
    return;
  }

  const allowed = ['primary', 'secondary', 'success', 'danger', 'warning', 'info'];
  const variant = allowed.includes(type) ? type : 'info';

  container.innerHTML = `
    <div class="alert alert-${variant} alert-dismissible fade show" role="alert">
      <span>${escapeHtml(message)}</span>
      <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
    </div>
  `;
}

export function toast(type, message) {
  let host = document.getElementById('app-toast-container');
  if (!host) {
    host = document.createElement('div');
    host.id = 'app-toast-container';
    host.className = 'toast-container position-fixed top-0 end-0 p-3';
    host.style.zIndex = '1090';
    document.body.appendChild(host);
  }

  const bgClass = type === 'danger'
    ? 'text-bg-danger'
    : type === 'warning'
      ? 'text-bg-warning'
      : 'text-bg-success';

  const toastEl = document.createElement('div');
  toastEl.className = `toast align-items-center ${bgClass} border-0`;
  toastEl.setAttribute('role', 'status');
  toastEl.setAttribute('aria-live', 'polite');
  toastEl.setAttribute('aria-atomic', 'true');
  toastEl.innerHTML = `
    <div class="d-flex">
      <div class="toast-body">${escapeHtml(message)}</div>
      <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
    </div>
  `;

  host.appendChild(toastEl);

  if (window.bootstrap?.Toast) {
    const instance = new window.bootstrap.Toast(toastEl, { delay: 3500 });
    toastEl.addEventListener('hidden.bs.toast', () => toastEl.remove());
    instance.show();
  } else {
    setTimeout(() => toastEl.remove(), 3500);
  }
}

export function setLoading(container, on) {
  if (!container) {
    return;
  }

  if (on) {
    container.setAttribute('aria-busy', 'true');
    container.innerHTML = `
      <div class="d-flex align-items-center justify-content-center py-4 text-muted">
        <div class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></div>
        <span>Loading...</span>
      </div>
    `;
  } else {
    container.removeAttribute('aria-busy');
  }
}

export function showEmpty(container, message, actionHtml = '') {
  if (!container) {
    return;
  }

  container.innerHTML = `
    <div class="empty-state">
      <p class="text-muted mb-2">${escapeHtml(message)}</p>
      ${actionHtml || ''}
    </div>
  `;
}

export function clearFieldErrors(form) {
  if (!form) {
    return;
  }

  form.querySelectorAll('.is-invalid').forEach((el) => el.classList.remove('is-invalid'));
  form.querySelectorAll('.invalid-feedback').forEach((el) => {
    el.textContent = '';
  });
}

export function showFieldErrors(form, errors) {
  if (!form || !errors || typeof errors !== 'object') {
    return;
  }

  for (const [field, messages] of Object.entries(errors)) {
    const input = form.querySelector(`[name="${CSS.escape(field)}"]`);
    if (!input) {
      continue;
    }

    input.classList.add('is-invalid');
    const feedback = input.parentElement?.querySelector('.invalid-feedback');
    if (feedback) {
      if (!feedback.id) {
        feedback.id = `${input.id || field}-error`;
      }
      const existingDesc = input.getAttribute('aria-describedby') || '';
      if (!existingDesc.split(/\s+/).includes(feedback.id)) {
        input.setAttribute('aria-describedby', `${existingDesc} ${feedback.id}`.trim());
      }
      feedback.textContent = Array.isArray(messages) ? messages.join(' ') : String(messages);
    }
  }
}

export function confirm(message, options = {}) {
  const {
    title = 'Please confirm',
    confirmText = 'Confirm',
    cancelText = 'Cancel',
    danger = false
  } = options;

  let modalEl = document.getElementById('app-confirm-modal');
  if (!modalEl) {
    modalEl = document.createElement('div');
    modalEl.id = 'app-confirm-modal';
    modalEl.className = 'modal fade';
    modalEl.tabIndex = -1;
    modalEl.setAttribute('aria-hidden', 'true');
    modalEl.setAttribute('aria-labelledby', 'app-confirm-title');
    modalEl.innerHTML = `
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header">
            <h2 class="modal-title h5" id="app-confirm-title"></h2>
            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
          </div>
          <div class="modal-body">
            <p id="app-confirm-message" class="mb-0"></p>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-outline-secondary" id="app-confirm-cancel"></button>
            <button type="button" class="btn" id="app-confirm-ok"></button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(modalEl);
  }

  const titleEl = modalEl.querySelector('#app-confirm-title');
  const messageEl = modalEl.querySelector('#app-confirm-message');
  const cancelBtn = modalEl.querySelector('#app-confirm-cancel');
  const okBtn = modalEl.querySelector('#app-confirm-ok');

  titleEl.textContent = title;
  messageEl.textContent = message;
  cancelBtn.textContent = cancelText;
  okBtn.textContent = confirmText;
  okBtn.className = danger ? 'btn btn-danger' : 'btn btn-primary';

  if (!window.bootstrap?.Modal) {
    return Promise.resolve(window.confirm(message));
  }

  const modal = window.bootstrap.Modal.getOrCreateInstance(modalEl);

  return new Promise((resolve) => {
    let settled = false;

    const cleanup = () => {
      okBtn.removeEventListener('click', onOk);
      cancelBtn.removeEventListener('click', onCancel);
      modalEl.removeEventListener('hidden.bs.modal', onHidden);
    };

    const onOk = () => {
      settled = true;
      cleanup();
      modal.hide();
      resolve(true);
    };

    const onCancel = () => {
      settled = true;
      cleanup();
      modal.hide();
      resolve(false);
    };

    const onHidden = () => {
      if (!settled) {
        cleanup();
        resolve(false);
      }
    };

    okBtn.addEventListener('click', onOk);
    cancelBtn.addEventListener('click', onCancel);
    modalEl.addEventListener('hidden.bs.modal', onHidden);
    modal.show();
  });
}

export function setButtonBusy(button, on) {
  if (!button) {
    return;
  }

  if (on) {
    if (!button.dataset.originalText) {
      button.dataset.originalText = button.textContent || '';
    }
    button.disabled = true;
    button.textContent = 'Saving...';
  } else {
    button.disabled = false;
    if (button.dataset.originalText !== undefined) {
      button.textContent = button.dataset.originalText;
    }
  }
}

export function formatMoney(n) {
  const num = Number(n);
  if (Number.isNaN(num)) {
    return 'EGP 0.00';
  }
  return `EGP ${num.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
}

export function formatDate(s) {
  if (!s) {
    return '';
  }
  const datePart = String(s).slice(0, 10);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(datePart);
  if (!match) {
    return String(s);
  }
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
}

export function statusBadge(status) {
  const clean = String(status || '').trim();
  const slug = clean.toLowerCase();
  return `<span class="badge status-badge status-${escapeHtml(slug)}">${escapeHtml(clean)}</span>`;
}
