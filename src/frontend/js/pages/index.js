import { api } from '../shared/api.js';
import * as auth from '../shared/auth.js';
import { createDateRangePicker } from '../shared/date-picker.js';
import { formatGuestsLabel, getLang, localizeRoomType, onLangChange, t } from '../shared/i18n.js';
import * as layout from '../shared/layout.js';
import * as ui from '../shared/ui.js';

const elements = {
  heroStarsLabel: document.getElementById('hero-stars-label'),
  heroEyebrow: document.getElementById('hero-eyebrow'),
  heroTitle: document.getElementById('hero-title'),
  heroSubtitle: document.getElementById('hero-subtitle'),
  heroCtaRooms: document.getElementById('hero-cta-rooms'),
  heroCtaDining: document.getElementById('hero-cta-dining'),
  searchTitle: document.getElementById('search-title'),
  searchGuestsLabel: document.getElementById('search-guests-label'),
  searchSubmitBtn: document.getElementById('search-submit-btn'),
  form: document.getElementById('home-search-form'),
  pickerContainer: document.getElementById('home-date-picker'),
  guests: document.getElementById('search-guests'),
  roomsEyebrow: document.getElementById('rooms-eyebrow'),
  featuredHeading: document.getElementById('featured-heading'),
  roomsSubtitle: document.getElementById('rooms-subtitle'),
  browseAllBtn: document.getElementById('browse-all-btn'),
  alert: document.getElementById('page-alert'),
  container: document.getElementById('featured-rooms-container'),
  hotelInfoContent: document.getElementById('hotel-info-content'),
  diningContent: document.getElementById('dining-content'),
  menuModalEl: document.getElementById('dining-menu-modal'),
  menuTitle: document.getElementById('dining-menu-title'),
  menuBody: document.getElementById('dining-menu-body'),
  menuCloseBtn: document.getElementById('menu-close-btn'),
  reserveModalEl: document.getElementById('dining-reserve-modal'),
  reserveAlert: document.getElementById('reserve-modal-alert'),
  reserveTitle: document.getElementById('dining-reserve-title'),
  reserveForm: document.getElementById('dining-reserve-form'),
  tableDateLabel: document.getElementById('table-date-label'),
  tableTimeLabel: document.getElementById('table-time-label'),
  tablePartyLabel: document.getElementById('table-party-label'),
  tableNameLabel: document.getElementById('table-name-label'),
  tableNotesLabel: document.getElementById('table-notes-label'),
  tableDate: document.getElementById('table-date'),
  tableDateErr: document.getElementById('table-date-err'),
  tableTime: document.getElementById('table-time'),
  tableParty: document.getElementById('table-party'),
  tablePartyErr: document.getElementById('table-party-err'),
  tableName: document.getElementById('table-name'),
  tableNameErr: document.getElementById('table-name-err'),
  tableNotes: document.getElementById('table-notes'),
  tableCancelBtn: document.getElementById('table-cancel-btn'),
  tableConfirmBtn: document.getElementById('table-confirm-btn')
};

const AMENITIES = [
  {
    key: 'pool',
    icon: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 15c1.5 1 3 1 4.5 0s3-1 4.5 0 3 1 4.5 0 3-1 4.5 0"/><path d="M2 19c1.5 1 3 1 4.5 0s3-1 4.5 0 3 1 4.5 0 3-1 4.5 0"/><path d="M8 11V5a2 2 0 1 1 4 0v6"/><path d="M16 11V7a2 2 0 1 1 4 0v4"/><line x1="8" y1="8" x2="16" y2="8"/></svg>`
  },
  {
    key: 'spa',
    icon: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22c4-3 6-6.5 6-10a6 6 0 0 0-12 0c0 3.5 2 7 6 10Z"/><path d="M12 12c2-3.5 5-5 8-5-1 3-3 6-8 7"/><path d="M12 12C10 8.5 7 7 4 7c1 3 3 6 8 7"/></svg>`
  },
  {
    key: 'wifi',
    icon: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" y1="20" x2="12.01" y2="20"/></svg>`
  },
  {
    key: 'concierge',
    icon: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M12 2v2"/><line x1="4" y1="20" x2="20" y2="20"/></svg>`
  },
  {
    key: 'shuttle',
    icon: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 16H9m10 0h3v-3.15a1 1 0 0 0-.84-.99L16 11l-2.7-3.6a1 1 0 0 0-.8-.4H5.24a2 2 0 0 0-1.8 1.1l-.8 1.63A6 6 0 0 0 2 12.42V16h2"/><circle cx="6.5" cy="16.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/></svg>`
  },
  {
    key: 'fitness',
    icon: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m6.5 6.5 11 11"/><path d="m21 21-1-1"/><path d="m3 3 1 1"/><path d="m18 22 4-4"/><path d="m2 6 4-4"/><path d="m3 10 7-7"/><path d="m14 21 7-7"/></svg>`
  }
];

const DINING_VENUES = [
  {
    id: 'terrace',
    image: 'assets/img/dining/terrace.jpg',
    en: {
      name: 'Al-Nile Terrace',
      cuisine: 'Mediterranean & Contemporary Egyptian',
      hours: '07:00 – 23:30 Daily',
      signature: 'Herb-Crusted Nile Perch, Slow-Braised Lamb Shank, Saffron Risotto',
      description: 'Open-air waterfront dining featuring candlelit linen tables and seasonal tasting menus crafted from local organic harvests.',
      menu: [
        { name: 'Mezze Tasting Trio', desc: 'Smoked aubergine, roasted tahini, warm artisanal flatbread', price: 320 },
        { name: 'Herb-Crusted Nile Perch', desc: 'Charred fennel, saffron velouté, preserved lemon', price: 680 },
        { name: 'Slow-Braised Lamb Shank', desc: 'Spiced pomegranate glaze, creamy freekeh risotto', price: 790 },
        { name: 'Warm Date & Pistachio Mille-Feuille', desc: 'Cardamom mascarpone and blossom honey', price: 290 }
      ]
    },
    ar: {
      name: 'تراس النيل',
      cuisine: 'مطبخ متوسطي ومصري معاصر',
      hours: 'يومياً 07:00 صباحاً – 11:30 مساءً',
      signature: 'فيليه قشر بياض بالأعشاب، موزات ضاني مطهوة ببطء، ريزوتو بالزعفران',
      description: 'تجربة عشاء راقية في الهواء الطلق على ضفاف النيل وسط أضواء الشموع وقوائم تذوق موسمية فاخرة.',
      menu: [
        { name: 'تشكيلة مقبلات شرقية مختارة', desc: 'متبل مدخن، طحينة محمصة، وخبز حرفي دافئ', price: 320 },
        { name: 'قشر بياض النيل بالأعشاب', desc: 'شمر مشوي وصلصة الزعفران بالليمون المخلل', price: 680 },
        { name: 'موزات ضاني مطهوة ببطء', desc: 'جليز الرمان المتبل مع ريزوتو الفريك الكريمي', price: 790 },
        { name: 'ميل فاي التمر والفستق الدافئ', desc: 'كريمة ماسكاربوني بالهيل وعسل زهر البرتقال', price: 290 }
      ]
    }
  },
  {
    id: 'rooftop',
    image: 'assets/img/dining/rooftop.jpg',
    en: {
      name: 'Lotus Rooftop Lounge',
      cuisine: 'Artisanal Tapas & Botanical Mixology',
      hours: '17:00 – 02:00 Daily',
      signature: 'Hibiscus & Cardamom Elixir, Wagyu Sliders, Truffle Flatbread',
      description: 'An elevated evening sanctuary above Cairo’s skyline with plush cabanas, acoustic jazz, and sunset Nile panoramas.',
      menu: [
        { name: 'Truffle & Aged Kashkaval Flatbread', desc: 'Wild mushrooms, thyme oil, caramelized shallots', price: 410 },
        { name: 'Wagyu Beef Sliders', desc: 'Brioche bun, smoky fig jam, aged cheddar', price: 540 },
        { name: 'Hibiscus & Cardamom Sunset', desc: 'Cold-brewed hibiscus, green cardamom, sparkling citrus', price: 210 },
        { name: 'Nile Gold Mocktail', desc: 'Mango nectar, fresh ginger, rosemary mist', price: 195 }
      ]
    },
    ar: {
      name: 'لاونج اللوتس العلوي',
      cuisine: 'مقبلات فاخرة ومشروبات مبتكرة',
      hours: 'يومياً 05:00 مساءً – 02:00 بعد منتصف الليل',
      signature: 'إكسير الكركديه والهيل، سلايدرز واجيو، فلات بريد الكمأة',
      description: 'واحة مسائية مرتفعة بإطلالة بانورامية على القاهرة والنيل مع جلسات مخملية وموسيقى هادئة.',
      menu: [
        { name: 'فلات بريد الكمأة والقشقوان المعتق', desc: 'فطر بري، زيت زعتر وبصل مكرمل', price: 410 },
        { name: 'سلايدرز لحم واجيو', desc: 'خبز بريوش، مربى التين المدخن وجبن شيدر معتق', price: 540 },
        { name: 'إكسير الكركديه والهيل', desc: 'كركديه بارد، هيل أخضر وحمضيات فوارة', price: 210 },
        { name: 'موكتيل ذهب النيل', desc: 'رحيق المانجو والزنجبيل الطازج مع إكليل الجبل', price: 195 }
      ]
    }
  },
  {
    id: 'cafe',
    image: 'assets/img/dining/cafe.jpg',
    en: {
      name: 'Corniche Artisan Café',
      cuisine: 'French Viennoiserie & Specialty Coffee',
      hours: '06:30 – 22:00 Daily',
      signature: 'Pistachio Croissant, Single-Origin Espresso, Rosewater Madeleine',
      description: 'Sunlit marble patisserie serving freshly baked croissants, fine loose-leaf teas, and single-origin espresso all day.',
      menu: [
        { name: 'Pistachio & Orange Blossom Croissant', desc: 'Flaky French butter pastry with roasted pistachio cream', price: 165 },
        { name: 'Rosewater & Raspberry Tart', desc: 'Crisp almond sablé, velvet vanilla ganache', price: 190 },
        { name: 'Single-Origin Espresso Flight', desc: 'Ethiopian & Colombian roast prepared tableside', price: 145 },
        { name: 'Afternoon Royal Tea Service', desc: 'Selection of savories, scones, and petit fours for two', price: 620 }
      ]
    },
    ar: {
      name: 'مقهى الكورنيش الحرفي',
      cuisine: 'مخبوزات فرنسية وقهوة مختصة',
      hours: 'يومياً 06:30 صباحاً – 10:00 مساءً',
      signature: 'كرواسون الفستق، إسبريسو أحادي المصدر، مادلين ماء الورد',
      description: 'باتيسيري مضاء بأشعة الشمس يقدم المخبوزات الطازجة والشاي الفاخر والقهوة المختصة طوال اليوم.',
      menu: [
        { name: 'كرواسون الفستق وزهر البرتقال', desc: 'عجينة زبدة فرنسية مقرمشة محشوة بكريمة الفستق المحمص', price: 165 },
        { name: 'تارت التوت وماء الورد', desc: 'سابليه اللوز مع جاناش الفانيليا المخملي', price: 190 },
        { name: 'تذوق الإسبريسو المختص', desc: 'بن إثيوبي وكولومبي محضر طازجاً', price: 145 },
        { name: 'خدمة شاي الظهيرة الملكي', desc: 'تشكيلة مالح وحلو وسكونز لشخصين', price: 620 }
      ]
    }
  }
];

let datePicker = null;
let cachedRoomTypes = [];
let activeVenueId = null;
let menuModal = null;
let reserveModal = null;

function toDateInput(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function populateGuestSelect() {
  const current = elements.guests.value || '2';
  elements.guests.innerHTML = Array.from({ length: 10 }, (_, idx) => {
    const n = idx + 1;
    return `<option value="${n}">${ui.escapeHtml(formatGuestsLabel(n))}</option>`;
  }).join('');
  elements.guests.value = current;
}

function renderStaticTexts() {
  elements.heroStarsLabel.textContent = t('info.rating');
  elements.heroEyebrow.textContent = t('home.hero.eyebrow');
  elements.heroTitle.textContent = t('home.hero.title');
  elements.heroSubtitle.textContent = t('home.hero.subtitle');
  elements.heroCtaRooms.textContent = t('home.hero.ctaRooms');
  elements.heroCtaDining.textContent = t('home.hero.ctaDining');
  elements.searchTitle.textContent = t('home.search.title');
  elements.searchGuestsLabel.textContent = t('home.search.guests');
  elements.searchSubmitBtn.textContent = t('home.search.submit');
  elements.roomsEyebrow.textContent = t('home.rooms.eyebrow');
  elements.featuredHeading.textContent = t('home.rooms.title');
  elements.roomsSubtitle.textContent = t('home.rooms.subtitle');
  elements.browseAllBtn.textContent = t('home.rooms.browseAll');
  elements.menuCloseBtn.textContent = t('ui.close');

  elements.tableDateLabel.textContent = t('dining.reserveDate');
  if (elements.tableDateErr) elements.tableDateErr.textContent = t('dining.errDate');
  elements.tableTimeLabel.textContent = t('dining.reserveTime');
  elements.tablePartyLabel.textContent = t('dining.reserveParty');
  if (elements.tablePartyErr) elements.tablePartyErr.textContent = t('dining.errParty');
  elements.tableNameLabel.textContent = t('dining.reserveName');
  if (elements.tableNameErr) elements.tableNameErr.textContent = t('dining.errName');
  elements.tableNotesLabel.textContent = t('dining.reserveNotes');
  elements.tableCancelBtn.textContent = t('ui.cancel');
  elements.tableConfirmBtn.textContent = t('dining.reserveConfirm');

  populateGuestSelect();
}

function renderHotelInfo() {
  const amenityCardsHtml = AMENITIES.map((item) => `
    <div class="col-12 col-sm-6 col-lg-4">
      <article class="card amenity-card h-100">
        <div class="card-body p-4">
          <div class="amenity-icon-box" aria-hidden="true">${item.icon}</div>
          <h3 class="h5 mb-2">${ui.escapeHtml(t(`info.amenity.${item.key}.title`))}</h3>
          <p class="text-muted small mb-0">${ui.escapeHtml(t(`info.amenity.${item.key}.desc`))}</p>
        </div>
      </article>
    </div>
  `).join('');

  elements.hotelInfoContent.innerHTML = `
    <div class="row g-4 align-items-center mb-5">
      <div class="col-12 col-lg-7">
        <span class="section-eyebrow">${ui.escapeHtml(t('info.eyebrow'))}</span>
        <h2 id="info-heading" class="mb-2">${ui.escapeHtml(t('info.title'))}</h2>
        <div class="gold-rule mb-3"></div>
        <p class="text-muted mb-3">${ui.escapeHtml(t('info.story'))}</p>
        <div class="d-inline-flex align-items-center gap-2 px-3 py-2 rounded-pill bg-white border small fw-semibold">
          <span class="text-accent" aria-hidden="true">&#9733;&#9733;&#9733;&#9733;&#9733;</span>
          <span>${ui.escapeHtml(t('info.rating'))}</span>
        </div>
      </div>
      <div class="col-12 col-lg-5">
        <div class="card">
          <div class="card-body p-4">
            <h3 class="h5 mb-3">${ui.escapeHtml(t('info.policyTitle'))}</h3>
            <div class="d-flex flex-column gap-2">
              <div class="policy-pill small fw-medium">${ui.escapeHtml(t('info.checkInPolicy'))}</div>
              <div class="policy-pill small fw-medium">${ui.escapeHtml(t('info.cancelPolicy'))}</div>
              <div class="policy-pill small fw-medium">${ui.escapeHtml(t('info.locationPerk'))}</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="row g-4">
      ${amenityCardsHtml}
    </div>
  `;
}

function renderDiningSection() {
  const lang = getLang();

  const venuesHtml = DINING_VENUES.map((venue) => {
    const copy = venue[lang];
    return `
      <div class="col-12 col-lg-4">
        <article class="card luxury-card h-100">
          <div class="card-img-wrap">
            <img src="${venue.image}" alt="${ui.escapeHtml(copy.name)}" class="room-card-img">
          </div>
          <div class="card-body p-4 d-flex flex-column">
            <div class="small fw-bold text-accent mb-1">${ui.escapeHtml(copy.cuisine)}</div>
            <h3 class="h4 card-title mb-2">${ui.escapeHtml(copy.name)}</h3>
            <p class="card-text text-muted small mb-3">${ui.escapeHtml(copy.description)}</p>
            <div class="small mb-2">
              <strong>${ui.escapeHtml(t('dining.hoursLabel'))}:</strong>
              <span class="text-muted">${ui.escapeHtml(copy.hours)}</span>
            </div>
            <div class="small mb-4">
              <strong>${ui.escapeHtml(t('dining.signatureLabel'))}:</strong>
              <span class="text-muted">${ui.escapeHtml(copy.signature)}</span>
            </div>
            <div class="mt-auto d-flex flex-wrap gap-2">
              <button type="button" class="btn btn-outline-primary btn-sm flex-fill" data-dining-action="menu" data-venue-id="${venue.id}">
                ${ui.escapeHtml(t('dining.viewMenu'))}
              </button>
              <button type="button" class="btn btn-accent btn-sm flex-fill" data-dining-action="reserve" data-venue-id="${venue.id}">
                ${ui.escapeHtml(t('dining.reserveTable'))}
              </button>
            </div>
          </div>
        </article>
      </div>
    `;
  }).join('');

  elements.diningContent.innerHTML = `
    <div class="mb-4">
      <span class="section-eyebrow">${ui.escapeHtml(t('dining.eyebrow'))}</span>
      <h2 id="dining-heading" class="mb-2">${ui.escapeHtml(t('dining.title'))}</h2>
      <div class="gold-rule mb-2"></div>
      <p class="text-muted mb-0">${ui.escapeHtml(t('dining.subtitle'))}</p>
    </div>
    <div class="row g-4">
      ${venuesHtml}
    </div>
  `;
}

function renderRoomTypes(roomTypes) {
  if (!roomTypes || roomTypes.length === 0) {
    ui.showEmpty(elements.container, t('home.rooms.empty'), '');
    return;
  }

  elements.container.innerHTML = roomTypes.map((rt) => {
    const loc = localizeRoomType(rt);
    const name = ui.escapeHtml(loc.name);
    const desc = ui.escapeHtml(loc.description || '');
    const imgHtml = rt.imageUrl
      ? `<div class="card-img-wrap"><img src="${ui.escapeHtml(rt.imageUrl)}" alt="${name}" class="room-card-img"></div>`
      : `<div class="room-card-placeholder">${name}</div>`;

    return `
      <div class="col-12 col-md-6 col-lg-3">
        <article class="card luxury-card h-100">
          ${imgHtml}
          <div class="card-body d-flex flex-column p-3 p-md-4">
            <h3 class="h5 card-title mb-2">${name}</h3>
            <p class="card-text text-muted small mb-3">${desc}</p>
            <p class="small mb-3 fw-medium">${ui.escapeHtml(t('ui.maxGuests', { count: rt.maxGuests }))}</p>
            <div class="mt-auto d-flex justify-content-between align-items-center gap-2 pt-2 border-top">
              <span class="price-pill small">${ui.escapeHtml(ui.formatMoney(rt.pricePerNight))} / ${ui.escapeHtml(t('ui.perNight'))}</span>
              <a href="room-details.html?id=${rt.id}" class="btn btn-outline-primary btn-sm">${ui.escapeHtml(t('ui.details'))}</a>
            </div>
          </div>
        </article>
      </div>
    `;
  }).join('');

  elements.container.querySelectorAll('img.room-card-img').forEach((img) => {
    img.addEventListener('error', () => {
      const placeholder = document.createElement('div');
      placeholder.className = 'room-card-placeholder';
      placeholder.textContent = img.alt || 'Room';
      img.replaceWith(placeholder);
    });
  });
}

async function loadFeaturedRoomTypes() {
  elements.alert.innerHTML = '';
  ui.setLoading(elements.container, true);

  try {
    cachedRoomTypes = await api.get('room-types');
    renderRoomTypes(cachedRoomTypes);
  } catch (err) {
    elements.container.innerHTML = '';
    ui.showAlert(elements.alert, 'danger', err.message || 'Could not load room types.');
  } finally {
    ui.setLoading(elements.container, false);
  }
}

function onSearchSubmit(event) {
  event.preventDefault();
  datePicker?.clearError();
  const { checkIn, checkOut } = datePicker ? datePicker.getDates() : { checkIn: '', checkOut: '' };

  if (!checkIn || !checkOut || checkOut <= checkIn) {
    datePicker?.setError(t('picker.selectCheckOut'));
    return;
  }

  const params = new URLSearchParams({
    checkIn,
    checkOut,
    guests: elements.guests.value
  });

  window.location.href = `rooms.html?${params.toString()}`;
}

async function onDiningClick(event) {
  const btn = event.target.closest('button[data-dining-action]');
  if (!btn) {
    return;
  }

  const venue = DINING_VENUES.find((v) => v.id === btn.dataset.venueId);
  if (!venue) {
    return;
  }

  const lang = getLang();
  const copy = venue[lang];
  activeVenueId = venue.id;

  if (btn.dataset.diningAction === 'menu') {
    elements.menuTitle.textContent = t('dining.menuModalTitle', { venue: copy.name });
    elements.menuBody.innerHTML = `
      <p class="text-muted small mb-3">${ui.escapeHtml(copy.cuisine)} &middot; ${ui.escapeHtml(copy.hours)}</p>
      <div class="list-group list-group-flush">
        ${copy.menu.map((dish) => `
          <div class="list-group-item px-0 py-3 d-flex justify-content-between align-items-start gap-3">
            <div>
              <div class="fw-semibold">${ui.escapeHtml(dish.name)}</div>
              <div class="small text-muted">${ui.escapeHtml(dish.desc)}</div>
            </div>
            <span class="fw-bold text-accent tabular-nums text-nowrap">${ui.escapeHtml(ui.formatMoney(dish.price))}</span>
          </div>
        `).join('')}
      </div>
    `;
    menuModal?.show();
  } else if (btn.dataset.diningAction === 'reserve') {
    if (!auth.isLoggedIn()) {
      const goLogin = await ui.confirm(t('dining.signInPrompt'), {
        title: t('dining.signInTitle'),
        confirmText: t('nav.login')
      });
      if (goLogin) {
        const returnUrl = encodeURIComponent(`${window.location.origin}${window.location.pathname}#dining`);
        window.location.href = `login.html?returnUrl=${returnUrl}`;
      }
      return;
    }

    elements.reserveTitle.textContent = t('dining.reserveModalTitle', { venue: copy.name });
    elements.reserveAlert.innerHTML = '';
    ui.clearFieldErrors(elements.reserveForm);
    elements.reserveForm.classList.remove('was-validated');
    elements.reserveForm.reset();
    const today = toDateInput(new Date());
    elements.tableDate.min = today;
    elements.tableDate.value = today;
    elements.tableParty.value = '2';
    const user = auth.getUser();
    if (user?.fullName) {
      elements.tableName.value = user.fullName;
    }
    reserveModal?.show();
  }
}

async function onReserveTableSubmit(event) {
  event.preventDefault();
  if (!auth.isLoggedIn()) {
    auth.requireLogin();
    return;
  }

  elements.reserveAlert.innerHTML = '';
  ui.clearFieldErrors(elements.reserveForm);
  elements.reserveForm.classList.add('was-validated');
  if (!elements.reserveForm.checkValidity() || !activeVenueId) {
    return;
  }

  ui.setButtonBusy(elements.tableConfirmBtn, true);

  try {
    const saved = await api.post('dining-reservations', {
      venueId: activeVenueId,
      reservationDate: elements.tableDate.value,
      reservationTime: elements.tableTime.value,
      partySize: Number(elements.tableParty.value),
      guestName: elements.tableName.value.trim(),
      notes: elements.tableNotes.value.trim() || null
    });

    const venue = DINING_VENUES.find((v) => v.id === activeVenueId);
    const venueName = venue ? venue[getLang()].name : saved.venueName;
    const msg = t('dining.reserveSuccess', {
      code: saved.reservationCode,
      venue: venueName,
      date: ui.formatDate(saved.reservationDate),
      time: saved.reservationTime
    });

    reserveModal?.hide();
    ui.toast('success', msg);
  } catch (err) {
    ui.showAlert(elements.reserveAlert, 'danger', err.message || 'Could not save table reservation.');
    if (err.errors) {
      ui.showFieldErrors(elements.reserveForm, err.errors);
    }
  } finally {
    ui.setButtonBusy(elements.tableConfirmBtn, false);
  }
}

async function init() {
  layout.render({ activeKey: 'home', titleKey: 'nav.home' });

  if (window.bootstrap?.Modal) {
    menuModal = new window.bootstrap.Modal(elements.menuModalEl);
    reserveModal = new window.bootstrap.Modal(elements.reserveModalEl);
  }

  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  datePicker = createDateRangePicker({
    container: elements.pickerContainer,
    checkInName: 'checkIn',
    checkOutName: 'checkOut',
    checkInValue: toDateInput(today),
    checkOutValue: toDateInput(tomorrow),
    maxNights: 30
  });

  renderStaticTexts();
  renderHotelInfo();
  renderDiningSection();

  elements.form.addEventListener('submit', onSearchSubmit);
  elements.diningContent.addEventListener('click', onDiningClick);
  elements.reserveForm.addEventListener('submit', onReserveTableSubmit);

  onLangChange(() => {
    renderStaticTexts();
    renderHotelInfo();
    renderDiningSection();
    if (cachedRoomTypes.length > 0) {
      renderRoomTypes(cachedRoomTypes);
    }
  });

  await loadFeaturedRoomTypes();
}

init();
