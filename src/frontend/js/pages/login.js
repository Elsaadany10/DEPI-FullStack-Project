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
  registerLink: document.getElementById('register-link'),
  verifyPanel: document.getElementById('login-verify-panel'),
  verifyTitle: document.getElementById('login-verify-title'),
  verifyCloseBtn: document.getElementById('login-verify-close-btn'),
  verifySubtitle: document.getElementById('login-verify-subtitle'),
  verifyAlert: document.getElementById('login-verify-alert'),
  devOtpNotice: document.getElementById('login-dev-otp-notice'),
  verifyForm: document.getElementById('login-verify-form'),
  verifyEmailLabel: document.getElementById('login-verify-email-label'),
  verifyEmailInput: document.getElementById('login-verify-email'),
  verifyCodeLabel: document.getElementById('login-verify-code-label'),
  verifyCodeInput: document.getElementById('login-verify-code'),
  verifyCodeErr: document.getElementById('login-verify-code-err'),
  resendOtpBtn: document.getElementById('login-resend-otp-btn'),
  verifySubmitBtn: document.getElementById('login-verify-submit-btn')
};

let pendingVerifyEmail = '';
let pendingDevCode = null;
let unverifiedAlertMessage = '';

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

function renderUnverifiedAlert() {
  if (!unverifiedAlertMessage) return;

  elements.alert.innerHTML = `
    <div class="alert alert-warning" role="alert">
      <div>${ui.escapeHtml(unverifiedAlertMessage)}</div>
      <div class="mt-2">
        <button type="button" id="open-login-verify-btn" class="btn btn-sm btn-primary">
          ${ui.escapeHtml(t('auth.verifyEmailBtn'))}
        </button>
      </div>
    </div>
  `;

  document.getElementById('open-login-verify-btn')?.addEventListener('click', () => {
    const email = elements.email.value.trim() || pendingVerifyEmail;
    openVerifyPanel(email);
  });
}

function renderVerifyPanelTexts() {
  if (!elements.verifyPanel) return;

  if (elements.verifyTitle) elements.verifyTitle.textContent = t('auth.verifyTitle');
  if (elements.verifyCloseBtn) elements.verifyCloseBtn.setAttribute('aria-label', t('ui.close'));
  if (elements.verifySubtitle) {
    elements.verifySubtitle.textContent = t('auth.verifySubtitle', { email: pendingVerifyEmail });
  }
  if (elements.verifyEmailLabel) elements.verifyEmailLabel.textContent = t('auth.email');
  if (elements.verifyEmailInput) elements.verifyEmailInput.value = pendingVerifyEmail;
  if (elements.verifyCodeLabel) {
    elements.verifyCodeLabel.innerHTML = `${ui.escapeHtml(t('auth.otpLabel'))} <span class="text-danger">*</span>`;
  }
  if (elements.verifyCodeInput) elements.verifyCodeInput.placeholder = t('auth.otpPlaceholder');
  if (elements.verifyCodeErr) elements.verifyCodeErr.textContent = t('validation.otpFormat');
  if (elements.resendOtpBtn) {
    elements.resendOtpBtn.textContent = t('auth.resendBtn');
    elements.resendOtpBtn.dataset.originalText = t('auth.resendBtn');
  }
  if (elements.verifySubmitBtn) {
    elements.verifySubmitBtn.textContent = t('auth.verifyBtn');
    elements.verifySubmitBtn.dataset.originalText = t('auth.verifyBtn');
  }

  if (elements.devOtpNotice) {
    if (pendingDevCode) {
      elements.devOtpNotice.textContent = t('auth.devOtpHint', { code: pendingDevCode });
      elements.devOtpNotice.classList.remove('d-none');
    } else {
      elements.devOtpNotice.classList.add('d-none');
    }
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

  renderUnverifiedAlert();
  renderVerifyPanelTexts();
}

function openVerifyPanel(email) {
  if (!elements.verifyPanel || !email) return;

  pendingVerifyEmail = email;
  if (elements.verifyAlert) elements.verifyAlert.innerHTML = '';
  if (elements.verifyForm) {
    ui.clearFieldErrors(elements.verifyForm);
    elements.verifyForm.classList.remove('was-validated');
  }
  if (elements.verifyCodeInput) elements.verifyCodeInput.value = '';
  elements.verifyPanel.classList.remove('d-none');
  renderVerifyPanelTexts();
  elements.verifyPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  elements.verifyCodeInput?.focus();
}

function closeVerifyPanel() {
  elements.verifyPanel?.classList.add('d-none');
}

function init() {
  if (auth.isLoggedIn()) {
    redirectAfterAuth(auth.getUser());
    return;
  }

  auth.clearSession();
  layout.render({ activeKey: 'login', titleKey: 'nav.login' });
  renderStaticTexts();

  const params = new URLSearchParams(window.location.search);
  const returnUrl = getSafeReturnUrl();
  if (returnUrl && elements.registerLink) {
    elements.registerLink.href = `register.html?returnUrl=${encodeURIComponent(returnUrl)}`;
  }

  const verifyEmail = params.get('verifyEmail')?.trim();
  if (verifyEmail) {
    if (elements.email) elements.email.value = verifyEmail;
    openVerifyPanel(verifyEmail);
  }

  onLangChange(() => renderStaticTexts());
  elements.form.addEventListener('submit', onSubmit);
  elements.verifyForm?.addEventListener('submit', onVerifySubmit);
  elements.resendOtpBtn?.addEventListener('click', onResendClick);
  elements.verifyCloseBtn?.addEventListener('click', closeVerifyPanel);
}

async function onSubmit(event) {
  event.preventDefault();
  unverifiedAlertMessage = '';
  elements.alert.innerHTML = '';
  closeVerifyPanel();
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

    if (!auth.saveSession(data.token, data.user)) {
      layout.render({ activeKey: 'login', titleKey: 'nav.login' });
      const verifyTarget = data.user?.email || elements.email.value.trim();
      pendingDevCode = data.devOtpCode || null;
      unverifiedAlertMessage = data.message || 'Your email is not verified yet.';
      renderUnverifiedAlert();
      openVerifyPanel(verifyTarget);
      return;
    }

    redirectAfterAuth(data.user);
  } catch (err) {
    if (err.status === 403 && (/verif/i.test(err.message || '') || /otp/i.test(err.message || ''))) {
      auth.clearSession();
      layout.render({ activeKey: 'login', titleKey: 'nav.login' });
      const verifyTarget = elements.email.value.trim();
      pendingVerifyEmail = verifyTarget;
      pendingDevCode = null;
      unverifiedAlertMessage = err.message;
      renderUnverifiedAlert();
      openVerifyPanel(verifyTarget);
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

async function onVerifySubmit(event) {
  event.preventDefault();
  if (elements.verifyAlert) elements.verifyAlert.innerHTML = '';
  if (elements.verifyForm) {
    ui.clearFieldErrors(elements.verifyForm);
    elements.verifyForm.classList.add('was-validated');
    if (!elements.verifyForm.checkValidity() || !pendingVerifyEmail) {
      return;
    }
  }

  ui.setButtonBusy(elements.verifySubmitBtn, true);
  try {
    const data = await api.post('auth/verify-email', {
      email: pendingVerifyEmail,
      code: elements.verifyCodeInput.value.trim()
    });

    if (auth.saveSession(data.token, data.user)) {
      closeVerifyPanel();
      unverifiedAlertMessage = '';
      ui.toast('success', t('auth.verifySuccess'));
      redirectAfterAuth(data.user);
    }
  } catch (err) {
    ui.showAlert(elements.verifyAlert, 'danger', err.message || 'Verification failed.');
    if (err.errors && elements.verifyForm) {
      ui.showFieldErrors(elements.verifyForm, err.errors);
    }
  } finally {
    ui.setButtonBusy(elements.verifySubmitBtn, false);
  }
}

async function onResendClick() {
  if (!pendingVerifyEmail) return;
  if (elements.verifyAlert) elements.verifyAlert.innerHTML = '';
  ui.setButtonBusy(elements.resendOtpBtn, true);

  try {
    const data = await api.post('auth/resend-verification-otp', { email: pendingVerifyEmail });
    pendingDevCode = data.devOtpCode || null;
    renderVerifyPanelTexts();
    ui.showAlert(elements.verifyAlert, 'info', t('auth.resendSuccess'));
  } catch (err) {
    ui.showAlert(elements.verifyAlert, 'danger', err.message || 'Could not resend verification code.');
  } finally {
    ui.setButtonBusy(elements.resendOtpBtn, false);
  }
}

init();
