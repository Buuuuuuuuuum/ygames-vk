export const LANGUAGES = ['ru', 'en', 'tr'];

const DICT = {
  ru: {
    title: 'Блок Бласт: Неон Кубики',
    score: 'Счёт',
    best: 'Рекорд',
    modeClassic: 'Классика',
    modeAdventure: 'Ур.',
    levelShort: 'Ур.',
    collectGems: 'Собери кристаллы',
    boosterBomb: 'Бомба 3×3',
    boosterBolt: 'Молния',
    boosterReroll: 'Замена',
    bombHint: 'Нажми на любую клетку — взорвём 3×3!',
    boltHint: 'Нажми на клетку — снесём строку и столбец!',
    cancel: 'Отмена',
    gameOverTitle: 'Нет доступных ходов!',
    newRecord: 'Новый рекорд!',
    reviveBtn: 'Второй шанс (очистить 4×4)',
    playAgain: 'Играть снова',
    levelWinTitle: 'Уровень пройден!',
    levelWinSub: 'Отличная работа! Все кристаллы собраны.',
    winBonusBtn: '+1 Бомба и далее',
    nextLevelBtn: 'Следующий уровень',
    themesTitle: 'Темы оформления',
    themeActive: 'Выбрано',
    themeOwned: 'Выбрать',
    themeUnlockAd: '▶ AD Открыть',
    themeNames: {
      neon: 'Неон Кибер',
      wood: 'Тёплое Дерево',
      candy: 'Конфетти',
      royal: 'Королевский'
    },
    adBadge: 'AD',
    combo: 'КОМБО',
    streak: 'СЕРИЯ',
    superClear: 'СУПЕР!',
    amazingClear: 'НЕВЕРОЯТНО!',
    perfectClear: 'ИДЕАЛЬНАЯ ОЧИСТКА! +500',
    devAdTitleRewarded: 'Реклама за награду (Тест)',
    devAdTitleFullscreen: 'Межстраничная реклама (Тест)',
    devAdDescRewarded: 'Симуляция просмотра рекламы для получения награды...',
    devAdDescFullscreen: 'Симуляция рекламной паузы (в VK Играх покажет рекламу)...',
    adOffBadge: 'AD OFF',
    shopBtnLabel: 'Магазин',
    dailyBtnLabel: 'Ежедневная награда',
    shopTitle: 'Магазин',
    yanCurrency: 'гол.',
    shopOwned: 'Куплено',
    shopAdOffDone: 'AD OFF ✓',
    shopNoAdsTitle: 'Отключить рекламу',
    shopNoAdsDesc: 'Навсегда убирает межстраничную рекламу',
    shopAllThemesTitle: 'Все темы сразу',
    shopAllThemesDesc: 'Мгновенно открывает все темы оформления',
    shopBoostersTitle: 'Набор бустеров',
    shopBoostersDesc: '+5 Бомб 💣, +5 Молний ⚡ и +5 Замен 🔄',
    shopPurchaseSuccess: 'Покупка активирована!',
    devIapTag: 'DEV VK PAY MOCK',
    devIapTitle: 'Тестовая покупка',
    devIapDesc: 'Подтверди тестовую оплату внутриигрового товара (Голоса).',
    devIapBuy: 'Купить (Тест)',
    devIapCancel: 'Отмена',
    dailyTitle: 'Ежедневная награда',
    dailySub: 'Заходи каждый день за растущими бонусами!',
    dailyDayPrefix: 'День',
    dailyClaimBtn: 'Забрать',
    dailyClaimX2Btn: 'Забрать ×2',
    dailyClaimedToday: 'Сегодня награда уже получена! Возвращайся завтра.',
    dailyCloseBtn: 'Отлично!',
    dailyScoreLabel: 'Очки',
    dailyMegaLabel: 'Мега!',
    onboardingTip: 'Перетащи фигуру на поле!'
  },
  en: {
    title: 'Block Blast: Neon Cubes',
    score: 'Score',
    best: 'Best',
    modeClassic: 'Classic',
    modeAdventure: 'Lv.',
    levelShort: 'Lv.',
    collectGems: 'Collect gems',
    boosterBomb: 'Bomb 3×3',
    boosterBolt: 'Lightning',
    boosterReroll: 'Swap',
    bombHint: 'Tap any cell to blast a 3×3 area!',
    boltHint: 'Tap any cell to clear its row & column!',
    cancel: 'Cancel',
    gameOverTitle: 'No Moves Left!',
    newRecord: 'New Record!',
    reviveBtn: 'Second Chance (Clear 4×4)',
    playAgain: 'Play Again',
    levelWinTitle: 'Level Complete!',
    levelWinSub: 'Awesome! All crystal gems collected.',
    winBonusBtn: '+1 Bomb & Continue',
    nextLevelBtn: 'Next Level',
    themesTitle: 'Board Themes',
    themeActive: 'Active',
    themeOwned: 'Select',
    themeUnlockAd: '▶ AD Unlock',
    themeNames: {
      neon: 'Neon Cyber',
      wood: 'Warm Wood',
      candy: 'Candy Pop',
      royal: 'Royal Gold'
    },
    adBadge: 'AD',
    combo: 'COMBO',
    streak: 'STREAK',
    superClear: 'SUPER!',
    amazingClear: 'AMAZING!',
    perfectClear: 'PERFECT CLEAR! +500',
    devAdTitleRewarded: 'Rewarded Ad (Dev Mock)',
    devAdTitleFullscreen: 'Interstitial Ad (Dev Mock)',
    devAdDescRewarded: 'Simulating rewarded video to grant your bonus...',
    devAdDescFullscreen: 'Simulating interstitial ad break...',
    adOffBadge: 'AD OFF',
    shopBtnLabel: 'Shop',
    dailyBtnLabel: 'Daily Rewards',
    shopTitle: 'Shop',
    yanCurrency: 'Votes',
    shopOwned: 'Owned',
    shopAdOffDone: 'AD OFF ✓',
    shopNoAdsTitle: 'Remove Ads',
    shopNoAdsDesc: 'Permanently disables interstitial ads',
    shopAllThemesTitle: 'Unlock All Themes',
    shopAllThemesDesc: 'Instantly unlocks every board theme',
    shopBoostersTitle: 'Boosters Pack',
    shopBoostersDesc: '+5 Bombs 💣, +5 Lightnings ⚡ & +5 Swaps 🔄',
    shopPurchaseSuccess: 'Purchase activated!',
    devIapTag: 'DEV VK PAY MOCK',
    devIapTitle: 'Test Purchase',
    devIapDesc: 'Confirm simulated Votes in-app purchase.',
    devIapBuy: 'Buy (Test)',
    devIapCancel: 'Cancel',
    dailyTitle: 'Daily Rewards',
    dailySub: 'Return every day for escalating bonuses!',
    dailyDayPrefix: 'Day',
    dailyClaimBtn: 'Claim',
    dailyClaimX2Btn: 'Claim ×2',
    dailyClaimedToday: 'Claimed for today! Come back tomorrow.',
    dailyCloseBtn: 'Awesome!',
    dailyScoreLabel: 'Score',
    dailyMegaLabel: 'Mega!',
    onboardingTip: 'Drag a block onto the board!'
  },
  tr: {
    title: 'Blok Patlatma: Neon Küpler',
    score: 'Skor',
    best: 'Rekor',
    modeClassic: 'Klasik',
    modeAdventure: 'Sev.',
    levelShort: 'Sev.',
    collectGems: 'Elmasları topla',
    boosterBomb: 'Bomba 3×3',
    boosterBolt: 'Yıldırım',
    boosterReroll: 'Değiştir',
    bombHint: '3×3 alanı patlatmak için bir hücreye dokun!',
    boltHint: 'Satır ve sütunu temizlemek için dokun!',
    cancel: 'İptal',
    gameOverTitle: 'Hamle Kalmadı!',
    newRecord: 'Yeni Rekor!',
    reviveBtn: 'İkinci Şans (4×4 Temizle)',
    playAgain: 'Tekrar Oyna',
    levelWinTitle: 'Seviye Tamamlandı!',
    levelWinSub: 'Harika! Tüm elmaslar toplandı.',
    winBonusBtn: '+1 Bomba ve Devam',
    nextLevelBtn: 'Sonraki Seviye',
    themesTitle: 'Tahta Temaları',
    themeActive: 'Seçili',
    themeOwned: 'Seç',
    themeUnlockAd: '▶ AD Aç',
    themeNames: {
      neon: 'Neon Siber',
      wood: 'Sıcak Ahşap',
      candy: 'Şekerleme',
      royal: 'Kraliyet'
    },
    adBadge: 'AD',
    combo: 'KOMBO',
    streak: 'SERİ',
    superClear: 'SÜPER!',
    amazingClear: 'İNANILMAZ!',
    perfectClear: 'MÜKEMMEL TEMİZLİK! +500',
    devAdTitleRewarded: 'Ödüllü Reklam (Test)',
    devAdTitleFullscreen: 'Tam Ekran Reklam (Test)',
    devAdDescRewarded: 'Ödül için reklam simülasyonu...',
    devAdDescFullscreen: 'Reklam molası simülasyonu...',
    adOffBadge: 'AD OFF',
    shopBtnLabel: 'Mağaza',
    dailyBtnLabel: 'Günlük Ödül',
    shopTitle: 'Mağaza',
    yanCurrency: 'Votes',
    shopOwned: 'Alındı',
    shopAdOffDone: 'AD OFF ✓',
    shopNoAdsTitle: 'Reklamları Kaldır',
    shopNoAdsDesc: 'Tam ekran reklamları kalıcı olarak kapatır',
    shopAllThemesTitle: 'Tüm Temaları Aç',
    shopAllThemesDesc: 'Tüm tahta temalarını anında açar',
    shopBoostersTitle: 'Güçlendirici Paketi',
    shopBoostersDesc: '+5 Bomba 💣, +5 Yıldırım ⚡ ve +5 Değiştir 🔄',
    shopPurchaseSuccess: 'Satın alma etkinleştirildi!',
    devIapTag: 'DEV VK PAY MOCK',
    devIapTitle: 'Test Satın Alma',
    devIapDesc: 'Test amaçlı Votes uygulama içi satın almayı onayla.',
    devIapBuy: 'Satın Al (Test)',
    devIapCancel: 'İptal',
    dailyTitle: 'Günlük Ödül',
    dailySub: 'Büyüyen bonuslar için her gün geri gel!',
    dailyDayPrefix: 'Gün',
    dailyClaimBtn: 'Al',
    dailyClaimX2Btn: '×2 Al',
    dailyClaimedToday: 'Bugün alındı! Yarın tekrar gel.',
    dailyCloseBtn: 'Harika!',
    dailyScoreLabel: 'Skor',
    dailyMegaLabel: 'Mega!',
    onboardingTip: 'Bloğu tahtaya sürükle!'
  }
};

let currentLang = 'ru';

export function detectLanguage(sdkLang) {
  const raw = (sdkLang || navigator.language || 'ru').toLowerCase().slice(0, 2);
  if (raw === 'tr') return 'tr';
  if (raw === 'ru' || raw === 'be' || raw === 'kk' || raw === 'uk') return 'ru';
  return 'en';
}

export function getLang() {
  return currentLang;
}

export function setLang(lang) {
  currentLang = LANGUAGES.includes(lang) ? lang : 'en';
  document.documentElement.lang = currentLang;
  document.title = t('title');
  return currentLang;
}

export function cycleLang() {
  const idx = LANGUAGES.indexOf(currentLang);
  const next = LANGUAGES[(idx + 1) % LANGUAGES.length];
  return setLang(next);
}

export function t(key) {
  const pack = DICT[currentLang] || DICT.en;
  return pack[key] ?? DICT.en[key] ?? key;
}

export function getThemeName(themeId) {
  const pack = DICT[currentLang] || DICT.en;
  return pack.themeNames?.[themeId] || DICT.en.themeNames?.[themeId] || themeId;
}

export function applyTranslations(root = document) {
  root.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (key) {
      el.textContent = t(key);
    }
  });
}
