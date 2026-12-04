const SUPPORTED = ['ru', 'en', 'tr'];

const DICT = {
  ru: {
    gameTitle: 'Неон Бабл Шутер',
    level: 'Уровень',
    score: 'Счёт',
    shots: 'Выстрелы',
    dailyLabel: 'ДЕНЬ',
    dailyChallengeBtn: 'Вызов дня',
    swapBtn: 'Смена',
    boosterFireball: 'Огонь',
    boosterRainbow: 'Радуга',
    boosterLaser: 'Лазер',
    onboardingHint: 'Прицелься и отпусти · Тап по пушке или Пробел — смена',
    levelWinTitle: 'Уровень пройден!',
    levelWinSub: 'Счёт: {score} · Бонус за шары: +{bonus}',
    dailyWinTitle: 'Вызов дня пройден!',
    dailyWinSub: 'Счёт: {score} · Награда: +1 🔥 и +1 🌈!',
    winBonusBtn: '+1 Бустер и далее',
    nextLevelBtn: 'Следующий уровень',
    backToLevelsBtn: 'К уровням',
    gameOverShotsTitle: 'Шары закончились!',
    gameOverDangerTitle: 'Линия опасности!',
    gameOverSub: 'Счёт уровня: {score} · Осталось шаров: {left}',
    reviveBtn: '+10 шаров и очистка 2 рядов',
    restartBtn: 'Начать заново',
    themesTitle: 'Темы',
    themeActive: 'Выбрана',
    themeOwned: 'Открыта',
    themeUnlockAd: 'Открыть',
    themeMilestone: 'Ур. {lv}',
    vipThemesCta: 'Все темы + 6 бустеров',
    theme_cyber: 'Кибер Неон',
    theme_ocean: 'Глубокий Океан',
    theme_sunset: 'Ретро Закат',
    theme_galaxy: 'Неон Галактика',
    dailyRewardTitle: 'Ежедневная награда',
    dailyRewardSub: 'Заходите каждый день за бустерами!',
    dayLabel: 'День {d}',
    claimBtn: 'Забрать',
    claimX2Btn: 'Забрать ×2',
    rewardFireShort: '+{n} 🔥 Огонь',
    rewardRainbowShort: '+{n} 🌈 Радуга',
    rewardLaserShort: '+{n} ⚡ Лазер',
    shopTitle: 'Магазин',
    sku_no_ads_title: 'Без рекламы',
    sku_no_ads_desc: 'Отключает межстраничную рекламу навсегда',
    sku_boosters_pack_title: 'Набор бустеров (+15)',
    sku_boosters_pack_desc: '+5 Огненных, +5 Радужных и +5 Лазерных шаров',
    sku_all_themes_title: 'Все темы + 6 бустеров',
    sku_all_themes_desc: 'Все 4 неоновые темы сразу + по 2 бустера каждого вида',
    buyBtn: 'Купить',
    ownedBtn: 'Куплено ✓',
    yanUnit: 'гол.',
    noAdsBadge: 'БЕЗ РЕКЛАМЫ',
    toastDailyComplete: 'Вызов дня пройден! +1 🔥 и +1 🌈!',
    toastDailyReplay: 'Вызов дня снова пройден!',
    toastDailyReward: 'Получена награда Дня {d}!',
    toastThemeUnlocked: 'Открыта тема: {name}!',
    toastPurchaseOk: 'Покупка завершена!',
    toastPurchaseCancel: 'Покупка отменена',
    toastRevived: '+10 шаров и нижние 2 ряда очищены!',
    toastBoosterArmed: 'Активирован бустер: {name}!',
    toastBoosterGranted: 'Получен бустер: {name}!',
    toastWinBonus: '+1 Огненный шар добавлен!',
    toastCombo: 'Комбо ×{n}!',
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
    gameTitle: 'Neon Bubble Shooter',
    level: 'Level',
    score: 'Score',
    shots: 'Shots',
    dailyLabel: 'DAILY',
    dailyChallengeBtn: 'Daily Challenge',
    swapBtn: 'Swap',
    boosterFireball: 'Fireball',
    boosterRainbow: 'Rainbow',
    boosterLaser: 'Laser',
    onboardingHint: 'Aim & release to shoot · Tap cannon or Space to swap',
    levelWinTitle: 'Level Complete!',
    levelWinSub: 'Score: {score} · Shots bonus: +{bonus}',
    dailyWinTitle: 'Daily Challenge Complete!',
    dailyWinSub: 'Score: {score} · Reward: +1 🔥 & +1 🌈!',
    winBonusBtn: '+1 Booster & Next',
    nextLevelBtn: 'Next Level',
    backToLevelsBtn: 'Back to Levels',
    gameOverShotsTitle: 'Out of Shots!',
    gameOverDangerTitle: 'Danger Line Crossed!',
    gameOverSub: 'Level score: {score} · Bubbles left: {left}',
    reviveBtn: '+10 Shots & Clear 2 Rows',
    restartBtn: 'Restart Level',
    themesTitle: 'Themes',
    themeActive: 'Active',
    themeOwned: 'Unlocked',
    themeUnlockAd: 'Unlock',
    themeMilestone: 'Lv. {lv}',
    vipThemesCta: 'All Themes + 6 Boosters',
    theme_cyber: 'Cyber Neon',
    theme_ocean: 'Deep Ocean',
    theme_sunset: 'Retro Sunset',
    theme_galaxy: 'Neon Galaxy',
    dailyRewardTitle: 'Daily Rewards',
    dailyRewardSub: 'Come back daily for free boosters!',
    dayLabel: 'Day {d}',
    claimBtn: 'Claim',
    claimX2Btn: 'Claim ×2',
    rewardFireShort: '+{n} 🔥 Fire',
    rewardRainbowShort: '+{n} 🌈 Rainbow',
    rewardLaserShort: '+{n} ⚡ Laser',
    shopTitle: 'Shop',
    sku_no_ads_title: 'No Ads',
    sku_no_ads_desc: 'Disables all interstitial ads forever',
    sku_boosters_pack_title: 'Boosters Pack (+15)',
    sku_boosters_pack_desc: '+5 Fireball, +5 Rainbow, and +5 Laser boosters',
    sku_all_themes_title: 'All Themes + 6 Boosters',
    sku_all_themes_desc: 'Unlock all 4 neon themes + 2 of each booster',
    buyBtn: 'Buy',
    ownedBtn: 'Owned ✓',
    yanUnit: 'Votes',
    noAdsBadge: 'NO ADS',
    toastDailyComplete: 'Daily Challenge cleared! +1 🔥 & +1 🌈!',
    toastDailyReplay: 'Daily Challenge cleared again!',
    toastDailyReward: 'Day {d} reward claimed!',
    toastThemeUnlocked: 'Theme unlocked: {name}!',
    toastPurchaseOk: 'Purchase complete!',
    toastPurchaseCancel: 'Purchase cancelled',
    toastRevived: '+10 shots & lowest 2 rows cleared!',
    toastBoosterArmed: 'Booster armed: {name}!',
    toastBoosterGranted: 'Booster granted: {name}!',
    toastWinBonus: '+1 Fireball added!',
    toastCombo: 'Combo ×{n}!',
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
    gameTitle: 'Neon Balon Patlatma',
    level: 'Seviye',
    score: 'Puan',
    shots: 'Atış',
    dailyLabel: 'GÜNLÜK',
    dailyChallengeBtn: 'Günlük Görev',
    swapBtn: 'Değiş',
    boosterFireball: 'Ateş',
    boosterRainbow: 'Gökkuşağı',
    boosterLaser: 'Lazer',
    onboardingHint: 'Nişan al ve bırak · Topa dokun veya Boşluk ile değiştir',
    levelWinTitle: 'Seviye Tamamlandı!',
    levelWinSub: 'Puan: {score} · Atış bonusu: +{bonus}',
    dailyWinTitle: 'Günlük Görev Tamamlandı!',
    dailyWinSub: 'Puan: {score} · Ödül: +1 🔥 ve +1 🌈!',
    winBonusBtn: '+1 Güçlendirici ve Devam',
    nextLevelBtn: 'Sonraki Seviye',
    backToLevelsBtn: 'Seviyelere Dön',
    gameOverShotsTitle: 'Atış Bitti!',
    gameOverDangerTitle: 'Tehlike Çizgisi Geçildi!',
    gameOverSub: 'Seviye puanı: {score} · Kalan balon: {left}',
    reviveBtn: '+10 Atış ve 2 Sıra Temizle',
    restartBtn: 'Yeniden Başla',
    themesTitle: 'Temalar',
    themeActive: 'Aktif',
    themeOwned: 'Açık',
    themeUnlockAd: 'Aç',
    themeMilestone: 'Sev. {lv}',
    vipThemesCta: 'Tüm Temalar + 6 Güçlendirici',
    theme_cyber: 'Siber Neon',
    theme_ocean: 'Derin Okyanus',
    theme_sunset: 'Retro Gün Batımı',
    theme_galaxy: 'Neon Galaksi',
    dailyRewardTitle: 'Günlük Ödüller',
    dailyRewardSub: 'Ücretsiz güçlendiriciler için her gün gel!',
    dayLabel: 'Gün {d}',
    claimBtn: 'Al',
    claimX2Btn: '×2 Al',
    rewardFireShort: '+{n} 🔥 Ateş',
    rewardRainbowShort: '+{n} 🌈 Gökkuşağı',
    rewardLaserShort: '+{n} ⚡ Lazer',
    shopTitle: 'Mağaza',
    sku_no_ads_title: 'Reklamsız',
    sku_no_ads_desc: 'Tam ekran reklamları kalıcı olarak kapatır',
    sku_boosters_pack_title: 'Güçlendirici Paketi (+15)',
    sku_boosters_pack_desc: '+5 Ateş Topu, +5 Gökkuşağı ve +5 Lazer güçlendirici',
    sku_all_themes_title: 'Tüm Temalar + 6 Güçlendirici',
    sku_all_themes_desc: 'Tüm 4 neon temayı anında açar + her birinden 2 güçlendirici',
    buyBtn: 'Satın Al',
    ownedBtn: 'Alındı ✓',
    yanUnit: 'Votes',
    noAdsBadge: 'REKLAMSIZ',
    toastDailyComplete: 'Günlük görev bitti! +1 🔥 ve +1 🌈!',
    toastDailyReplay: 'Günlük görev tekrar tamamlandı!',
    toastDailyReward: 'Gün {d} ödülü alındı!',
    toastThemeUnlocked: 'Tema açıldı: {name}!',
    toastPurchaseOk: 'Satın alma başarılı!',
    toastPurchaseCancel: 'Satın alma iptal edildi',
    toastRevived: '+10 atış ve alttaki 2 sıra temizlendi!',
    toastBoosterArmed: 'Güçlendirici hazır: {name}!',
    toastBoosterGranted: 'Güçlendirici kazanıldı: {name}!',
    toastWinBonus: '+1 Ateş Topu eklendi!',
    toastCombo: 'Kombo ×{n}!',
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
  const navLang = typeof navigator !== 'undefined' ? navigator.language : '';
  const raw = String(platformLang || navLang || 'ru').toLowerCase();
  const base = raw.split('-')[0];
  return SUPPORTED.includes(base) ? base : 'ru';
}

export function setLanguage(lang) {
  currentLang = SUPPORTED.includes(lang) ? lang : 'ru';
  if (typeof document !== 'undefined') {
    document.documentElement.lang = currentLang;
  }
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
  const table = DICT[currentLang] || DICT.ru;
  let str = table[key] ?? DICT.ru[key] ?? DICT.en[key] ?? key;
  if (vars && typeof vars === 'object') {
    for (const [k, v] of Object.entries(vars)) {
      str = str.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
    }
  }
  return str;
}

export function applyTranslations() {
  if (typeof document === 'undefined') return;
  document.title = t('gameTitle');
  const nodes = document.querySelectorAll('[data-i18n]');
  for (const el of nodes) {
    const key = el.getAttribute('data-i18n');
    if (key) el.textContent = t(key);
  }
  const langLabel = document.getElementById('lang-label');
  if (langLabel) langLabel.textContent = currentLang.toUpperCase();
}
