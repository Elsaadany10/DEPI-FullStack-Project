import { api } from '../shared/api.js';
import * as auth from '../shared/auth.js';
import { onLangChange, t } from '../shared/i18n.js';
import * as layout from '../shared/layout.js';
import * as ui from '../shared/ui.js';

const FULL_NAME_REGEX = /^(?=(?:.*\p{L}){2})[\p{L}\s'\-’]{2,100}$/u;
const EMAIL_STRICT_REGEX = /^[^\s@]+@([A-Za-z0-9](?:[A-Za-z0-9\-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,}$/;
const PHONE_REGEX = /^[0-9+\-\s]{7,20}$/;

const elements = {
  title: document.getElementById('reg-title'),
  subtitle: document.getElementById('reg-subtitle'),
  fullNameLabel: document.getElementById('reg-fullname-label'),
  fullNameErr: document.getElementById('reg-fullname-err'),
  phoneLabel: document.getElementById('reg-phone-label'),
  phoneHelp: document.getElementById('reg-phone-help'),
  phoneErr: document.getElementById('reg-phone-err'),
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
  loginLink: document.getElementById('login-link'),
  verifySection: document.getElementById('verify-otp-section'),
  verifyTitle: document.getElementById('verify-otp-title'),
  verifySubtitle: document.getElementById('verify-otp-subtitle'),
  devOtpNotice: document.getElementById('dev-otp-notice'),
  verifyForm: document.getElementById('verify-otp-form'),
  verifyEmailLabel: document.getElementById('verify-otp-email-label'),
  verifyEmailInput: document.getElementById('verify-otp-email'),
  verifyCodeLabel: document.getElementById('verify-otp-label'),
  verifyCodeInput: document.getElementById('verify-otp-code'),
  verifyCodeErr: document.getElementById('verify-otp-err'),
  verifySubmitBtn: document.getElementById('verify-otp-submit-btn'),
  resendBtn: document.getElementById('resend-otp-btn'),
  backToRegBtn: document.getElementById('back-to-register-btn')
};

let pendingEmail = '';
let pendingDevCode = null;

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
  elements.title.textContent = pendingEmail ? t('auth.verifyTitle') : t('auth.regTitle');
  elements.subtitle.textContent = t('auth.regSubtitle');
  elements.fullNameLabel.innerHTML = `${ui.escapeHtml(t('auth.fullName'))} <span class="text-danger">*</span>`;
  if (elements.fullNameErr) elements.fullNameErr.textContent = t('validation.invalidFullName');
  elements.phoneLabel.textContent = t('auth.phone');
  elements.phoneHelp.textContent = t('auth.phoneHelp');
  if (elements.phoneErr) elements.phoneErr.textContent = t('validation.invalidPhone');
  elements.emailLabel.innerHTML = `${ui.escapeHtml(t('auth.email'))} <span class="text-danger">*</span>`;
  if (elements.emailErr) elements.emailErr.textContent = t('validation.invalidEmailStrict');
  elements.passwordLabel.innerHTML = `${ui.escapeHtml(t('auth.password'))} <span class="text-danger">*</span>`;
  elements.passwordHelp.textContent = t('auth.passwordHelp');
  if (elements.passwordErr) elements.passwordErr.textContent = t('validation.passwordPolicy');
  elements.submitBtn.textContent = t('auth.regBtn');
  elements.submitBtn.dataset.originalText = t('auth.regBtn');
  elements.already.textContent = t('auth.alreadyRegistered');
  elements.loginLink.textContent = t('auth.signInLink');

  if (elements.verifyTitle) elements.verifyTitle.textContent = t('auth.verifyTitle');
  if (elements.verifySubtitle) {
    elements.verifySubtitle.textContent = t('auth.verifySubtitle', { email: pendingEmail });
  }
  if (elements.verifyEmailLabel) elements.verifyEmailLabel.textContent = t('auth.email');
  if (elements.verifyEmailInput) elements.verifyEmailInput.value = pendingEmail;
  if (elements.verifyCodeLabel) {
    elements.verifyCodeLabel.innerHTML = `${ui.escapeHtml(t('auth.otpLabel'))} <span class="text-danger">*</span>`;
  }
  if (elements.verifyCodeInput) elements.verifyCodeInput.placeholder = t('auth.otpPlaceholder');
  if (elements.verifyCodeErr) elements.verifyCodeErr.textContent = t('validation.otpFormat');
  if (elements.verifySubmitBtn) {
    elements.verifySubmitBtn.textContent = t('auth.verifyBtn');
    elements.verifySubmitBtn.dataset.originalText = t('auth.verifyBtn');
  }
  if (elements.resendBtn) {
    elements.resendBtn.textContent = t('auth.resendBtn');
    elements.resendBtn.dataset.originalText = t('auth.resendBtn');
  }
  if (elements.backToRegBtn) elements.backToRegBtn.textContent = t('auth.backToRegister');
  if (elements.devOtpNotice) {
    if (pendingDevCode) {
      elements.devOtpNotice.textContent = t('auth.devOtpHint', { code: pendingDevCode });
      elements.devOtpNotice.classList.remove('d-none');
    } else {
      elements.devOtpNotice.classList.add('d-none');
    }
  }
}

function syncVerifyQueryParam(email) {
  const url = new URL(window.location.href);
  if (email) {
    url.searchParams.set('verifyEmail', email);
  } else {
    url.searchParams.delete('verifyEmail');
  }
  url.searchParams.delete('resend');
  window.history.replaceState({}, '', url.toString());
}

function showVerificationStep(email, devOtpCode = null) {
  auth.clearSession();
  pendingEmail = email;
  pendingDevCode = devOtpCode;
  if (elements.verifyEmailInput) {
    elements.verifyEmailInput.value = email;
  }
  syncVerifyQueryParam(email);
  elements.form.classList.add('d-none');
  elements.verifySection?.classList.remove('d-none');
  elements.verifyForm?.classList.remove('was-validated');
  if (elements.verifyCodeInput) {
    elements.verifyCodeInput.value = '';
  }
  renderStaticTexts();
  elements.verifySection?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  elements.verifyCodeInput?.focus();
}

function showRegistrationStep() {
  pendingEmail = '';
  pendingDevCode = null;
  syncVerifyQueryParam('');
  elements.verifySection?.classList.add('d-none');
  elements.form.classList.remove('d-none');
  renderStaticTexts();
}

function validateRegisterFields() {
  elements.fullName.setCustomValidity('');
  elements.email.setCustomValidity('');
  elements.phone.setCustomValidity('');
  elements.password.setCustomValidity('');

  const fullNameVal = elements.fullName.value.trim();
  if (!FULL_NAME_REGEX.test(fullNameVal)) {
    elements.fullName.setCustomValidity(t('validation.invalidFullName'));
  }

  const emailVal = elements.email.value.trim();
  if (!EMAIL_STRICT_REGEX.test(emailVal)) {
    elements.email.setCustomValidity(t('validation.invalidEmailStrict'));
  }

  const phoneVal = elements.phone.value.trim();
  if (phoneVal.length > 0) {
    const digits = phoneVal.replace(/\D/g, '');
    if (!PHONE_REGEX.test(phoneVal) || digits.length < 7) {
      elements.phone.setCustomValidity(t('validation.invalidPhone'));
    }
  }

  const pwdVal = elements.password.value;
  if (pwdVal.length < 8 || pwdVal.length > 64 || !/[a-zA-Z]/.test(pwdVal) || !/\d/.test(pwdVal)) {
    elements.password.setCustomValidity(t('validation.passwordPolicy'));
  }
}

async function init() {
  if (auth.isLoggedIn()) {
    window.location.href = getSafeReturnUrl() || 'rooms.html';
    return;
  }

  layout.render({ activeKey: 'register', titleKey: 'nav.register' });
  renderStaticTexts();

  const params = new URLSearchParams(window.location.search);
  const returnUrl = getSafeReturnUrl();
  if (returnUrl && elements.loginLink) {
    elements.loginLink.href = `login.html?returnUrl=${encodeURIComponent(returnUrl)}`;
  }

  onLangChange(() => renderStaticTexts());

  [elements.fullName, elements.email, elements.phone, elements.password].forEach((input) => {
    input?.addEventListener('input', () => input.setCustomValidity(''));
  });

  elements.form.addEventListener('submit', onSubmit);
  elements.verifyForm?.addEventListener('submit', onVerifySubmit);
  elements.resendBtn?.addEventListener('click', onResendClick);
  elements.backToRegBtn?.addEventListener('click', () => {
    elements.alert.innerHTML = '';
    showRegistrationStep();
  });

  const verifyEmail = params.get('verifyEmail')?.trim();
  if (verifyEmail && EMAIL_STRICT_REGEX.test(verifyEmail)) {
    showVerificationStep(verifyEmail);
    if (params.get('resend') === '1') {
      try {
        const dispatch = await api.post('auth/resend-verification-otp', { email: verifyEmail });
        pendingDevCode = dispatch.devOtpCode || null;
        renderStaticTexts();
      } catch {
        // Keep verification step ready even if resend notice isn't displayed.
      }
    }
  }
}

async function onSubmit(event) {
  event.preventDefault();
  elements.alert.innerHTML = '';
  ui.clearFieldErrors(elements.form);
  validateRegisterFields();
  elements.form.classList.add('was-validated');

  if (!elements.form.checkValidity()) {
    return;
  }

  ui.setButtonBusy(elements.submitBtn, true);

  try {
    const email = elements.email.value.trim();
    const data = await api.post('auth/register', {
      fullName: elements.fullName.value.trim(),
      email,
      password: elements.password.value,
      phone: elements.phone.value.trim() || null
    });

    if (data.requiresVerification || !data.token || data.user?.isEmailVerified === false) {
      auth.clearSession();
      showVerificationStep(data.user?.email || email, data.devOtpCode || null);
      if (data.message) {
        ui.showAlert(elements.alert, 'success', data.message);
      }
      return;
    }

    if (auth.saveSession(data.token, data.user)) {
      window.location.href = getSafeReturnUrl() || 'rooms.html';
    }
  } catch (err) {
    ui.showAlert(elements.alert, 'danger', err.message || 'Registration failed.');
    if (err.errors) {
      ui.showFieldErrors(elements.form, err.errors);
    }
  } finally {
    ui.setButtonBusy(elements.submitBtn, false);
  }
}

async function onVerifySubmit(event) {
  event.preventDefault();
  elements.alert.innerHTML = '';
  ui.clearFieldErrors(elements.verifyForm);
  elements.verifyForm.classList.add('was-validated');

  if (!elements.verifyForm.checkValidity() || !pendingEmail) {
    return;
  }

  ui.setButtonBusy(elements.verifySubmitBtn, true);

  try {
    const data = await api.post('auth/verify-email', {
      email: pendingEmail,
      code: elements.verifyCodeInput.value.trim()
    });

    if (auth.saveSession(data.token, data.user)) {
      ui.toast('success', t('auth.verifySuccess'));
      window.location.href = getSafeReturnUrl() || 'rooms.html';
    }
  } catch (err) {
    ui.showAlert(elements.alert, 'danger', err.message || 'Verification failed.');
    if (err.errors) {
      ui.showFieldErrors(elements.verifyForm, err.errors);
    }
  } finally {
    ui.setButtonBusy(elements.verifySubmitBtn, false);
  }
}

async function onResendClick() {
  if (!pendingEmail) return;
  elements.alert.innerHTML = '';
  ui.setButtonBusy(elements.resendBtn, true);

  try {
    const data = await api.post('auth/resend-verification-otp', { email: pendingEmail });
    pendingDevCode = data.devOtpCode || null;
    renderStaticTexts();
    ui.showAlert(elements.alert, 'info', t('auth.resendSuccess'));
  } catch (err) {
    ui.showAlert(elements.alert, 'danger', err.message || 'Could not resend verification code.');
  } finally {
    ui.setButtonBusy(elements.resendBtn, false);
  }
}

init();
