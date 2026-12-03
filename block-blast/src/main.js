import { YandexSDK, DEFAULT_CATALOG } from './yandex.js';
import { SoundManager } from './audio.js';
import { Game, DAILY_REWARDS } from './game.js';
import { THEME_LIST } from './themes.js';
import {
  detectLanguage,
  setLang,
  cycleLang,
  applyTranslations,
  getThemeName,
  t
} from './i18n.js';

async function bootstrap() {
  const sdk = new YandexSDK();
  await sdk.init();

  const savedData = await sdk.loadData();

  let restoredAny = false;
  await sdk.restorePurchases((productId) => {
    if (productId === 'no_ads') {
      savedData.noAds = true;
      sdk.noAds = true;
      restoredAny = true;
    } else if (productId === 'all_themes') {
      savedData.allThemesOwned = true;
      savedData.unlockedThemes = THEME_LIST.map((th) => th.id);
      restoredAny = true;
    } else if (productId === 'boosters_pack') {
      savedData.boosters.bomb += 5;
      savedData.boosters.bolt += 5;
      savedData.boosters.reroll += 5;
      restoredAny = true;
    }
  });

  if (savedData.allThemesOwned) {
    savedData.unlockedThemes = THEME_LIST.map((th) => th.id);
  }
  if (restoredAny) {
    await sdk.saveData(savedData);
  }

  const initialLang = sdk.lang ? detectLanguage(sdk.lang) : (savedData.lang || detectLanguage(null));
  setLang(initialLang);
  document.body.dataset.theme = savedData.activeTheme || 'neon';

  const audio = new SoundManager();
  audio.setMuted(Boolean(savedData.muted));

  // DOM refs
  const canvas = document.getElementById('game-canvas');
  const scoreEl = document.getElementById('score-value');
  const bestEl = document.getElementById('best-value');
  const modeBtn = document.getElementById('btn-mode');
  const modeIcon = document.getElementById('mode-icon');
  const modeText = document.getElementById('mode-text');
  const adOffBadge = document.getElementById('ad-off-badge');

  const dailyBtn = document.getElementById('btn-daily');
  const dailyDot = document.getElementById('daily-dot');
  const shopBtn = document.getElementById('btn-shop');
  const themesBtn = document.getElementById('btn-themes');
  const langBtn = document.getElementById('btn-lang');
  const langLabel = document.getElementById('lang-label');
  const soundBtn = document.getElementById('btn-sound');
  const soundIcon = document.getElementById('sound-icon');
  const restartBtn = document.getElementById('btn-restart');

  const goalBar = document.getElementById('goal-bar');
  const goalLevelLabel = document.getElementById('goal-level-label');
  const goalProgressFill = document.getElementById('goal-progress-fill');
  const goalCount = document.getElementById('goal-count');

  const toolBanner = document.getElementById('tool-banner');
  const toolBannerText = document.getElementById('tool-banner-text');
  const toolCancelBtn = document.getElementById('btn-tool-cancel');

  const bombBtn = document.getElementById('btn-bomb');
  const boltBtn = document.getElementById('btn-bolt');
  const rerollBtn = document.getElementById('btn-reroll');
  const badgeBomb = document.getElementById('badge-bomb');
  const badgeBolt = document.getElementById('badge-bolt');
  const badgeReroll = document.getElementById('badge-reroll');

  const gameOverModal = document.getElementById('gameover-modal');
  const finalScoreEl = document.getElementById('final-score');
  const finalBestEl = document.getElementById('final-best');
  const newRecordPill = document.getElementById('new-record-pill');
  const reviveBtn = document.getElementById('btn-revive');
  const playAgainBtn = document.getElementById('btn-play-again');

  const levelWinModal = document.getElementById('levelwin-modal');
  const levelWinSub = document.getElementById('levelwin-sub');
  const winBonusBtn = document.getElementById('btn-win-bonus');
  const nextLevelBtn = document.getElementById('btn-next-level');

  const themesModal = document.getElementById('themes-modal');
  const themesGrid = document.getElementById('themes-grid');
  const themesCloseBtn = document.getElementById('btn-themes-close');

  const shopModal = document.getElementById('shop-modal');
  const shopList = document.getElementById('shop-list');
  const shopCloseBtn = document.getElementById('btn-shop-close');
  const shopFeedback = document.getElementById('shop-feedback');

  const dailyModal = document.getElementById('daily-modal');
  const dailyCloseBtn = document.getElementById('btn-daily-close');
  const dailyGrid = document.getElementById('daily-grid');
  const dailyStatusText = document.getElementById('daily-status-text');
  const dailyClaimX2Btn = document.getElementById('btn-daily-claim-x2');
  const dailyClaimBtn = document.getElementById('btn-daily-claim');
  const dailyOkBtn = document.getElementById('btn-daily-ok');

  let latestState = null;
  let shopCatalog = { ...DEFAULT_CATALOG };
  let shopBusy = false;
  let dailyBusy = false;
  let shopFeedbackTimer = null;

  const updateBadge = (el, count) => {
    if (count > 0) {
      el.textContent = String(count);
      el.classList.remove('is-ad');
    } else {
      el.textContent = t('adBadge');
      el.classList.add('is-ad');
    }
  };

  const renderThemesGrid = (state) => {
    if (!state) return;
    themesGrid.innerHTML = '';
    for (const theme of THEME_LIST) {
      const unlocked = state.unlockedThemes.includes(theme.id);
      const active = state.activeThemeId === theme.id;

      const card = document.createElement('button');
      card.type = 'button';
      card.className = `theme-item${active ? ' is-active' : ''}`;

      const swatches = document.createElement('div');
      swatches.className = 'theme-swatches';
      for (let i = 0; i < 4; i++) {
        const dot = document.createElement('span');
        dot.className = 'theme-swatch';
        dot.style.background = theme.blocks[i].base;
        swatches.appendChild(dot);
      }

      const name = document.createElement('div');
      name.className = 'theme-name';
      name.textContent = getThemeName(theme.id);

      const status = document.createElement('span');
      status.className = `theme-status ${active ? 'status-active' : unlocked ? 'status-owned' : 'status-ad'}`;
      status.textContent = active ? t('themeActive') : unlocked ? t('themeOwned') : t('themeUnlockAd');

      card.appendChild(swatches);
      card.appendChild(name);
      card.appendChild(status);
      card.addEventListener('click', () => {
        audio.unlock();
        game.selectOrUnlockTheme(theme.id);
      });
      themesGrid.appendChild(card);
    }
  };

  const showShopSuccess = () => {
    shopFeedback.textContent = t('shopPurchaseSuccess');
    shopFeedback.classList.remove('hidden');
    if (shopFeedbackTimer) clearTimeout(shopFeedbackTimer);
    shopFeedbackTimer = setTimeout(() => {
      shopFeedback.classList.add('hidden');
    }, 2400);
  };

  const SHOP_ITEMS = [
    { id: 'no_ads', icon: '🚫' },
    { id: 'all_themes', icon: '🎨' },
    { id: 'boosters_pack', icon: '🎒' }
  ];

  const renderShopList = (state) => {
    if (!state) return;
    shopList.innerHTML = '';

    for (const entry of SHOP_ITEMS) {
      const meta = shopCatalog[entry.id] || DEFAULT_CATALOG[entry.id];
      const allThemesUnlocked = state.allThemesOwned || state.unlockedThemes.length >= THEME_LIST.length;
      const isOwned =
        (entry.id === 'no_ads' && state.noAds) ||
        (entry.id === 'all_themes' && allThemesUnlocked);

      const row = document.createElement('div');
      row.className = `shop-item${isOwned ? ' is-owned' : ''}`;

      const left = document.createElement('div');
      left.className = 'shop-item-left';

      const iconEl = document.createElement('div');
      iconEl.className = 'shop-item-icon';
      iconEl.textContent = entry.icon;

      const info = document.createElement('div');
      info.className = 'shop-item-info';

      const title = document.createElement('div');
      title.className = 'shop-item-title';
      title.textContent = t(meta.titleKey);

      const desc = document.createElement('div');
      desc.className = 'shop-item-desc';
      desc.textContent = t(meta.descKey);

      info.appendChild(title);
      info.appendChild(desc);
      left.appendChild(iconEl);
      left.appendChild(info);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `shop-buy-btn${isOwned ? ' is-owned' : ''}`;
      btn.dataset.productId = entry.id;
      btn.disabled = isOwned || shopBusy;

      if (isOwned) {
        btn.textContent = entry.id === 'no_ads' ? t('shopAdOffDone') : t('shopOwned');
      } else {
        btn.textContent = `${meta.priceValue} ${t('yanCurrency')}`;
      }

      btn.addEventListener('click', async () => {
        if (isOwned || shopBusy) return;
        audio.unlock();
        audio.playClick();
        shopBusy = true;
        renderShopList(latestState);
        try {
          const res = await game.purchaseProduct(entry.id);
          if (res?.ok) {
            showShopSuccess();
          }
        } finally {
          shopBusy = false;
          renderShopList(latestState);
        }
      });

      row.appendChild(left);
      row.appendChild(btn);
      shopList.appendChild(row);
    }
  };

  const formatRewardText = (reward) => {
    const parts = [];
    if (reward.bomb > 0) parts.push(`+${reward.bomb} 💣`);
    if (reward.bolt > 0) parts.push(`+${reward.bolt} ⚡`);
    if (reward.reroll > 0) parts.push(`+${reward.reroll} 🔄`);
    if (reward.score > 0) parts.push(`+${reward.score} ⭐`);
    return parts.join(' ');
  };

  const renderDailyModal = (state) => {
    if (!state) return;
    const status = state.dailyStatus || game.getDailyStatus();
    dailyGrid.innerHTML = '';

    DAILY_REWARDS.forEach((reward, idx) => {
      const claimed = Boolean(status.claimedMask[idx]);
      const isToday = Boolean(status.ready && idx === status.nextIndex);
      const isDay7 = idx === DAILY_REWARDS.length - 1;

      const card = document.createElement('div');
      let cls = 'daily-day';
      if (isDay7) cls += ' is-day7';
      if (claimed) cls += ' is-claimed';
      else if (isToday) cls += ' is-today';
      else cls += ' is-locked';
      card.className = cls;

      const dayLabel = document.createElement('span');
      dayLabel.className = 'daily-day-label';
      dayLabel.textContent = `${t('dailyDayPrefix')} ${reward.day}`;

      const iconEl = document.createElement('span');
      iconEl.className = 'daily-day-icon';
      iconEl.textContent = reward.icon;

      const rewardEl = document.createElement('span');
      rewardEl.className = 'daily-day-reward';
      rewardEl.textContent = formatRewardText(reward);

      if (isDay7) {
        const leftWrap = document.createElement('div');
        leftWrap.style.display = 'flex';
        leftWrap.style.alignItems = 'center';
        leftWrap.style.gap = '8px';
        leftWrap.appendChild(iconEl);
        const textWrap = document.createElement('div');
        textWrap.appendChild(dayLabel);
        const rewardWrap = document.createElement('div');
        rewardWrap.className = 'daily-day-reward';
        rewardWrap.textContent = formatRewardText(reward);
        textWrap.appendChild(rewardWrap);
        leftWrap.appendChild(textWrap);
        card.appendChild(leftWrap);
      } else {
        card.appendChild(dayLabel);
        card.appendChild(iconEl);
        card.appendChild(rewardEl);
      }

      if (claimed) {
        const check = document.createElement('span');
        check.className = 'daily-day-check';
        check.textContent = '✓';
        card.appendChild(check);
      }

      dailyGrid.appendChild(card);
    });

    dailyClaimX2Btn.classList.toggle('hidden', !status.ready);
    dailyClaimBtn.classList.toggle('hidden', !status.ready);
    dailyStatusText.classList.toggle('hidden', status.ready);
    dailyOkBtn.classList.toggle('hidden', status.ready);
    dailyClaimX2Btn.disabled = dailyBusy;
    dailyClaimBtn.disabled = dailyBusy;
  };

  const syncModeAndTools = (state) => {
    if (!state) return;
    const isAdv = state.gameType === 'ADVENTURE';
    modeIcon.textContent = isAdv ? '💎' : '∞';
    modeText.textContent = isAdv ? `${t('modeAdventure')} ${state.adventureLevel}` : t('modeClassic');

    goalBar.classList.toggle('hidden', !isAdv);
    if (isAdv) {
      goalLevelLabel.textContent = `${t('levelShort')} ${state.adventureLevel}`;
      const pct = state.targetGems > 0 ? Math.min(100, (state.gemsCollected / state.targetGems) * 100) : 0;
      goalProgressFill.style.width = `${pct}%`;
      goalCount.textContent = `💎 ${state.gemsCollected} / ${state.targetGems}`;
    }

    const isBomb = state.playState === 'BOMB';
    const isBolt = state.playState === 'BOLT';
    bombBtn.classList.toggle('active-mode', isBomb);
    boltBtn.classList.toggle('active-mode', isBolt);
    canvas.classList.toggle('tool-mode', isBomb || isBolt);
    toolBanner.classList.toggle('hidden', !isBomb && !isBolt);
    if (isBomb) toolBannerText.textContent = t('bombHint');
    if (isBolt) toolBannerText.textContent = t('boltHint');
  };

  const game = new Game({
    canvas,
    sdk,
    audio,
    savedData,
    onScoreTick: (displayedScore) => {
      scoreEl.textContent = String(displayedScore);
    },
    onStateChange: (state) => {
      latestState = state;
      scoreEl.textContent = String(state.displayedScore ?? state.score);
      bestEl.textContent = String(state.bestScore);

      updateBadge(badgeBomb, state.boosters.bomb);
      updateBadge(badgeBolt, state.boosters.bolt);
      updateBadge(badgeReroll, state.boosters.reroll);

      adOffBadge.classList.toggle('hidden', !state.noAds);
      const isDailyReady = Boolean(state.dailyStatus?.ready);
      dailyBtn.classList.toggle('is-ready', isDailyReady);
      dailyDot.classList.toggle('hidden', !isDailyReady);

      syncModeAndTools(state);

      const isGameOver = state.playState === 'GAME_OVER';
      gameOverModal.classList.toggle('hidden', !isGameOver);
      if (isGameOver) {
        finalScoreEl.textContent = String(state.score);
        finalBestEl.textContent = String(state.bestScore);
        newRecordPill.classList.toggle('hidden', !state.newRecordReached);
        reviveBtn.classList.toggle('hidden', state.hasUsedRevive);
      }

      const isLevelWin = state.playState === 'LEVEL_WIN';
      levelWinModal.classList.toggle('hidden', !isLevelWin);
      if (isLevelWin) {
        levelWinSub.textContent = t('levelWinSub');
      }

      if (!themesModal.classList.contains('hidden')) {
        renderThemesGrid(state);
      }
      if (!shopModal.classList.contains('hidden')) {
        renderShopList(state);
      }
      if (!dailyModal.classList.contains('hidden')) {
        renderDailyModal(state);
      }
    }
  });

  const updateLangUI = (lang) => {
    langLabel.textContent = lang.toUpperCase();
    applyTranslations();
    shopBtn.title = t('shopBtnLabel');
    shopBtn.setAttribute('aria-label', t('shopBtnLabel'));
    dailyBtn.title = t('dailyBtnLabel');
    dailyBtn.setAttribute('aria-label', t('dailyBtnLabel'));
    syncModeAndTools(latestState);
    if (!themesModal.classList.contains('hidden')) {
      renderThemesGrid(latestState);
    }
    if (!shopModal.classList.contains('hidden')) {
      renderShopList(latestState);
    }
    if (!dailyModal.classList.contains('hidden')) {
      renderDailyModal(latestState);
    }
  };

  const updateSoundUI = () => {
    soundIcon.textContent = audio.muted ? '🔇' : '🔊';
  };

  const openOverlay = (modalEl) => {
    game.pauseForOverlay();
    sdk.gameplayStop();
    modalEl.classList.remove('hidden');
  };

  const closeOverlay = (modalEl) => {
    modalEl.classList.add('hidden');
    game.resumeFromOverlay();
    if (game.playState === 'PLAYING' || game.playState === 'BOMB' || game.playState === 'BOLT') {
      sdk.gameplayStart();
    }
  };

  updateLangUI(initialLang);
  updateSoundUI();

  // Fetch live YAN catalog prices cleanly in background
  sdk.getCatalog().then((catalog) => {
    if (catalog) {
      shopCatalog = catalog;
      if (!shopModal.classList.contains('hidden')) {
        renderShopList(latestState);
      }
    }
  });

  // Event handlers
  modeBtn.addEventListener('click', () => {
    audio.unlock();
    game.toggleMode();
    requestAnimationFrame(() => game.resize());
  });

  dailyBtn.addEventListener('click', () => {
    audio.unlock();
    audio.playClick();
    renderDailyModal(latestState);
    openOverlay(dailyModal);
  });

  dailyCloseBtn.addEventListener('click', () => {
    audio.unlock();
    audio.playClick();
    closeOverlay(dailyModal);
  });

  dailyOkBtn.addEventListener('click', () => {
    audio.unlock();
    audio.playClick();
    closeOverlay(dailyModal);
  });

  dailyModal.addEventListener('click', (e) => {
    if (e.target === dailyModal && !sdk._adBusy) {
      closeOverlay(dailyModal);
    }
  });

  dailyClaimBtn.addEventListener('click', async () => {
    if (dailyBusy) return;
    audio.unlock();
    audio.playClick();
    dailyBusy = true;
    renderDailyModal(latestState);
    try {
      await game.claimDailyReward({ doubled: false });
    } finally {
      dailyBusy = false;
      renderDailyModal(latestState);
    }
  });

  dailyClaimX2Btn.addEventListener('click', async () => {
    if (dailyBusy) return;
    audio.unlock();
    audio.playClick();
    dailyBusy = true;
    renderDailyModal(latestState);
    try {
      await game.claimDailyReward({ doubled: true });
    } finally {
      dailyBusy = false;
      renderDailyModal(latestState);
    }
  });

  shopBtn.addEventListener('click', async () => {
    audio.unlock();
    audio.playClick();
    shopFeedback.classList.add('hidden');
    renderShopList(latestState);
    openOverlay(shopModal);
    try {
      shopCatalog = await sdk.getCatalog();
      if (!shopModal.classList.contains('hidden')) {
        renderShopList(latestState);
      }
    } catch {
      // Keep cached prices
    }
  });

  shopCloseBtn.addEventListener('click', () => {
    audio.unlock();
    audio.playClick();
    closeOverlay(shopModal);
  });

  shopModal.addEventListener('click', (e) => {
    if (e.target === shopModal && !sdk._adBusy) {
      closeOverlay(shopModal);
    }
  });

  themesBtn.addEventListener('click', () => {
    audio.unlock();
    audio.playClick();
    renderThemesGrid(latestState);
    openOverlay(themesModal);
  });

  themesCloseBtn.addEventListener('click', () => {
    audio.unlock();
    audio.playClick();
    closeOverlay(themesModal);
  });

  themesModal.addEventListener('click', (e) => {
    if (e.target === themesModal && !sdk._adBusy) {
      closeOverlay(themesModal);
    }
  });

  langBtn.addEventListener('click', () => {
    audio.unlock();
    audio.playClick();
    const nextLang = cycleLang();
    updateLangUI(nextLang);
    game._persist();
  });

  soundBtn.addEventListener('click', () => {
    audio.unlock();
    audio.setMuted(!audio.muted);
    updateSoundUI();
    if (!audio.muted) audio.playClick();
    game._persist();
  });

  restartBtn.addEventListener('click', () => {
    audio.unlock();
    audio.playClick();
    game.restart({ showAd: true });
  });

  bombBtn.addEventListener('click', () => {
    audio.unlock();
    game.activateBomb();
  });

  boltBtn.addEventListener('click', () => {
    audio.unlock();
    game.activateBolt();
  });

  rerollBtn.addEventListener('click', () => {
    audio.unlock();
    game.activateReroll();
  });

  toolCancelBtn.addEventListener('click', () => {
    audio.unlock();
    game.cancelTool();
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

  winBonusBtn.addEventListener('click', () => {
    audio.unlock();
    game.nextLevel({ bonusBomb: true });
  });

  nextLevelBtn.addEventListener('click', () => {
    audio.unlock();
    audio.playClick();
    game.nextLevel({ bonusBomb: false });
  });

  const hasOpenOverlay = () =>
    !shopModal.classList.contains('hidden') ||
    !dailyModal.classList.contains('hidden') ||
    !themesModal.classList.contains('hidden');

  // Yandex Games compliance
  document.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('selectstart', (e) => e.preventDefault());

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      audio.setPaused(true);
      sdk.gameplayStop();
    } else if (!sdk._adBusy) {
      audio.setPaused(false);
      if (!hasOpenOverlay() && (game.playState === 'PLAYING' || game.playState === 'BOMB' || game.playState === 'BOLT')) {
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
        if (!hasOpenOverlay()) {
          game.resumeFromOverlay();
          if (game.playState === 'PLAYING' || game.playState === 'BOMB' || game.playState === 'BOLT') {
            sdk.gameplayStart();
          }
        }
      }
    }
  });

  game.start();
}

bootstrap();
