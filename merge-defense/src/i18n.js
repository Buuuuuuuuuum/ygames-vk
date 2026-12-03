const LANG_ORDER = ['ru', 'en', 'tr'];

const DICT = {
  ru: {
    pageTitle: 'Бастион Героев: Слияние',
    gold: 'Золото',
    gems: 'Кристаллы',
    wave: 'Волна',
    best: 'Рекорд',
    buyTower: 'Башня T1',
    upgradesBtn: 'Улучшения',
    adCrate: 'Снабжение',
    adSpeed: 'x2 (3м)',
    adSpeedForeverOn: 'x2 ВКЛ',
    adSpeedForeverOff: 'x2 ВЫКЛ',
    adStrike: 'Орбит. удар',
    adBadge: 'AD',
    shopTitle: 'Магазин',
    upgradesTitle: 'Улучшения Бастиона',
    upgradesSub: 'Сохраняются навсегда между забегами',
    close: 'Закрыть',
    buyBtn: 'Купить',
    owned: 'Куплено',
    maxed: 'МАКС',
    lvlShort: 'Ур.',
    upgDamageName: 'Базовый урон',
    upgDamageDesc: '+10% урона всем башням',
    upgCritName: 'Шанс крита',
    upgCritDesc: '+3% к шансу двойного урона',
    upgWallHpName: 'Прочность стены',
    upgWallHpDesc: '+50 макс. HP Бастиона',
    upgGoldName: 'Бонус золота',
    upgGoldDesc: '+10% золота за убийства',
    shopNoAdsName: 'Без рекламы',
    shopNoAdsDesc: 'Отключает всю межстраничную рекламу навсегда',
    shopX2Name: 'Вечный x2 Ускоритель',
    shopX2Desc: 'Постоянный переключатель скорости x2 и +50% золота',
    shopGemsName: 'Сундук ресурсов',
    shopGemsDesc: '+500 Кристаллов навсегда и +2000 Золота',
    defaultPriceNoAds: '14 гол.',
    defaultPriceX2: '21 гол.',
    defaultPriceGems: '7 гол.',
    gameOverTitle: 'Бастион пал!',
    newRecord: 'Новый рекорд!',
    scoreLabel: 'Счёт',
    waveReached: 'Волна',
    killsLabel: 'Повержено',
    reviveBtn: 'Возродить Бастион (100% HP)',
    playAgain: 'Играть снова',
    toastNotEnoughGold: 'Недостаточно золота!',
    toastGridFull: 'Сетка заполнена! Объединяйте башни',
    toastNotEnoughGems: 'Недостаточно кристаллов!',
    toastPurchaseSuccess: 'Покупка успешно применена!',
    toastPurchaseCancel: 'Покупка отменена',
    toastCrateDrop: 'Груз доставлен: Башня T{tier}!',
    toastX2Active: 'Ускорение x2 и x2 золото на 3 мин!',
    toastOrbitalStrike: 'Орбитальный удар нанесён!',
    toastRevived: 'Бастион возрождён!',
    toastDailyClaimed: 'Награда получена: +{gold} 🪙 +{gems} 💎!',
    onboardingHint: 'Перетащи одну на другую!',
    dailyTitle: 'Ежедневная награда',
    dailySub: 'Заходите каждый день за бонусами',
    dailyDay: 'День {n}',
    dailyClaim: 'Забрать',
    dailyClaimX2: 'Забрать ×2',
    dailyClaimedBadge: 'Получено',
    dailyComeTomorrow: 'Награда на сегодня получена. Возвращайтесь завтра!',
    canvasWave: 'ВОЛНА {n}',
    canvasBossWave: 'БОСС ВОЛНА {n}!',
    canvasWaveClear: 'ВОЛНА ПРОЙДЕНА!',
    canvasTierUp: 'УР. {tier}!',
    canvasCrit: 'КРИТ!',
    canvasBastion: 'БАСТИОН',
    canvasMergeHint: 'Перетаскивайте одинаковые башни',
    canvasBossTag: 'БОСС',
    canvasGridLabel: 'Слияние 5×4',
    canvasDpsLabel: 'УВС',
    tierNames: [
      'Стрелок',
      'Арбалетчик',
      'Плазма-турель',
      'Аркан-призма',
      'Осадная мортира',
      'Рельсотрон',
      'Солнечный обелиск',
      'Хроно-титан',
      'Валькирия Новы',
      'Дракон Бездны',
      'Архонт Эгиды',
      'Омега Ядро'
    ],
    devAdTag: 'ТЕСТ РЕКЛАМЫ (DEV)',
    devAdTitleFullscreen: 'Межстраничная реклама',
    devAdDescFullscreen: 'Симуляция полноэкранной рекламы VK Игр...',
    devAdTitleRewarded: 'Видео за награду',
    devAdDescRewarded: 'Симуляция рекламы с вознаграждением...',
    devIapTag: 'ТЕСТ ОПЛАТЫ VK (DEV)',
    devIapTitle: 'Подтверждение покупки',
    devIapConfirm: 'Купить (Тест)',
    devIapCancel: 'Отмена'
  },
  en: {
    pageTitle: 'Merge Defense: Hero Bastion',
    gold: 'Gold',
    gems: 'Gems',
    wave: 'Wave',
    best: 'Best',
    buyTower: 'Tower T1',
    upgradesBtn: 'Upgrades',
    adCrate: 'Supply Crate',
    adSpeed: 'x2 (3m)',
    adSpeedForeverOn: 'x2 ON',
    adSpeedForeverOff: 'x2 OFF',
    adStrike: 'Orbital Strike',
    adBadge: 'AD',
    shopTitle: 'Shop',
    upgradesTitle: 'Bastion Upgrades',
    upgradesSub: 'Saved permanently across all runs',
    close: 'Close',
    buyBtn: 'Buy',
    owned: 'Owned',
    maxed: 'MAX',
    lvlShort: 'Lv.',
    upgDamageName: 'Base Damage',
    upgDamageDesc: '+10% damage for all towers',
    upgCritName: 'Crit Chance',
    upgCritDesc: '+3% chance for 2x crit hit',
    upgWallHpName: 'Wall Max HP',
    upgWallHpDesc: '+50 max Bastion HP',
    upgGoldName: 'Gold Bonus',
    upgGoldDesc: '+10% gold from enemy kills',
    shopNoAdsName: 'Remove Ads',
    shopNoAdsDesc: 'Permanently disables all interstitial ads',
    shopX2Name: 'Eternal x2 Speed',
    shopX2Desc: 'Permanent 2x battle speed toggle & +50% gold',
    shopGemsName: 'Resource Chest',
    shopGemsDesc: '+500 Gems forever & +2000 Gold',
    defaultPriceNoAds: '14 Votes',
    defaultPriceX2: '21 Votes',
    defaultPriceGems: '7 Votes',
    gameOverTitle: 'Bastion Fallen!',
    newRecord: 'New Record!',
    scoreLabel: 'Score',
    waveReached: 'Wave',
    killsLabel: 'Kills',
    reviveBtn: 'Revive Bastion (100% HP)',
    playAgain: 'Play Again',
    toastNotEnoughGold: 'Not enough gold!',
    toastGridFull: 'Grid is full! Merge towers first',
    toastNotEnoughGems: 'Not enough gems!',
    toastPurchaseSuccess: 'Purchase activated!',
    toastPurchaseCancel: 'Purchase cancelled',
    toastCrateDrop: 'Supply Crate: Tier {tier} Tower!',
    toastX2Active: 'x2 Speed & Gold active for 3 min!',
    toastOrbitalStrike: 'Orbital Strike unleashed!',
    toastRevived: 'Bastion revived!',
    toastDailyClaimed: 'Daily reward: +{gold} 🪙 +{gems} 💎!',
    onboardingHint: 'Drag one onto another!',
    dailyTitle: 'Daily Rewards',
    dailySub: 'Come back every day for bigger bonuses',
    dailyDay: 'Day {n}',
    dailyClaim: 'Claim',
    dailyClaimX2: 'Claim ×2',
    dailyClaimedBadge: 'Claimed',
    dailyComeTomorrow: 'Today’s reward claimed. Come back tomorrow!',
    canvasWave: 'WAVE {n}',
    canvasBossWave: 'BOSS WAVE {n}!',
    canvasWaveClear: 'WAVE CLEARED!',
    canvasTierUp: 'TIER {tier}!',
    canvasCrit: 'CRIT!',
    canvasBastion: 'BASTION',
    canvasMergeHint: 'Drag identical towers to merge',
    canvasBossTag: 'BOSS',
    canvasGridLabel: 'Merge Grid 5×4',
    canvasDpsLabel: 'DPS',
    tierNames: [
      'Archer',
      'Crossbowman',
      'Plasma Turret',
      'Arcane Prism',
      'Siege Mortar',
      'Railgun Sentinel',
      'Solar Obelisk',
      'Chrono Titan',
      'Nova Valkyrie',
      'Void Dragon',
      'Aegis Archon',
      'Omega Core'
    ],
    devAdTag: 'DEV AD SIMULATOR',
    devAdTitleFullscreen: 'Interstitial Ad',
    devAdDescFullscreen: 'Simulating VK Games fullscreen ad...',
    devAdTitleRewarded: 'Rewarded Video',
    devAdDescRewarded: 'Simulating rewarded video ad...',
    devIapTag: 'DEV VK PAY MOCK',
    devIapTitle: 'Confirm Purchase',
    devIapConfirm: 'Buy (Test)',
    devIapCancel: 'Cancel'
  },
  tr: {
    pageTitle: 'Kahraman Burcu: Birleştirme Savunması',
    gold: 'Altın',
    gems: 'Elmas',
    wave: 'Dalga',
    best: 'Rekor',
    buyTower: 'Kule T1',
    upgradesBtn: 'Yükseltme',
    adCrate: 'İkmal Sandığı',
    adSpeed: 'x2 (3dk)',
    adSpeedForeverOn: 'x2 AÇIK',
    adSpeedForeverOff: 'x2 KAPALI',
    adStrike: 'Yörünge Vuruşu',
    adBadge: 'AD',
    shopTitle: 'Mağaza',
    upgradesTitle: 'Burç Yükseltmeleri',
    upgradesSub: 'Oyunlar arasında kalıcı olarak kaydedilir',
    close: 'Kapat',
    buyBtn: 'Satın Al',
    owned: 'Alındı',
    maxed: 'MAKS',
    lvlShort: 'Sv.',
    upgDamageName: 'Temel Hasar',
    upgDamageDesc: 'Tüm kulelere +%10 hasar',
    upgCritName: 'Kritik Şans',
    upgCritDesc: '2x kritik vuruş şansı +%3',
    upgWallHpName: 'Sur Canı',
    upgWallHpDesc: '+50 maks. Burç canı',
    upgGoldName: 'Altın Bonusu',
    upgGoldDesc: 'Düşmanlardan +%10 altın',
    shopNoAdsName: 'Reklamsız',
    shopNoAdsDesc: 'Tüm geçiş reklamlarını kalıcı olarak kapatır',
    shopX2Name: 'Sonsuz x2 Hız',
    shopX2Desc: 'Kalıcı 2x savaş hızı ve +%50 altın bonusu',
    shopGemsName: 'Kaynak Sandığı',
    shopGemsDesc: 'Kalıcı +500 Elmas ve +2000 Altın',
    defaultPriceNoAds: '14 Votes',
    defaultPriceX2: '21 Votes',
    defaultPriceGems: '7 Votes',
    gameOverTitle: 'Burç Düştü!',
    newRecord: 'Yeni Rekor!',
    scoreLabel: 'Skor',
    waveReached: 'Dalga',
    killsLabel: 'Leş',
    reviveBtn: 'Burcu Dirilt (%100 Can)',
    playAgain: 'Tekrar Oyna',
    toastNotEnoughGold: 'Yeterli altın yok!',
    toastGridFull: 'Alan dolu! Önce kuleleri birleştir',
    toastNotEnoughGems: 'Yeterli elmas yok!',
    toastPurchaseSuccess: 'Satın alma etkinleştirildi!',
    toastPurchaseCancel: 'Satın alma iptal edildi',
    toastCrateDrop: 'İkmal Sandığı: Seviye {tier} Kule!',
    toastX2Active: '3 dk boyunca x2 Hız ve Altın aktif!',
    toastOrbitalStrike: 'Yörünge Vuruşu ateşlendi!',
    toastRevived: 'Burç diriltildi!',
    toastDailyClaimed: 'Günlük ödül: +{gold} 🪙 +{gems} 💎!',
    onboardingHint: 'Birini diğerinin üzerine sürükle!',
    dailyTitle: 'Günlük Ödüller',
    dailySub: 'Daha büyük ödüller için her gün gel',
    dailyDay: 'Gün {n}',
    dailyClaim: 'Al',
    dailyClaimX2: '×2 Al',
    dailyClaimedBadge: 'Alındı',
    dailyComeTomorrow: 'Bugünün ödülü alındı. Yarın tekrar gel!',
    canvasWave: 'DALGA {n}',
    canvasBossWave: 'BOSS DALGASI {n}!',
    canvasWaveClear: 'DALGA TEMİZLENDİ!',
    canvasTierUp: 'SEVİYE {tier}!',
    canvasCrit: 'KRİTİK!',
    canvasBastion: 'BURÇ',
    canvasMergeHint: 'Birleştirmek için aynı kuleleri sürükle',
    canvasBossTag: 'BOSS',
    canvasGridLabel: 'Birleştirme 5×4',
    canvasDpsLabel: 'SHB',
    tierNames: [
      'Okçu',
      'Arbaletçi',
      'Plazma Kulesi',
      'Arkana Prizması',
      'Kuşatma Havanı',
      'Raylı Nöbetçi',
      'Güneş Dikilitaşı',
      'Krono Titan',
      'Nova Valkür',
      'Hiçlik Ejderi',
      'Kalkan Arkon',
      'Omega Çekirdek'
    ],
    devAdTag: 'DEV REKLAM SİMÜLATÖRÜ',
    devAdTitleFullscreen: 'Geçiş Reklamı',
    devAdDescFullscreen: 'VK Games tam ekran reklam simülasyonu...',
    devAdTitleRewarded: 'Ödüllü Video',
    devAdDescRewarded: 'Ödüllü video reklam simülasyonu...',
    devIapTag: 'DEV VK ÖDEME SİMÜLATÖRÜ',
    devIapTitle: 'Satın Almayı Onayla',
    devIapConfirm: 'Satın Al (Test)',
    devIapCancel: 'İptal'
  }
};

let currentLang = 'ru';

export function detectLanguage(platformLang) {
  const raw = String(platformLang || navigator.language || 'ru').toLowerCase();
  if (raw.startsWith('ru') || raw.startsWith('be') || raw.startsWith('uk')) return 'ru';
  if (raw.startsWith('tr')) return 'tr';
  if (raw.startsWith('en')) return 'en';
  return 'en';
}

export function setLang(lang) {
  currentLang = LANG_ORDER.includes(lang) ? lang : 'ru';
  document.documentElement.lang = currentLang;
  document.title = t('pageTitle');
}

export function getLang() {
  return currentLang;
}

export function cycleLang() {
  const idx = LANG_ORDER.indexOf(currentLang);
  const next = LANG_ORDER[(idx + 1) % LANG_ORDER.length];
  setLang(next);
  return next;
}

export function t(key, vars = null) {
  const pack = DICT[currentLang] || DICT.ru;
  let val = pack[key] ?? DICT.ru[key] ?? key;
  if (vars && typeof val === 'string') {
    for (const [k, v] of Object.entries(vars)) {
      val = val.replaceAll(`{${k}}`, String(v));
    }
  }
  return val;
}

export function getTierName(tier) {
  const pack = DICT[currentLang] || DICT.ru;
  const list = pack.tierNames || DICT.ru.tierNames;
  return list[Math.max(0, Math.min(list.length - 1, tier - 1))];
}

export function applyTranslations() {
  const nodes = document.querySelectorAll('[data-i18n]');
  for (const el of nodes) {
    const key = el.getAttribute('data-i18n');
    if (key) {
      el.textContent = t(key);
    }
  }
  document.title = t('pageTitle');
}
