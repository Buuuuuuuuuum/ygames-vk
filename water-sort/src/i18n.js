const SUPPORTED = ['ru', 'en', 'tr'];

const DICT = {
  ru: {
    gameTitle: 'Сортировка Воды: Коллекция',
    level: 'Уровень',
    score: 'Счёт',
    moves: 'Ходы',
    tubes: 'Колбы',
    dailyLabel: 'ДЕНЬ',
    dailyChallengeBtn: 'Вызов дня',
    dailyWinTitle: 'Вызов дня пройден!',
    dailyWinSub: 'Ходов: {moves} · Награда: +1 колба!',
    backToLevelsBtn: 'К уровням',
    toastDailyComplete: 'Вызов дня пройден! +1 доп. колба!',
    toastDailyReplay: 'Вызов дня снова пройден!',
    boosterUndo: 'Отмена',
    boosterFlask: '+1 Колба',
    boosterShuffle: 'Микс',
    levelWinTitle: 'Уровень пройден!',
    levelWinSub: 'Ходов: {moves} · Бонус: +{bonus}',
    winBonusBtn: '+1 Колба и далее',
    nextLevelBtn: 'Следующий уровень',
    themesTitle: 'Коллекция',
    tabThemes: '🎨 Темы',
    tabShapes: '🧪 Колбы',
    themeActive: 'Выбрана',
    themeOwned: 'Открыта',
    themeUnlockAd: 'Открыть',
    themeMilestone: 'Ур. {lv}',
    vipThemesCta: 'Все темы и колбы + 5 бустеров',
    theme_zen: 'Дзен Бамбук',
    theme_ocean: 'Глубокий Океан',
    theme_sunset: 'Тёплый Закат',
    theme_crystal: 'Хрустальная Ночь',
    shape_classic: 'Классика',
    shape_potion: 'Эликсир',
    shape_crystal: 'Кристалл',
    shape_amphora: 'Амфора',
    toastShapeUnlocked: 'Открыта форма: {name}!',
    dailyRewardTitle: 'Ежедневная награда',
    dailyRewardSub: 'Заходите каждый день за новыми колбами и миксами',
    dayLabel: 'День {d}',
    rewardClaimed: 'Получено ✓',
    claimBtn: 'Забрать',
    claimX2Btn: 'Забрать ×2',
    rewardFlaskShort: '+{n} Колба',
    rewardShuffleShort: '+{n} Микс',
    toastDailyReward: 'Получена награда Дня {d}!',
    onboardingHint: 'Нажми на колбу, затем на пустую или того же цвета',
    shopTitle: 'Магазин',
    sku_no_ads_title: 'Без рекламы',
    sku_no_ads_desc: 'Отключает межстраничную рекламу навсегда',
    sku_flasks_pack_title: 'Набор колб (+10)',
    sku_flasks_pack_desc: 'Добавляет +10 зарядов дополнительной пустой колбы',
    sku_vip_themes_title: 'VIP Коллекция тем и колб',
    sku_vip_themes_desc: 'Все темы и формы колб сразу + 5 доп. колб в подарок',
    buyBtn: 'Купить',
    ownedBtn: 'Куплено ✓',
    yanUnit: 'гол.',
    noAdsBadge: 'БЕЗ РЕКЛАМЫ',
    toastUndoEmpty: 'Нет ходов для отмены',
    toastMaxFlasks: 'Максимум доп. колб на уровне',
    toastFlaskAdded: 'Добавлена пустая колба!',
    toastShuffled: 'Колбы безопасно перемешаны!',
    toastNothingToShuffle: 'Нечего перемешивать',
    toastThemeUnlocked: 'Открыта тема: {name}!',
    toastPurchaseOk: 'Покупка завершена!',
    toastPurchaseCancel: 'Покупка отменена',
    devAdTitleFullscreen: 'Межстраничная реклама',
    devAdDescFullscreen: 'Симуляция полноэкранной рекламы для локального теста',
    devAdTitleRewarded: 'Реклама за награду',
    devAdDescRewarded: 'Просмотр тестового ролика для получения бонуса',
    devIapTitle: 'Тестовая покупка за голоса',
    devIapDesc: 'Локальная симуляция оплаты VK Игр',
    devIapConfirm: 'Купить (Тест)',
    devIapCancel: 'Отмена'
  },
  en: {
    gameTitle: 'Water Sort: Zen Collection',
    level: 'Level',
    score: 'Score',
    moves: 'Moves',
    tubes: 'Tubes',
    dailyLabel: 'DAILY',
    dailyChallengeBtn: 'Daily Challenge',
    dailyWinTitle: 'Daily Challenge Complete!',
    dailyWinSub: 'Moves: {moves} · Reward: +1 Flask!',
    backToLevelsBtn: 'Back to Levels',
    toastDailyComplete: 'Daily Challenge cleared! +1 Extra Flask!',
    toastDailyReplay: 'Daily Challenge cleared again!',
    boosterUndo: 'Undo',
    boosterFlask: '+1 Flask',
    boosterShuffle: 'Shuffle',
    levelWinTitle: 'Level Complete!',
    levelWinSub: 'Moves: {moves} · Bonus: +{bonus}',
    winBonusBtn: '+1 Flask & Next',
    nextLevelBtn: 'Next Level',
    themesTitle: 'Collection',
    tabThemes: '🎨 Themes',
    tabShapes: '🧪 Flasks',
    themeActive: 'Active',
    themeOwned: 'Unlocked',
    themeUnlockAd: 'Unlock',
    themeMilestone: 'Lv. {lv}',
    vipThemesCta: 'All Themes & Flasks + 5 Boosters',
    theme_zen: 'Zen Bamboo',
    theme_ocean: 'Deep Ocean',
    theme_sunset: 'Warm Sunset',
    theme_crystal: 'Crystal Night',
    shape_classic: 'Classic Tube',
    shape_potion: 'Alchemy Potion',
    shape_crystal: 'Crystal Vial',
    shape_amphora: 'Zen Amphora',
    toastShapeUnlocked: 'Flask unlocked: {name}!',
    dailyRewardTitle: 'Daily Rewards',
    dailyRewardSub: 'Come back daily for extra flasks and shuffles',
    dayLabel: 'Day {d}',
    rewardClaimed: 'Claimed ✓',
    claimBtn: 'Claim',
    claimX2Btn: 'Claim ×2',
    rewardFlaskShort: '+{n} Flask',
    rewardShuffleShort: '+{n} Shuffle',
    toastDailyReward: 'Day {d} reward claimed!',
    onboardingHint: 'Tap a flask, then tap an empty or matching one',
    shopTitle: 'Shop',
    sku_no_ads_title: 'No Ads',
    sku_no_ads_desc: 'Disables all interstitial ads forever',
    sku_flasks_pack_title: 'Flasks Pack (+10)',
    sku_flasks_pack_desc: 'Adds +10 Extra Empty Flask booster charges',
    sku_vip_themes_title: 'VIP Collection Bundle',
    sku_vip_themes_desc: 'Unlock all themes & flask shapes + 5 Extra Flasks',
    buyBtn: 'Buy',
    ownedBtn: 'Owned ✓',
    yanUnit: 'Votes',
    noAdsBadge: 'NO ADS',
    toastUndoEmpty: 'No moves to undo',
    toastMaxFlasks: 'Max extra flasks reached',
    toastFlaskAdded: 'Extra empty flask added!',
    toastShuffled: 'Tubes safely shuffled!',
    toastNothingToShuffle: 'Nothing left to shuffle',
    toastThemeUnlocked: 'Theme unlocked: {name}!',
    toastPurchaseOk: 'Purchase complete!',
    toastPurchaseCancel: 'Purchase cancelled',
    devAdTitleFullscreen: 'Interstitial Ad',
    devAdDescFullscreen: 'Local fullscreen ad simulation',
    devAdTitleRewarded: 'Rewarded Video',
    devAdDescRewarded: 'Local rewarded video simulation for bonus',
    devIapTitle: 'Test VK Purchase',
    devIapDesc: 'Local VK Games In-App Purchase simulation',
    devIapConfirm: 'Buy (Test)',
    devIapCancel: 'Cancel'
  },
  tr: {
    gameTitle: 'Su Sıralama: Zen Koleksiyonu',
    level: 'Seviye',
    score: 'Puan',
    moves: 'Hamle',
    tubes: 'Tüp',
    dailyLabel: 'GÜNLÜK',
    dailyChallengeBtn: 'Günlük Görev',
    dailyWinTitle: 'Günlük Görev Tamamlandı!',
    dailyWinSub: 'Hamle: {moves} · Ödül: +1 Tüp!',
    backToLevelsBtn: 'Seviyelere Dön',
    toastDailyComplete: 'Günlük görev bitti! +1 Ekstra Tüp!',
    toastDailyReplay: 'Günlük görev tekrar tamamlandı!',
    boosterUndo: 'Geri Al',
    boosterFlask: '+1 Tüp',
    boosterShuffle: 'Karıştır',
    levelWinTitle: 'Seviye Tamamlandı!',
    levelWinSub: 'Hamle: {moves} · Bonus: +{bonus}',
    winBonusBtn: '+1 Tüp ve Devam',
    nextLevelBtn: 'Sonraki Seviye',
    themesTitle: 'Koleksiyon',
    tabThemes: '🎨 Temalar',
    tabShapes: '🧪 Tüpler',
    themeActive: 'Aktif',
    themeOwned: 'Açık',
    themeUnlockAd: 'Aç',
    themeMilestone: 'Sev. {lv}',
    vipThemesCta: 'Tüm Temalar & Tüpler + 5 Güçlendirme',
    theme_zen: 'Zen Bambu',
    theme_ocean: 'Derin Okyanus',
    theme_sunset: 'Sıcak Gün Batımı',
    theme_crystal: 'Kristal Gece',
    shape_classic: 'Klasik Tüp',
    shape_potion: 'Simya Şişesi',
    shape_crystal: 'Kristal Şişe',
    shape_amphora: 'Zen Amfora',
    toastShapeUnlocked: 'Tüp şekli açıldı: {name}!',
    dailyRewardTitle: 'Günlük Ödüller',
    dailyRewardSub: 'Ekstra tüp ve karıştırma için her gün gel',
    dayLabel: 'Gün {d}',
    rewardClaimed: 'Alındı ✓',
    claimBtn: 'Al',
    claimX2Btn: '×2 Al',
    rewardFlaskShort: '+{n} Tüp',
    rewardShuffleShort: '+{n} Karıştır',
    toastDailyReward: 'Gün {d} ödülü alındı!',
    onboardingHint: 'Bir tüpe dokun, ardından boş veya aynı renge dokun',
    shopTitle: 'Mağaza',
    sku_no_ads_title: 'Reklamsız',
    sku_no_ads_desc: 'Tam ekran reklamları kalıcı olarak kapatır',
    sku_flasks_pack_title: 'Tüp Paketi (+10)',
    sku_flasks_pack_desc: '+10 adet Ekstra Boş Tüp güçlendirmesi ekler',
    sku_vip_themes_title: 'VIP Koleksiyon Paketi',
    sku_vip_themes_desc: 'Tüm temalar ve tüp şekilleri açık + 5 Ekstra Tüp',
    buyBtn: 'Satın Al',
    ownedBtn: 'Alındı ✓',
    yanUnit: 'Votes',
    noAdsBadge: 'REKLAMSIZ',
    toastUndoEmpty: 'Geri alınacak hamle yok',
    toastMaxFlasks: 'Maksimum ekstra tüpe ulaşıldı',
    toastFlaskAdded: 'Boş tüp eklendi!',
    toastShuffled: 'Tüpler güvenle karıştırıldı!',
    toastNothingToShuffle: 'Karıştırılacak tüp yok',
    toastThemeUnlocked: 'Tema açıldı: {name}!',
    toastPurchaseOk: 'Satın alma başarılı!',
    toastPurchaseCancel: 'Satın alma iptal edildi',
    devAdTitleFullscreen: 'Tam Ekran Reklam',
    devAdDescFullscreen: 'Yerel test için tam ekran reklam simülasyonu',
    devAdTitleRewarded: 'Ödüllü Video',
    devAdDescRewarded: 'Ödül kazanmak için test videosu simülasyonu',
    devIapTitle: 'Test VK Satın Alma',
    devIapDesc: 'Yerel VK Oyunlar uygulama içi satın alma simülasyonu',
    devIapConfirm: 'Satın Al (Test)',
    devIapCancel: 'İptal'
  }
};

let currentLang = 'ru';

export function detectLanguage(platformLang) {
  const raw = String(platformLang || navigator.language || 'ru').toLowerCase();
  const base = raw.split('-')[0];
  return SUPPORTED.includes(base) ? base : 'en';
}

export function setLanguage(lang) {
  currentLang = SUPPORTED.includes(lang) ? lang : 'en';
  document.documentElement.lang = currentLang;
  return currentLang;
}

export function getLanguage() {
  return currentLang;
}

export function cycleLanguage() {
  const idx = SUPPORTED.indexOf(currentLang);
  const next = SUPPORTED[(idx + 1) % SUPPORTED.length];
  return setLanguage(next);
}

export function t(key, vars) {
  const table = DICT[currentLang] || DICT.en;
  let str = table[key] ?? DICT.en[key] ?? key;
  if (vars && typeof vars === 'object') {
    for (const [k, v] of Object.entries(vars)) {
      str = str.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
    }
  }
  return str;
}

export function applyTranslations() {
  document.title = t('gameTitle');
  const nodes = document.querySelectorAll('[data-i18n]');
  for (const el of nodes) {
    const key = el.getAttribute('data-i18n');
    if (key) el.textContent = t(key);
  }
  const langLabel = document.getElementById('lang-label');
  if (langLabel) langLabel.textContent = currentLang.toUpperCase();
}
