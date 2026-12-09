import { api } from '../shared/api.js';
import * as auth from '../shared/auth.js';
import { onLangChange, t } from '../shared/i18n.js';
import * as layout from '../shared/layout.js';
import * as ui from '../shared/ui.js';

const elements = {
  title: document.getElementById('login-title'),
  subtitle: document.getElementById('login-subtitle'),
  emailLabel: document.getElementById('login-email-label'),
  emailErr: document.getElementById('login-email-err'),
  passwordLabel: document.getElementById('login-password-label'),
  passwordErr: document.getElementById('login-password-err'),
  forgotLink: document.getElementById('forgot-password-link'),
  newGuest: document.getElementById('login-new-guest'),
  form: document.getElementById('login-form'),
  email: document.getElementById('login-email'),
  password: document.getElementById('login-password'),
  submitBtn: document.getElementById('login-submit-btn'),
  alert: document.getElementById('page-alert'),
  registerLink: document.getElementById('register-link')
};

function getSafeReturnUrl() {
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('returnUrl');
  if (!raw) {
    return null;
  }

  try {
    const parsed = new URL(raw, window.location.origin);
    if (parsed.origin === window.location.origin) {
      return parsed.href;
    }
  } catch {
    return null;
  }

  return null;
}

function redirectAfterAuth(user) {
  const returnUrl = getSafeReturnUrl();
  if (returnUrl) {
    window.location.href = returnUrl;
    return;
  }

  if (user?.role === 'Admin' || user?.role === 'Receptionist') {
    window.location.href = 'admin/dashboard.html';
  } else {
    window.location.href = 'rooms.html';
  }
}

function renderStaticTexts() {
  elements.title.textContent = t('auth.loginTitle');
  elements.subtitle.textContent = t('auth.loginSubtitle');
  elements.emailLabel.innerHTML = `${ui.escapeHtml(t('auth.email'))} <span class="text-danger">*</span>`;
  if (elements.emailErr) elements.emailErr.textContent = t('validation.invalidEmail');
  elements.passwordLabel.innerHTML = `${ui.escapeHtml(t('auth.password'))} <span class="text-danger">*</span>`;
  if (elements.passwordErr) elements.passwordErr.textContent = t('validation.passwordRequired');
  if (elements.forgotLink) elements.forgotLink.textContent = t('auth.forgotLink');
  elements.submitBtn.textContent = t('auth.loginBtn');
  elements.submitBtn.dataset.originalText = t('auth.loginBtn');
  elements.newGuest.textContent = t('auth.newGuest');
  elements.registerLink.textContent = t('auth.createAccountLink');
}

function init() {
  if (auth.isLoggedIn()) {
    redirectAfterAuth(auth.getUser());
    return;
  }

  layout.render({ activeKey: 'login', titleKey: 'nav.login' });
  renderStaticTexts();

  const returnUrl = getSafeReturnUrl();
  if (returnUrl && elements.registerLink) {
    elements.registerLink.href = `register.html?returnUrl=${encodeURIComponent(returnUrl)}`;
  }

  onLangChange(() => renderStaticTexts());
  elements.form.addEventListener('submit', onSubmit);
}

async function onSubmit(event) {
  event.preventDefault();
  elements.alert.innerHTML = '';
  ui.clearFieldErrors(elements.form);
  elements.form.classList.add('was-validated');

  if (!elements.form.checkValidity()) {
    return;
  }

  ui.setButtonBusy(elements.submitBtn, true);

  try {
    const data = await api.post('auth/login', {
      email: elements.email.value.trim(),
      password: elements.password.value
    });

    auth.saveSession(data.token, data.user);
    redirectAfterAuth(data.user);
  } catch (err) {
    if (err.status === 403 && /verif/i.test(err.message || '')) {
      const verifyHref = `register.html?verifyEmail=${encodeURIComponent(elements.email.value.trim())}`;
      elements.alert.innerHTML = `
        <div class="alert alert-warning" role="alert">
          <div>${ui.escapeHtml(err.message)}</div>
          <div class="mt-2">
            <a href="${verifyHref}" class="btn btn-sm btn-primary">${ui.escapeHtml(t('auth.verifyAccountLink'))}</a>
          </div>
        </div>
      `;
    } else {
      ui.showAlert(elements.alert, 'danger', err.message || 'Login failed.');
    }
    if (err.errors) {
      ui.showFieldErrors(elements.form, err.errors);
    }
  } finally {
    ui.setButtonBusy(elements.submitBtn, false);
  }
}

init();
