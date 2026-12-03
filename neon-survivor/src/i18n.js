const LANG_ORDER = ['ru', 'en', 'tr'];

const DICTIONARY = {
  ru: {
    gameTitle: 'Неон-Арена: Выживание',
    subtitle: 'Авто-шутер на выживание',
    langCode: 'RU',
    play: 'В БОЙ!',
    resume: 'Продолжить',
    exitToMenu: 'В ангар',
    pausedTitle: 'Пауза',
    bestScoreLabel: 'Рекорд',
    goldLabel: 'Золото',
    heroesTab: 'Герои',
    upgradesTab: 'Улучшения',
    arenasTab: 'Арены',
    shopBtnTitle: 'Магазин',
    dailyBtnTitle: 'Ежедневная награда',
    shopTitle: 'Магазин',
    shopSubtitle: 'Поддержка и бонусы за голоса',
    owned: 'Куплено',
    selected: 'Выбран',
    select: 'Выбрать',
    unlockGold: 'Открыть',
    buyYan: 'Купить',
    maxed: 'МАКС.',
    lvlShort: 'Ур.',
    hpShort: 'HP',
    bossIncoming: 'БОСС ПРИБЛИЖАЕТСЯ!',
    bossLabel: 'НЕОН-БОСС',
    controlsHint: 'ПК: WASD / Стрелки • Сенсор/мышь: тяни по экрану',
    onboardingHint: 'Двигайся: WASD / Стрелки или проведи по экрану',
    phaseBanner: 'ФАЗА {phase}: {name}',
    phase_2_name: 'РОЙ И ТАРАНЫ!',
    phase_3_name: 'БРОНИРОВАННЫЕ ДРОНЫ!',
    phase_4_name: 'ЭЛИТНЫЙ ШТУРМ!',

    // Arena Maps
    map_cyber_grid_name: 'Кибер-Сетка',
    map_cyber_grid_desc: 'Классическая неоновая матрица (+5% скорости)',
    map_magma_core_name: 'Ядро Магмы',
    map_magma_core_desc: 'Раскалённый сектор (+8% к урону)',
    map_cryo_void_name: 'Крио-Пустота',
    map_cryo_void_desc: 'Ледяная бездна (+15% магнита и +15 HP)',

    // Daily Rewards
    dailyTitle: 'Ежедневная награда',
    dailySubtitle: 'Заходи каждый день за бонусом золота!',
    dailyDay: 'День {day}',
    dailyClaim: 'Забрать +{gold} 🪙',
    dailyClaimX2: 'Забрать ×2 (+{gold} 🪙)',
    dailyClaimedToday: 'Награда на сегодня получена!',
    dailyRewardToast: '+{gold} золота получено!',

    // Level-Up Draft
    levelUpTitle: 'Новый уровень!',
    levelUpSub: 'Выбери усиление для арены',
    skillNew: 'НОВОЕ',
    takeAllSkills: 'Взять ВСЕ 3 навыка!',
    rerollSkills: 'Обновить навыки',
    overchargeTitle: 'Энергоперегрузка',
    overchargeDesc: '+30% HP, +40 золота и +15% урона',

    // Game Over
    gameOverTitle: 'Арена поглотила тебя',
    newRecord: 'Новый рекорд!',
    killsLabel: 'Убито',
    timeLabel: 'Время',
    goldEarnedLabel: 'Золота',
    scoreLabel: 'Очки',
    reviveBtn: 'Возродиться (100% HP + удар)',
    revivedTag: 'Возрождение использовано',
    doubleGoldBtn: 'Забрать x2 Золота',
    doubleGoldClaimed: 'x2 Золота получено!',
    playAgain: 'Играть снова',
    toHangar: 'Герои и апгрейды',

    // Heroes
    hero_runner_name: 'Неон-Бегун',
    hero_runner_desc: 'Быстрый старт, точные плазменные болты',
    hero_ranger_name: 'Вольт-Рейнджер',
    hero_ranger_desc: 'Двойные пробивающие выстрелы (+15% темп)',
    hero_samurai_name: 'Кибер-Самурай',
    hero_samurai_desc: 'Тройной веер, стартовый клинок и +25% золота!',
    heroCyberPerk: '+25% золота',
    buyWithYanOrGold: 'или за {price}',

    // Meta Upgrades
    meta_attack_name: 'Сила лазера',
    meta_attack_desc: '+10% ко всему урону за ур.',
    meta_maxHp_name: 'Броня ядра',
    meta_maxHp_desc: '+20 макс. HP за ур.',
    meta_speed_name: 'Ускорители',
    meta_speed_desc: '+5% к скорости движения',
    meta_greed_name: 'Магнит монет',
    meta_greed_desc: '+12% золота за забег',

    // 6 Skills
    skill_orbital_blades_name: 'Вращающиеся клинки',
    skill_orbital_blades_desc: 'Энергетические клинки кружат вокруг героя и режут врагов',
    skill_chain_lightning_name: 'Цепная молния',
    skill_chain_lightning_desc: 'Разряд бьёт ближайшего врага и прыгает по цепи',
    skill_plasma_pulse_name: 'Плазменный импульс',
    skill_plasma_pulse_desc: 'Мощная волна отталкивает и сжигает врагов вокруг',
    skill_combat_drone_name: 'Боевой дрон',
    skill_combat_drone_desc: 'Автономный дрон прикрывает огнём по ближайшим целям',
    skill_turbo_boots_name: 'Турбо-сапоги',
    skill_turbo_boots_desc: '+12% скорости и +18% урона от всего оружия',
    skill_magnet_field_name: 'Магнитное поле',
    skill_magnet_field_desc: '+35% радиуса сбора кристаллов и +1.5 HP/сек реген',

    // Shop IAP
    iap_no_ads_name: 'Без рекламы',
    iap_no_ads_desc: 'Отключает всю межстраничную рекламу навсегда',
    iap_cyber_hero_name: 'Кибер-Самурай',
    iap_cyber_hero_desc: 'Мгновенно открывает имбового героя + +25% золота',
    iap_gold_pack_name: '+1500 Золота',
    iap_gold_pack_desc: 'Большой запас золота на прокачку и героев',
    iapPurchasedToast: 'Покупка активирована!',

    // Dev Modals
    devAdTitleFullscreen: 'Межстраничная реклама',
    devAdDescFullscreen: 'Симуляция полноэкранного блока в локальном режиме.',
    devAdTitleRewarded: 'Реклама за награду',
    devAdDescRewarded: 'Смотрим ролик для получения бонуса...',
    devIapTitle: 'Тестовая покупка за голоса',
    devIapConfirm: 'Купить (Тест)',
    devIapCancel: 'Отмена'
  },

  en: {
    gameTitle: 'Neon Arena Survivor',
    subtitle: 'Roguelite Auto-Shooter',
    langCode: 'EN',
    play: 'FIGHT!',
    resume: 'Resume',
    exitToMenu: 'Hangar',
    pausedTitle: 'Paused',
    bestScoreLabel: 'Best',
    goldLabel: 'Gold',
    heroesTab: 'Heroes',
    upgradesTab: 'Upgrades',
    arenasTab: 'Arenas',
    shopBtnTitle: 'Shop',
    dailyBtnTitle: 'Daily Reward',
    shopTitle: 'Shop',
    shopSubtitle: 'Boosts & Heroes for Votes',
    owned: 'Owned',
    selected: 'Selected',
    select: 'Select',
    unlockGold: 'Unlock',
    buyYan: 'Buy',
    maxed: 'MAX',
    lvlShort: 'Lv.',
    hpShort: 'HP',
    bossIncoming: 'BOSS INCOMING!',
    bossLabel: 'NEON BOSS',
    controlsHint: 'PC: WASD / Arrows • Touch/Mouse: drag anywhere',
    onboardingHint: 'Move: WASD / Arrows or swipe anywhere',
    phaseBanner: 'PHASE {phase}: {name}',
    phase_2_name: 'SWARM & CHARGERS!',
    phase_3_name: 'ARMORED DRONES!',
    phase_4_name: 'ELITE OVERDRIVE!',

    // Arena Maps
    map_cyber_grid_name: 'Cyber Grid',
    map_cyber_grid_desc: 'Classic neon matrix (+5% Move Speed)',
    map_magma_core_name: 'Magma Core',
    map_magma_core_desc: 'Volcanic molten grid (+8% Attack Damage)',
    map_cryo_void_name: 'Cryo Void',
    map_cryo_void_desc: 'Glacial abyss (+15% Magnet & +15 Max HP)',

    // Daily Rewards
    dailyTitle: 'Daily Rewards',
    dailySubtitle: 'Log in daily for escalating Gold!',
    dailyDay: 'Day {day}',
    dailyClaim: 'Claim +{gold} 🪙',
    dailyClaimX2: 'Claim ×2 (+{gold} 🪙)',
    dailyClaimedToday: 'Already claimed today!',
    dailyRewardToast: '+{gold} Gold claimed!',

    // Level-Up Draft
    levelUpTitle: 'Level Up!',
    levelUpSub: 'Choose a power-up for the arena',
    skillNew: 'NEW',
    takeAllSkills: 'Take ALL 3 Skills!',
    rerollSkills: 'Reroll Skills',
    overchargeTitle: 'Core Overcharge',
    overchargeDesc: '+30% HP, +40 Gold & +15% Damage',

    // Game Over
    gameOverTitle: 'Overwhelmed!',
    newRecord: 'New Record!',
    killsLabel: 'Kills',
    timeLabel: 'Time',
    goldEarnedLabel: 'Gold',
    scoreLabel: 'Score',
    reviveBtn: 'Revive Hero (100% HP + Blast)',
    revivedTag: 'Revive used this run',
    doubleGoldBtn: 'Claim x2 Gold',
    doubleGoldClaimed: 'x2 Gold Claimed!',
    playAgain: 'Play Again',
    toHangar: 'Heroes & Upgrades',

    // Heroes
    hero_runner_name: 'Neon Runner',
    hero_runner_desc: 'Balanced core with rapid plasma bolts',
    hero_ranger_name: 'Volt Ranger',
    hero_ranger_desc: 'Twin piercing bolts (+15% fire rate)',
    hero_samurai_name: 'Cyber Samurai',
    hero_samurai_desc: 'Triple spread, starter blade & +25% Gold!',
    heroCyberPerk: '+25% Gold',
    buyWithYanOrGold: 'or {price}',

    // Meta Upgrades
    meta_attack_name: 'Laser Power',
    meta_attack_desc: '+10% all weapon damage per lv.',
    meta_maxHp_name: 'Core Armor',
    meta_maxHp_desc: '+20 Max HP per lv.',
    meta_speed_name: 'Thrusters',
    meta_speed_desc: '+5% Move Speed per lv.',
    meta_greed_name: 'Gold Greed',
    meta_greed_desc: '+12% Gold earned per lv.',

    // 6 Skills
    skill_orbital_blades_name: 'Orbital Blades',
    skill_orbital_blades_desc: 'Spinning energy blades orbit you and slice enemies',
    skill_chain_lightning_name: 'Chain Lightning',
    skill_chain_lightning_desc: 'Electric arc zaps a foe and chains to nearby enemies',
    skill_plasma_pulse_name: 'Plasma Pulse',
    skill_plasma_pulse_desc: 'Shockwave ring blasts and knocks back nearby foes',
    skill_combat_drone_name: 'Combat Drone',
    skill_combat_drone_desc: 'Autonomous neon drone auto-fires laser bursts',
    skill_turbo_boots_name: 'Turbo Boots',
    skill_turbo_boots_desc: '+12% Move Speed and +18% All Damage per lv.',
    skill_magnet_field_name: 'Magnet Field',
    skill_magnet_field_desc: '+35% Pickup Radius and +1.5 HP/s regeneration',

    // Shop IAP
    iap_no_ads_name: 'No Ads',
    iap_no_ads_desc: 'Removes all interstitial ads forever',
    iap_cyber_hero_name: 'Cyber Samurai',
    iap_cyber_hero_desc: 'Instantly unlocks OP Cyber Samurai + +25% Gold',
    iap_gold_pack_name: '+1500 Gold',
    iap_gold_pack_desc: 'Big pile of Gold for upgrades and heroes',
    iapPurchasedToast: 'Purchase activated!',

    // Dev Modals
    devAdTitleFullscreen: 'Interstitial Ad',
    devAdDescFullscreen: 'Local dev simulation of a fullscreen ad break.',
    devAdTitleRewarded: 'Rewarded Video',
    devAdDescRewarded: 'Simulating rewarded video playback...',
    devIapTitle: 'Test VK Purchase',
    devIapConfirm: 'Buy (Test)',
    devIapCancel: 'Cancel'
  },

  tr: {
    gameTitle: 'Neon Arena: Hayatta Kal',
    subtitle: 'Roguelite Oto-Nişancı',
    langCode: 'TR',
    play: 'SAVAŞ!',
    resume: 'Devam Et',
    exitToMenu: 'Hangar',
    pausedTitle: 'Duraklatıldı',
    bestScoreLabel: 'Rekor',
    goldLabel: 'Altın',
    heroesTab: 'Kahramanlar',
    upgradesTab: 'Yükseltmeler',
    arenasTab: 'Arenalar',
    shopBtnTitle: 'Mağaza',
    dailyBtnTitle: 'Günlük Ödül',
    shopTitle: 'Mağaza',
    shopSubtitle: 'Votes ile güçlendirme ve kahramanlar',
    owned: 'Sahip',
    selected: 'Seçili',
    select: 'Seç',
    unlockGold: 'Kilidi Aç',
    buyYan: 'Satın Al',
    maxed: 'MAKS',
    lvlShort: 'Sv.',
    hpShort: 'CAN',
    bossIncoming: 'BOSS GELİYOR!',
    bossLabel: 'NEON BOSS',
    controlsHint: 'PC: WASD / Oklar • Dokunmatik/Fare: sürükle',
    onboardingHint: 'Hareket: WASD / Oklar veya ekranda sürükle',
    phaseBanner: 'FAZ {phase}: {name}',
    phase_2_name: 'SÜRÜ & HÜCUMCULAR!',
    phase_3_name: 'ZIRHLI DRONLAR!',
    phase_4_name: 'ELİT TAARRUZ!',

    // Arena Maps
    map_cyber_grid_name: 'Siber Izgara',
    map_cyber_grid_desc: 'Klasik neon matrisi (+%5 Hız)',
    map_magma_core_name: 'Magma Çekirdeği',
    map_magma_core_desc: 'Volkanik kızgın alan (+%8 Hasar)',
    map_cryo_void_name: 'Buz Boşluğu',
    map_cryo_void_desc: 'Buzul boşluk (+%15 Mıknatıs ve +15 Can)',

    // Daily Rewards
    dailyTitle: 'Günlük Ödüller',
    dailySubtitle: 'Her gün giriş yap, artan Altın kazan!',
    dailyDay: 'Gün {day}',
    dailyClaim: '+{gold} 🪙 Al',
    dailyClaimX2: '×2 Al (+{gold} 🪙)',
    dailyClaimedToday: 'Bugünün ödülü alındı!',
    dailyRewardToast: '+{gold} Altın alındı!',

    // Level-Up Draft
    levelUpTitle: 'Seviye Atladın!',
    levelUpSub: 'Arena için bir güçlendirme seç',
    skillNew: 'YENİ',
    takeAllSkills: '3 Becerinin HEPSİNİ Al!',
    rerollSkills: 'Becerileri Yenile',
    overchargeTitle: 'Aşırı Yükleme',
    overchargeDesc: '+%30 Can, +40 Altın ve +%15 Hasar',

    // Game Over
    gameOverTitle: 'Arena Seni Yendi!',
    newRecord: 'Yeni Rekor!',
    killsLabel: 'Leş',
    timeLabel: 'Süre',
    goldEarnedLabel: 'Altın',
    scoreLabel: 'Puan',
    reviveBtn: 'Dirilt (%100 Can + Patlama)',
    revivedTag: 'Diriltme kullanıldı',
    doubleGoldBtn: 'x2 Altın Al',
    doubleGoldClaimed: 'x2 Altın Alındı!',
    playAgain: 'Tekrar Oyna',
    toHangar: 'Kahramanlar & Yükseltme',

    // Heroes
    hero_runner_name: 'Neon Koşucu',
    hero_runner_desc: 'Dengeli çekirdek ve hızlı plazma atışları',
    hero_ranger_name: 'Volt Korucu',
    hero_ranger_desc: 'Çift delici atışlar (+%15 atış hızı)',
    hero_samurai_name: 'Siber Samuray',
    hero_samurai_desc: 'Üçlü yaylım, başlangıç bıçağı ve +%25 Altın!',
    heroCyberPerk: '+%25 Altın',
    buyWithYanOrGold: 'veya {price}',

    // Meta Upgrades
    meta_attack_name: 'Lazer Gücü',
    meta_attack_desc: 'Seviye başı +%10 tüm hasar',
    meta_maxHp_name: 'Çekirdek Zırhı',
    meta_maxHp_desc: 'Seviye başı +20 Maks Can',
    meta_speed_name: 'İticiler',
    meta_speed_desc: 'Seviye başı +%5 Hareket Hızı',
    meta_greed_name: 'Altın Hırsı',
    meta_greed_desc: 'Seviye başı +%12 Altın kazancı',

    // 6 Skills
    skill_orbital_blades_name: 'Yörünge Bıçakları',
    skill_orbital_blades_desc: 'Enerji bıçakları etrafında dönerek düşmanları biçer',
    skill_chain_lightning_name: 'Zincir Yıldırım',
    skill_chain_lightning_desc: 'Elektrik akımı düşmana çarpar ve yakındakilere sıçrar',
    skill_plasma_pulse_name: 'Plazma Darbesi',
    skill_plasma_pulse_desc: 'Şok dalgası yakındaki düşmanları iter ve yakar',
    skill_combat_drone_name: 'Savaş Dronu',
    skill_combat_drone_desc: 'Otonom neon dron en yakın hedeflere ateş eder',
    skill_turbo_boots_name: 'Turbo Botlar',
    skill_turbo_boots_desc: 'Seviye başı +%12 Hız ve +%18 Tüm Hasar',
    skill_magnet_field_name: 'Manyetik Alan',
    skill_magnet_field_desc: '+%35 Toplama Yarıçapı ve +1.5 Can/sn yenilenme',

    // Shop IAP
    iap_no_ads_name: 'Reklamsız',
    iap_no_ads_desc: 'Tüm geçiş reklamlarını kalıcı olarak kaldırır',
    iap_cyber_hero_name: 'Siber Samuray',
    iap_cyber_hero_desc: 'Güçlü Siber Samuray ve +%25 Altını hemen açar',
    iap_gold_pack_name: '+1500 Altın',
    iap_gold_pack_desc: 'Yükseltmeler ve kahramanlar için büyük altın paketi',
    iapPurchasedToast: 'Satın alma etkinleştirildi!',

    // Dev Modals
    devAdTitleFullscreen: 'Tam Ekran Reklam',
    devAdDescFullscreen: 'Yerel geliştirme reklam simülasyonu.',
    devAdTitleRewarded: 'Ödüllü Video',
    devAdDescRewarded: 'Ödül videosu oynatılıyor...',
    devIapTitle: 'Test VK Satın Alma',
    devIapConfirm: 'Satın Al (Test)',
    devIapCancel: 'İptal'
  }
};

let currentLang = 'ru';

export function detectLanguage(platformLang) {
  const raw = String(platformLang || navigator.language || 'ru').toLowerCase();
  if (raw.startsWith('tr')) return 'tr';
  if (raw.startsWith('en')) return 'en';
  if (raw.startsWith('ru') || raw.startsWith('uk') || raw.startsWith('be') || raw.startsWith('kk')) {
    return 'ru';
  }
  return 'en';
}

export function setLanguage(lang) {
  currentLang = DICTIONARY[lang] ? lang : 'ru';
  document.documentElement.lang = currentLang;
  document.title = t('gameTitle');
  return currentLang;
}

export function getLanguage() {
  return currentLang;
}

export function cycleLanguage() {
  const idx = LANG_ORDER.indexOf(currentLang);
  const next = LANG_ORDER[(idx + 1) % LANG_ORDER.length];
  return setLanguage(next);
}

export function t(key, vars = null) {
  const table = DICTIONARY[currentLang] || DICTIONARY.ru;
  let str = table[key] ?? DICTIONARY.ru[key] ?? key;
  if (vars && typeof vars === 'object') {
    for (const [k, v] of Object.entries(vars)) {
      str = str.replaceAll(`{${k}}`, String(v));
    }
  }
  return str;
}

export function applyTranslations() {
  document.title = t('gameTitle');
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (key) el.textContent = t(key);
  });
  document.querySelectorAll('[data-i18n-title]').forEach((el) => {
    const key = el.getAttribute('data-i18n-title');
    if (key) el.setAttribute('title', t(key));
  });
  const langLabel = document.getElementById('lang-label');
  if (langLabel) langLabel.textContent = t('langCode');
}
