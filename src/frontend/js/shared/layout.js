import { api } from './api.js';
import { getUser, isLoggedIn, logout } from './auth.js';
import { applyDocumentLang, getLang, onLangChange, t, toggleLang } from './i18n.js';
import { clearFieldErrors, escapeHtml, setButtonBusy, showAlert, showFieldErrors, toast } from './ui.js';

function getBasePrefix() {
  return window.location.pathname.includes('/admin/') ? '../' : './';
}

function getNavItems(role, prefix) {
  if (role === 'Admin') {
    return [
      { key: 'dashboard', label: t('nav.dashboard'), href: `${prefix}admin/dashboard.html` },
      { key: 'reservations', label: t('nav.reservations'), href: `${prefix}admin/reservations.html` },
      { key: 'room-types', label: t('nav.roomTypes'), href: `${prefix}admin/room-types.html` },
      { key: 'rooms', label: t('nav.rooms'), href: `${prefix}admin/rooms.html` },
      { key: 'users', label: t('nav.users'), href: `${prefix}admin/users.html` }
    ];
  }

  if (role === 'Receptionist') {
    return [
      { key: 'dashboard', label: t('nav.dashboard'), href: `${prefix}admin/dashboard.html` },
      { key: 'reservations', label: t('nav.reservations'), href: `${prefix}admin/reservations.html` },
      { key: 'rooms', label: t('nav.rooms'), href: `${prefix}admin/rooms.html` }
    ];
  }

  if (role === 'Guest') {
    return [
      { key: 'home', label: t('nav.home'), href: `${prefix}index.html` },
      { key: 'rooms', label: t('nav.rooms'), href: `${prefix}rooms.html` },
      { key: 'hotel-info', label: t('nav.hotelInfo'), href: `${prefix}index.html#hotel-info` },
      { key: 'dining', label: t('nav.dining'), href: `${prefix}index.html#dining` },
      { key: 'my-reservations', label: t('nav.myReservations'), href: `${prefix}my-reservations.html` }
    ];
  }

  return [
    { key: 'home', label: t('nav.home'), href: `${prefix}index.html` },
    { key: 'rooms', label: t('nav.rooms'), href: `${prefix}rooms.html` },
    { key: 'hotel-info', label: t('nav.hotelInfo'), href: `${prefix}index.html#hotel-info` },
    { key: 'dining', label: t('nav.dining'), href: `${prefix}index.html#dining` },
    { key: 'login', label: t('nav.login'), href: `${prefix}login.html` },
    { key: 'register', label: t('nav.register'), href: `${prefix}register.html` }
  ];
}

const CREST_SVG = `
  <span class="brand-crest" aria-hidden="true">
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
    </svg>
  </span>
`;

let lastRenderOptions = { activeKey: '', title: '', titleKey: '' };
let langSubscribed = false;

export function render({ activeKey = '', title = '', titleKey = '' } = {}) {
  lastRenderOptions = { activeKey, title, titleKey };
  applyDocumentLang();

  const resolvedTitle = titleKey ? t(titleKey) : (title || t('brand'));
  document.title = resolvedTitle === t('brand') ? t('brand') : `${resolvedTitle} - ${t('brand')}`;

  const prefix = getBasePrefix();
  const user = isLoggedIn() ? getUser() : null;
  const role = user?.role || null;
  const items = getNavItems(role, prefix);

  let skip = document.querySelector('.skip-link');
  if (!skip) {
    skip = document.createElement('a');
    skip.href = '#main-content';
    skip.className = 'skip-link';
    document.body.prepend(skip);
  }
  skip.textContent = t('skip.content');

  const brandHref = role === 'Admin' || role === 'Receptionist'
    ? `${prefix}admin/dashboard.html`
    : `${prefix}index.html`;

  const navLinksHtml = items.map((item) => {
    const activeClass = item.key === activeKey ? ' active' : '';
    const ariaCurrent = item.key === activeKey ? ' aria-current="page"' : '';
    return `
      <li class="nav-item">
        <a class="nav-link${activeClass}" href="${item.href}"${ariaCurrent}>${escapeHtml(item.label)}</a>
      </li>
    `;
  }).join('');

  const roleLabel = user
    ? (t(`role.${user.role}`) !== `role.${user.role}` ? t(`role.${user.role}`) : user.role)
    : '';
  const userMenuHtml = user
    ? `
      <li class="nav-item dropdown ms-lg-2">
        <button class="btn btn-outline-light btn-sm dropdown-toggle" type="button" id="user-menu-btn" data-bs-toggle="dropdown" aria-expanded="false">
          ${escapeHtml(user.fullName)} (${escapeHtml(roleLabel)})
        </button>
        <ul class="dropdown-menu dropdown-menu-end" aria-labelledby="user-menu-btn">
          <li><button type="button" class="dropdown-item" id="nav-change-password-btn">${escapeHtml(t('nav.changePassword'))}</button></li>
          <li><hr class="dropdown-divider"></li>
          <li><button type="button" class="dropdown-item text-danger" id="nav-logout-btn">${escapeHtml(t('nav.logout'))}</button></li>
        </ul>
      </li>
    `
    : '';

  const langBtnHtml = `
    <li class="nav-item ms-lg-2 mt-2 mt-lg-0">
      <button type="button"
              id="nav-lang-toggle"
              class="btn btn-sm lang-toggle-btn"
              aria-label="${escapeHtml(t('lang.switchAria'))}">
        ${getLang() === 'en' ? 'EN | عربي' : 'عربي | EN'}
      </button>
    </li>
  `;

  const navbarHtml = `
    <header class="sticky-top">
      <nav class="navbar navbar-expand-lg navbar-dark hotel-navbar" aria-label="${escapeHtml(t('nav.ariaMain'))}">
        <div class="container">
          <a class="navbar-brand" href="${brandHref}">
            ${CREST_SVG}
            <span>${escapeHtml(t('brand'))}</span>
          </a>
          <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#main-navbar" aria-controls="main-navbar" aria-expanded="false" aria-label="${escapeHtml(t('nav.ariaToggle'))}">
            <span class="navbar-toggler-icon"></span>
          </button>
          <div class="collapse navbar-collapse" id="main-navbar">
            <ul class="navbar-nav ms-auto align-items-lg-center gap-lg-1">
              ${navLinksHtml}
              ${langBtnHtml}
              ${userMenuHtml}
            </ul>
          </div>
        </div>
      </nav>
    </header>
  `;

  let navHost = document.getElementById('app-navbar');
  if (!navHost) {
    navHost = document.createElement('div');
    navHost.id = 'app-navbar';
    const main = document.querySelector('main');
    if (main) {
      main.before(navHost);
    } else {
      document.body.prepend(navHost);
    }
  }
  navHost.innerHTML = navbarHtml;

  document.getElementById('nav-change-password-btn')?.addEventListener('click', () => openChangePasswordModal());
  document.getElementById('nav-logout-btn')?.addEventListener('click', () => logout());
  document.getElementById('nav-lang-toggle')?.addEventListener('click', () => toggleLang());

  syncChangePasswordModalTexts();

  let footerHost = document.getElementById('app-footer');
  if (!footerHost) {
    footerHost = document.createElement('div');
    footerHost.id = 'app-footer';
    document.body.appendChild(footerHost);
  }
  footerHost.innerHTML = `
    <footer class="hotel-footer py-4 mt-auto">
      <div class="container d-flex flex-wrap justify-content-between align-items-center gap-2 small">
        <span>&copy; ${new Date().getFullYear()} ${escapeHtml(t('footer.rights'))}</span>
        <span>${escapeHtml(t('footer.note'))}</span>
      </div>
    </footer>
  `;

  if (!langSubscribed) {
    langSubscribed = true;
    onLangChange(() => {
      render(lastRenderOptions);
    });
  }
}

function ensureChangePasswordModal() {
  let modalEl = document.getElementById('app-change-password-modal');
  if (modalEl) {
    return modalEl;
  }

  modalEl = document.createElement('div');
  modalEl.id = 'app-change-password-modal';
  modalEl.className = 'modal fade';
  modalEl.tabIndex = -1;
  modalEl.setAttribute('aria-hidden', 'true');
  modalEl.setAttribute('aria-labelledby', 'cp-modal-title');
  modalEl.innerHTML = `
    <div class="modal-dialog modal-dialog-centered">
      <div class="modal-content">
        <div class="modal-header">
          <h2 class="modal-title h4" id="cp-modal-title"></h2>
          <button type="button" class="btn-close" id="cp-close-x" data-bs-dismiss="modal" aria-label="Close"></button>
        </div>
        <form id="cp-form" novalidate>
          <div class="modal-body">
            <div id="cp-alert" aria-live="polite"></div>
            <div class="mb-3">
              <label for="cp-current" class="form-label" id="cp-current-label"></label>
              <input id="cp-current" name="currentPassword" type="password" class="form-control" autocomplete="current-password" required>
              <div class="invalid-feedback" id="cp-current-err"></div>
            </div>
            <div class="mb-3">
              <label for="cp-new" class="form-label" id="cp-new-label"></label>
              <input id="cp-new" name="newPassword" type="password" minlength="8" maxlength="64" class="form-control" autocomplete="new-password" required>
              <div class="form-text" id="cp-new-help"></div>
              <div class="invalid-feedback" id="cp-new-err"></div>
            </div>
            <div class="mb-0">
              <label for="cp-confirm" class="form-label" id="cp-confirm-label"></label>
              <input id="cp-confirm" name="confirmNewPassword" type="password" minlength="8" maxlength="64" class="form-control" autocomplete="new-password" required>
              <div class="invalid-feedback" id="cp-confirm-err"></div>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-outline-secondary" id="cp-cancel-btn" data-bs-dismiss="modal"></button>
            <button type="submit" class="btn btn-primary" id="cp-submit-btn"></button>
          </div>
        </form>
      </div>
    </div>
  `;
  document.body.appendChild(modalEl);

  const form = modalEl.querySelector('#cp-form');
  const currentInput = modalEl.querySelector('#cp-current');
  const newInput = modalEl.querySelector('#cp-new');
  const confirmInput = modalEl.querySelector('#cp-confirm');
  const alertEl = modalEl.querySelector('#cp-alert');
  const submitBtn = modalEl.querySelector('#cp-submit-btn');

  const clearConfirmValidity = () => confirmInput.setCustomValidity('');
  newInput.addEventListener('input', clearConfirmValidity);
  confirmInput.addEventListener('input', clearConfirmValidity);

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    alertEl.innerHTML = '';
    clearFieldErrors(form);
    newInput.setCustomValidity('');
    confirmInput.setCustomValidity('');

    const newPwd = newInput.value;
    if (newPwd.length < 8 || newPwd.length > 64 || !/[a-zA-Z]/.test(newPwd) || !/\d/.test(newPwd)) {
      newInput.setCustomValidity(t('validation.passwordPolicy'));
    }
    if (confirmInput.value !== newPwd) {
      confirmInput.setCustomValidity(t('validation.passwordMismatch'));
    }

    form.classList.add('was-validated');
    if (!form.checkValidity()) {
      return;
    }

    setButtonBusy(submitBtn, true);
    try {
      await api.post('auth/change-password', {
        currentPassword: currentInput.value,
        newPassword: newPwd
      });
      window.bootstrap?.Modal?.getOrCreateInstance(modalEl)?.hide();
      toast('success', t('auth.changePwdSuccess'));
    } catch (err) {
      showAlert(alertEl, 'danger', err.message || 'Could not update password.');
      if (err.errors) {
        showFieldErrors(form, err.errors);
      }
    } finally {
      setButtonBusy(submitBtn, false);
    }
  });

  syncChangePasswordModalTexts();
  return modalEl;
}

function syncChangePasswordModalTexts() {
  const modalEl = document.getElementById('app-change-password-modal');
  if (!modalEl) return;

  modalEl.querySelector('#cp-modal-title').textContent = t('auth.changePwdTitle');
  modalEl.querySelector('#cp-close-x').setAttribute('aria-label', t('ui.close'));
  modalEl.querySelector('#cp-current-label').innerHTML = `${escapeHtml(t('auth.currentPassword'))} <span class="text-danger">*</span>`;
  modalEl.querySelector('#cp-current-err').textContent = t('validation.passwordRequired');
  modalEl.querySelector('#cp-new-label').innerHTML = `${escapeHtml(t('auth.newPassword'))} <span class="text-danger">*</span>`;
  modalEl.querySelector('#cp-new-help').textContent = t('auth.passwordHelp');
  modalEl.querySelector('#cp-new-err').textContent = t('validation.passwordPolicy');
  modalEl.querySelector('#cp-confirm-label').innerHTML = `${escapeHtml(t('auth.confirmNewPassword'))} <span class="text-danger">*</span>`;
  modalEl.querySelector('#cp-confirm-err').textContent = t('validation.passwordMismatch');
  modalEl.querySelector('#cp-cancel-btn').textContent = t('ui.cancel');
  const submitBtn = modalEl.querySelector('#cp-submit-btn');
  submitBtn.textContent = t('auth.changePwdBtn');
  submitBtn.dataset.originalText = t('auth.changePwdBtn');
}

function openChangePasswordModal() {
  const modalEl = ensureChangePasswordModal();
  syncChangePasswordModalTexts();
  const form = modalEl.querySelector('#cp-form');
  const alertEl = modalEl.querySelector('#cp-alert');
  alertEl.innerHTML = '';
  clearFieldErrors(form);
  form.classList.remove('was-validated');
  form.reset();
  modalEl.querySelector('#cp-new').setCustomValidity('');
  modalEl.querySelector('#cp-confirm').setCustomValidity('');
  window.bootstrap?.Modal?.getOrCreateInstance(modalEl)?.show();
}
