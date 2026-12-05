import { TOKEN_KEY, USER_KEY } from './config.js';
import { t } from './i18n.js';

function getBasePrefix() {
  return window.location.pathname.includes('/admin/') ? '../' : './';
}

export function saveSession(token, user) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function getUser() {
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw);
  } catch {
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
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  window.location.href = `${getBasePrefix()}login.html`;
}
