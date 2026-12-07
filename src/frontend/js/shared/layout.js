import { getUser, logout } from './auth.js';
import { applyDocumentLang, getLang, onLangChange, t, toggleLang } from './i18n.js';
import { escapeHtml } from './ui.js';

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
  const user = getUser();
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

  document.getElementById('nav-logout-btn')?.addEventListener('click', () => logout());
  document.getElementById('nav-lang-toggle')?.addEventListener('click', () => toggleLang());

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
