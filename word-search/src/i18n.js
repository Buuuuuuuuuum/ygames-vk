export const LANG_ORDER = ['ru', 'en', 'tr'];

const DICTS = {
  ru: {
    gameTitle: 'Филворды: Мастер Слов',
    levelShort: 'Ур.',
    dailyBadge: 'Слово дня',
    coins: 'Монеты',
    score: 'Очки',
    bonus: 'Бонус',
    rank: 'Ранг',
    btnHintLetter: 'Буква',
    btnHintWord: 'Слово',
    btnFreeCoins: '+100 🪙',
    freeLabel: 'Бесплатно',
    swipePrompt: 'Проведи по буквам, чтобы найти слово',
    onboardingPrompt: 'Проведи по подсвеченным буквам 👆',
    rewardModalTitle: 'Ежедневная награда',
    rewardModalDesc: 'Заходи каждый день и собирай награды — на 7-й день суперприз!',
    dayLabel: 'День {day}',
    claimBtn: 'Забрать',
    claimDoubleBtn: 'Забрать ×2',
    claimedTodayBadge: 'Сегодня получено ✓',
    rewardClaimedToast: 'Получено: +{coins} 🪙{hintsPart}!',
    hintsToastPart: ' и +{hints} 💡',
    bonusWordFound: 'Бонусное слово: {word}! +{coins} 🪙',
    alreadyFoundBonus: 'Бонусное слово уже засчитано',
    wordFoundToast: '+{coins} 🪙',
    dailyWordFoundToast: 'Слово дня найдено! ★ +{coins} 🪙',
    notAWord: 'Попробуй другой путь',
    hintUsed: 'Буква подсвечена!',
    wordRevealed: 'Слово открыто!',
    coinsAdded: '+{coins} 🪙 начислено!',
    noAdsActive: 'Межуровневая реклама отключена!',
    purchasedToast: 'Покупка успешно получена!',
    purchaseCancelled: 'Покупка отменена',
    purchaseFailed: 'Не удалось завершить покупку',
    levelWinTitle: 'Уровень {num} пройден!',
    dailyWinTitle: 'Слово дня разгадано!',
    wordsSolvedLabel: 'Слов найдено',
    bonusEarnedLabel: 'Бонусные слова',
    rewardEarnedLabel: 'Награда',
    rankUpBanner: 'Новый ранг: {rank}!',
    doubleRewardBtn: 'x2 Монеты за уровень',
    nextLevelBtn: 'Следующий уровень',
    backToGameBtn: 'Продолжить уровни',
    dailyModalTitle: 'Слово дня',
    dailyModalDesc: 'Особое поле 5×5 с главным словом сегодняшнего дня. Награда: +50 🪙 и очки ранга!',
    dailyWordLabel: 'Главное слово дня:',
    dailyCompletedBadge: 'Сегодня выполнено ✓',
    playDailyBtn: 'Играть в Слово дня',
    replayDailyBtn: 'Сыграть ещё раз',
    closeBtn: 'Закрыть',
    ranksModalTitle: 'Путь Мастера и Бонусы',
    currentRankLabel: 'Текущий ранг',
    nextRankLabel: 'До следующего: {left} очк.',
    maxRankLabel: 'Максимальный ранг достигнут!',
    bonusWordsListTitle: 'Бонусные слова на этом уровне (+10 🪙 каждое)',
    noBonusWordsYet: 'Проведи по любым лишним словам (3+ букв), чтобы получить бонусные монеты!',
    shopTitle: 'Магазин',
    shopSubtitle: 'Подсказки, монеты и игра без рекламы',
    skuNoAdsTitle: 'Без рекламы',
    skuNoAdsDesc: 'Навсегда отключает рекламу между уровнями',
    skuHintsTitle: '15 подсказок',
    skuHintsDesc: '+15 использований «Открыть букву»',
    skuMasterTitle: 'Мастер-набор',
    skuMasterDesc: '+50 подсказок и +500 монет',
    shopFreeCoinsTitle: 'Сундук монет',
    shopFreeCoinsDesc: 'Короткое видео за +100 монет',
    buyBtn: 'Купить',
    ownedBtn: 'Куплено ✓',
    yanUnit: 'гол.',
    devAdTitleFullscreen: 'Рекламная пауза (Dev Mock)',
    devAdDescFullscreen: 'Симуляция межстраничной рекламы VK Игр...',
    devAdTitleRewarded: 'Видео за награду (Dev Mock)',
    devAdDescRewarded: 'Симуляция рекламы с вознаграждением...',
    devIapTitle: 'Тестовая покупка за голоса (Dev Mock)',
    devIapDesc: 'Товар: {item} • Цена: {price} гол.',
    devIapConfirm: 'Купить (Тест)',
    devIapCancel: 'Отмена',
    themeLabel: 'Тема:',
    levelPrefix: 'Уровень',
    dailyPrefix: 'Слово дня',
    themes: {
      food: 'Еда',
      animals: 'Животные',
      nature: 'Природа',
      space: 'Космос',
      city: 'Город',
      sport: 'Спорт',
      music: 'Музыка',
      sea: 'Море',
      home: 'Дом',
      travel: 'Путешествия',
      weather: 'Погода',
      science: 'Наука',
      professions: 'Профессии',
      clothes: 'Одежда',
      colors: 'Цвета',
      tech: 'Техника',
      forest: 'Лес',
      kitchen: 'Кухня'
    },
    ranks: [
      'Новичок',
      'Ученик',
      'Искатель',
      'Знаток',
      'Грамотей',
      'Эрудит',
      'Мудрец',
      'Мастер Слов',
      'Гроссмейстер',
      'Легенда'
    ]
  },

  en: {
    gameTitle: 'Word Fill: Master',
    levelShort: 'Lv.',
    dailyBadge: 'Word of the Day',
    coins: 'Coins',
    score: 'Score',
    bonus: 'Bonus',
    rank: 'Rank',
    btnHintLetter: 'Letter',
    btnHintWord: 'Word',
    btnFreeCoins: '+100 🪙',
    freeLabel: 'Free',
    swipePrompt: 'Swipe across letters to form a word',
    onboardingPrompt: 'Swipe along the glowing letters 👆',
    rewardModalTitle: 'Daily Rewards',
    rewardModalDesc: 'Come back every day for bigger rewards — Day 7 is a mega bonus!',
    dayLabel: 'Day {day}',
    claimBtn: 'Claim',
    claimDoubleBtn: 'Claim ×2',
    claimedTodayBadge: 'Claimed today ✓',
    rewardClaimedToast: 'Claimed: +{coins} 🪙{hintsPart}!',
    hintsToastPart: ' & +{hints} 💡',
    bonusWordFound: 'Bonus word: {word}! +{coins} 🪙',
    alreadyFoundBonus: 'Bonus word already collected',
    wordFoundToast: '+{coins} 🪙',
    dailyWordFoundToast: 'Word of the Day found! ★ +{coins} 🪙',
    notAWord: 'Try another path',
    hintUsed: 'Letter highlighted!',
    wordRevealed: 'Word revealed!',
    coinsAdded: '+{coins} 🪙 earned!',
    noAdsActive: 'Interstitial ads are disabled!',
    purchasedToast: 'Purchase successful!',
    purchaseCancelled: 'Purchase cancelled',
    purchaseFailed: 'Purchase could not be completed',
    levelWinTitle: 'Level {num} Complete!',
    dailyWinTitle: 'Word of the Day Solved!',
    wordsSolvedLabel: 'Words Found',
    bonusEarnedLabel: 'Bonus Words',
    rewardEarnedLabel: 'Reward',
    rankUpBanner: 'Rank Up: {rank}!',
    doubleRewardBtn: '2x Level Coins',
    nextLevelBtn: 'Next Level',
    backToGameBtn: 'Back to Levels',
    dailyModalTitle: 'Word of the Day',
    dailyModalDesc: 'A special 5×5 daily puzzle featuring today’s spotlight word. Reward: +50 🪙 & Rank XP!',
    dailyWordLabel: 'Today’s Spotlight Word:',
    dailyCompletedBadge: 'Completed Today ✓',
    playDailyBtn: 'Play Word of the Day',
    replayDailyBtn: 'Play Again',
    closeBtn: 'Close',
    ranksModalTitle: 'Master Ranks & Bonus Words',
    currentRankLabel: 'Current Rank',
    nextRankLabel: 'Next rank in {left} pts',
    maxRankLabel: 'Maximum rank reached!',
    bonusWordsListTitle: 'Bonus words on this level (+10 🪙 each)',
    noBonusWordsYet: 'Swipe any extra real word (3+ letters) on the grid for bonus coins!',
    shopTitle: 'Shop',
    shopSubtitle: 'Hints, coins & ad-free experience',
    skuNoAdsTitle: 'No Ads',
    skuNoAdsDesc: 'Permanently removes interstitial ads between levels',
    skuHintsTitle: '15 Hints Pack',
    skuHintsDesc: '+15 Reveal Letter hints',
    skuMasterTitle: 'Master Pack',
    skuMasterDesc: '+50 Hints & +500 Coins',
    shopFreeCoinsTitle: 'Coin Chest',
    shopFreeCoinsDesc: 'Watch a short ad for +100 Coins',
    buyBtn: 'Buy',
    ownedBtn: 'Owned ✓',
    yanUnit: 'Votes',
    devAdTitleFullscreen: 'Interstitial Ad (Dev Mock)',
    devAdDescFullscreen: 'Simulating VK Games fullscreen ad...',
    devAdTitleRewarded: 'Rewarded Video (Dev Mock)',
    devAdDescRewarded: 'Simulating rewarded video ad...',
    devIapTitle: 'Test VK Purchase (Dev Mock)',
    devIapDesc: 'Item: {item} • Price: {price} Votes',
    devIapConfirm: 'Buy (Test)',
    devIapCancel: 'Cancel',
    themeLabel: 'Theme:',
    levelPrefix: 'Level',
    dailyPrefix: 'Daily',
    themes: {
      food: 'Food',
      animals: 'Animals',
      nature: 'Nature',
      space: 'Space',
      city: 'City',
      sport: 'Sport',
      music: 'Music',
      sea: 'Sea',
      home: 'Home',
      travel: 'Travel',
      weather: 'Weather',
      science: 'Science',
      professions: 'Jobs',
      clothes: 'Clothes',
      colors: 'Colors',
      tech: 'Tech',
      forest: 'Forest',
      kitchen: 'Kitchen'
    },
    ranks: [
      'Novice',
      'Apprentice',
      'Seeker',
      'Scholar',
      'Wordsmith',
      'Savvy',
      'Sage',
      'Word Master',
      'Grandmaster',
      'Legend'
    ]
  },

  tr: {
    gameTitle: 'Kelime Avı: Usta',
    levelShort: 'Sv.',
    dailyBadge: 'Günün Kelimesi',
    coins: 'Altın',
    score: 'Puan',
    bonus: 'Bonus',
    rank: 'Rütbe',
    btnHintLetter: 'Harf',
    btnHintWord: 'Kelime',
    btnFreeCoins: '+100 🪙',
    freeLabel: 'Ücretsiz',
    swipePrompt: 'Kelime oluşturmak için harfleri kaydır',
    onboardingPrompt: 'Parlayan harfler boyunca kaydır 👆',
    rewardModalTitle: 'Günlük Ödüller',
    rewardModalDesc: 'Her gün gel ve ödülleri topla — 7. günde süper ödül!',
    dayLabel: 'Gün {day}',
    claimBtn: 'Al',
    claimDoubleBtn: '×2 Al',
    claimedTodayBadge: 'Bugün alındı ✓',
    rewardClaimedToast: 'Alındı: +{coins} 🪙{hintsPart}!',
    hintsToastPart: ' ve +{hints} 💡',
    bonusWordFound: 'Bonus kelime: {word}! +{coins} 🪙',
    alreadyFoundBonus: 'Bu bonus kelime zaten alındı',
    wordFoundToast: '+{coins} 🪙',
    dailyWordFoundToast: 'Günün Kelimesi bulundu! ★ +{coins} 🪙',
    notAWord: 'Başka bir yol dene',
    hintUsed: 'Harf gösterildi!',
    wordRevealed: 'Kelime açıldı!',
    coinsAdded: '+{coins} 🪙 eklendi!',
    noAdsActive: 'Geçiş reklamları devre dışı!',
    purchasedToast: 'Satın alma başarılı!',
    purchaseCancelled: 'Satın alma iptal edildi',
    purchaseFailed: 'Satın alma tamamlanamadı',
    levelWinTitle: 'Seviye {num} Tamamlandı!',
    dailyWinTitle: 'Günün Kelimesi Çözüldü!',
    wordsSolvedLabel: 'Bulunan Kelime',
    bonusEarnedLabel: 'Bonus Kelimeler',
    rewardEarnedLabel: 'Ödül',
    rankUpBanner: 'Yeni Rütbe: {rank}!',
    doubleRewardBtn: '2x Seviye Altını',
    nextLevelBtn: 'Sonraki Seviye',
    backToGameBtn: 'Seviyelere Dön',
    dailyModalTitle: 'Günün Kelimesi',
    dailyModalDesc: 'Bugünün özel kelimesini içeren 5×5 günlük bulmaca. Ödül: +50 🪙 ve Rütbe puanı!',
    dailyWordLabel: 'Günün Özel Kelimesi:',
    dailyCompletedBadge: 'Bugün Tamamlandı ✓',
    playDailyBtn: 'Günün Kelimesini Oyna',
    replayDailyBtn: 'Tekrar Oyna',
    closeBtn: 'Kapat',
    ranksModalTitle: 'Ustalık Rütbesi ve Bonuslar',
    currentRankLabel: 'Mevcut Rütbe',
    nextRankLabel: 'Sonraki için {left} puan',
    maxRankLabel: 'En yüksek rütbeye ulaşıldı!',
    bonusWordsListTitle: 'Bu seviyedeki bonus kelimeler (her biri +10 🪙)',
    noBonusWordsYet: 'Bonus altın için tablodaki ekstra kelimeleri (3+ harf) kaydır!',
    shopTitle: 'Mağaza',
    shopSubtitle: 'İpuçları, altın ve reklamsız oyun',
    skuNoAdsTitle: 'Reklamsız',
    skuNoAdsDesc: 'Seviyeler arası reklamları kalıcı kapatır',
    skuHintsTitle: '15 İpucu Paketi',
    skuHintsDesc: '+15 Harf Açma ipucu',
    skuMasterTitle: 'Usta Paketi',
    skuMasterDesc: '+50 İpucu ve +500 Altın',
    shopFreeCoinsTitle: 'Altın Sandığı',
    shopFreeCoinsDesc: '+100 Altın için kısa video izle',
    buyBtn: 'Satın Al',
    ownedBtn: 'Alındı ✓',
    yanUnit: 'Votes',
    devAdTitleFullscreen: 'Tam Ekran Reklam (Dev Mock)',
    devAdDescFullscreen: 'VK Games tam ekran reklam simülasyonu...',
    devAdTitleRewarded: 'Ödüllü Video (Dev Mock)',
    devAdDescRewarded: 'Ödüllü video reklam simülasyonu...',
    devIapTitle: 'Test VK Satın Alma (Dev Mock)',
    devIapDesc: 'Ürün: {item} • Fiyat: {price} Votes',
    devIapConfirm: 'Satın Al (Test)',
    devIapCancel: 'İptal',
    themeLabel: 'Tema:',
    levelPrefix: 'Seviye',
    dailyPrefix: 'Günlük',
    themes: {
      food: 'Yiyecek',
      animals: 'Hayvanlar',
      nature: 'Doğa',
      space: 'Uzay',
      city: 'Şehir',
      sport: 'Spor',
      music: 'Müzik',
      sea: 'Deniz',
      home: 'Ev',
      travel: 'Seyahat',
      weather: 'Hava',
      science: 'Bilim',
      professions: 'Meslekler',
      clothes: 'Giyim',
      colors: 'Renkler',
      tech: 'Teknoloji',
      forest: 'Orman',
      kitchen: 'Mutfak'
    },
    ranks: [
      'Acemi',
      'Çırak',
      'Kaşif',
      'Bilgin',
      'Kelimeci',
      'Zeki',
      'Bilge',
      'Kelime Ustası',
      'Büyük Usta',
      'Efsane'
    ]
  }
};

let currentLang = 'ru';

export function detectLanguage(platformLang) {
  const raw = String(platformLang || navigator.language || 'ru').toLowerCase();
  if (raw.startsWith('tr')) return 'tr';
  if (raw.startsWith('en')) return 'en';
  if (raw.startsWith('ru') || raw.startsWith('be') || raw.startsWith('uk') || raw.startsWith('kk')) {
    return 'ru';
  }
  return 'en';
}

export function setLanguage(lang) {
  currentLang = DICTS[lang] ? lang : 'ru';
  document.documentElement.lang = currentLang;
  document.title = t('gameTitle');
  applyTranslations();
  return currentLang;
}

export function getLanguage() {
  return currentLang;
}

export function nextLanguage() {
  const idx = LANG_ORDER.indexOf(currentLang);
  const next = LANG_ORDER[(idx + 1) % LANG_ORDER.length];
  return setLanguage(next);
}

export function t(key, vars) {
  const dict = DICTS[currentLang] || DICTS.ru;
  let val = dict[key] ?? DICTS.en[key] ?? key;
  if (typeof val === 'string' && vars) {
    for (const [k, v] of Object.entries(vars)) {
      val = val.replaceAll(`{${k}}`, String(v));
    }
  }
  return val;
}

export function getThemeTitle(themeId) {
  const dict = DICTS[currentLang] || DICTS.ru;
  return dict.themes?.[themeId] ?? DICTS.en.themes?.[themeId] ?? themeId;
}

export function getRanksList() {
  const dict = DICTS[currentLang] || DICTS.ru;
  return dict.ranks || DICTS.en.ranks;
}

export function applyTranslations(root = document) {
  const nodes = root.querySelectorAll('[data-i18n]');
  for (const el of nodes) {
    const key = el.getAttribute('data-i18n');
    if (key) {
      el.textContent = t(key);
    }
  }
}
