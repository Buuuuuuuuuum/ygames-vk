import { SoundEngine } from './audio.js';
import { TileMatchGame } from './game.js';
import { applyTranslations, cycleLanguage, detectLanguage, getLanguage, setLanguage, t } from './i18n.js';
import { THEMES, THEME_IDS, applyDomTheme } from './themes.js';
import { SKU_DEFS, YandexSDK } from './yandex.js';

const SHOP_ICONS = {
  no_ads: '🚫',
  boosters_pack: '🧲',
  all_themes: '👑'
};

const DAILY_REWARDS = [
  { undo: 1, magnet: 0, shuffle: 0, icon: '↩️' },
  { undo: 0, magnet: 1, shuffle: 0, icon: '🧲' },
  { undo: 1, magnet: 0, shuffle: 1, icon: '🔀' },
  { undo: 1, magnet: 1, shuffle: 0, icon: '✨' },
  { undo: 2, magnet: 1, shuffle: 1, icon: '🌟' },
  { undo: 2, magnet: 2, shuffle: 1, icon: '💎' },
  { undo: 3, magnet: 3, shuffle: 2, icon: '👑' }
];

function formatDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getTodayKey() {
  return formatDateKey(new Date());
}

function getYesterdayKey() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return formatDateKey(d);
}

async function bootstrap() {
  const sdk = new YandexSDK();
  const audio = new SoundEngine();

  await sdk.init();
  const saved = await sdk.loadData();

  const initialLang = sdk.lang
    ? detectLanguage(sdk.lang)
    : saved.lang || detectLanguage(null);
  setLanguage(initialLang);
  applyTranslations();

  const state = {
    level: saved.level,
    highestLevel: saved.highestLevel,
    score: saved.score,
    unlockedThemes: Array.isArray(saved.unlockedThemes) ? saved.unlockedThemes.slice() : ['sakura'],
    activeTheme: saved.activeTheme || 'sakura',
    noAds: Boolean(saved.noAds),
    allThemesOwned: Boolean(saved.allThemesOwned),
    undoInventory: saved.undoInventory,
    magnetInventory: saved.magnetInventory,
    shuffleInventory: saved.shuffleInventory,
    dailyChallengeDate: saved.dailyChallengeDate || '',
    dailyLastClaimDate: saved.dailyLastClaimDate || '',
    dailyStreak: saved.dailyStreak || 0,
    reviewPrompted: Boolean(saved.reviewPrompted),
    shortcutPrompted: Boolean(saved.shortcutPrompted),
    onboardingDone: Boolean(saved.onboardingDone),
    lang: initialLang,
    muted: Boolean(saved.muted)
  };

  sdk.noAds = state.noAds;
  audio.setMuted(state.muted);
  applyDomTheme(state.activeTheme);

  let catalog = await sdk.getCatalog();
  let lifecyclePaused = false;
  let toastTimer = 0;
  let activePlayMs = 0;
  let activeSegmentStart = null;

  // DOM references
  const canvas = document.getElementById('game-canvas');
  const levelValEl = document.getElementById('level-value');
  const scoreValEl = document.getElementById('score-value');
  const tilesLeftValEl = document.getElementById('tiles-left-value');
  const comboValEl = document.getElementById('combo-value');
  const noAdsPillEl = document.getElementById('noads-pill');
  const soundIconEl = document.getElementById('sound-icon');
  const toastEl = document.getElementById('toast');
  const onboardingHintEl = document.getElementById('onboarding-hint');

  const btnDailyReward = document.getElementById('btn-daily-reward');
  const dailyRewardDot = document.getElementById('daily-reward-dot');
  const btnDailyChallenge = document.getElementById('btn-daily-challenge');
  const dailyDoneBadge = document.getElementById('daily-done-badge');

  const btnUndo = document.getElementById('btn-undo');
  const badgeUndo = document.getElementById('badge-undo');
  const btnMagnet = document.getElementById('btn-magnet');
  const badgeMagnet = document.getElementById('badge-magnet');
  const btnShuffle = document.getElementById('btn-shuffle');
  const badgeShuffle = document.getElementById('badge-shuffle');

  const levelWinModal = document.getElementById('levelwin-modal');
  const levelWinTitle = document.getElementById('levelwin-title');
  const levelWinSub = document.getElementById('levelwin-sub');
  const btnNextLevel = document.getElementById('btn-next-level');

  const levelLoseModal = document.getElementById('levellose-modal');
  const btnRevive = document.getElementById('btn-revive');
  const btnLoseRestart = document.getElementById('btn-lose-restart');

  const themesModal = document.getElementById('themes-modal');
  const themesGrid = document.getElementById('themes-grid');
  const btnThemesVip = document.getElementById('btn-themes-vip');
  const themesVipPrice = document.getElementById('themes-vip-price');

  const dailyRewardModal = document.getElementById('daily-reward-modal');
  const dailyGrid = document.getElementById('daily-grid');
  const dailyActions = document.getElementById('daily-actions');

  const shopModal = document.getElementById('shop-modal');
  const shopList = document.getElementById('shop-list');

  const tutorialModal = document.getElementById('tutorial-modal');
  const devAdModal = document.getElementById('dev-ad-modal');
  const devIapModal = document.getElementById('dev-iap-modal');

  const persist = () => {
    sdk.saveData(state);
  };

  const showToast = (msg) => {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.add('hidden');
    }, 2400);
  };

  const hasBlockingModal = () => {
    return [
      levelWinModal,
      levelLoseModal,
      themesModal,
      dailyRewardModal,
      shopModal,
      tutorialModal,
      devAdModal,
      devIapModal
    ].some((m) => m && !m.classList.contains('hidden'));
  };

  const getActivePlayMs = () => {
    return activePlayMs + (activeSegmentStart !== null ? performance.now() - activeSegmentStart : 0);
  };

  let game = null;

  const syncPauseState = () => {
    const shouldPause = document.hidden || sdk._adBusy || hasBlockingModal() || lifecyclePaused;
    audio.setPaused(shouldPause);
    if (game) game.setPaused(shouldPause);
    if (shouldPause) {
      if (activeSegmentStart !== null) {
        activePlayMs += performance.now() - activeSegmentStart;
        activeSegmentStart = null;
      }
      sdk.gameplayStop();
    } else {
      if (activeSegmentStart === null) {
        activeSegmentStart = performance.now();
      }
      sdk.gameplayStart();
    }
  };

  const grantPurchase = async (productId) => {
    if (productId === 'no_ads') {
      state.noAds = true;
      sdk.noAds = true;
    } else if (productId === 'boosters_pack') {
      state.undoInventory += 5;
      state.magnetInventory += 5;
      state.shuffleInventory += 5;
    } else if (productId === 'all_themes') {
      for (const tid of THEME_IDS) {
        if (!state.unlockedThemes.includes(tid)) {
          state.unlockedThemes.push(tid);
        }
      }
      if (!state.allThemesOwned) {
        state.allThemesOwned = true;
        state.undoInventory += 3;
        state.magnetInventory += 3;
        state.shuffleInventory += 3;
      }
    }
    persist();
    syncHud();
    if (!themesModal.classList.contains('hidden')) renderThemesGrid();
    if (!shopModal.classList.contains('hidden')) renderShopModal();
  };

  await sdk.restorePurchases(async (productId) => {
    await grantPurchase(productId);
  });

  function syncOnboardingUi() {
    if (!game) return;
    const active = !state.onboardingDone && !game.isDailyMode && game.level === 1 && game.moves === 0;
    game.setShowOnboarding(active);
    if (onboardingHintEl) {
      onboardingHintEl.classList.toggle('hidden', !active);
    }
  }

  game = new TileMatchGame(canvas, {
    audio,
    getLabel: (key, vars) => t(key, vars),
    onHudChange: () => syncHud(),
    onFirstPick: () => {
      state.onboardingDone = true;
      syncOnboardingUi();
      persist();
    },
    onLevelWin: ({ level, moves, levelScore, isDailyMode, dailyDate }) => {
      const bonus = Math.max(15, 75 - Math.max(0, moves - level * 3));

      if (isDailyMode) {
        const firstDailyWin = state.dailyChallengeDate !== dailyDate;
        if (firstDailyWin) {
          state.dailyChallengeDate = dailyDate;
          state.magnetInventory += 1;
          state.shuffleInventory += 1;
          state.score += Math.max(150, levelScore) + bonus;
          showToast(t('toastDailyComplete'));
        } else {
          showToast(t('toastDailyReplay'));
        }
        persist();
        sdk.submitScore(state.score);
        syncHud();

        if (levelWinTitle) levelWinTitle.textContent = t('dailyWinTitle');
        if (levelWinSub) levelWinSub.textContent = t('dailyWinSub', { moves });
        if (btnNextLevel) btnNextLevel.textContent = t('backToLevelsBtn');
        levelWinModal.classList.remove('hidden');
        syncPauseState();
        return;
      }

      state.score += Math.max(80, levelScore) + bonus;
      const nextLevel = level + 1;
      state.level = nextLevel;
      state.highestLevel = Math.max(state.highestLevel, nextLevel);
      state.onboardingDone = true;

      for (const tid of THEME_IDS) {
        const th = THEMES[tid];
        if (nextLevel >= th.milestone && !state.unlockedThemes.includes(tid)) {
          state.unlockedThemes.push(tid);
          showToast(t('toastThemeUnlocked', { name: t(`theme_${tid}`) }));
        }
      }

      persist();
      sdk.submitScore(state.score);
      syncHud();

      if (levelWinTitle) levelWinTitle.textContent = t('levelWinTitle');
      if (levelWinSub) levelWinSub.textContent = t('levelWinSub', { moves, bonus });
      if (btnNextLevel) btnNextLevel.textContent = t('nextLevelBtn');
      levelWinModal.classList.remove('hidden');
      syncPauseState();

      if (level >= 3 && !state.reviewPrompted) {
        state.reviewPrompted = true;
        persist();
        sdk.tryRequestReview();
      } else if (!state.shortcutPrompted && getActivePlayMs() >= 120000) {
        state.shortcutPrompted = true;
        persist();
        sdk.tryShowShortcut();
      }
    },
    onLevelLose: ({ canRevive }) => {
      if (btnRevive) {
        btnRevive.disabled = !canRevive;
        btnRevive.classList.toggle('hidden', !canRevive);
      }
      levelLoseModal.classList.remove('hidden');
      syncPauseState();
    }
  });

  game.setTheme(state.activeTheme);
  game.loadLevel(state.level);
  game.start();

  function getDailyRewardStatus() {
    const today = getTodayKey();
    const claimedToday = state.dailyLastClaimDate === today;
    if (claimedToday) {
      const lastIdx = (state.dailyStreak + 6) % 7;
      return { today, claimedToday: true, activeIdx: lastIdx };
    }
    const consecutive = state.dailyLastClaimDate === getYesterdayKey();
    const activeIdx = consecutive ? state.dailyStreak % 7 : 0;
    return { today, claimedToday: false, activeIdx };
  }

  function updateBoosterBadge(btn, badgeEl, count, canUse) {
    btn.classList.toggle('is-disabled', !canUse);
    if (count > 0) {
      badgeEl.textContent = String(count);
      badgeEl.classList.remove('is-ad');
    } else {
      badgeEl.textContent = '▶ AD';
      badgeEl.classList.add('is-ad');
    }
  }

  function syncHud() {
    if (levelValEl) {
      levelValEl.textContent = game.isDailyMode ? t('dailyLabel') : String(game.level);
    }
    if (scoreValEl) scoreValEl.textContent = String(state.score);
    if (tilesLeftValEl) tilesLeftValEl.textContent = String(game.getRemainingTileCount());
    if (comboValEl) comboValEl.textContent = `×${game.getComboMultiplier()}`;
    if (soundIconEl) soundIconEl.textContent = state.muted ? '🔇' : '🔊';
    if (noAdsPillEl) noAdsPillEl.classList.toggle('hidden', !state.noAds);

    const today = getTodayKey();
    if (btnDailyChallenge) {
      btnDailyChallenge.classList.toggle('is-active', game.isDailyMode);
    }
    if (dailyDoneBadge) {
      dailyDoneBadge.classList.toggle('hidden', state.dailyChallengeDate !== today);
    }

    const rewardStatus = getDailyRewardStatus();
    if (btnDailyReward) {
      btnDailyReward.classList.toggle('is-pulsing', !rewardStatus.claimedToday);
    }
    if (dailyRewardDot) {
      dailyRewardDot.classList.toggle('hidden', rewardStatus.claimedToday);
    }

    syncOnboardingUi();

    updateBoosterBadge(btnUndo, badgeUndo, state.undoInventory, game.canUndo());
    updateBoosterBadge(btnMagnet, badgeMagnet, state.magnetInventory, game.canMagnet());
    updateBoosterBadge(btnShuffle, badgeShuffle, state.shuffleInventory, game.canShuffle());
  }

  function runRewarded(onReward) {
    return sdk.showRewarded({
      onOpen: () => syncPauseState(),
      onRewarded: () => onReward?.(),
      onClose: () => syncPauseState()
    });
  }

  function runInterstitial() {
    if (state.noAds || sdk.noAds) return Promise.resolve(false);
    return sdk.showInterstitial({
      onOpen: () => syncPauseState(),
      onClose: () => syncPauseState()
    });
  }

  async function buyProduct(productId) {
    const def = SKU_DEFS[productId];
    if (!def) return;
    if (productId === 'no_ads' && state.noAds) return;
    if (productId === 'all_themes' && state.allThemesOwned) return;

    const item = catalog[productId] || {
      id: productId,
      price: `${def.defaultPrice} ${t('yanUnit')}`
    };

    const res = await sdk.purchase(productId, {
      consumable: def.consumable,
      title: t(`sku_${productId}_title`),
      priceText: item.price,
      onOpen: () => syncPauseState(),
      onGrant: async () => {
        await grantPurchase(productId);
      },
      onClose: () => syncPauseState()
    });

    if (res.ok) {
      audio.playBooster();
      showToast(t('toastPurchaseOk'));
    } else if (res.cancelled) {
      showToast(t('toastPurchaseCancel'));
    }
  }

  function formatRewardText(rw, mult = 1) {
    const parts = [];
    if (rw.undo > 0) parts.push(t('rewardUndoShort', { n: rw.undo * mult }));
    if (rw.magnet > 0) parts.push(t('rewardMagnetShort', { n: rw.magnet * mult }));
    if (rw.shuffle > 0) parts.push(t('rewardShuffleShort', { n: rw.shuffle * mult }));
    return parts.join(' · ');
  }

  function claimDailyReward(multiplier = 1) {
    const status = getDailyRewardStatus();
    if (status.claimedToday) return;
    const reward = DAILY_REWARDS[status.activeIdx];
    if (!reward) return;

    state.undoInventory += reward.undo * multiplier;
    state.magnetInventory += reward.magnet * multiplier;
    state.shuffleInventory += reward.shuffle * multiplier;
    state.dailyLastClaimDate = status.today;
    state.dailyStreak = (status.activeIdx + 1) % 7;

    persist();
    syncHud();
    renderDailyRewardModal();
    audio.playLevelWin();
    showToast(t('toastDailyReward', { d: status.activeIdx + 1 }));
  }

  function renderDailyRewardModal() {
    const status = getDailyRewardStatus();
    dailyGrid.innerHTML = '';

    DAILY_REWARDS.forEach((rw, idx) => {
      const card = document.createElement('div');
      const isClaimed = status.claimedToday ? idx <= status.activeIdx : idx < status.activeIdx;
      const isCurrent = !status.claimedToday && idx === status.activeIdx;

      card.className = `daily-day${idx === 6 ? ' is-day7' : ''}${isClaimed ? ' is-claimed' : ''}${isCurrent ? ' is-current' : ''}`;

      const dayNum = document.createElement('div');
      dayNum.className = 'daily-day-num';
      dayNum.textContent = t('dayLabel', { d: idx + 1 });

      const icon = document.createElement('div');
      icon.className = 'daily-day-icon';
      icon.textContent = rw.icon;

      const rewardTxt = document.createElement('div');
      rewardTxt.className = 'daily-day-reward';
      rewardTxt.textContent = formatRewardText(rw, 1);

      card.append(dayNum, icon, rewardTxt);

      if (isClaimed) {
        const st = document.createElement('div');
        st.className = 'daily-day-status';
        st.textContent = '✓';
        card.appendChild(st);
      }

      dailyGrid.appendChild(card);
    });

    dailyActions.classList.toggle('hidden', status.claimedToday);
  }

  function renderThemesGrid() {
    themesGrid.innerHTML = '';
    for (const id of THEME_IDS) {
      const th = THEMES[id];
      const unlocked = state.unlockedThemes.includes(id);
      const active = state.activeTheme === id;

      const card = document.createElement('button');
      card.type = 'button';
      card.className = `theme-item${active ? ' is-active' : ''}`;

      const swatches = document.createElement('div');
      swatches.className = 'theme-swatches';
      for (const hex of th.swatches) {
        const dot = document.createElement('span');
        dot.className = 'theme-swatch';
        dot.style.background = hex;
        swatches.appendChild(dot);
      }

      const nameEl = document.createElement('div');
      nameEl.className = 'theme-name';
      nameEl.textContent = t(`theme_${id}`);

      const meta = document.createElement('div');
      meta.className = 'theme-meta';

      const statusEl = document.createElement('span');
      if (active) {
        statusEl.className = 'theme-status status-active';
        statusEl.textContent = t('themeActive');
      } else if (unlocked) {
        statusEl.className = 'theme-status status-owned';
        statusEl.textContent = t('themeOwned');
      } else {
        statusEl.className = 'theme-status status-ad';
        statusEl.textContent = `▶ AD · ${t('themeUnlockAd')}`;
      }
      meta.appendChild(statusEl);

      if (!unlocked && th.milestone > 1) {
        const msEl = document.createElement('span');
        msEl.className = 'theme-milestone';
        msEl.textContent = t('themeMilestone', { lv: th.milestone });
        meta.appendChild(msEl);
      }

      card.append(swatches, nameEl, meta);
      card.addEventListener('click', () => {
        audio.unlock();
        if (unlocked) {
          state.activeTheme = id;
          applyDomTheme(id);
          game.setTheme(id);
          persist();
          renderThemesGrid();
          audio.playSelect();
        } else {
          runRewarded(() => {
            if (!state.unlockedThemes.includes(id)) {
              state.unlockedThemes.push(id);
            }
            state.activeTheme = id;
            applyDomTheme(id);
            game.setTheme(id);
            persist();
            renderThemesGrid();
            audio.playBooster();
            showToast(t('toastThemeUnlocked', { name: t(`theme_${id}`) }));
          });
        }
      });

      themesGrid.appendChild(card);
    }

    if (btnThemesVip && themesVipPrice) {
      btnThemesVip.classList.toggle('hidden', state.allThemesOwned);
      const vipItem = catalog.all_themes;
      themesVipPrice.textContent = vipItem ? vipItem.price : `129 ${t('yanUnit')}`;
    }
  }

  function renderShopModal() {
    shopList.innerHTML = '';
    for (const skuId of ['no_ads', 'boosters_pack', 'all_themes']) {
      const item = catalog[skuId] || {
        id: skuId,
        price: `${SKU_DEFS[skuId].defaultPrice} ${t('yanUnit')}`
      };

      const owned =
        (skuId === 'no_ads' && state.noAds) ||
        (skuId === 'all_themes' && state.allThemesOwned);

      const row = document.createElement('div');
      row.className = 'shop-item';

      const icon = document.createElement('div');
      icon.className = 'shop-item-icon';
      icon.textContent = SHOP_ICONS[skuId] || '💎';

      const info = document.createElement('div');
      info.className = 'shop-item-info';

      const title = document.createElement('div');
      title.className = 'shop-item-title';
      title.textContent = t(`sku_${skuId}_title`);

      const desc = document.createElement('div');
      desc.className = 'shop-item-desc';
      desc.textContent = t(`sku_${skuId}_desc`);

      info.append(title, desc);

      const buyBtn = document.createElement('button');
      buyBtn.type = 'button';
      buyBtn.className = `shop-buy-btn${owned ? ' is-owned' : ''}`;
      buyBtn.disabled = owned;
      buyBtn.textContent = owned ? t('ownedBtn') : item.price;

      if (!owned) {
        buyBtn.addEventListener('click', () => {
          audio.unlock();
          buyProduct(skuId);
        });
      }

      row.append(icon, info, buyBtn);
      shopList.appendChild(row);
    }
  }

  // Daily Reward Modal wiring
  btnDailyReward.addEventListener('click', () => {
    audio.unlock();
    renderDailyRewardModal();
    dailyRewardModal.classList.remove('hidden');
    syncPauseState();
  });

  document.getElementById('btn-daily-close').addEventListener('click', () => {
    dailyRewardModal.classList.add('hidden');
    syncPauseState();
  });

  dailyRewardModal.addEventListener('click', (e) => {
    if (e.target === dailyRewardModal) {
      dailyRewardModal.classList.add('hidden');
      syncPauseState();
    }
  });

  document.getElementById('btn-daily-claim').addEventListener('click', () => {
    audio.unlock();
    claimDailyReward(1);
  });

  document.getElementById('btn-daily-claim-x2').addEventListener('click', () => {
    audio.unlock();
    runRewarded(() => {
      claimDailyReward(2);
    });
  });

  // Daily Challenge toggle
  btnDailyChallenge.addEventListener('click', () => {
    audio.unlock();
    if (game.isDailyMode) {
      game.loadLevel(state.level);
    } else {
      game.loadDailyChallenge(getTodayKey());
    }
    syncHud();
  });

  // Top HUD Buttons
  document.getElementById('btn-shop').addEventListener('click', async () => {
    audio.unlock();
    catalog = await sdk.getCatalog();
    renderShopModal();
    shopModal.classList.remove('hidden');
    syncPauseState();
  });

  document.getElementById('btn-shop-close').addEventListener('click', () => {
    shopModal.classList.add('hidden');
    syncPauseState();
  });

  shopModal.addEventListener('click', (e) => {
    if (e.target === shopModal) {
      shopModal.classList.add('hidden');
      syncPauseState();
    }
  });

  document.getElementById('btn-themes').addEventListener('click', async () => {
    audio.unlock();
    catalog = await sdk.getCatalog();
    renderThemesGrid();
    themesModal.classList.remove('hidden');
    syncPauseState();
  });

  document.getElementById('btn-themes-close').addEventListener('click', () => {
    themesModal.classList.add('hidden');
    syncPauseState();
  });

  themesModal.addEventListener('click', (e) => {
    if (e.target === themesModal) {
      themesModal.classList.add('hidden');
      syncPauseState();
    }
  });

  btnThemesVip.addEventListener('click', () => {
    audio.unlock();
    buyProduct('all_themes');
  });

  document.getElementById('btn-tutorial').addEventListener('click', () => {
    audio.unlock();
    tutorialModal.classList.remove('hidden');
    syncPauseState();
  });

  const closeTutorial = () => {
    tutorialModal.classList.add('hidden');
    syncPauseState();
  };

  document.getElementById('btn-tutorial-close').addEventListener('click', closeTutorial);
  document.getElementById('btn-tutorial-ok').addEventListener('click', closeTutorial);
  tutorialModal.addEventListener('click', (e) => {
    if (e.target === tutorialModal) closeTutorial();
  });

  document.getElementById('btn-lang').addEventListener('click', async () => {
    audio.unlock();
    state.lang = cycleLanguage();
    applyTranslations();
    catalog = await sdk.getCatalog();
    persist();
    syncHud();
    if (!themesModal.classList.contains('hidden')) renderThemesGrid();
    if (!shopModal.classList.contains('hidden')) renderShopModal();
    if (!dailyRewardModal.classList.contains('hidden')) renderDailyRewardModal();
  });

  document.getElementById('btn-sound').addEventListener('click', () => {
    state.muted = !state.muted;
    audio.setMuted(state.muted);
    if (!state.muted) audio.unlock();
    persist();
    syncHud();
  });

  document.getElementById('btn-restart').addEventListener('click', async () => {
    audio.unlock();
    await runInterstitial();
    game.restartLevel();
    syncHud();
    syncPauseState();
  });

  // Bottom Boosters
  btnUndo.addEventListener('click', () => {
    audio.unlock();
    if (!game.canUndo()) {
      audio.playInvalid();
      showToast(t('toastUndoEmpty'));
      return;
    }
    if (state.undoInventory > 0) {
      if (game.performUndo()) {
        state.undoInventory--;
        persist();
        syncHud();
      }
    } else {
      runRewarded(() => {
        game.performUndo();
        syncHud();
      });
    }
  });

  btnMagnet.addEventListener('click', () => {
    audio.unlock();
    if (!game.canMagnet()) {
      audio.playInvalid();
      showToast(t('toastMagnetEmpty'));
      return;
    }
    if (state.magnetInventory > 0) {
      if (game.performMagnet()) {
        state.magnetInventory--;
        persist();
        syncHud();
        showToast(t('toastMagnetUsed'));
      }
    } else {
      runRewarded(() => {
        if (game.performMagnet()) {
          showToast(t('toastMagnetUsed'));
        }
        syncHud();
      });
    }
  });

  btnShuffle.addEventListener('click', () => {
    audio.unlock();
    if (!game.canShuffle()) {
      audio.playInvalid();
      showToast(t('toastNothingToShuffle'));
      return;
    }
    if (state.shuffleInventory > 0) {
      if (game.performShuffle()) {
        state.shuffleInventory--;
        persist();
        syncHud();
        showToast(t('toastShuffled'));
      }
    } else {
      runRewarded(() => {
        if (game.performShuffle()) {
          showToast(t('toastShuffled'));
        }
        syncHud();
      });
    }
  });

  // Level Win Modal Actions
  btnNextLevel.addEventListener('click', async () => {
    audio.unlock();
    levelWinModal.classList.add('hidden');
    await runInterstitial();
    game.loadLevel(state.level);
    syncHud();
    syncPauseState();
  });

  document.getElementById('btn-win-bonus').addEventListener('click', () => {
    audio.unlock();
    runRewarded(() => {
      state.magnetInventory += 1;
      persist();
      levelWinModal.classList.add('hidden');
      game.loadLevel(state.level);
      syncHud();
      syncPauseState();
    });
  });

  // Level Lose Modal Actions
  btnRevive.addEventListener('click', () => {
    audio.unlock();
    if (!game.canRevive()) {
      audio.playInvalid();
      return;
    }
    runRewarded(() => {
      if (game.reviveFromLose()) {
        levelLoseModal.classList.add('hidden');
        showToast(t('toastRevived'));
        syncHud();
      }
      syncPauseState();
    });
  });

  btnLoseRestart.addEventListener('click', async () => {
    audio.unlock();
    levelLoseModal.classList.add('hidden');
    await runInterstitial();
    game.restartLevel();
    syncHud();
    syncPauseState();
  });

  // Keyboard navigation
  window.addEventListener('keydown', (e) => {
    if (hasBlockingModal() || game.paused) return;
    game.handleKeyDown(e);
  });

  // Lifecycle & Platform Events
  sdk.bindLifecycleEvents({
    onPause: () => {
      lifecyclePaused = true;
      syncPauseState();
    },
    onResume: () => {
      lifecyclePaused = false;
      syncPauseState();
    }
  });

  document.addEventListener('visibilitychange', () => {
    syncPauseState();
  });

  window.addEventListener('resize', () => {
    game.resize();
  });

  window.addEventListener('contextmenu', (e) => {
    e.preventDefault();
  });

  syncHud();
  sdk.loadingReady();
  syncPauseState();
  if (getLanguage() !== initialLang) {
    setLanguage(initialLang);
    applyTranslations();
  }
}

bootstrap();
