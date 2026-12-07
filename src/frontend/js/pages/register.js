import { api } from '../shared/api.js';
import * as auth from '../shared/auth.js';
import { onLangChange, t } from '../shared/i18n.js';
import * as layout from '../shared/layout.js';
import * as ui from '../shared/ui.js';

const elements = {
  title: document.getElementById('reg-title'),
  subtitle: document.getElementById('reg-subtitle'),
  fullNameLabel: document.getElementById('reg-fullname-label'),
  fullNameErr: document.getElementById('reg-fullname-err'),
  phoneLabel: document.getElementById('reg-phone-label'),
  phoneHelp: document.getElementById('reg-phone-help'),
  emailLabel: document.getElementById('reg-email-label'),
  emailErr: document.getElementById('reg-email-err'),
  passwordLabel: document.getElementById('reg-password-label'),
  passwordHelp: document.getElementById('reg-password-help'),
  passwordErr: document.getElementById('reg-password-err'),
  already: document.getElementById('reg-already'),
  form: document.getElementById('register-form'),
  fullName: document.getElementById('reg-fullname'),
  phone: document.getElementById('reg-phone'),
  email: document.getElementById('reg-email'),
  password: document.getElementById('reg-password'),
  submitBtn: document.getElementById('register-submit-btn'),
  alert: document.getElementById('page-alert'),
  loginLink: document.getElementById('login-link')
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

function renderStaticTexts() {
  elements.title.textContent = t('auth.regTitle');
  elements.subtitle.textContent = t('auth.regSubtitle');
  elements.fullNameLabel.innerHTML = `${ui.escapeHtml(t('auth.fullName'))} <span class="text-danger">*</span>`;
  if (elements.fullNameErr) elements.fullNameErr.textContent = t('admin.users.modal.errName');
  elements.phoneLabel.textContent = t('auth.phone');
  elements.phoneHelp.textContent = t('auth.phoneHelp');
  elements.emailLabel.innerHTML = `${ui.escapeHtml(t('auth.email'))} <span class="text-danger">*</span>`;
  if (elements.emailErr) elements.emailErr.textContent = t('validation.invalidEmail');
  elements.passwordLabel.innerHTML = `${ui.escapeHtml(t('auth.password'))} <span class="text-danger">*</span>`;
  elements.passwordHelp.textContent = t('auth.passwordHelp');
  if (elements.passwordErr) elements.passwordErr.textContent = t('validation.passwordPolicy');
  elements.submitBtn.textContent = t('auth.regBtn');
  elements.submitBtn.dataset.originalText = t('auth.regBtn');
  elements.already.textContent = t('auth.alreadyRegistered');
  elements.loginLink.textContent = t('auth.signInLink');
}

function init() {
  if (auth.isLoggedIn()) {
    window.location.href = getSafeReturnUrl() || 'rooms.html';
    return;
  }

  layout.render({ activeKey: 'register', titleKey: 'nav.register' });
  renderStaticTexts();

  const returnUrl = getSafeReturnUrl();
  if (returnUrl && elements.loginLink) {
    elements.loginLink.href = `login.html?returnUrl=${encodeURIComponent(returnUrl)}`;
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
    const data = await api.post('auth/register', {
      fullName: elements.fullName.value.trim(),
      email: elements.email.value.trim(),
      password: elements.password.value,
      phone: elements.phone.value.trim() || null
    });

    auth.saveSession(data.token, data.user);
    window.location.href = getSafeReturnUrl() || 'rooms.html';
  } catch (err) {
    ui.showAlert(elements.alert, 'danger', err.message || 'Registration failed.');
    if (err.errors) {
      ui.showFieldErrors(elements.form, err.errors);
    }
  } finally {
    ui.setButtonBusy(elements.submitBtn, false);
  }
}

init();
