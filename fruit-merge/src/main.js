import { FRUITS } from './fruits.js';
import { YandexSDK } from './yandex.js';
import { SoundManager } from './audio.js';
import { Game } from './game.js';
import { drawFruitGraphic } from './renderer.js';
import {
  detectLanguage,
  setLang,
  cycleLang,
  applyTranslations,
  getFruitName,
  t
} from './i18n.js';

async function bootstrap() {
  const sdk = new YandexSDK();
  await sdk.init();

  const savedData = await sdk.loadData();
  const initialLang = sdk.lang ? detectLanguage(sdk.lang) : (savedData.lang || detectLanguage(null));
  setLang(initialLang);
  applyTranslations();

  const audio = new SoundManager();
  audio.setMuted(Boolean(savedData.muted));

  // DOM refs
  const scoreEl = document.getElementById('score-value');
  const bestEl = document.getElementById('best-value');
  const langBtn = document.getElementById('btn-lang');
  const langLabel = document.getElementById('lang-label');
  const soundBtn = document.getElementById('btn-sound');
  const soundIcon = document.getElementById('sound-icon');
  const restartBtn = document.getElementById('btn-restart');

  const hammerBtn = document.getElementById('btn-hammer');
  const shakeBtn = document.getElementById('btn-shake');
  const upgradeBtn = document.getElementById('btn-upgrade');
  const badgeHammer = document.getElementById('badge-hammer');
  const badgeShake = document.getElementById('badge-shake');
  const badgeUpgrade = document.getElementById('badge-upgrade');

  const hammerBanner = document.getElementById('hammer-banner');
  const hammerCancelBtn = document.getElementById('btn-hammer-cancel');

  const gameOverModal = document.getElementById('gameover-modal');
  const finalScoreEl = document.getElementById('final-score');
  const finalBestEl = document.getElementById('final-best');
  const newRecordPill = document.getElementById('new-record-pill');
  const reviveBtn = document.getElementById('btn-revive');
  const playAgainBtn = document.getElementById('btn-play-again');

  const evolutionList = document.getElementById('evolution-list');
  const evoItems = buildEvolutionStrip(evolutionList);

  const updateLangUI = (lang) => {
    langLabel.textContent = lang.toUpperCase();
    applyTranslations();
    evoItems.forEach((item, idx) => {
      item.title = getFruitName(idx);
    });
  };

  const updateSoundUI = () => {
    soundIcon.textContent = audio.muted ? '🔇' : '🔊';
  };

  const updateBadge = (el, count) => {
    if (count > 0) {
      el.textContent = String(count);
      el.classList.remove('is-ad');
    } else {
      el.textContent = t('adBadge');
      el.classList.add('is-ad');
    }
  };

  updateLangUI(initialLang);
  updateSoundUI();

  const game = new Game({
    canvas: document.getElementById('game-canvas'),
    nextCanvas: document.getElementById('next-canvas'),
    sdk,
    audio,
    savedData,
    onStateChange: (state) => {
      scoreEl.textContent = String(state.score);
      bestEl.textContent = String(state.bestScore);

      updateBadge(badgeHammer, state.boosters.hammer);
      updateBadge(badgeShake, state.boosters.shake);
      updateBadge(badgeUpgrade, state.boosters.upgrade);

      const isHammer = state.mode === 'HAMMER';
      hammerBtn.classList.toggle('active-mode', isHammer);
      hammerBanner.classList.toggle('hidden', !isHammer);

      const isGameOver = state.mode === 'GAME_OVER';
      gameOverModal.classList.toggle('hidden', !isGameOver);
      if (isGameOver) {
        finalScoreEl.textContent = String(state.score);
        finalBestEl.textContent = String(state.bestScore);
        newRecordPill.classList.toggle('hidden', !state.newRecordReached);
        reviveBtn.classList.toggle('hidden', state.hasUsedRevive);
      }

      evoItems.forEach((item, idx) => {
        item.classList.toggle('discovered', idx <= state.highestTier);
        item.classList.toggle('latest', idx === state.highestTier);
      });
    }
  });

  // Button handlers
  langBtn.addEventListener('click', () => {
    audio.unlock();
    audio.playClick();
    const nextLang = cycleLang();
    updateLangUI(nextLang);
    sdk.saveData({
      bestScore: game.bestScore,
      highestTier: game.highestTier,
      lang: nextLang,
      muted: audio.muted
    });
  });

  soundBtn.addEventListener('click', () => {
    audio.unlock();
    audio.setMuted(!audio.muted);
    updateSoundUI();
    if (!audio.muted) audio.playClick();
    sdk.saveData({
      bestScore: game.bestScore,
      highestTier: game.highestTier,
      lang: document.documentElement.lang || 'ru',
      muted: audio.muted
    });
  });

  restartBtn.addEventListener('click', () => {
    audio.unlock();
    audio.playClick();
    game.restart({ showAd: true });
  });

  hammerBtn.addEventListener('click', () => {
    audio.unlock();
    game.activateHammer();
  });

  hammerCancelBtn.addEventListener('click', () => {
    audio.unlock();
    game.cancelHammer();
  });

  shakeBtn.addEventListener('click', () => {
    audio.unlock();
    game.activateShake();
  });

  upgradeBtn.addEventListener('click', () => {
    audio.unlock();
    game.activateUpgrade();
  });

  reviveBtn.addEventListener('click', () => {
    audio.unlock();
    game.reviveWithAd();
  });

  playAgainBtn.addEventListener('click', () => {
    audio.unlock();
    audio.playClick();
    game.restart({ showAd: true });
  });

  // Lifecycle & anti-right-click compliance for Yandex Games
  document.addEventListener('contextmenu', (e) => e.preventDefault());

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      audio.setPaused(true);
      sdk.gameplayStop();
    } else if (!sdk._adBusy) {
      audio.setPaused(false);
      if (game.mode === 'PLAYING' || game.mode === 'HAMMER') {
        sdk.gameplayStart();
      }
    }
  });

  window.addEventListener('blur', () => audio.setPaused(true));
  window.addEventListener('focus', () => {
    if (!document.hidden && !sdk._adBusy) {
      audio.setPaused(false);
    }
  });

  window.addEventListener('resize', () => game.resize());

  sdk.bindLifecycleEvents({
    onPause: () => {
      audio.setPaused(true);
      game.pauseForOverlay();
      sdk.gameplayStop();
    },
    onResume: () => {
      if (!document.hidden && !sdk._adBusy) {
        audio.setPaused(false);
        game.resumeFromOverlay();
        if (game.mode === 'PLAYING' || game.mode === 'HAMMER') {
          sdk.gameplayStart();
        }
      }
    }
  });

  sdk.loadingReady();
  game.start();
}

function buildEvolutionStrip(container) {
  container.innerHTML = '';
  const items = [];
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const size = 24;

  for (let i = 0; i < FRUITS.length; i++) {
    const wrap = document.createElement('div');
    wrap.className = 'evo-item';
    wrap.title = getFruitName(i);

    const c = document.createElement('canvas');
    c.className = 'evo-canvas';
    c.width = size * dpr;
    c.height = size * dpr;

    const ctx = c.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawFruitGraphic(ctx, i, size * 0.5, size * 0.54, 9, 0, 1, false);

    wrap.appendChild(c);
    container.appendChild(wrap);
    items.push(wrap);
  }

  return items;
}

bootstrap();
