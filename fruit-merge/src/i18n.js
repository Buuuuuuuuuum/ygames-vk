export const LANGUAGES = ['ru', 'en', 'tr'];

const DICT = {
  ru: {
    title: 'Фруктовый Бум — Fruit Merge Pop',
    score: 'Счёт',
    best: 'Рекорд',
    next: 'Далее',
    boosterHammer: 'Молоток',
    boosterShake: 'Тряска',
    boosterUpgrade: 'Апгрейд',
    hammerHint: 'Нажми на любой фрукт, чтобы разбить!',
    cancel: 'Отмена',
    gameOverTitle: 'Банка переполнена!',
    newRecord: 'Новый рекорд!',
    reviveBtn: 'Второй шанс (очистить верх)',
    playAgain: 'Играть снова',
    adBadge: 'AD',
    combo: 'КОМБО',
    watermelonBoom: 'МЕГА АРБУЗ!',
    devAdTitleRewarded: 'Реклама за награду (Тест)',
    devAdTitleFullscreen: 'Межстраничная реклама (Тест)',
    devAdDescRewarded: 'Симуляция просмотра рекламы для получения бонуса...',
    devAdDescFullscreen: 'Симуляция паузы на рекламу (в продакшене покажет РСЯ)...',
    fruits: [
      'Вишня',
      'Клубника',
      'Виноград',
      'Лимон',
      'Киви',
      'Апельсин',
      'Яблоко',
      'Персик',
      'Кокос',
      'Дыня',
      'Арбуз'
    ]
  },
  en: {
    title: 'Fruit Merge Pop',
    score: 'Score',
    best: 'Best',
    next: 'Next',
    boosterHammer: 'Hammer',
    boosterShake: 'Shake',
    boosterUpgrade: 'Upgrade',
    hammerHint: 'Tap any fruit to smash it!',
    cancel: 'Cancel',
    gameOverTitle: 'Jar Overflowed!',
    newRecord: 'New Record!',
    reviveBtn: 'Second Chance (Clear Top)',
    playAgain: 'Play Again',
    adBadge: 'AD',
    combo: 'COMBO',
    watermelonBoom: 'MEGA MELON!',
    devAdTitleRewarded: 'Rewarded Ad (Dev Mock)',
    devAdTitleFullscreen: 'Interstitial Ad (Dev Mock)',
    devAdDescRewarded: 'Simulating rewarded video to grant your booster...',
    devAdDescFullscreen: 'Simulating interstitial ad break...',
    fruits: [
      'Cherry',
      'Strawberry',
      'Grape',
      'Lemon',
      'Kiwi',
      'Orange',
      'Apple',
      'Peach',
      'Coconut',
      'Melon',
      'Watermelon'
    ]
  },
  tr: {
    title: 'Meyve Patlatma',
    score: 'Skor',
    best: 'Rekor',
    next: 'Sonraki',
    boosterHammer: 'Çekiç',
    boosterShake: 'Salla',
    boosterUpgrade: 'Yükselt',
    hammerHint: 'Kırmak için bir meyveye dokun!',
    cancel: 'İptal',
    gameOverTitle: 'Kavanoz Taştı!',
    newRecord: 'Yeni Rekor!',
    reviveBtn: 'İkinci Şans (Üstü Temizle)',
    playAgain: 'Tekrar Oyna',
    adBadge: 'AD',
    combo: 'KOMBO',
    watermelonBoom: 'DEV KARPUZ!',
    devAdTitleRewarded: 'Ödüllü Reklam (Test)',
    devAdTitleFullscreen: 'Tam Ekran Reklam (Test)',
    devAdDescRewarded: 'Ödül için reklam simülasyonu...',
    devAdDescFullscreen: 'Reklam molası simülasyonu...',
    fruits: [
      'Kiraz',
      'Çilek',
      'Üzüm',
      'Limon',
      'Kivi',
      'Portakal',
      'Elma',
      'Şeftali',
      'Hindistan Cevizi',
      'Kavun',
      'Karpuz'
    ]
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

export function getFruitName(tier) {
  const pack = DICT[currentLang] || DICT.en;
  return pack.fruits?.[tier] || DICT.en.fruits[tier] || '';
}

export function applyTranslations(root = document) {
  root.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (key) {
      el.textContent = t(key);
    }
  });
}
