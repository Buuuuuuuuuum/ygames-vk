import { SoundManager } from './audio.js';
import { WordFillGame } from './game.js';
import {
  applyTranslations,
  detectLanguage,
  getLanguage,
  getRanksList,
  nextLanguage,
  setLanguage,
  t
} from './i18n.js';
import {
  DAILY_REWARDS,
  getDailyLevelConfig,
  getRankInfo,
  getTodayDateKey,
  getYesterdayDateKey,
  RANK_THRESHOLDS
} from './words.js';
import { CONSUMABLE_SKUS, SKU_CATALOG_DEFAULTS, YandexSDK } from './yandex.js';

const LETTER_HINT_COIN_COST = 25;

async function bootstrap() {
  const sdk = new YandexSDK();
  const sound = new SoundManager();

  await sdk.init();
  const saved = await sdk.loadData();

  const initialLang = sdk.lang ? detectLanguage(sdk.lang) : (saved.lang || detectLanguage(null));
  setLanguage(initialLang);

  const state = {
    lang: getLanguage(),
    levelsByLang: { ...saved.levelsByLang },
    coins: saved.coins,
    hints: saved.hints,
    score: saved.score,
    wordsSolved: saved.wordsSolved,
    bonusWordsTotal: saved.bonusWordsTotal,
    noAds: saved.noAds,
    dailyCompleted: { ...saved.dailyCompleted },
    dailyLastClaimDate: saved.dailyLastClaimDate || '',
    dailyStreak: Math.min(6, Math.max(0, Number(saved.dailyStreak) || 0)),
    onboardingDone: Boolean(saved.onboardingDone),
    reviewPrompted: Boolean(saved.reviewPrompted),
    shortcutPrompted: Boolean(saved.shortcutPrompted),
    muted: saved.muted,
    isDailyActive: false,
    restartSalt: 0,
    completedSinceAd: 0,
    lastWinCoins: 0,
    winDoubled: false
  };

  sdk.setNoAds(state.noAds);
  sound.setMuted(state.muted);

  // DOM References
  const canvas = document.getElementById('game-canvas');
  const scoreValEl = document.getElementById('score-value');
  const coinsValEl = document.getElementById('coins-value');
  const langLabelEl = document.getElementById('lang-label');
  const soundIconEl = document.getElementById('sound-icon');
  const themeIconEl = document.getElementById('theme-icon');
  const levelThemeTextEl = document.getElementById('level-theme-text');
  const rankTextEl = document.getElementById('rank-text');
  const bonusBadgeEl = document.getElementById('bonus-count-badge');
  const dailyDotEl = document.getElementById('daily-dot');
  const liveWordPillEl = document.getElementById('live-word-pill');
  const liveWordTextEl = document.getElementById('live-word-text');
  const wordsTrayEl = document.getElementById('words-tray');
  const toastBannerEl = document.getElementById('toast-banner');

  // Action buttons
  const btnGift = document.getElementById('btn-gift');
  const giftDotEl = document.getElementById('gift-dot');
  const btnShop = document.getElementById('btn-shop');
  const btnLang = document.getElementById('btn-lang');
  const btnSound = document.getElementById('btn-sound');
  const btnRestart = document.getElementById('btn-restart');
  const btnRank = document.getElementById('btn-rank');
  const btnDaily = document.getElementById('btn-daily');
  const btnHintLetter = document.getElementById('btn-hint-letter');
  const badgeHintLetter = document.getElementById('badge-hint-letter');
  const btnHintWord = document.getElementById('btn-hint-word');
  const btnFreeCoins = document.getElementById('btn-free-coins');

  // Modals
  const rewardModal = document.getElementById('reward-modal');
  const rewardGridEl = document.getElementById('reward-grid');
  const rewardClaimedPillEl = document.getElementById('reward-claimed-pill');
  const rewardActionsEl = rewardModal.querySelector('.reward-actions');
  const btnClaimDailyDouble = document.getElementById('btn-claim-daily-double');
  const btnClaimDaily = document.getElementById('btn-claim-daily');
  const btnRewardClose = document.getElementById('btn-reward-close');

  const winModal = document.getElementById('win-modal');
  const winEmojiEl = document.getElementById('win-emoji');
  const winTitleEl = document.getElementById('win-title');
  const winRankUpEl = document.getElementById('win-rank-up');
  const winWordsValEl = document.getElementById('win-words-val');
  const winBonusValEl = document.getElementById('win-bonus-val');
  const winRewardValEl = document.getElementById('win-reward-val');
  const winRankNameEl = document.getElementById('win-rank-name');
  const winRankNextEl = document.getElementById('win-rank-next');
  const winRankFillEl = document.getElementById('win-rank-fill');
  const btnWinDouble = document.getElementById('btn-win-double');
  const btnWinNext = document.getElementById('btn-win-next');

  const shopModal = document.getElementById('shop-modal');
  const btnShopClose = document.getElementById('btn-shop-close');
  const btnBuyNoAds = document.getElementById('btn-buy-no_ads');
  const btnBuyHints = document.getElementById('btn-buy-hints_pack');
  const btnBuyMaster = document.getElementById('btn-buy-master_pack');
  const btnShopFreeCoins = document.getElementById('btn-shop-free-coins');

  const dailyModal = document.getElementById('daily-modal');
  const dailySpotlightMaskEl = document.getElementById('daily-spotlight-mask');
  const dailyStatusPillEl = document.getElementById('daily-status-pill');
  const btnPlayDaily = document.getElementById('btn-play-daily');
  const btnDailyClose = document.getElementById('btn-daily-close');

  const ranksModal = document.getElementById('ranks-modal');
  const btnRanksClose = document.getElementById('btn-ranks-close');
  const ranksListEl = document.getElementById('ranks-list');
  const bonusWordsChipsEl = document.getElementById('bonus-words-chips');

  let toastTimer = null;
  let catalogPrices = await sdk.getCatalog();
  let lastGameState = null;

  // Track active gameplay milliseconds for Yandex shortcut prompt (>= 120s)
  let activeGameplayMs = 0;
  let activeSinceMs = null;

  function updateGameplayTimer(isActive) {
    const now = performance.now();
    if (activeSinceMs !== null) {
      activeGameplayMs += Math.max(0, now - activeSinceMs);
      activeSinceMs = null;
    }
    if (isActive) {
      activeSinceMs = now;
    }
  }

  function getActiveGameplayMs() {
    if (activeSinceMs !== null) {
      return activeGameplayMs + Math.max(0, performance.now() - activeSinceMs);
    }
    return activeGameplayMs;
  }

  function getDailyRewardStatus() {
    const today = getTodayDateKey();
    const yesterday = getYesterdayDateKey();
    if (state.dailyLastClaimDate === today) {
      return {
        canClaim: false,
        activeIndex: (state.dailyStreak + 6) % 7,
        claimedCount: ((state.dailyStreak + 6) % 7) + 1
      };
    }

    let streak = state.dailyStreak;
    if (state.dailyLastClaimDate && state.dailyLastClaimDate !== yesterday) {
      streak = 0;
    }
    streak = Math.min(6, Math.max(0, streak));
    return {
      canClaim: true,
      activeIndex: streak,
      claimedCount: streak
    };
  }

  function showToast(msg, durationMs = 1900) {
    toastBannerEl.textContent = msg;
    toastBannerEl.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastBannerEl.classList.add('hidden');
    }, durationMs);
  }

  function hasAnyModalOpen() {
    return (
      !winModal.classList.contains('hidden') ||
      !shopModal.classList.contains('hidden') ||
      !dailyModal.classList.contains('hidden') ||
      !ranksModal.classList.contains('hidden') ||
      !rewardModal.classList.contains('hidden')
    );
  }

  function syncPauseState() {
    const busy = sdk._adBusy || sdk._iapBusy || document.hidden || hasAnyModalOpen();
    game.paused = busy;
    updateGameplayTimer(!busy);
    if (busy) {
      sdk.gameplayStop();
    } else {
      sdk.gameplayStart();
    }
  }

  function persist() {
    sdk.saveData({
      levelsByLang: state.levelsByLang,
      coins: state.coins,
      hints: state.hints,
      score: state.score,
      wordsSolved: state.wordsSolved,
      bonusWordsTotal: state.bonusWordsTotal,
      noAds: state.noAds,
      dailyCompleted: state.dailyCompleted,
      dailyLastClaimDate: state.dailyLastClaimDate,
      dailyStreak: state.dailyStreak,
      onboardingDone: state.onboardingDone,
      reviewPrompted: state.reviewPrompted,
      shortcutPrompted: state.shortcutPrompted,
      lang: state.lang,
      muted: state.muted
    });
    if (state.score > 0) {
      sdk.submitScore(state.score);
    }
  }

  function grantProduct(productId) {
    if (productId === 'no_ads') {
      state.noAds = true;
      sdk.setNoAds(true);
      showToast(t('noAdsActive'));
    } else if (productId === 'hints_pack') {
      state.hints += 15;
      sound.playHint();
      showToast(t('purchasedToast'));
    } else if (productId === 'master_pack') {
      state.hints += 50;
      state.coins += 500;
      sound.playCoin();
      showToast(t('purchasedToast'));
    }
    updateHud();
    renderShopPrices();
    persist();
  }

  // Restore any pending or permanent YAN purchases on startup
  await sdk.restorePurchases((productId) => {
    grantProduct(productId);
  });

  function updateHud() {
    scoreValEl.textContent = state.score.toLocaleString();
    coinsValEl.textContent = `🪙 ${state.coins}`;
    langLabelEl.textContent = state.lang.toUpperCase();
    soundIconEl.textContent = state.muted ? '🔇' : '🔊';

    const rankInfo = getRankInfo(state.score);
    const rankNames = getRanksList();
    rankTextEl.textContent = `🏅 ${rankNames[rankInfo.index]}`;

    const today = getTodayDateKey();
    const isTodayDone = state.dailyCompleted[state.lang] === today;
    dailyDotEl.classList.toggle('hidden', isTodayDone);

    const rewardStatus = getDailyRewardStatus();
    giftDotEl.classList.toggle('hidden', !rewardStatus.canClaim);

    // Hint letter badge
    badgeHintLetter.classList.remove('ad-badge');
    if (state.hints > 0) {
      badgeHintLetter.textContent = String(state.hints);
    } else if (state.coins >= LETTER_HINT_COIN_COST) {
      badgeHintLetter.textContent = `${LETTER_HINT_COIN_COST}🪙`;
    } else {
      badgeHintLetter.textContent = '▶ AD';
      badgeHintLetter.classList.add('ad-badge');
    }
  }

  function renderWordChips(placements) {
    wordsTrayEl.innerHTML = '';
    for (const p of placements) {
      const chip = document.createElement('div');
      chip.className = 'word-chip';
      if (p.solved) {
        chip.classList.add('solved');
        chip.style.background = `linear-gradient(135deg, ${p.color.light}, ${p.color.fill})`;
        const prefix = p.isSpotlight ? '★ ' : '✓ ';
        chip.textContent = `${prefix}${p.word}`;
      } else {
        if (p.isSpotlight) chip.classList.add('spotlight-unsolved');
        for (let i = 0; i < p.word.length; i++) {
          const slot = document.createElement('span');
          slot.className = 'chip-slot';
          if (i < p.revealedCount) {
            slot.classList.add('revealed');
            slot.textContent = p.word[i];
          } else {
            slot.textContent = '_';
          }
          chip.appendChild(slot);
        }
      }
      wordsTrayEl.appendChild(chip);
    }
  }

  function renderActiveWordPreview(word) {
    if (word && word.length > 0) {
      liveWordPillEl.classList.remove('muted', 'onboarding');
      liveWordTextEl.textContent = word.split('').join(' ');
    } else if (game.onboardingActive) {
      liveWordPillEl.classList.remove('muted');
      liveWordPillEl.classList.add('onboarding');
      liveWordTextEl.textContent = t('onboardingPrompt');
    } else {
      liveWordPillEl.classList.remove('onboarding');
      liveWordPillEl.classList.add('muted');
      liveWordTextEl.textContent = t('swipePrompt');
    }
  }

  function renderShopPrices() {
    const noAdsItem = catalogPrices.no_ads || { priceLabel: `${SKU_CATALOG_DEFAULTS.no_ads.defaultPrice} ${t('yanUnit')}` };
    const hintsItem = catalogPrices.hints_pack || { priceLabel: `${SKU_CATALOG_DEFAULTS.hints_pack.defaultPrice} ${t('yanUnit')}` };
    const masterItem = catalogPrices.master_pack || { priceLabel: `${SKU_CATALOG_DEFAULTS.master_pack.defaultPrice} ${t('yanUnit')}` };

    if (state.noAds) {
      btnBuyNoAds.textContent = t('ownedBtn');
      btnBuyNoAds.classList.add('owned');
      btnBuyNoAds.disabled = true;
    } else {
      btnBuyNoAds.textContent = noAdsItem.priceLabel;
      btnBuyNoAds.classList.remove('owned');
      btnBuyNoAds.disabled = false;
    }

    btnBuyHints.textContent = hintsItem.priceLabel;
    btnBuyMaster.textContent = masterItem.priceLabel;
  }

  function renderRewardModal() {
    const status = getDailyRewardStatus();
    rewardGridEl.innerHTML = '';

    DAILY_REWARDS.forEach((item, idx) => {
      const card = document.createElement('div');
      card.className = 'reward-day-card';
      if (item.day === 7) card.classList.add('day-7');

      const isClaimed = status.canClaim
        ? idx < status.claimedCount
        : idx <= status.activeIndex;
      const isToday = status.canClaim && idx === status.activeIndex;

      if (isClaimed) card.classList.add('claimed');
      if (isToday) card.classList.add('today');

      const prizeText = item.hints > 0
        ? `${item.coins} 🪙 + ${item.hints} 💡`
        : `${item.coins} 🪙`;

      card.innerHTML = `
        <span class="reward-day-label">${t('dayLabel', { day: item.day })}</span>
        <span class="reward-day-prize">${prizeText}</span>
        ${isClaimed ? '<span class="reward-day-status">✓</span>' : ''}
      `;
      rewardGridEl.appendChild(card);
    });

    rewardClaimedPillEl.classList.toggle('hidden', status.canClaim);
    rewardActionsEl.classList.toggle('hidden', !status.canClaim);
    btnClaimDaily.disabled = !status.canClaim;
    btnClaimDailyDouble.disabled = !status.canClaim;
  }

  function claimDailyReward(multiplier = 1) {
    const status = getDailyRewardStatus();
    if (!status.canClaim) return false;

    const reward = DAILY_REWARDS[status.activeIndex];
    const coinsGain = reward.coins * multiplier;
    const hintsGain = reward.hints * multiplier;

    state.coins += coinsGain;
    state.hints += hintsGain;
    state.dailyLastClaimDate = getTodayDateKey();
    state.dailyStreak = (status.activeIndex + 1) % 7;

    sound.playCoin();
    const hintsPart = hintsGain > 0 ? t('hintsToastPart', { hints: hintsGain }) : '';
    showToast(t('rewardClaimedToast', { coins: coinsGain, hintsPart }));

    updateHud();
    renderRewardModal();
    persist();
    return true;
  }

  function loadCurrentLevel() {
    const levelNum = state.levelsByLang[state.lang] || 1;
    const showOnboarding = !state.onboardingDone && !state.isDailyActive && levelNum === 1;
    game.setOnboarding(showOnboarding);
    game.loadLevel({
      lang: state.lang,
      levelNum,
      isDaily: state.isDailyActive,
      dateKey: getTodayDateKey(),
      restartSalt: state.restartSalt
    });
    updateHud();
    requestAnimationFrame(() => game.resize());
  }

  const game = new WordFillGame(canvas, sound, {
    onActiveWordChange: (word) => {
      renderActiveWordPreview(word);
    },

    onToast: (msg) => {
      showToast(msg);
    },

    onStateChange: (gs) => {
      lastGameState = gs;
      themeIconEl.textContent = gs.themeIcon;
      if (gs.isDaily) {
        levelThemeTextEl.textContent = `★ ${t('dailyPrefix')} • ${gs.themeTitle}`;
      } else {
        levelThemeTextEl.textContent = `${t('levelShort')} ${gs.levelNum} • ${gs.themeTitle}`;
      }
      bonusBadgeEl.textContent = `⭐ ${gs.bonusWords.length}`;
      renderWordChips(gs.placements);
      renderActiveWordPreview(gs.activeWord);
    },

    onWordSolved: ({ placement, viaHint }) => {
      if (!state.onboardingDone) {
        state.onboardingDone = true;
        game.setOnboarding(false);
      }

      const coinGain = viaHint ? 0 : (placement.isSpotlight ? 25 : 10);
      const scoreGain = viaHint ? 15 : (placement.isSpotlight ? 50 : 25);
      state.coins += coinGain;
      state.score += scoreGain;
      state.wordsSolved += 1;

      if (placement.isSpotlight && !viaHint) {
        showToast(t('dailyWordFoundToast', { coins: coinGain }));
      }
      updateHud();
      persist();
    },

    onBonusWord: (word) => {
      state.coins += 10;
      state.score += 20;
      state.bonusWordsTotal += 1;
      showToast(t('bonusWordFound', { word, coins: 10 }));
      updateHud();
      persist();
    },

    onLevelComplete: ({ isDaily, levelNum, wordsCount, bonusCount }) => {
      const oldRank = getRankInfo(state.score).index;

      const coinReward = isDaily ? 50 : 25;
      const scoreReward = 150;
      state.coins += coinReward;
      state.score += scoreReward;
      state.lastWinCoins = coinReward;
      state.winDoubled = false;

      if (isDaily) {
        const today = getTodayDateKey();
        if (state.dailyCompleted[state.lang] !== today) {
          state.dailyCompleted[state.lang] = today;
        }
      } else {
        state.levelsByLang[state.lang] = levelNum + 1;
        state.completedSinceAd += 1;
      }

      const newRank = getRankInfo(state.score);
      const rankNames = getRanksList();

      winEmojiEl.textContent = isDaily ? '🌟' : '🏆';
      winTitleEl.textContent = isDaily
        ? t('dailyWinTitle')
        : t('levelWinTitle', { num: levelNum });

      if (newRank.index > oldRank) {
        winRankUpEl.textContent = t('rankUpBanner', { rank: rankNames[newRank.index] });
        winRankUpEl.classList.remove('hidden');
      } else {
        winRankUpEl.classList.add('hidden');
      }

      winWordsValEl.textContent = String(wordsCount);
      winBonusValEl.textContent = String(bonusCount);
      winRewardValEl.textContent = `+${coinReward} 🪙`;
      winRankNameEl.textContent = `🏅 ${rankNames[newRank.index]}`;
      winRankNextEl.textContent = newRank.nextMin
        ? t('nextRankLabel', { left: newRank.pointsLeft })
        : t('maxRankLabel');
      winRankFillEl.style.width = `${Math.round(newRank.progress * 100)}%`;

      btnWinDouble.disabled = false;
      btnWinNext.textContent = isDaily ? t('backToGameBtn') : t('nextLevelBtn');

      if (!isDaily && levelNum >= 3 && !state.reviewPrompted) {
        state.reviewPrompted = true;
        sdk.tryRequestReview();
      } else if (!isDaily && !state.shortcutPrompted && getActiveGameplayMs() >= 120000) {
        state.shortcutPrompted = true;
        sdk.tryShowShortcut();
      }

      updateHud();
      persist();
      winModal.classList.remove('hidden');
      syncPauseState();
    }
  });

  // Resize listener
  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(() => game.resize());
    ro.observe(canvas.parentElement);
  }
  window.addEventListener('resize', () => game.resize());

  // Rewarded ad helper
  async function runRewardedAction(onReward) {
    if (sdk._adBusy || sdk._iapBusy) return false;
    const ok = await sdk.showRewarded({
      onOpen: () => {
        sound.pause();
        syncPauseState();
      },
      onRewarded: () => {
        onReward?.();
      },
      onClose: () => {
        sound.resume();
        syncPauseState();
      }
    });
    return ok;
  }

  // Interstitial ad helper
  async function maybeShowInterstitial() {
    if (state.noAds) return false;
    await sdk.showInterstitial({
      onOpen: () => {
        sound.pause();
        syncPauseState();
      },
      onClose: () => {
        sound.resume();
        syncPauseState();
      }
    });
    return true;
  }

  // Top HUD handlers
  btnGift.addEventListener('click', () => {
    sound.playTap();
    renderRewardModal();
    rewardModal.classList.remove('hidden');
    syncPauseState();
  });

  btnRewardClose.addEventListener('click', () => {
    sound.playTap();
    rewardModal.classList.add('hidden');
    syncPauseState();
  });

  btnClaimDaily.addEventListener('click', () => {
    sound.playTap();
    claimDailyReward(1);
  });

  btnClaimDailyDouble.addEventListener('click', async () => {
    if (!getDailyRewardStatus().canClaim) return;
    await runRewardedAction(() => {
      claimDailyReward(2);
    });
  });

  btnShop.addEventListener('click', async () => {
    sound.playTap();
    catalogPrices = await sdk.getCatalog();
    renderShopPrices();
    shopModal.classList.remove('hidden');
    syncPauseState();
  });

  btnShopClose.addEventListener('click', () => {
    sound.playTap();
    shopModal.classList.add('hidden');
    syncPauseState();
  });

  btnLang.addEventListener('click', () => {
    sound.playTap();
    const newLang = nextLanguage();
    state.lang = newLang;
    state.isDailyActive = false;
    state.restartSalt = 0;
    applyTranslations();
    renderShopPrices();
    renderRewardModal();
    loadCurrentLevel();
    persist();
  });

  btnSound.addEventListener('click', () => {
    state.muted = !state.muted;
    sound.setMuted(state.muted);
    if (!state.muted) {
      sound.unlock();
      sound.playTap();
    }
    updateHud();
    persist();
  });

  btnRestart.addEventListener('click', async () => {
    sound.playTap();
    await maybeShowInterstitial();
    state.restartSalt += 1;
    loadCurrentLevel();
  });

  // Daily Modal
  btnDaily.addEventListener('click', () => {
    sound.playTap();
    const today = getTodayDateKey();
    const cfg = getDailyLevelConfig(state.lang, today);
    const done = state.dailyCompleted[state.lang] === today;
    const spotlight = cfg.spotlightWord;
    dailySpotlightMaskEl.textContent = done
      ? spotlight.split('').join(' ')
      : `${spotlight[0]}${' _'.repeat(spotlight.length - 1)}`;
    dailyStatusPillEl.classList.toggle('hidden', !done);
    btnPlayDaily.textContent = done ? t('replayDailyBtn') : t('playDailyBtn');
    dailyModal.classList.remove('hidden');
    syncPauseState();
  });

  btnPlayDaily.addEventListener('click', () => {
    sound.playTap();
    dailyModal.classList.add('hidden');
    state.isDailyActive = true;
    state.restartSalt = 0;
    loadCurrentLevel();
    syncPauseState();
  });

  btnDailyClose.addEventListener('click', () => {
    sound.playTap();
    dailyModal.classList.add('hidden');
    syncPauseState();
  });

  // Ranks & Bonus Modal
  btnRank.addEventListener('click', () => {
    sound.playTap();
    const rankInfo = getRankInfo(state.score);
    const rankNames = getRanksList();
    ranksListEl.innerHTML = '';
    rankNames.forEach((name, idx) => {
      const row = document.createElement('div');
      row.className = 'rank-row';
      if (idx <= rankInfo.index) row.classList.add('unlocked');
      if (idx === rankInfo.index) row.classList.add('current');
      row.innerHTML = `<span>${idx === rankInfo.index ? '🏅' : idx < rankInfo.index ? '✓' : '🔒'} ${name}</span><span>${RANK_THRESHOLDS[idx]}</span>`;
      ranksListEl.appendChild(row);
    });

    const bonusList = lastGameState?.bonusWords || [];
    bonusWordsChipsEl.innerHTML = '';
    if (bonusList.length === 0) {
      const p = document.createElement('span');
      p.textContent = t('noBonusWordsYet');
      bonusWordsChipsEl.appendChild(p);
    } else {
      for (const w of bonusList) {
        const chip = document.createElement('span');
        chip.className = 'bonus-chip';
        chip.textContent = w;
        bonusWordsChipsEl.appendChild(chip);
      }
    }

    ranksModal.classList.remove('hidden');
    syncPauseState();
  });

  btnRanksClose.addEventListener('click', () => {
    sound.playTap();
    ranksModal.classList.add('hidden');
    syncPauseState();
  });

  // Bottom Booster Buttons
  btnHintLetter.addEventListener('click', async () => {
    if (game.levelCompleted) return;
    if (state.hints > 0) {
      if (game.revealNextLetter()) {
        state.hints -= 1;
        showToast(t('hintUsed'));
        updateHud();
        persist();
      }
      return;
    }

    if (state.coins >= LETTER_HINT_COIN_COST) {
      if (game.revealNextLetter()) {
        state.coins -= LETTER_HINT_COIN_COST;
        showToast(t('hintUsed'));
        updateHud();
        persist();
      }
      return;
    }

    await runRewardedAction(() => {
      if (game.revealNextLetter()) {
        showToast(t('hintUsed'));
      }
    });
  });

  btnHintWord.addEventListener('click', async () => {
    if (game.levelCompleted) return;
    await runRewardedAction(() => {
      if (game.revealWholeWord()) {
        showToast(t('wordRevealed'));
      }
    });
  });

  const handleFreeCoinsAd = async () => {
    await runRewardedAction(() => {
      state.coins += 100;
      sound.playCoin();
      showToast(t('coinsAdded', { coins: 100 }));
      updateHud();
      persist();
    });
  };

  btnFreeCoins.addEventListener('click', handleFreeCoinsAd);
  btnShopFreeCoins.addEventListener('click', handleFreeCoinsAd);

  // Win Modal actions
  btnWinDouble.addEventListener('click', async () => {
    if (state.winDoubled) return;
    await runRewardedAction(() => {
      if (state.winDoubled) return;
      state.winDoubled = true;
      state.coins += state.lastWinCoins;
      winRewardValEl.textContent = `+${state.lastWinCoins * 2} 🪙`;
      btnWinDouble.disabled = true;
      sound.playCoin();
      updateHud();
      persist();
    });
  });

  btnWinNext.addEventListener('click', async () => {
    sound.playTap();
    winModal.classList.add('hidden');
    const shouldShowAd = !state.isDailyActive && state.completedSinceAd >= 2;
    if (state.isDailyActive) {
      state.isDailyActive = false;
    } else if (shouldShowAd) {
      state.completedSinceAd = 0;
    }
    state.restartSalt = 0;
    loadCurrentLevel();
    if (shouldShowAd) {
      await maybeShowInterstitial();
    }
    syncPauseState();
  });

  // Shop IAP buttons
  async function buySku(skuId, titleKey) {
    sound.playTap();
    const consumable = CONSUMABLE_SKUS.has(skuId);
    let granted = false;

    const result = await sdk.purchase(skuId, {
      consumable,
      itemTitle: t(titleKey),
      onGrant: () => {
        granted = true;
        grantProduct(skuId);
      }
    });

    if (result.ok && !granted) {
      grantProduct(skuId);
    } else if (!result.ok && result.cancelled) {
      showToast(t('purchaseCancelled'));
    } else if (!result.ok) {
      showToast(t('purchaseFailed'));
    }
  }

  btnBuyNoAds.addEventListener('click', () => {
    if (!state.noAds) buySku('no_ads', 'skuNoAdsTitle');
  });
  btnBuyHints.addEventListener('click', () => buySku('hints_pack', 'skuHintsTitle'));
  btnBuyMaster.addEventListener('click', () => buySku('master_pack', 'skuMasterTitle'));

  // Backdrop click closes non-blocking modals (Shop / Daily / Ranks / Daily Reward)
  for (const modal of [shopModal, dailyModal, ranksModal, rewardModal]) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        modal.classList.add('hidden');
        syncPauseState();
      }
    });
  }

  // Lifecycle & Platform pause/resume
  sdk.bindLifecycleEvents({
    onPause: () => {
      sound.pause();
      game.paused = true;
      updateGameplayTimer(false);
      sdk.gameplayStop();
    },
    onResume: () => {
      if (!document.hidden && !sdk._adBusy && !sdk._iapBusy) {
        sound.resume();
        syncPauseState();
      }
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      sound.pause();
      game.paused = true;
      updateGameplayTimer(false);
      sdk.gameplayStop();
    } else if (!sdk._adBusy && !sdk._iapBusy) {
      sound.resume();
      syncPauseState();
    }
  });

  document.addEventListener('contextmenu', (e) => e.preventDefault());

  // Start!
  applyTranslations();
  renderShopPrices();
  loadCurrentLevel();
  game.startLoop();
  sdk.loadingReady();
  syncPauseState();
}

bootstrap().catch((err) => {
  console.error('[WordFill] Fatal init error:', err);
});
