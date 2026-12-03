import { YandexSDK } from './yandex.js';
import { SoundEngine } from './audio.js';
import { CafeCanvas } from './canvas.js';
import { CoffeeGame } from './game.js';
import {
  DAILY_REWARDS,
  calculateOfflineEarnings,
  getPrestigeThreshold,
  getDailyRewardCash,
  formatMoney,
  formatDuration
} from './stations.js';
import {
  detectLanguage,
  setLanguage,
  getLanguage,
  cycleLanguage,
  t
} from './i18n.js';

const SHOP_SKUS = [
  {
    id: 'no_ads',
    icon: '🛡️',
    titleKey: 'skuNoAdsTitle',
    descKey: 'skuNoAdsDesc',
    consumable: false
  },
  {
    id: 'x2_forever',
    icon: '💎',
    titleKey: 'skuX2Title',
    descKey: 'skuX2Desc',
    consumable: false
  },
  {
    id: 'cash_pack',
    icon: '💰',
    titleKey: 'skuCashTitle',
    descKey: 'skuCashDesc',
    consumable: true
  }
];

async function bootstrap() {
  const sdk = new YandexSDK();
  await sdk.init();

  const savedData = await sdk.loadData();
  const initialLang = sdk.lang
    ? detectLanguage(sdk.lang)
    : (savedData.lang || detectLanguage(null));
  setLanguage(initialLang);

  const sound = new SoundEngine();
  sound.setMuted(savedData.muted);

  let game = null;
  let catalog = await sdk.getCatalog();
  let toastTimer = null;
  let pendingOfflineEarnings = 0;

  const showToast = (msg) => {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 2600);
  };

  const hasBlockingModal = () => {
    const ids = ['offline-modal', 'prestige-modal', 'shop-modal', 'daily-modal', 'dev-ad-modal', 'dev-iap-modal'];
    return ids.some((id) => !document.getElementById(id)?.classList.contains('hidden'));
  };

  const syncLifecycleState = () => {
    const blocked = document.hidden || sdk._adBusy || hasBlockingModal();
    if (blocked) {
      sound.pause();
      game?.setPaused(true);
      sdk.gameplayStop();
    } else {
      sound.resume();
      game?.setPaused(false);
      sdk.gameplayStart();
    }
  };

  const persist = () => {
    if (!game) return;
    sdk.saveData({
      ...game.exportState(),
      lang: getLanguage(),
      muted: sound.muted
    });
  };

  const maybeTriggerReview = () => {
    if (!game || game.reviewPrompted) return false;
    game.reviewPrompted = true;
    persist();
    sdk.tryRequestReview({
      onOpen: () => {
        sound.pause();
        game.setPaused(true);
        sdk.gameplayStop();
      },
      onClose: () => {
        syncLifecycleState();
      }
    });
    return true;
  };

  const maybeTriggerShortcut = () => {
    if (!game || game.shortcutPrompted || game.totalPlaySec < 120) return false;
    game.shortcutPrompted = true;
    persist();
    sdk.tryShowShortcut({
      onOpen: () => {
        sound.pause();
        game.setPaused(true);
        sdk.gameplayStop();
      },
      onClose: () => {
        syncLifecycleState();
      }
    });
    return true;
  };

  const canvasEl = document.getElementById('cafe-canvas');
  const cafeCanvas = new CafeCanvas(canvasEl, {
    onTap: (x) => game?.tapCanvas(x),
    onTipCollect: (stationIndex, x, y, isAuto) => game?.collectCustomerTip(stationIndex, x, y, isAuto)
  });

  const updateVipBanner = (offer) => {
    const banner = document.getElementById('vip-banner');
    const amountEl = document.getElementById('vip-amount');
    if (!banner || !amountEl) return;
    if (!offer) {
      banner.classList.add('hidden');
      return;
    }
    amountEl.textContent = `+${formatMoney(offer.amount)}`;
    banner.classList.remove('hidden');
  };

  game = new CoffeeGame({
    canvas: cafeCanvas,
    sound,
    onSave: persist,
    onScore: (score) => sdk.submitScore(score),
    onToast: showToast,
    onVipChange: updateVipBanner,
    onMilestone: () => {
      if (!maybeTriggerReview()) {
        maybeTriggerShortcut();
      }
    },
    onStationUnlock: (unlockedCount) => {
      if (unlockedCount >= 3) {
        maybeTriggerReview();
      }
    }
  });

  game.hydrate(savedData);
  sdk.setNoAds(game.noAds);

  // Initialize Yandex Payments & Restore Unconsumed/Permanent Purchases
  await sdk.initPayments();
  catalog = await sdk.getCatalog();

  const applyPurchaseGrant = (productId) => {
    const alreadyNoAds = game.noAds;
    const alreadyX2 = game.x2Forever;
    if (productId === 'no_ads' && alreadyNoAds) return;
    if (productId === 'x2_forever' && alreadyX2) return;

    game.grantIap(productId);
    sdk.setNoAds(game.noAds);
  };

  await sdk.restorePurchases((productId) => {
    applyPurchaseGrant(productId);
  });

  // Update Sound Icon
  const updateSoundBtn = () => {
    const icon = document.getElementById('sound-icon');
    if (icon) icon.textContent = sound.muted ? '🔇' : '🔊';
  };
  updateSoundBtn();

  // Shop Modal Renderer
  const renderShopModal = () => {
    const container = document.getElementById('shop-items');
    const statusRow = document.getElementById('shop-status-row');
    const statusNoAds = document.getElementById('shop-status-noads');
    const statusX2 = document.getElementById('shop-status-x2');
    if (!container) return;

    statusNoAds?.classList.toggle('hidden', !game.noAds);
    statusX2?.classList.toggle('hidden', !game.x2Forever);
    statusRow?.classList.toggle('hidden', !game.noAds && !game.x2Forever);

    container.innerHTML = '';

    for (const sku of SHOP_SKUS) {
      const catItem = catalog[sku.id] || {};
      const isOwned =
        (sku.id === 'no_ads' && game.noAds) ||
        (sku.id === 'x2_forever' && game.x2Forever);

      const title = t(sku.titleKey);
      const desc = sku.id === 'cash_pack'
        ? t(sku.descKey, { amount: formatMoney(game.getCashPackAmount()) })
        : t(sku.descKey);
      const priceStr = catItem.price || `${catItem.priceValue || ''} ${t('currencyYan')}`;

      const row = document.createElement('div');
      row.className = 'shop-item';

      const iconBox = document.createElement('div');
      iconBox.className = 'shop-item-icon';
      iconBox.textContent = sku.icon;

      const body = document.createElement('div');
      body.className = 'shop-item-body';
      const titleEl = document.createElement('div');
      titleEl.className = 'shop-item-title';
      titleEl.textContent = title;
      const descEl = document.createElement('div');
      descEl.className = 'shop-item-desc';
      descEl.textContent = desc;
      body.append(titleEl, descEl);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `shop-buy-btn${isOwned ? ' is-owned' : ''}`;
      btn.disabled = isOwned;
      btn.textContent = isOwned ? t('owned') : priceStr;

      btn.addEventListener('click', async () => {
        if (isOwned) return;
        sound.unlock();
        await sdk.purchase(sku.id, {
          consumable: sku.consumable,
          title,
          price: priceStr,
          onOpen: () => {
            sound.pause();
            game.setPaused(true);
            sdk.gameplayStop();
          },
          onGrant: () => {
            game.grantIap(sku.id);
            sdk.setNoAds(game.noAds);
            showToast(t('toastPurchased'));
            renderShopModal();
          },
          onClose: () => {
            renderShopModal();
            syncLifecycleState();
          }
        });
      });

      row.append(iconBox, body, btn);
      container.appendChild(row);
    }
  };

  // 7-Day Daily Rewards Modal Renderer
  const renderDailyModal = () => {
    const grid = document.getElementById('daily-grid');
    const claimedNote = document.getElementById('daily-claimed-note');
    const btnClaim = document.getElementById('btn-daily-claim');
    const btnX2 = document.getElementById('btn-daily-x2');
    if (!grid) return;

    const claimable = game.isDailyClaimable();
    const activeIdx = game.getEffectiveDailyIndex();
    const activeRate = game.getActivePerSec(false);

    grid.innerHTML = '';
    DAILY_REWARDS.forEach((def, idx) => {
      const tile = document.createElement('div');
      const isDay7 = idx === 6;
      const isClaimed = claimable ? idx < activeIdx : idx <= activeIdx;
      const isToday = claimable && idx === activeIdx;

      tile.className = `daily-tile${isDay7 ? ' is-day7' : ''}${isClaimed ? ' is-claimed' : ''}${isToday ? ' is-today' : ''}`;

      const dayEl = document.createElement('div');
      dayEl.className = 'daily-tile-day';
      dayEl.textContent = t('dailyDay', { day: def.day }) + (isClaimed ? ' ✓' : '');

      const iconEl = document.createElement('div');
      iconEl.className = 'daily-tile-icon';
      iconEl.textContent = def.icon;

      const valEl = document.createElement('div');
      valEl.className = 'daily-tile-val';
      const rewardCash = getDailyRewardCash(idx, activeRate);
      valEl.textContent = `+${formatMoney(rewardCash)}`;

      const subEl = document.createElement('div');
      subEl.className = 'daily-tile-sub';
      subEl.textContent = t(def.labelKey);

      if (isDay7) {
        const leftWrap = document.createElement('div');
        leftWrap.style.textAlign = 'left';
        leftWrap.append(dayEl, subEl);
        const rightWrap = document.createElement('div');
        rightWrap.style.display = 'flex';
        rightWrap.style.alignItems = 'center';
        rightWrap.style.gap = '8px';
        rightWrap.append(iconEl, valEl);
        tile.append(leftWrap, rightWrap);
      } else {
        tile.append(dayEl, iconEl, valEl, subEl);
      }

      grid.appendChild(tile);
    });

    claimedNote?.classList.toggle('hidden', claimable);
    btnX2?.classList.toggle('hidden', !claimable);
    if (btnClaim) {
      btnClaim.disabled = !claimable;
      btnClaim.textContent = claimable ? t('dailyClaim') : t('dailyClaimedToday');
    }
  };

  // Offline Earnings Check
  const { earnings: offlineEarn, elapsedSec } = calculateOfflineEarnings({
    stations: game.stations,
    cityIndex: game.cityIndex,
    x2Forever: game.x2Forever,
    lastSavedAt: savedData.lastSavedAt,
    nowMs: Date.now()
  });

  if (offlineEarn > 0) {
    pendingOfflineEarnings = offlineEarn;
    const subEl = document.getElementById('offline-sub');
    const amtEl = document.getElementById('offline-amount');
    if (subEl) subEl.textContent = t('offlineSub', { time: formatDuration(elapsedSec, t) });
    if (amtEl) amtEl.textContent = `🪙 +${formatMoney(offlineEarn)}`;
    document.getElementById('offline-modal')?.classList.remove('hidden');
  }

  // Offline Modal Handlers
  document.getElementById('btn-offline-collect')?.addEventListener('click', () => {
    sound.unlock();
    if (pendingOfflineEarnings > 0) {
      game.addEarnings(pendingOfflineEarnings);
      sound.playCollect();
      cafeCanvas.spawnPopup(`+${formatMoney(pendingOfflineEarnings)}`, 0.5, '#fde047');
      pendingOfflineEarnings = 0;
      persist();
      sdk.submitScore(game.lifetimeEarnings);
    }
    document.getElementById('offline-modal')?.classList.add('hidden');
    syncLifecycleState();
  });

  document.getElementById('btn-offline-x2')?.addEventListener('click', async () => {
    sound.unlock();
    if (pendingOfflineEarnings <= 0) {
      document.getElementById('offline-modal')?.classList.add('hidden');
      syncLifecycleState();
      return;
    }
    const baseAmount = pendingOfflineEarnings;
    await sdk.showRewarded({
      onOpen: () => {
        sound.pause();
        game.setPaused(true);
        sdk.gameplayStop();
      },
      onRewarded: () => {
        const doubled = baseAmount * 2;
        game.addEarnings(doubled);
        pendingOfflineEarnings = 0;
        sound.playPurchase();
        cafeCanvas.spawnPopup(`+${formatMoney(doubled)}`, 0.5, '#4ade80');
        persist();
        sdk.submitScore(game.lifetimeEarnings);
        document.getElementById('offline-modal')?.classList.add('hidden');
      },
      onClose: () => {
        syncLifecycleState();
      }
    });
  });

  // Top HUD Handlers
  const closeShopModal = () => {
    document.getElementById('shop-modal')?.classList.add('hidden');
    syncLifecycleState();
    maybeTriggerShortcut();
  };

  document.getElementById('btn-shop')?.addEventListener('click', () => {
    sound.unlock();
    renderShopModal();
    document.getElementById('shop-modal')?.classList.remove('hidden');
    syncLifecycleState();
  });

  document.getElementById('btn-shop-close')?.addEventListener('click', closeShopModal);

  const closeDailyModal = () => {
    document.getElementById('daily-modal')?.classList.add('hidden');
    syncLifecycleState();
  };

  document.getElementById('btn-daily')?.addEventListener('click', () => {
    sound.unlock();
    renderDailyModal();
    document.getElementById('daily-modal')?.classList.remove('hidden');
    syncLifecycleState();
  });

  document.getElementById('btn-daily-close')?.addEventListener('click', closeDailyModal);

  document.getElementById('btn-daily-claim')?.addEventListener('click', () => {
    sound.unlock();
    if (!game.isDailyClaimable()) return;
    game.claimDailyReward(1);
    renderDailyModal();
    closeDailyModal();
  });

  document.getElementById('btn-daily-x2')?.addEventListener('click', async () => {
    sound.unlock();
    if (!game.isDailyClaimable()) return;
    await sdk.showRewarded({
      onOpen: () => {
        sound.pause();
        game.setPaused(true);
        sdk.gameplayStop();
      },
      onRewarded: () => {
        game.claimDailyReward(2);
        renderDailyModal();
        document.getElementById('daily-modal')?.classList.add('hidden');
      },
      onClose: () => {
        syncLifecycleState();
      }
    });
  });

  document.getElementById('btn-lang')?.addEventListener('click', async () => {
    sound.unlock();
    cycleLanguage();
    catalog = await sdk.getCatalog();
    renderShopModal();
    renderDailyModal();
    game.renderUI();
    persist();
  });

  document.getElementById('btn-sound')?.addEventListener('click', () => {
    sound.setMuted(!sound.muted);
    if (!sound.muted) {
      sound.unlock();
      sound.playBrewTap();
    }
    updateSoundBtn();
    persist();
  });

  // Buy Amount Toggle
  document.getElementById('btn-buy-x1')?.addEventListener('click', () => {
    sound.unlock();
    game.setBuyAmount(1);
  });
  document.getElementById('btn-buy-x10')?.addEventListener('click', () => {
    sound.unlock();
    game.setBuyAmount(10);
  });

  // VIP Investor Banner Handlers
  document.getElementById('btn-vip-claim')?.addEventListener('click', async () => {
    sound.unlock();
    if (!game.vipOffer) return;
    await sdk.showRewarded({
      onOpen: () => {
        sound.pause();
        game.setPaused(true);
        sdk.gameplayStop();
      },
      onRewarded: () => {
        game.claimVip();
      },
      onClose: () => {
        syncLifecycleState();
      }
    });
  });

  document.getElementById('btn-vip-close')?.addEventListener('click', () => {
    game.dismissVip();
  });

  // Bottom Rewarded Boosters
  document.getElementById('btn-boost-x2')?.addEventListener('click', async () => {
    sound.unlock();
    await sdk.showRewarded({
      onOpen: () => {
        sound.pause();
        game.setPaused(true);
        sdk.gameplayStop();
      },
      onRewarded: () => {
        game.activateX2Boost();
      },
      onClose: () => {
        syncLifecycleState();
      }
    });
  });

  document.getElementById('btn-boost-rush')?.addEventListener('click', async () => {
    sound.unlock();
    await sdk.showRewarded({
      onOpen: () => {
        sound.pause();
        game.setPaused(true);
        sdk.gameplayStop();
      },
      onRewarded: () => {
        game.activateInstantRush();
      },
      onClose: () => {
        syncLifecycleState();
      }
    });
  });

  // Prestige / New City Modal
  const openPrestigeModal = () => {
    const curBonus = game.cityIndex * 50;
    const nextBonus = (game.cityIndex + 1) * 50;
    const threshold = getPrestigeThreshold(game.cityIndex);
    const ready = game.canPrestige();

    const curEl = document.getElementById('prestige-cur-val');
    const nextEl = document.getElementById('prestige-next-val');
    const needEl = document.getElementById('prestige-need-msg');
    const confirmBtn = document.getElementById('btn-prestige-confirm');

    if (curEl) curEl.textContent = `+${curBonus}%`;
    if (nextEl) nextEl.textContent = `+${nextBonus}%`;
    if (needEl) {
      if (ready) {
        needEl.classList.add('hidden');
      } else {
        const missing = Math.max(0, threshold - game.cityEarnings);
        needEl.textContent = t('prestigeNeedMore', { need: formatMoney(missing) });
        needEl.classList.remove('hidden');
      }
    }
    if (confirmBtn) {
      confirmBtn.disabled = !ready;
      confirmBtn.textContent = ready ? t('prestigeConfirm') : t('prestigeNotReady');
    }

    document.getElementById('prestige-modal')?.classList.remove('hidden');
    syncLifecycleState();
  };

  document.getElementById('btn-prestige')?.addEventListener('click', () => {
    sound.unlock();
    openPrestigeModal();
  });

  const closePrestigeModal = () => {
    document.getElementById('prestige-modal')?.classList.add('hidden');
    syncLifecycleState();
  };

  document.getElementById('btn-prestige-close')?.addEventListener('click', closePrestigeModal);
  document.getElementById('btn-prestige-cancel')?.addEventListener('click', closePrestigeModal);

  document.getElementById('btn-prestige-confirm')?.addEventListener('click', async () => {
    if (!game.canPrestige()) return;
    sound.unlock();
    document.getElementById('prestige-modal')?.classList.add('hidden');

    await sdk.showInterstitial({
      onOpen: () => {
        sound.pause();
        game.setPaused(true);
        sdk.gameplayStop();
      },
      onClose: () => {
        game.performPrestige();
        syncLifecycleState();
      }
    });
  });

  // Backdrop click to close informational modals (shop / prestige / daily)
  document.getElementById('shop-modal')?.addEventListener('click', (e) => {
    if (e.target.id === 'shop-modal') {
      closeShopModal();
    }
  });
  document.getElementById('daily-modal')?.addEventListener('click', (e) => {
    if (e.target.id === 'daily-modal') {
      closeDailyModal();
    }
  });
  document.getElementById('prestige-modal')?.addEventListener('click', (e) => {
    if (e.target.id === 'prestige-modal') {
      closePrestigeModal();
    }
  });

  // Yandex SDK & Browser Lifecycle
  sdk.bindLifecycleEvents({
    onPause: () => {
      sound.pause();
      game.setPaused(true);
      sdk.gameplayStop();
    },
    onResume: () => {
      syncLifecycleState();
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      persist();
      sound.pause();
      game.setPaused(true);
      sdk.gameplayStop();
    } else if (!sdk._adBusy) {
      syncLifecycleState();
    }
  });

  window.addEventListener('pagehide', persist);
  window.addEventListener('beforeunload', persist);
  window.addEventListener('resize', () => cafeCanvas.resize());
  window.addEventListener('contextmenu', (e) => e.preventDefault());

  // Start Game Loop & Signal Ready
  game.start();
  sdk.loadingReady();
  syncLifecycleState();
}

bootstrap().catch((err) => {
  console.error('[CoffeeTycoon] Bootstrap error:', err);
});
