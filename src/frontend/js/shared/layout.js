import { getUser, logout } from './auth.js';
import { escapeHtml } from './ui.js';

function getBasePrefix() {
  return window.location.pathname.includes('/admin/') ? '../' : './';
}

function getNavItems(role, prefix) {
  if (role === 'Admin') {
    return [
      { key: 'dashboard', label: 'Dashboard', href: `${prefix}admin/dashboard.html` },
      { key: 'reservations', label: 'Reservations', href: `${prefix}admin/reservations.html` },
      { key: 'room-types', label: 'Room types', href: `${prefix}admin/room-types.html` },
      { key: 'rooms', label: 'Rooms', href: `${prefix}admin/rooms.html` },
      { key: 'users', label: 'Users', href: `${prefix}admin/users.html` }
    ];
  }

  if (role === 'Receptionist') {
    return [
      { key: 'dashboard', label: 'Dashboard', href: `${prefix}admin/dashboard.html` },
      { key: 'reservations', label: 'Reservations', href: `${prefix}admin/reservations.html` },
      { key: 'rooms', label: 'Rooms', href: `${prefix}admin/rooms.html` }
    ];
  }

  if (role === 'Guest') {
    return [
      { key: 'home', label: 'Home', href: `${prefix}index.html` },
      { key: 'rooms', label: 'Rooms', href: `${prefix}rooms.html` },
      { key: 'my-reservations', label: 'My reservations', href: `${prefix}my-reservations.html` }
    ];
  }

  return [
    { key: 'home', label: 'Home', href: `${prefix}index.html` },
    { key: 'rooms', label: 'Rooms', href: `${prefix}rooms.html` },
    { key: 'login', label: 'Login', href: `${prefix}login.html` },
    { key: 'register', label: 'Register', href: `${prefix}register.html` }
  ];
}

export function render({ activeKey = '', title = 'Nile View Hotel' } = {}) {
  document.title = `${title} - Nile View Hotel`;
  const prefix = getBasePrefix();
  const user = getUser();
  const role = user?.role || null;
  const items = getNavItems(role, prefix);

  if (!document.querySelector('.skip-link')) {
    const skip = document.createElement('a');
    skip.href = '#main-content';
    skip.className = 'skip-link';
    skip.textContent = 'Skip to content';
    document.body.prepend(skip);
  }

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

  const userMenuHtml = user
    ? `
      <li class="nav-item dropdown ms-lg-2">
        <button class="btn btn-outline-light btn-sm dropdown-toggle" type="button" id="user-menu-btn" data-bs-toggle="dropdown" aria-expanded="false">
          ${escapeHtml(user.fullName)} (${escapeHtml(user.role)})
        </button>
        <ul class="dropdown-menu dropdown-menu-end" aria-labelledby="user-menu-btn">
          <li><button type="button" class="dropdown-item text-danger" id="nav-logout-btn">Logout</button></li>
        </ul>
      </li>
    `
    : '';

  const navbarHtml = `
    <header>
      <nav class="navbar navbar-expand-lg navbar-dark hotel-navbar" aria-label="Main navigation">
        <div class="container">
          <a class="navbar-brand" href="${brandHref}">Nile View Hotel</a>
          <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#main-navbar" aria-controls="main-navbar" aria-expanded="false" aria-label="Toggle navigation">
            <span class="navbar-toggler-icon"></span>
          </button>
          <div class="collapse navbar-collapse" id="main-navbar">
            <ul class="navbar-nav ms-auto align-items-lg-center gap-lg-1">
              ${navLinksHtml}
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

  const logoutBtn = document.getElementById('nav-logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => logout());
  }

  let footerHost = document.getElementById('app-footer');
  if (!footerHost) {
    footerHost = document.createElement('div');
    footerHost.id = 'app-footer';
    document.body.appendChild(footerHost);
  }
  footerHost.innerHTML = `
    <footer class="hotel-footer py-3 mt-auto">
      <div class="container d-flex flex-wrap justify-content-between align-items-center gap-2 small">
        <span>&copy; ${new Date().getFullYear()} Nile View Hotel</span>
        <span>All prices in EGP &middot; Reservations subject to availability</span>
      </div>
    </footer>
  `;
}
