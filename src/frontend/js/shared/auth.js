import { TOKEN_KEY, USER_KEY } from './config.js';
import { t } from './i18n.js';

function getBasePrefix() {
  return window.location.pathname.includes('/admin/') ? '../' : './';
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export function saveSession(token, user) {
  const normalizedToken = typeof token === 'string' ? token.trim() : '';
  if (!normalizedToken || !user || user.isEmailVerified === false) {
    clearSession();
    return false;
  }

  localStorage.setItem(TOKEN_KEY, normalizedToken);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  return true;
}

export function getToken() {
  const token = localStorage.getItem(TOKEN_KEY);
  return token && token.trim() ? token.trim() : null;
}

export function getUser() {
  if (!getToken()) {
    if (localStorage.getItem(USER_KEY) !== null) {
      clearSession();
    }
    return null;
  }

  const raw = localStorage.getItem(USER_KEY);
  if (!raw) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.isEmailVerified === false) {
      clearSession();
      return null;
    }
    return parsed;
  } catch {
    clearSession();
    return null;
  }
}

export function isLoggedIn() {
  return Boolean(getToken() && getUser());
}

export function hasRole(...roles) {
  const user = getUser();
  if (!user || !user.role) {
    return false;
  }
  return roles.includes(user.role);
}

export function isStaff() {
  return hasRole('Receptionist', 'Admin');
}

export function requireLogin() {
  if (isLoggedIn()) {
    return true;
  }

  const returnUrl = encodeURIComponent(window.location.href);
  window.location.href = `${getBasePrefix()}login.html?returnUrl=${returnUrl}`;
  return false;
}

export function requireRole(...roles) {
  if (!requireLogin()) {
    return false;
  }

  if (hasRole(...roles)) {
    return true;
  }

  const main = document.querySelector('main') || document.body;
  main.innerHTML = '';

  const wrapper = document.createElement('div');
  wrapper.className = 'container py-5';

  const alert = document.createElement('div');
  alert.className = 'alert alert-danger';
  alert.setAttribute('role', 'alert');

  const title = document.createElement('h1');
  title.className = 'h4 mb-2';
  title.textContent = t('ui.accessDeniedTitle');

  const message = document.createElement('p');
  message.className = 'mb-3';
  message.textContent = t('ui.accessDeniedMsg');

  const homeLink = document.createElement('a');
  homeLink.className = 'btn btn-primary btn-sm';
  homeLink.href = `${getBasePrefix()}index.html`;
  homeLink.textContent = t('ui.returnHome');

  alert.append(title, message, homeLink);
  wrapper.appendChild(alert);
  main.appendChild(wrapper);

  return false;
}

export function logout() {
  clearSession();
  window.location.href = `${getBasePrefix()}login.html`;
}
