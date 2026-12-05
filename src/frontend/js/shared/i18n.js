const LANG_KEY = 'hm_lang';
const listeners = new Set();

export const DICT = {
  en: {
    brand: 'Nile View Hotel',
    'brand.tagline': '5-Star Nile Corniche Sanctuary',
    'skip.content': 'Skip to content',
    'lang.toggleLabel': 'عربي',
    'lang.switchAria': 'Switch language to Arabic',
    'nav.home': 'Home',
    'nav.rooms': 'Rooms',
    'nav.hotelInfo': 'Hotel Info',
    'nav.dining': 'Dining',
    'nav.myReservations': 'My Reservations',
    'nav.login': 'Sign In',
    'nav.register': 'Join Us',
    'nav.logout': 'Logout',
    'nav.dashboard': 'Dashboard',
    'nav.reservations': 'Reservations',
    'nav.roomTypes': 'Room Types',
    'nav.users': 'Users',
    'footer.rights': 'Nile View Hotel Cairo · All rights reserved',
    'footer.note': 'All rates in EGP · Best-rate guarantee & instant confirmation',

    'ui.loading': 'Loading...',
    'ui.saving': 'Saving...',
    'ui.confirm': 'Confirm',
    'ui.cancel': 'Cancel',
    'ui.close': 'Close',
    'ui.pleaseConfirm': 'Please confirm',
    'ui.notFound': 'Not found.',
    'ui.accessDeniedTitle': 'Access Denied (403)',
    'ui.accessDeniedMsg': 'You do not have access to this page.',
    'ui.returnHome': 'Return Home',
    'ui.guestsCount': '{count} Guest(s)',
    'ui.guestSingular': '1 Guest',
    'ui.guestPlural': '{count} Guests',
    'ui.perNight': 'night',
    'ui.maxGuests': 'Up to {count} guests',
    'ui.availableCount': '{count} available',
    'ui.soldOut': 'Sold out',
    'ui.details': 'Details',
    'ui.viewDetails': 'View Details',
    'ui.bookNow': 'Book Now',
    'ui.unavailable': 'Unavailable',

    'status.Confirmed': 'Confirmed',
    'status.CheckedIn': 'Checked In',
    'status.CheckedOut': 'Checked Out',
    'status.Cancelled': 'Cancelled',
    'status.Available': 'Available',
    'status.Maintenance': 'Maintenance',
    'status.Active': 'Active',
    'status.Inactive': 'Inactive',

    'picker.checkIn': 'Check-in',
    'picker.checkOut': 'Check-out',
    'picker.selectDate': 'Select date',
    'picker.selectCheckOut': 'Choose check-out',
    'picker.maxNightsHint': 'Stays are limited to 30 nights maximum.',
    'picker.clear': 'Reset',
    'picker.done': 'Done',

    'home.hero.eyebrow': 'FIVE-STAR LUXURY ON THE NILE CORNICHE',
    'home.hero.title': 'Timeless Elegance Overlooking the Nile',
    'home.hero.subtitle': 'Wake to golden river horizons, curated Egyptian hospitality, and refined suites crafted for serenity.',
    'home.hero.ctaRooms': 'Explore Suites',
    'home.hero.ctaDining': 'Culinary Experiences',
    'home.search.title': 'Reserve Your Stay',
    'home.search.guests': 'Guests',
    'home.search.submit': 'Check Availability',
    'home.rooms.eyebrow': 'ACCOMMODATIONS',
    'home.rooms.title': 'Rooms & Signature Suites',
    'home.rooms.subtitle': 'Thoughtfully appointed spaces pairing handcrafted woodwork with serene Nile and skyline vistas.',
    'home.rooms.browseAll': 'Browse All Rooms',
    'home.rooms.empty': 'No room types are currently available.',

    'info.eyebrow': 'THE SANCTUARY',
    'info.title': 'Hospitality Rooted in Heritage & Calm',
    'info.rating': '5.0 · Five-Star Luxury Hotel',
    'info.story': 'Positioned along Cairo’s prestigious Nile Corniche, Nile View Hotel blends classical riverside grandeur with contemporary quiet luxury. Enjoy effortless access to Zamalek’s galleries, Opera House cultural evenings, and private felucca departures directly from our waterfront promenade.',
    'info.policyTitle': 'Stay Policies & Location Perks',
    'info.checkInPolicy': 'Check-in from 2:00 PM · Check-out until 12:00 PM',
    'info.cancelPolicy': 'Complimentary cancellation up to 24 hours prior to arrival',
    'info.locationPerk': '5 mins to Zamalek · 25 mins from Cairo International Airport',
    'info.amenity.pool.title': 'Heated Infinity Pool',
    'info.amenity.pool.desc': 'Panoramic Nile-edge deck with private cabanas and sunset towel service.',
    'info.amenity.spa.title': 'Nile Spa & Hammam',
    'info.amenity.spa.desc': 'Aromatherapy suites, traditional marble hammam, and steam sanctuary.',
    'info.amenity.wifi.title': 'Ultra-Fast Fiber Wi-Fi',
    'info.amenity.wifi.desc': 'Dedicated encrypted connectivity across all suites, lounges, and terraces.',
    'info.amenity.concierge.title': '24/7 Golden Keys Concierge',
    'info.amenity.concierge.desc': 'Private Nile cruises, museum passes, and bespoke Cairo itineraries.',
    'info.amenity.shuttle.title': 'Chauffeur & Airport Transfer',
    'info.amenity.shuttle.desc': 'On-demand luxury sedan transfers with meet-and-greet at Cairo Airport.',
    'info.amenity.fitness.title': 'Wellness & Technogym Studio',
    'info.amenity.fitness.desc': '24-hour sunlit fitness studio with personal training on request.',

    'dining.eyebrow': 'CULINARY JOURNEY',
    'dining.title': 'Dining & Gastronomy',
    'dining.subtitle': 'From sunlit riverside breakfasts to candlelit Mediterranean tasting menus and rooftop mixology.',
    'dining.hoursLabel': 'Hours',
    'dining.signatureLabel': 'Signature',
    'dining.viewMenu': 'View Menu',
    'dining.reserveTable': 'Reserve a Table',
    'dining.menuModalTitle': '{venue} — Curated Menu',
    'dining.reserveModalTitle': 'Reserve a Table at {venue}',
    'dining.reserveDate': 'Date',
    'dining.reserveTime': 'Preferred Time',
    'dining.reserveParty': 'Party Size',
    'dining.reserveName': 'Guest Name',
    'dining.reserveNotes': 'Dietary or Seating Notes',
    'dining.reserveConfirm': 'Confirm Table Request',
    'dining.reserveSuccess': 'Table request received for {venue} on {date} at {time}. Our maître d’ will welcome you.',

    'rooms.title': 'Rooms & Availability',
    'rooms.subtitle': 'Select your dates and guest count to view live room availability and total stay pricing.',
    'rooms.showAll': 'Show All',
    'rooms.searchBtn': 'Search Availability',
    'rooms.summary': 'Showing {nights} ({checkIn} to {checkOut}) for {guests}.',
    'rooms.promptDates': 'Select check-in and check-out dates above to see real-time availability and stay totals.',
    'rooms.totalPrefix': 'Total:',
    'rooms.emptyGuests': 'No room types accommodate this number of guests.',
    'rooms.viewAllBtn': 'View All Room Types',

    'details.back': 'Back to Rooms',
    'details.reserveHeading': 'Reserve This Room Type',
    'details.maxGuestsLabel': 'Maximum Guests',
    'details.availableBox': '{count} room(s) available',
    'details.soldOutBox': 'Sold out for selected dates',
    'details.noSelection': 'No room type was selected.',
    'details.browseRooms': 'Browse Rooms',

    'booking.back': 'Back to Search',
    'booking.title': 'Confirm Your Booking',
    'booking.subtitle': 'Review your stay details and confirm to receive your instant reservation code.',
    'booking.stayDetails': 'Stay Details',
    'booking.guestsLabel': 'Number of Guests',
    'booking.notesLabel': 'Special Requests / Notes',
    'booking.notesPlaceholder': 'Optional arrival time or room preference',
    'booking.confirmBtn': 'Confirm Reservation',
    'booking.summary': 'Booking Summary',
    'booking.nightlyRate': 'Nightly rate',
    'booking.nights': 'Nights',
    'booking.totalPrice': 'Total Price',
    'booking.unavailableTitle': 'Room Unavailable:',
    'booking.searchAgain': 'Search Again',
    'booking.confirmedTitle': 'Reservation Confirmed',
    'booking.confirmedCode': 'Your reservation code is',
    'booking.roomLabel': 'Room',
    'booking.datesLabel': 'Dates',
    'booking.viewMy': 'View My Reservations',
    'booking.browseMore': 'Browse More Rooms',
    'booking.noType': 'No room type selected for booking.',

    'myRes.title': 'My Reservations',
    'myRes.subtitle': 'Track your upcoming stays, payment balances, and cancellations.',
    'myRes.bookNew': 'Book a New Stay',
    'myRes.empty': 'No reservations yet.',
    'myRes.findRoom': 'Find a room',
    'myRes.col.code': 'Code',
    'myRes.col.room': 'Room',
    'myRes.col.checkIn': 'Check-in',
    'myRes.col.checkOut': 'Check-out',
    'myRes.col.status': 'Status',
    'myRes.col.total': 'Total',
    'myRes.col.paid': 'Paid',
    'myRes.col.balance': 'Balance',
    'myRes.col.action': 'Action',
    'myRes.cancelBtn': 'Cancel',
    'myRes.cancelTitle': 'Cancel Reservation',
    'myRes.cancelPrompt': 'Cancel reservation {code}?',
    'myRes.cancelSuccess': 'Reservation {code} cancelled.',

    'auth.loginTitle': 'Sign In',
    'auth.loginSubtitle': 'Access your Nile View Hotel account.',
    'auth.email': 'Email',
    'auth.password': 'Password',
    'auth.loginBtn': 'Sign In',
    'auth.newGuest': 'New guest?',
    'auth.createAccountLink': 'Create an account',
    'auth.regTitle': 'Create Guest Account',
    'auth.regSubtitle': 'Register to book rooms and track your reservations.',
    'auth.fullName': 'Full Name',
    'auth.phone': 'Phone',
    'auth.phoneHelp': 'Optional, 7–20 digits, spaces, + or -.',
    'auth.passwordHelp': 'At least 8 characters, including one letter and one digit.',
    'auth.regBtn': 'Create Account',
    'auth.alreadyRegistered': 'Already registered?',
    'auth.signInLink': 'Sign in'
  },

  ar: {
    brand: 'فندق إطلالة النيل',
    'brand.tagline': 'ملاذ فاخر من فئة 5 نجوم على كورنيش النيل',
    'skip.content': 'انتقل إلى المحتوى',
    'lang.toggleLabel': 'EN',
    'lang.switchAria': 'التبديل إلى اللغة الإنجليزية',
    'nav.home': 'الرئيسية',
    'nav.rooms': 'الغرف والأجنحة',
    'nav.hotelInfo': 'عن الفندق',
    'nav.dining': 'المطاعم والضيافة',
    'nav.myReservations': 'حجوزاتي',
    'nav.login': 'تسجيل الدخول',
    'nav.register': 'إنشاء حساب',
    'nav.logout': 'تسجيل الخروج',
    'nav.dashboard': 'لوحة التحكم',
    'nav.reservations': 'الحجوزات',
    'nav.roomTypes': 'أنواع الغرف',
    'nav.users': 'المستخدمون',
    'footer.rights': 'فندق إطلالة النيل القاهرة · جميع الحقوق محفوظة',
    'footer.note': 'جميع الأسعار بالجنيه المصري · ضمان أفضل سعر وتأكيد فوري',

    'ui.loading': 'جاري التحميل...',
    'ui.saving': 'جاري الحفظ...',
    'ui.confirm': 'تأكيد',
    'ui.cancel': 'إلغاء',
    'ui.close': 'إغلاق',
    'ui.pleaseConfirm': 'يرجى التأكيد',
    'ui.notFound': 'غير موجود.',
    'ui.accessDeniedTitle': 'غير مصرح بالدخول (403)',
    'ui.accessDeniedMsg': 'ليس لديك صلاحية للوصول إلى هذه الصفحة.',
    'ui.returnHome': 'العودة للرئيسية',
    'ui.guestsCount': '{count} ضيوف',
    'ui.guestSingular': 'ضيف واحد',
    'ui.guestPlural': '{count} ضيوف',
    'ui.perNight': 'لليلة',
    'ui.maxGuests': 'تتسع حتى {count} ضيوف',
    'ui.availableCount': '{count} متاح',
    'ui.soldOut': 'مكتمل الحجز',
    'ui.details': 'التفاصيل',
    'ui.viewDetails': 'عرض التفاصيل',
    'ui.bookNow': 'احجز الآن',
    'ui.unavailable': 'غير متاح',

    'status.Confirmed': 'مؤكد',
    'status.CheckedIn': 'تم تسجيل الدخول',
    'status.CheckedOut': 'تم المغادرة',
    'status.Cancelled': 'ملغي',
    'status.Available': 'متاحة',
    'status.Maintenance': 'صيانة',
    'status.Active': 'نشط',
    'status.Inactive': 'غير نشط',

    'picker.checkIn': 'تاريخ الوصول',
    'picker.checkOut': 'تاريخ المغادرة',
    'picker.selectDate': 'اختر التاريخ',
    'picker.selectCheckOut': 'اختر المغادرة',
    'picker.maxNightsHint': 'الحد الأقصى للإقامة هو 30 ليلة.',
    'picker.clear': 'إعادة ضبط',
    'picker.done': 'تم',

    'home.hero.eyebrow': 'فخامة من فئة خمس نجوم على ضفاف النيل',
    'home.hero.title': 'إقامة راقية تطل على سحر النيل الخالد',
    'home.hero.subtitle': 'استيقظ على إطلالة ذهبية للنهر، وكرم ضيافة مصري أصيل، وأجنحة مصممة بعناية لتمنحك السكينة.',
    'home.hero.ctaRooms': 'استكشف الأجنحة',
    'home.hero.ctaDining': 'تجارب الطعام',
    'home.search.title': 'احجز إقامتك',
    'home.search.guests': 'عدد الضيوف',
    'home.search.submit': 'بحث عن التوافر',
    'home.rooms.eyebrow': 'الإقامة الفاخرة',
    'home.rooms.title': 'الغرف والأجنحة المميزة',
    'home.rooms.subtitle': 'مساحات مصممة بذوق رفيع تجمع بين الأخشاب اليدوية والإطلالات الساحرة على النيل والمدينة.',
    'home.rooms.browseAll': 'تصفح جميع الغرف',
    'home.rooms.empty': 'لا توجد أنواع غرف متاحة حالياً.',

    'info.eyebrow': 'واحة الضيافة',
    'info.title': 'ضيافة عريقة تنبض بالهدوء والأصالة',
    'info.rating': '5.0 · فندق فاخر 5 نجوم',
    'info.story': 'يقع فندق إطلالة النيل على أرقى امتداد لكورنيش النيل بالقاهرة، ليجمع بين الفخامة الكلاسيكية المطلة على النهر والهدوء العصري الراقي. استمتع بوصول سريع إلى معارض الزمالك ودار الأوبرا، ورحلات الفلوكة الخاصة مباشرة من ممشى الفندق.',
    'info.policyTitle': 'سياسات الإقامة ومزايا الموقع',
    'info.checkInPolicy': 'تسجيل الوصول من 2:00 مساءً · المغادرة حتى 12:00 ظهراً',
    'info.cancelPolicy': 'إلغاء مجاني للحجز المؤكد حتى 24 ساعة قبل موعد الوصول',
    'info.locationPerk': '5 دقائق إلى الزمالك · 25 دقيقة من مطار القاهرة الدولي',
    'info.amenity.pool.title': 'مسبح إنفينيتي مدفأ',
    'info.amenity.pool.desc': 'تراس بانورامي على حافة النيل مع كابينات خاصة وخدمة متكاملة.',
    'info.amenity.spa.title': 'سبا النيل والحمام المغربي',
    'info.amenity.spa.desc': 'أجنحة علاج عطري وحمام رخامي تقليدي وغرف بخار مريحة.',
    'info.amenity.wifi.title': 'إنترنت ألياف ضوئية فائق السرعة',
    'info.amenity.wifi.desc': 'اتصال آمن ومستقر في جميع الأجنحة والردهات والتراسات.',
    'info.amenity.concierge.title': 'كونسيرج المفاتيح الذهبية 24/7',
    'info.amenity.concierge.desc': 'جولات نيلية خاصة وتذاكر المتاحف وتنسيق برامج القاهرة المخصصة.',
    'info.amenity.shuttle.title': 'ليموزين وتوصيل المطار',
    'info.amenity.shuttle.desc': 'سيارات فاخرة عند الطلب مع استقبال خاص في مطار القاهرة.',
    'info.amenity.fitness.title': 'نادي لياقة بدنية متكامل',
    'info.amenity.fitness.desc': 'صالة رياضية مفتوحة 24 ساعة بإطلالة نهارية ومدرب شخصي عند الطلب.',

    'dining.eyebrow': 'رحلة التذوق',
    'dining.title': 'المطاعم والمقاهي الفاخرة',
    'dining.subtitle': 'من إفطار الصباح الهادئ على ضفاف النيل إلى قوائم العشاء الفاخرة ولاونج السطح الساحر.',
    'dining.hoursLabel': 'ساعات العمل',
    'dining.signatureLabel': 'أشهر الأطباق',
    'dining.viewMenu': 'عرض القائمة',
    'dining.reserveTable': 'احجز طاولة',
    'dining.menuModalTitle': '{venue} — قائمة مختارة',
    'dining.reserveModalTitle': 'حجز طاولة في {venue}',
    'dining.reserveDate': 'التاريخ',
    'dining.reserveTime': 'الوقت المفضل',
    'dining.reserveParty': 'عدد الأشخاص',
    'dining.reserveName': 'اسم الضيف',
    'dining.reserveNotes': 'ملاحظات الطعام أو الجلوس',
    'dining.reserveConfirm': 'تأكيد طلب الطاولة',
    'dining.reserveSuccess': 'تم استلام طلب حجز الطاولة في {venue} بتاريخ {date} الساعة {time}. يسعدنا استقبالكم.',

    'rooms.title': 'الغرف والتوافر',
    'rooms.subtitle': 'اختر تواريخ الإقامة وعدد الضيوف لمعرفة الغرف المتاحة وإجمالي التكلفة فوراً.',
    'rooms.showAll': 'عرض الكل',
    'rooms.searchBtn': 'بحث عن التوافر',
    'rooms.summary': 'عرض النتائج لمدة {nights} (من {checkIn} إلى {checkOut}) لـ {guests}.',
    'rooms.promptDates': 'اختر تاريخي الوصول والمغادرة أعلاه لمعرفة التوافر المباشر وتكلفة الإقامة.',
    'rooms.totalPrefix': 'الإجمالي:',
    'rooms.emptyGuests': 'لا توجد أنواع غرف تتسع لهذا العدد من الضيوف.',
    'rooms.viewAllBtn': 'عرض جميع أنواع الغرف',

    'details.back': 'العودة إلى الغرف',
    'details.reserveHeading': 'احجز هذا النوع من الغرف',
    'details.maxGuestsLabel': 'الحد الأقصى للضيوف',
    'details.availableBox': 'متاح {count} غرفة/غرف',
    'details.soldOutBox': 'مكتمل الحجز لهذه التواريخ',
    'details.noSelection': 'لم يتم تحديد نوع غرفة.',
    'details.browseRooms': 'تصفح الغرف',

    'booking.back': 'العودة للبحث',
    'booking.title': 'تأكيد الحجز',
    'booking.subtitle': 'راجع تفاصيل إقامتك وأكد الحجز للحصول على رمز الحجز الفوري.',
    'booking.stayDetails': 'تفاصيل الإقامة',
    'booking.guestsLabel': 'عدد الضيوف',
    'booking.notesLabel': 'طلبات خاصة / ملاحظات',
    'booking.notesPlaceholder': 'ملاحظات اختيارية عن وقت الوصول أو الغرفة',
    'booking.confirmBtn': 'تأكيد الحجز',
    'booking.summary': 'ملخص الحجز',
    'booking.nightlyRate': 'سعر الليلة',
    'booking.nights': 'عدد الليالي',
    'booking.totalPrice': 'السعر الإجمالي',
    'booking.unavailableTitle': 'الغرفة غير متاحة:',
    'booking.searchAgain': 'بحث مرة أخرى',
    'booking.confirmedTitle': 'تم تأكيد الحجز بنجاح',
    'booking.confirmedCode': 'رمز الحجز الخاص بك هو',
    'booking.roomLabel': 'الغرفة',
    'booking.datesLabel': 'التواريخ',
    'booking.viewMy': 'عرض حجوزاتي',
    'booking.browseMore': 'تصفح غرفاً أخرى',
    'booking.noType': 'لم يتم تحديد نوع غرفة للحجز.',

    'myRes.title': 'حجوزاتي',
    'myRes.subtitle': 'تابع إقاماتك القادمة والرصيد المدفوع وإمكانية الإلغاء.',
    'myRes.bookNew': 'حجز إقامة جديدة',
    'myRes.empty': 'لا توجد حجوزات حتى الآن.',
    'myRes.findRoom': 'ابحث عن غرفة',
    'myRes.col.code': 'الرمز',
    'myRes.col.room': 'الغرفة',
    'myRes.col.checkIn': 'الوصول',
    'myRes.col.checkOut': 'المغادرة',
    'myRes.col.status': 'الحالة',
    'myRes.col.total': 'الإجمالي',
    'myRes.col.paid': 'المدفوع',
    'myRes.col.balance': 'المتبقي',
    'myRes.col.action': 'الإجراء',
    'myRes.cancelBtn': 'إلغاء',
    'myRes.cancelTitle': 'إلغاء الحجز',
    'myRes.cancelPrompt': 'هل تريد إلغاء الحجز {code}؟',
    'myRes.cancelSuccess': 'تم إلغاء الحجز {code}.',

    'auth.loginTitle': 'تسجيل الدخول',
    'auth.loginSubtitle': 'ادخل إلى حسابك في فندق إطلالة النيل.',
    'auth.email': 'البريد الإلكتروني',
    'auth.password': 'كلمة المرور',
    'auth.loginBtn': 'دخول',
    'auth.newGuest': 'ضيف جديد؟',
    'auth.createAccountLink': 'إنشاء حساب',
    'auth.regTitle': 'إنشاء حساب ضيف',
    'auth.regSubtitle': 'سجل الآن لحجز الغرف ومتابعة حجوزاتك بسهولة.',
    'auth.fullName': 'الاسم الكامل',
    'auth.phone': 'رقم الهاتف',
    'auth.phoneHelp': 'اختياري، 7 إلى 20 رقماً أو مسافات أو + أو -.',
    'auth.passwordHelp': '8 أحرف على الأقل تتضمن حرفاً ورقماً.',
    'auth.regBtn': 'إنشاء الحساب',
    'auth.alreadyRegistered': 'لديك حساب بالفعل؟',
    'auth.signInLink': 'تسجيل الدخول'
  }
};

export const ROOM_TYPE_AR = {
  'Single Room': {
    name: 'غرفة مفردة فاخرة',
    description: 'غرفة أنيقة بسرير مفرد مريح وإطلالة خلابة على المدينة.'
  },
  'Double Room': {
    name: 'غرفة مزدوجة كلاسيكية',
    description: 'سرير كوين فاخر مع إطلالة على المدينة وتفاصيل عصرية دافئة.'
  },
  'Family Suite': {
    name: 'جناح عائلي رحب',
    description: 'جناح واسع من غرفتين مصمم بعناية لإقامة عائلية مريحة.'
  },
  'Deluxe Suite': {
    name: 'جناح ديلوكس مطل على النيل',
    description: 'جناح فاخر بشرفة بانورامية تطل مباشرة على نهر النيل.'
  },
  'Presidential Suite': {
    name: 'الجناح الرئاسي',
    description: 'أفخم أجنحة الطابق العلوي بإطلالات شاملة وصالة استقبال خاصة.'
  }
};

export function localizeRoomType(rt) {
  if (!rt || getLang() !== 'ar') {
    return { name: rt?.name || '', description: rt?.description || '' };
  }
  const match = ROOM_TYPE_AR[rt.name];
  if (!match) {
    return { name: rt.name, description: rt.description || '' };
  }
  return {
    name: match.name,
    description: rt.description ? match.description : ''
  };
}

export function getLang() {
  const saved = localStorage.getItem(LANG_KEY);
  return saved === 'ar' ? 'ar' : 'en';
}

export function isRtl() {
  return getLang() === 'ar';
}

export function applyDocumentLang() {
  const lang = getLang();
  const dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.documentElement.lang = lang;
  document.documentElement.dir = dir;

  const prefix = window.location.pathname.includes('/admin/') ? '../' : './';
  const targetCss = lang === 'ar'
    ? `${prefix}assets/vendor/bootstrap/bootstrap.rtl.min.css`
    : `${prefix}assets/vendor/bootstrap/bootstrap.min.css`;

  const links = Array.from(document.querySelectorAll('link[rel="stylesheet"]'));
  const bsLink = links.find((l) => /bootstrap(\.rtl)?\.min\.css/.test(l.getAttribute('href') || ''));
  if (bsLink && bsLink.getAttribute('href') !== targetCss) {
    bsLink.setAttribute('href', targetCss);
  }
}

export function setLang(lang) {
  const normalized = lang === 'ar' ? 'ar' : 'en';
  localStorage.setItem(LANG_KEY, normalized);
  applyDocumentLang();
  listeners.forEach((cb) => cb(normalized));
  window.dispatchEvent(new CustomEvent('hm:langchange', { detail: { lang: normalized } }));
}

export function toggleLang() {
  setLang(getLang() === 'en' ? 'ar' : 'en');
}

export function onLangChange(cb) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function t(key, vars = {}) {
  const lang = getLang();
  let template = DICT[lang]?.[key] ?? DICT.en[key] ?? key;
  for (const [k, v] of Object.entries(vars)) {
    template = template.replaceAll(`{${k}}`, String(v ?? ''));
  }
  return template;
}

export function formatDisplayDate(isoDate) {
  if (!isoDate) {
    return '';
  }
  const clean = String(isoDate).slice(0, 10);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(clean);
  if (!match) {
    return clean;
  }
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  const locale = getLang() === 'ar' ? 'ar-EG-u-nu-latn' : 'en-US';
  return date.toLocaleDateString(locale, {
    weekday: 'short',
    month: 'short',
    day: 'numeric'
  });
}

export function formatNights(count) {
  const n = Number(count);
  if (!n || n <= 0) {
    return '';
  }
  if (getLang() === 'ar') {
    if (n === 1) return 'ليلة واحدة';
    if (n === 2) return 'ليلتان';
    if (n <= 10) return `${n} ليالٍ`;
    return `${n} ليلة`;
  }
  return n === 1 ? '1 Night' : `${n} Nights`;
}

export function formatGuestsLabel(count) {
  const n = Number(count) || 1;
  return n === 1 ? t('ui.guestSingular') : t('ui.guestPlural', { count: n });
}

applyDocumentLang();
