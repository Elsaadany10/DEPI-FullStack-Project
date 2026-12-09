import { api } from '../shared/api.js';
import * as auth from '../shared/auth.js';
import { onLangChange, t } from '../shared/i18n.js';
import * as layout from '../shared/layout.js';
import * as ui from '../shared/ui.js';

const EMAIL_STRICT_REGEX = /^[^\s@]+@([A-Za-z0-9](?:[A-Za-z0-9\-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,}$/;

const elements = {
  title: document.getElementById('forgot-title'),
  subtitle: document.getElementById('forgot-subtitle'),
  alert: document.getElementById('page-alert'),
  devOtp: document.getElementById('forgot-dev-otp'),
  emailForm: document.getElementById('forgot-email-form'),
  emailLabel: document.getElementById('forgot-email-label'),
  emailInput: document.getElementById('forgot-email'),
  emailErr: document.getElementById('forgot-email-err'),
  emailBtn: document.getElementById('forgot-email-btn'),
  otpForm: document.getElementById('forgot-otp-form'),
  otpLabel: document.getElementById('forgot-otp-label'),
  otpInput: document.getElementById('forgot-otp-code'),
  otpErr: document.getElementById('forgot-otp-err'),
  otpBtn: document.getElementById('forgot-otp-btn'),
  resendBtn: document.getElementById('forgot-resend-btn'),
  resetForm: document.getElementById('forgot-reset-form'),
  newPwdLabel: document.getElementById('forgot-new-password-label'),
  newPwdInput: document.getElementById('forgot-new-password'),
  pwdHelp: document.getElementById('forgot-password-help'),
  newPwdErr: document.getElementById('forgot-new-password-err'),
  confirmPwdLabel: document.getElementById('forgot-confirm-password-label'),
  confirmPwdInput: document.getElementById('forgot-confirm-password'),
  confirmPwdErr: document.getElementById('forgot-confirm-password-err'),
  resetBtn: document.getElementById('forgot-reset-btn'),
  backLoginLink: document.getElementById('forgot-back-login')
};

let targetEmail = '';
let verifiedCode = '';
let devCode = null;

function renderStaticTexts() {
  elements.title.textContent = t('auth.forgotTitle');
  elements.subtitle.textContent = t('auth.forgotSubtitle');
  elements.emailLabel.innerHTML = `${ui.escapeHtml(t('auth.email'))} <span class="text-danger">*</span>`;
  elements.emailErr.textContent = t('validation.invalidEmailStrict');
  elements.emailBtn.textContent = t('auth.sendResetCodeBtn');
  elements.emailBtn.dataset.originalText = t('auth.sendResetCodeBtn');

  elements.otpLabel.innerHTML = `${ui.escapeHtml(t('auth.otpLabel'))} <span class="text-danger">*</span>`;
  elements.otpInput.placeholder = t('auth.otpPlaceholder');
  elements.otpErr.textContent = t('validation.otpFormat');
  elements.otpBtn.textContent = t('auth.verifyCodeBtn');
  elements.otpBtn.dataset.originalText = t('auth.verifyCodeBtn');
  elements.resendBtn.textContent = t('auth.resendBtn');
  elements.resendBtn.dataset.originalText = t('auth.resendBtn');

  elements.newPwdLabel.innerHTML = `${ui.escapeHtml(t('auth.newPassword'))} <span class="text-danger">*</span>`;
  elements.pwdHelp.textContent = t('auth.passwordHelp');
  elements.newPwdErr.textContent = t('validation.passwordPolicy');
  elements.confirmPwdLabel.innerHTML = `${ui.escapeHtml(t('auth.confirmNewPassword'))} <span class="text-danger">*</span>`;
  elements.confirmPwdErr.textContent = t('validation.passwordMismatch');
  elements.resetBtn.textContent = t('auth.resetPasswordBtn');
  elements.resetBtn.dataset.originalText = t('auth.resetPasswordBtn');
  elements.backLoginLink.textContent = t('auth.backToLogin');

  if (devCode) {
    elements.devOtp.textContent = t('auth.devOtpHint', { code: devCode });
    elements.devOtp.classList.remove('d-none');
  } else {
    elements.devOtp.classList.add('d-none');
  }
}

function init() {
  if (auth.isLoggedIn()) {
    window.location.href = 'rooms.html';
    return;
  }

  layout.render({ activeKey: 'login', titleKey: 'auth.forgotTitle' });
  renderStaticTexts();

  elements.emailInput.addEventListener('input', () => elements.emailInput.setCustomValidity(''));
  elements.newPwdInput.addEventListener('input', () => elements.confirmPwdInput.setCustomValidity(''));
  elements.confirmPwdInput.addEventListener('input', () => elements.confirmPwdInput.setCustomValidity(''));

  elements.emailForm.addEventListener('submit', onSendCode);
  elements.otpForm.addEventListener('submit', onVerifyOtp);
  elements.resendBtn.addEventListener('click', onResendCode);
  elements.resetForm.addEventListener('submit', onResetPassword);

  onLangChange(() => renderStaticTexts());
}

async function onSendCode(event) {
  event.preventDefault();
  elements.alert.innerHTML = '';
  ui.clearFieldErrors(elements.emailForm);
  elements.emailInput.setCustomValidity('');

  const email = elements.emailInput.value.trim();
  if (!EMAIL_STRICT_REGEX.test(email)) {
    elements.emailInput.setCustomValidity(t('validation.invalidEmailStrict'));
  }

  elements.emailForm.classList.add('was-validated');
  if (!elements.emailForm.checkValidity()) {
    return;
  }

  ui.setButtonBusy(elements.emailBtn, true);

  try {
    const data = await api.post('auth/forgot-password', { email });
    targetEmail = email;
    devCode = data.devOtpCode || null;
    elements.emailForm.classList.add('d-none');
    elements.otpForm.classList.remove('d-none');
    renderStaticTexts();
    if (data.message) {
      ui.showAlert(elements.alert, 'info', data.message);
    }
    elements.otpInput.focus();
  } catch (err) {
    ui.showAlert(elements.alert, 'danger', err.message || 'Could not send reset code.');
    if (err.errors) {
      ui.showFieldErrors(elements.emailForm, err.errors);
    }
  } finally {
    ui.setButtonBusy(elements.emailBtn, false);
  }
}

async function onResendCode() {
  if (!targetEmail) return;
  elements.alert.innerHTML = '';
  ui.setButtonBusy(elements.resendBtn, true);

  try {
    const data = await api.post('auth/forgot-password', { email: targetEmail });
    devCode = data.devOtpCode || null;
    renderStaticTexts();
    ui.showAlert(elements.alert, 'info', data.message);
  } catch (err) {
    ui.showAlert(elements.alert, 'danger', err.message || 'Could not resend code.');
  } finally {
    ui.setButtonBusy(elements.resendBtn, false);
  }
}

async function onVerifyOtp(event) {
  event.preventDefault();
  elements.alert.innerHTML = '';
  ui.clearFieldErrors(elements.otpForm);
  elements.otpForm.classList.add('was-validated');

  if (!elements.otpForm.checkValidity()) {
    return;
  }

  const code = elements.otpInput.value.trim();
  ui.setButtonBusy(elements.otpBtn, true);

  try {
    await api.post('auth/verify-reset-otp', { email: targetEmail, code });
    verifiedCode = code;
    elements.otpForm.classList.add('d-none');
    elements.resetForm.classList.remove('d-none');
    elements.newPwdInput.focus();
  } catch (err) {
    ui.showAlert(elements.alert, 'danger', err.message || 'Invalid verification code.');
    if (err.errors) {
      ui.showFieldErrors(elements.otpForm, err.errors);
    }
  } finally {
    ui.setButtonBusy(elements.otpBtn, false);
  }
}

async function onResetPassword(event) {
  event.preventDefault();
  elements.alert.innerHTML = '';
  ui.clearFieldErrors(elements.resetForm);
  elements.newPwdInput.setCustomValidity('');
  elements.confirmPwdInput.setCustomValidity('');

  const pwd = elements.newPwdInput.value;
  if (pwd.length < 8 || pwd.length > 64 || !/[a-zA-Z]/.test(pwd) || !/\d/.test(pwd)) {
    elements.newPwdInput.setCustomValidity(t('validation.passwordPolicy'));
  }
  if (elements.confirmPwdInput.value !== pwd) {
    elements.confirmPwdInput.setCustomValidity(t('validation.passwordMismatch'));
  }

  elements.resetForm.classList.add('was-validated');
  if (!elements.resetForm.checkValidity()) {
    return;
  }

  ui.setButtonBusy(elements.resetBtn, true);

  try {
    await api.post('auth/reset-password', {
      email: targetEmail,
      code: verifiedCode,
      newPassword: pwd
    });
    ui.toast('success', t('auth.resetSuccess'));
    window.location.href = 'login.html';
  } catch (err) {
    ui.showAlert(elements.alert, 'danger', err.message || 'Could not reset password.');
    if (err.errors) {
      ui.showFieldErrors(elements.resetForm, err.errors);
    }
  } finally {
    ui.setButtonBusy(elements.resetBtn, false);
  }
}

init();
