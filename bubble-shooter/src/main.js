import { SoundEngine } from './audio.js';
import { BubbleShooterGame } from './game.js';
import { applyTranslations, cycleLanguage, detectLanguage, getLanguage, setLanguage, t } from './i18n.js';
import { THEMES, THEME_IDS, applyDomTheme } from './themes.js';
import { SKU_DEFS, YandexSDK } from './yandex.js';

const SHOP_ICONS = {
  no_ads: '🚫',
  boosters_pack: '🔥',
  all_themes: '👑'
};

const BOOSTER_I18N = {
  fireball: 'boosterFireball',
  rainbow: 'boosterRainbow',
  laser: 'boosterLaser'
};

const DAILY_REWARDS = [
  { fireball: 1, rainbow: 0, laser: 0, icon: '🔥' },
  { fireball: 0, rainbow: 1, laser: 0, icon: '🌈' },
  { fireball: 0, rainbow: 0, laser: 1, icon: '⚡' },
  { fireball: 1, rainbow: 1, laser: 0, icon: '✨' },
  { fireball: 1, rainbow: 1, laser: 1, icon: '🌟' },
  { fireball: 2, rainbow: 2, laser: 1, icon: '💎' },
  { fireball: 3, rainbow: 2, laser: 2, icon: '👑' }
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
    levelStars: saved.levelStars && typeof saved.levelStars === 'object' ? { ...saved.levelStars } : {},
    unlockedThemes: Array.isArray(saved.unlockedThemes) ? saved.unlockedThemes.slice() : ['cyber'],
    activeTheme: saved.activeTheme || 'cyber',
    noAds: Boolean(saved.noAds),
    allThemesOwned: Boolean(saved.allThemesOwned),
    boosters: {
      fireball: saved.boosters?.fireball ?? 2,
      rainbow: saved.boosters?.rainbow ?? 2,
      laser: saved.boosters?.laser ?? 1
    },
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
  const shotsPillEl = document.getElementById('shots-pill');
  const shotsValEl = document.getElementById('shots-value');
  const starBarFill = document.getElementById('star-bar-fill');
  const hudStars = [
    document.getElementById('hud-star-1'),
    document.getElementById('hud-star-2'),
    document.getElementById('hud-star-3')
  ];
  const noAdsPillEl = document.getElementById('noads-pill');
  const soundIconEl = document.getElementById('sound-icon');
  const toastEl = document.getElementById('toast');
  const onboardingHintEl = document.getElementById('onboarding-hint');

  const btnDailyReward = document.getElementById('btn-daily-reward');
  const dailyRewardDot = document.getElementById('daily-reward-dot');
  const btnDailyChallenge = document.getElementById('btn-daily-challenge');
  const dailyDoneBadge = document.getElementById('daily-done-badge');

  const btnSwap = document.getElementById('btn-swap');
  const btnFireball = document.getElementById('btn-fireball');
  const badgeFireball = document.getElementById('badge-fireball');
  const btnRainbow = document.getElementById('btn-rainbow');
  const badgeRainbow = document.getElementById('badge-rainbow');
  const btnLaser = document.getElementById('btn-laser');
  const badgeLaser = document.getElementById('badge-laser');

  const levelWinModal = document.getElementById('levelwin-modal');
  const winStarsEl = document.getElementById('win-stars');
  const levelWinTitle = document.getElementById('levelwin-title');
  const levelWinSub = document.getElementById('levelwin-sub');
  const btnNextLevel = document.getElementById('btn-next-level');

  const gameOverModal = document.getElementById('gameover-modal');
  const gameOverTitle = document.getElementById('gameover-title');
  const gameOverSub = document.getElementById('gameover-sub');
  const btnRevive = document.getElementById('btn-revive');
  const btnGameOverRestart = document.getElementById('btn-gameover-restart');

  const themesModal = document.getElementById('themes-modal');
  const themesGrid = document.getElementById('themes-grid');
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
    return [
      levelWinModal,
      gameOverModal,
      themesModal,
      dailyRewardModal,
      shopModal,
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
      state.boosters.fireball += 5;
      state.boosters.rainbow += 5;
      state.boosters.laser += 5;
    } else if (productId === 'all_themes') {
      for (const tid of THEME_IDS) {
        if (!state.unlockedThemes.includes(tid)) {
          state.unlockedThemes.push(tid);
        }
      }
      if (!state.allThemesOwned) {
        state.allThemesOwned = true;
        state.boosters.fireball += 2;
        state.boosters.rainbow += 2;
        state.boosters.laser += 2;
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
    const active = !state.onboardingDone && !game.isDailyMode && game.level === 1 && game.shotsFired === 0;
    game.setShowOnboarding(active);
    if (onboardingHintEl) {
      onboardingHintEl.classList.toggle('hidden', !active);
    }
  }

  game = new BubbleShooterGame(canvas, {
    audio,
    onHudChange: () => syncHud(),
    onBoosterConsumed: (kind) => {
      if (state.boosters[kind] > 0) {
        state.boosters[kind]--;
        persist();
        syncHud();
      }
    },
    onFirstShot: () => {
      state.onboardingDone = true;
      syncOnboardingUi();
      persist();
    },
    onLevelWin: ({ level, score, shotsBonus, stars, isDailyMode, dailyDate }) => {
      if (winStarsEl) {
        const starNodes = winStarsEl.querySelectorAll('.win-star');
        starNodes.forEach((node, idx) => {
          node.classList.toggle('is-lit', idx < stars);
        });
      }

      if (isDailyMode) {
        const firstDailyWin = state.dailyChallengeDate !== dailyDate;
        if (firstDailyWin) {
          state.dailyChallengeDate = dailyDate;
          state.boosters.fireball += 1;
          state.boosters.rainbow += 1;
          state.score += Math.max(200, score);
          showToast(t('toastDailyComplete'));
        } else {
          showToast(t('toastDailyReplay'));
        }
        persist();
        sdk.submitScore(state.score);
        syncHud();

        if (levelWinTitle) levelWinTitle.textContent = t('dailyWinTitle');
        if (levelWinSub) levelWinSub.textContent = t('dailyWinSub', { score });
        if (btnNextLevel) btnNextLevel.textContent = t('backToLevelsBtn');
        levelWinModal.classList.remove('hidden');
        syncPauseState();
        return;
      }

      state.score += score;
      state.levelStars[level] = Math.max(state.levelStars[level] || 0, stars);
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
      if (levelWinSub) levelWinSub.textContent = t('levelWinSub', { score, bonus: shotsBonus });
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
    onGameOver: ({ reason, score, bubblesLeft }) => {
      if (gameOverTitle) {
        gameOverTitle.textContent = reason === 'danger' ? t('gameOverDangerTitle') : t('gameOverShotsTitle');
      }
      if (gameOverSub) {
        gameOverSub.textContent = t('gameOverSub', { score, left: bubblesLeft });
      }
      gameOverModal.classList.remove('hidden');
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

  function updateBoosterButton(type, btn, badgeEl) {
    const count = state.boosters[type] || 0;
    const isArmed = game.activeBooster === type;
    const canToggle = !game.shot && !game.roundEnding && !game.levelWon && !game.gameOver;
    btn.classList.toggle('is-active', isArmed);
    btn.classList.toggle('is-disabled', !canToggle);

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
    if (scoreValEl) {
      scoreValEl.textContent = String(state.score + game.levelScore);
    }
    if (shotsValEl) shotsValEl.textContent = String(game.shotsLeft);
    if (shotsPillEl) shotsPillEl.classList.toggle('is-low', game.shotsLeft <= 5);
    if (soundIconEl) soundIconEl.textContent = state.muted ? '🔇' : '🔊';
    if (noAdsPillEl) noAdsPillEl.classList.toggle('hidden', !state.noAds);

    const maxThreshold = Math.max(1, game.starThresholds[2] || 1200);
    const pct = Math.min(100, Math.round((game.levelScore / maxThreshold) * 100));
    if (starBarFill) starBarFill.style.width = `${pct}%`;
    for (let i = 0; i < 3; i++) {
      if (hudStars[i]) {
        hudStars[i].classList.toggle('is-lit', game.levelScore >= (game.starThresholds[i] || 0));
      }
    }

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

    updateBoosterButton('fireball', btnFireball, badgeFireball);
    updateBoosterButton('rainbow', btnRainbow, badgeRainbow);
    updateBoosterButton('laser', btnLaser, badgeLaser);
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
    if (rw.fireball > 0) parts.push(t('rewardFireShort', { n: rw.fireball * mult }));
    if (rw.rainbow > 0) parts.push(t('rewardRainbowShort', { n: rw.rainbow * mult }));
    if (rw.laser > 0) parts.push(t('rewardLaserShort', { n: rw.laser * mult }));
    return parts.join(' · ');
  }

  function claimDailyReward(multiplier = 1) {
    const status = getDailyRewardStatus();
    if (status.claimedToday) return;
    const reward = DAILY_REWARDS[status.activeIdx];
    if (!reward) return;

    state.boosters.fireball += reward.fireball * multiplier;
    state.boosters.rainbow += reward.rainbow * multiplier;
    state.boosters.laser += reward.laser * multiplier;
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

  function handleBoosterClick(type) {
    audio.unlock();
    if (game.shot || game.roundEnding || game.levelWon || game.gameOver) {
      audio.playInvalid();
      return;
    }

    if ((state.boosters[type] || 0) > 0) {
      const wasActive = game.activeBooster === type;
      if (game.setActiveBooster(type)) {
        audio.playSelect();
        if (!wasActive) {
          showToast(t('toastBoosterArmed', { name: t(BOOSTER_I18N[type]) }));
        }
      }
      syncHud();
    } else {
      runRewarded(() => {
        state.boosters[type] = (state.boosters[type] || 0) + 1;
        persist();
        game.setActiveBooster(type);
        audio.playBooster();
        showToast(t('toastBoosterGranted', { name: t(BOOSTER_I18N[type]) }));
        syncHud();
      });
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

  // Bottom Controls & Boosters
  btnSwap.addEventListener('click', () => {
    audio.unlock();
    game.swapBubbles();
  });

  btnFireball.addEventListener('click', () => handleBoosterClick('fireball'));
  btnRainbow.addEventListener('click', () => handleBoosterClick('rainbow'));
  btnLaser.addEventListener('click', () => handleBoosterClick('laser'));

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
      state.boosters.fireball += 1;
      persist();
      levelWinModal.classList.add('hidden');
      game.loadLevel(state.level);
      syncHud();
      showToast(t('toastWinBonus'));
      syncPauseState();
    });
  });

  // Game Over / Revive Modal Actions
  btnRevive.addEventListener('click', () => {
    audio.unlock();
    runRewarded(() => {
      gameOverModal.classList.add('hidden');
      game.revive();
      showToast(t('toastRevived'));
      syncHud();
      syncPauseState();
    });
  });

  btnGameOverRestart.addEventListener('click', async () => {
    audio.unlock();
    gameOverModal.classList.add('hidden');
    await runInterstitial();
    game.restartLevel();
    syncHud();
    syncPauseState();
  });

  // Keyboard controls
  window.addEventListener('keydown', (e) => {
    if (hasBlockingModal() || game.paused) return;
    game.handleKeyDown(e);
  });

  window.addEventListener('keyup', (e) => {
    game.handleKeyUp(e);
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
