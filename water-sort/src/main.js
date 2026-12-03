import { SoundEngine } from './audio.js';
import { WaterSortGame } from './game.js';
import { applyTranslations, cycleLanguage, detectLanguage, getLanguage, setLanguage, t } from './i18n.js';
import { SHAPE_IDS, SHAPES, THEMES, THEME_IDS, applyDomTheme } from './themes.js';
import { SKU_DEFS, YandexSDK } from './yandex.js';

const SHOP_ICONS = {
  no_ads: '🚫',
  flasks_pack: '🧪',
  vip_themes: '👑'
};

const DAILY_REWARDS = [
  { flasks: 1, shuffles: 0, icon: '🧪' },
  { flasks: 0, shuffles: 1, icon: '🔀' },
  { flasks: 2, shuffles: 0, icon: '🧪' },
  { flasks: 1, shuffles: 1, icon: '✨' },
  { flasks: 2, shuffles: 1, icon: '🌟' },
  { flasks: 3, shuffles: 1, icon: '💎' },
  { flasks: 4, shuffles: 2, icon: '👑' }
];

const SHAPE_SVGS = {
  classic:
    '<svg viewBox="0 0 36 52" aria-hidden="true"><path d="M10 6H26V36A8 8 0 0 1 10 36Z"/><rect x="7" y="4" width="22" height="4" rx="2"/></svg>',
  potion:
    '<svg viewBox="0 0 36 52" aria-hidden="true"><path d="M13 6H23V16C23 22 31 24 31 34C31 43 25 48 18 48C11 48 5 43 5 34C5 24 13 22 13 16Z"/><rect x="10" y="4" width="16" height="4" rx="2"/></svg>',
  crystal:
    '<svg viewBox="0 0 36 52" aria-hidden="true"><path d="M13 6H23V13L29 19L24 41L18 48L12 41L7 19L13 13Z"/><rect x="10" y="4" width="16" height="4" rx="2"/></svg>',
  amphora:
    '<svg viewBox="0 0 36 52" aria-hidden="true"><path d="M11 6Q13 12 13 15C9 21 6 23 6 30C6 37 11 41 12 47Q18 49 24 47C25 41 30 37 30 30C30 23 27 21 23 15Q23 12 25 6Z"/><rect x="9" y="4" width="18" height="4" rx="2"/></svg>'
};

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
    unlockedThemes: Array.isArray(saved.unlockedThemes) ? saved.unlockedThemes.slice() : ['zen'],
    activeTheme: saved.activeTheme || 'zen',
    unlockedShapes: Array.isArray(saved.unlockedShapes) ? saved.unlockedShapes.slice() : ['classic'],
    activeShape: saved.activeShape || 'classic',
    noAds: Boolean(saved.noAds),
    vipThemesOwned: Boolean(saved.vipThemesOwned),
    extraFlaskInventory: saved.extraFlaskInventory,
    shuffleFreeLeft: saved.shuffleFreeLeft,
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
  let collectionTab = 'themes';
  let activePlayMs = 0;
  let activeSegmentStart = null;

  // DOM references
  const canvas = document.getElementById('game-canvas');
  const levelValEl = document.getElementById('level-value');
  const scoreValEl = document.getElementById('score-value');
  const tubesProgEl = document.getElementById('tubes-progress');
  const movesValEl = document.getElementById('moves-value');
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
  const btnFlask = document.getElementById('btn-flask');
  const badgeFlask = document.getElementById('badge-flask');
  const btnShuffle = document.getElementById('btn-shuffle');
  const badgeShuffle = document.getElementById('badge-shuffle');

  const levelWinModal = document.getElementById('levelwin-modal');
  const levelWinTitle = document.getElementById('levelwin-title');
  const levelWinSub = document.getElementById('levelwin-sub');
  const btnNextLevel = document.getElementById('btn-next-level');

  const themesModal = document.getElementById('themes-modal');
  const tabThemes = document.getElementById('tab-themes');
  const tabShapes = document.getElementById('tab-shapes');
  const themesGrid = document.getElementById('themes-grid');
  const shapesGrid = document.getElementById('shapes-grid');
  const btnThemesVip = document.getElementById('btn-themes-vip');
  const themesVipPrice = document.getElementById('themes-vip-price');

  const dailyRewardModal = document.getElementById('daily-reward-modal');
  const dailyGrid = document.getElementById('daily-grid');
  const dailyActions = document.getElementById('daily-actions');

  const shopModal = document.getElementById('shop-modal');
  const shopList = document.getElementById('shop-list');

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
    return [levelWinModal, themesModal, dailyRewardModal, shopModal, devAdModal, devIapModal].some(
      (m) => m && !m.classList.contains('hidden')
    );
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
    } else if (productId === 'flasks_pack') {
      state.extraFlaskInventory += 10;
    } else if (productId === 'vip_themes') {
      for (const tid of THEME_IDS) {
        if (!state.unlockedThemes.includes(tid)) {
          state.unlockedThemes.push(tid);
        }
      }
      for (const sid of SHAPE_IDS) {
        if (!state.unlockedShapes.includes(sid)) {
          state.unlockedShapes.push(sid);
        }
      }
      if (!state.vipThemesOwned) {
        state.vipThemesOwned = true;
        state.extraFlaskInventory += 5;
      }
    }
    persist();
    syncHud();
    if (!themesModal.classList.contains('hidden')) renderCollectionModal();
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

  game = new WaterSortGame(canvas, {
    audio,
    onHudChange: () => syncHud(),
    onFirstValidPour: () => {
      state.onboardingDone = true;
      syncOnboardingUi();
      persist();
    },
    onLevelWin: ({ level, moves, numColors, isDailyMode, dailyDate }) => {
      const parMoves = numColors * 4;
      const movesBonus = Math.max(10, 60 - Math.max(0, moves - parMoves) * 3);

      if (isDailyMode) {
        const firstDailyWin = state.dailyChallengeDate !== dailyDate;
        if (firstDailyWin) {
          state.dailyChallengeDate = dailyDate;
          state.extraFlaskInventory += 1;
          state.score += 250 + movesBonus;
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

      state.score += 100 + movesBonus;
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

      for (const sid of SHAPE_IDS) {
        const sh = SHAPES[sid];
        if (nextLevel >= sh.milestone && !state.unlockedShapes.includes(sid)) {
          state.unlockedShapes.push(sid);
          showToast(t('toastShapeUnlocked', { name: t(`shape_${sid}`) }));
        }
      }

      persist();
      sdk.submitScore(state.score);
      syncHud();

      if (levelWinTitle) levelWinTitle.textContent = t('levelWinTitle');
      if (levelWinSub) levelWinSub.textContent = t('levelWinSub', { moves, bonus: movesBonus });
      if (btnNextLevel) btnNextLevel.textContent = t('nextLevelBtn');
      levelWinModal.classList.remove('hidden');
      syncPauseState();

      // Platform review & shortcut prompts
      if (level >= 3 && !state.reviewPrompted) {
        state.reviewPrompted = true;
        persist();
        sdk.tryRequestReview();
      } else if (!state.shortcutPrompted && getActivePlayMs() >= 120000) {
        state.shortcutPrompted = true;
        persist();
        sdk.tryShowShortcut();
      }
    }
  });

  game.setTheme(state.activeTheme);
  game.setShape(state.activeShape);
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

  function syncHud() {
    if (levelValEl) {
      levelValEl.textContent = game.isDailyMode ? t('dailyLabel') : String(game.level);
    }
    if (scoreValEl) scoreValEl.textContent = String(state.score);
    if (tubesProgEl) tubesProgEl.textContent = `${game.getSolvedCount()} / ${game.numColors}`;
    if (movesValEl) movesValEl.textContent = String(game.moves);
    if (soundIconEl) soundIconEl.textContent = state.muted ? '🔇' : '🔊';
    if (noAdsPillEl) noAdsPillEl.classList.toggle('hidden', !state.noAds);

    const today = getTodayKey();
    const dailyCompletedToday = state.dailyChallengeDate === today;
    if (btnDailyChallenge) {
      btnDailyChallenge.classList.toggle('is-active', game.isDailyMode);
    }
    if (dailyDoneBadge) {
      dailyDoneBadge.classList.toggle('hidden', !dailyCompletedToday);
    }

    const rewardStatus = getDailyRewardStatus();
    if (btnDailyReward) {
      btnDailyReward.classList.toggle('is-pulsing', !rewardStatus.claimedToday);
    }
    if (dailyRewardDot) {
      dailyRewardDot.classList.toggle('hidden', rewardStatus.claimedToday);
    }

    syncOnboardingUi();

    const canUndo = game.canUndo();
    btnUndo.classList.toggle('is-disabled', !canUndo);
    if (game.undoFreeLeft > 0) {
      badgeUndo.textContent = String(game.undoFreeLeft);
      badgeUndo.classList.remove('is-ad');
    } else {
      badgeUndo.textContent = '▶ AD';
      badgeUndo.classList.add('is-ad');
    }

    const canFlask = game.canAddExtraFlask();
    btnFlask.classList.toggle('is-disabled', !canFlask);
    if (state.extraFlaskInventory > 0) {
      badgeFlask.textContent = String(state.extraFlaskInventory);
      badgeFlask.classList.remove('is-ad');
    } else {
      badgeFlask.textContent = '▶ AD';
      badgeFlask.classList.add('is-ad');
    }

    const canShuf = game.canShuffle();
    btnShuffle.classList.toggle('is-disabled', !canShuf);
    if (state.shuffleFreeLeft > 0) {
      badgeShuffle.textContent = String(state.shuffleFreeLeft);
      badgeShuffle.classList.remove('is-ad');
    } else {
      badgeShuffle.textContent = '▶ AD';
      badgeShuffle.classList.add('is-ad');
    }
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
    if (productId === 'vip_themes' && state.vipThemesOwned) return;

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
    if (rw.flasks > 0) parts.push(t('rewardFlaskShort', { n: rw.flasks * mult }));
    if (rw.shuffles > 0) parts.push(t('rewardShuffleShort', { n: rw.shuffles * mult }));
    return parts.join(' · ');
  }

  function claimDailyReward(multiplier = 1) {
    const status = getDailyRewardStatus();
    if (status.claimedToday) return;
    const reward = DAILY_REWARDS[status.activeIdx];
    if (!reward) return;

    state.extraFlaskInventory += reward.flasks * multiplier;
    state.shuffleFreeLeft += reward.shuffles * multiplier;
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

  function renderCollectionModal() {
    tabThemes.classList.toggle('is-active', collectionTab === 'themes');
    tabShapes.classList.toggle('is-active', collectionTab === 'shapes');
    themesGrid.classList.toggle('hidden', collectionTab !== 'themes');
    shapesGrid.classList.toggle('hidden', collectionTab !== 'shapes');

    if (collectionTab === 'themes') {
      renderThemesGrid();
    } else {
      renderShapesGrid();
    }

    if (btnThemesVip && themesVipPrice) {
      btnThemesVip.classList.toggle('hidden', state.vipThemesOwned);
      const vipItem = catalog.vip_themes;
      themesVipPrice.textContent = vipItem ? vipItem.price : `129 ${t('yanUnit')}`;
    }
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
          renderCollectionModal();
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
            renderCollectionModal();
            audio.playBooster();
            showToast(t('toastThemeUnlocked', { name: t(`theme_${id}`) }));
          });
        }
      });

      themesGrid.appendChild(card);
    }
  }

  function renderShapesGrid() {
    shapesGrid.innerHTML = '';
    for (const id of SHAPE_IDS) {
      const sh = SHAPES[id];
      const unlocked = state.unlockedShapes.includes(id);
      const active = state.activeShape === id;

      const card = document.createElement('button');
      card.type = 'button';
      card.className = `theme-item${active ? ' is-active' : ''}`;

      const preview = document.createElement('div');
      preview.className = 'shape-preview';
      preview.innerHTML = SHAPE_SVGS[id] || SHAPE_SVGS.classic;

      const nameEl = document.createElement('div');
      nameEl.className = 'theme-name';
      nameEl.textContent = t(`shape_${id}`);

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

      if (!unlocked && sh.milestone > 1) {
        const msEl = document.createElement('span');
        msEl.className = 'theme-milestone';
        msEl.textContent = t('themeMilestone', { lv: sh.milestone });
        meta.appendChild(msEl);
      }

      card.append(preview, nameEl, meta);
      card.addEventListener('click', () => {
        audio.unlock();
        if (unlocked) {
          state.activeShape = id;
          game.setShape(id);
          persist();
          renderCollectionModal();
          audio.playSelect();
        } else {
          runRewarded(() => {
            if (!state.unlockedShapes.includes(id)) {
              state.unlockedShapes.push(id);
            }
            state.activeShape = id;
            game.setShape(id);
            persist();
            renderCollectionModal();
            audio.playBooster();
            showToast(t('toastShapeUnlocked', { name: t(`shape_${id}`) }));
          });
        }
      });

      shapesGrid.appendChild(card);
    }
  }

  function renderShopModal() {
    shopList.innerHTML = '';
    for (const skuId of ['no_ads', 'flasks_pack', 'vip_themes']) {
      const item = catalog[skuId] || {
        id: skuId,
        price: `${SKU_DEFS[skuId].defaultPrice} ${t('yanUnit')}`
      };

      const owned =
        (skuId === 'no_ads' && state.noAds) ||
        (skuId === 'vip_themes' && state.vipThemesOwned);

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
    renderCollectionModal();
    themesModal.classList.remove('hidden');
    syncPauseState();
  });

  tabThemes.addEventListener('click', () => {
    audio.unlock();
    collectionTab = 'themes';
    renderCollectionModal();
  });

  tabShapes.addEventListener('click', () => {
    audio.unlock();
    collectionTab = 'shapes';
    renderCollectionModal();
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
    buyProduct('vip_themes');
  });

  document.getElementById('btn-lang').addEventListener('click', async () => {
    audio.unlock();
    state.lang = cycleLanguage();
    applyTranslations();
    catalog = await sdk.getCatalog();
    persist();
    syncHud();
    if (!themesModal.classList.contains('hidden')) renderCollectionModal();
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
    if (game.undoFreeLeft > 0) {
      game.undoFreeLeft--;
      game.performUndo();
      syncHud();
    } else {
      runRewarded(() => {
        game.performUndo();
        syncHud();
      });
    }
  });

  btnFlask.addEventListener('click', () => {
    audio.unlock();
    if (!game.canAddExtraFlask()) {
      audio.playInvalid();
      showToast(t('toastMaxFlasks'));
      return;
    }
    if (state.extraFlaskInventory > 0) {
      state.extraFlaskInventory--;
      game.addExtraFlask();
      persist();
      syncHud();
      showToast(t('toastFlaskAdded'));
    } else {
      runRewarded(() => {
        game.addExtraFlask();
        syncHud();
        showToast(t('toastFlaskAdded'));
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
    if (state.shuffleFreeLeft > 0) {
      state.shuffleFreeLeft--;
      game.performShuffle();
      persist();
      syncHud();
      showToast(t('toastShuffled'));
    } else {
      runRewarded(() => {
        game.performShuffle();
        syncHud();
        showToast(t('toastShuffled'));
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
      state.extraFlaskInventory += 1;
      persist();
      levelWinModal.classList.add('hidden');
      game.loadLevel(state.level);
      syncHud();
      showToast(t('toastFlaskAdded'));
      syncPauseState();
    });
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
    if (document.hidden) {
      syncPauseState();
    } else if (!sdk._adBusy) {
      syncPauseState();
    }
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
