import { YandexSDK, SHOP_SKUS } from './yandex.js';
import { SoundManager } from './audio.js';
import { Game, UPGRADE_DEFS, DAILY_REWARDS } from './game.js';
import {
  detectLanguage,
  setLang,
  cycleLang,
  applyTranslations,
  t
} from './i18n.js';

function formatClock(sec) {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

async function bootstrap() {
  const sdk = new YandexSDK();
  await sdk.init();

  const savedData = await sdk.loadData();
  const initialLang = sdk.lang ? detectLanguage(sdk.lang) : (savedData.lang || detectLanguage(null));
  setLang(initialLang);

  const audio = new SoundManager();
  audio.setMuted(Boolean(savedData.muted));

  // DOM refs
  const canvas = document.getElementById('game-canvas');
  const goldEl = document.getElementById('gold-value');
  const gemsEl = document.getElementById('gems-value');
  const waveEl = document.getElementById('wave-value');

  const dailyBtn = document.getElementById('btn-daily');
  const dailyDot = document.getElementById('daily-dot');
  const shopBtn = document.getElementById('btn-shop');
  const langBtn = document.getElementById('btn-lang');
  const langLabel = document.getElementById('lang-label');
  const soundBtn = document.getElementById('btn-sound');
  const soundIcon = document.getElementById('sound-icon');
  const restartBtn = document.getElementById('btn-restart');

  const buyTowerBtn = document.getElementById('btn-buy-tower');
  const buyTowerCostEl = document.getElementById('buy-tower-cost');
  const upgradesBtn = document.getElementById('btn-upgrades');
  const upgradesDot = document.getElementById('upgrades-dot');

  const adCrateBtn = document.getElementById('btn-ad-crate');
  const adSpeedBtn = document.getElementById('btn-ad-speed');
  const adSpeedLabel = document.getElementById('ad-speed-label');
  const adSpeedBadge = document.getElementById('ad-speed-badge');
  const adStrikeBtn = document.getElementById('btn-ad-strike');

  const dailyModal = document.getElementById('daily-modal');
  const dailyGridEl = document.getElementById('daily-grid');
  const dailyStatusText = document.getElementById('daily-status-text');
  const dailyActionsEl = document.getElementById('daily-actions');
  const dailyClaimBtn = document.getElementById('btn-daily-claim');
  const dailyX2Btn = document.getElementById('btn-daily-x2');
  const dailyCloseBtn = document.getElementById('btn-daily-close');

  const shopModal = document.getElementById('shop-modal');
  const shopListEl = document.getElementById('shop-list');
  const shopCloseBtn = document.getElementById('btn-shop-close');

  const upgradesModal = document.getElementById('upgrades-modal');
  const upgradesGemsEl = document.getElementById('upgrades-gems');
  const upgradesListEl = document.getElementById('upgrades-list');
  const upgradesCloseBtn = document.getElementById('btn-upgrades-close');

  const gameOverModal = document.getElementById('gameover-modal');
  const finalScoreEl = document.getElementById('final-score');
  const finalWaveEl = document.getElementById('final-wave');
  const finalKillsEl = document.getElementById('final-kills');
  const finalBestEl = document.getElementById('final-best');
  const newRecordPill = document.getElementById('new-record-pill');
  const reviveBtn = document.getElementById('btn-revive');
  const playAgainBtn = document.getElementById('btn-play-again');

  const toastEl = document.getElementById('toast-banner');
  let toastTimer = 0;

  const showToast = (msg, kind = 'info') => {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.className = `toast-banner toast-${kind}`;
    toastEl.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.add('hidden');
    }, 2300);
  };

  let catalogPrices = await sdk.getCatalog();
  let latestState = null;

  const renderUpgradesModal = (state) => {
    if (!state) return;
    upgradesGemsEl.textContent = `💎 ${state.gems}`;
    upgradesListEl.innerHTML = '';

    const metaLabels = {
      damage: { name: t('upgDamageName'), desc: t('upgDamageDesc') },
      crit: { name: t('upgCritName'), desc: t('upgCritDesc') },
      wallHp: { name: t('upgWallHpName'), desc: t('upgWallHpDesc') },
      goldBonus: { name: t('upgGoldName'), desc: t('upgGoldDesc') }
    };

    for (const def of UPGRADE_DEFS) {
      const lvl = state.upgrades[def.key] || 0;
      const maxed = lvl >= def.maxLevel;
      const cost = game.getUpgradeCost(def.key);
      const affordable = !maxed && state.gems >= cost;

      const row = document.createElement('div');
      row.className = 'modal-list-item';

      const info = document.createElement('div');
      info.className = 'item-info';

      const title = document.createElement('div');
      title.className = 'item-title';
      title.textContent = `${def.icon} ${metaLabels[def.key].name} (${t('lvlShort')} ${lvl}/${def.maxLevel})`;

      const desc = document.createElement('div');
      desc.className = 'item-desc';
      desc.textContent = metaLabels[def.key].desc;

      info.appendChild(title);
      info.appendChild(desc);

      const actionBtn = document.createElement('button');
      actionBtn.type = 'button';
      actionBtn.className = `item-action-btn${affordable ? '' : ' is-disabled'}`;
      actionBtn.disabled = !affordable;
      actionBtn.textContent = maxed ? t('maxed') : `💎 ${cost}`;
      actionBtn.addEventListener('click', () => {
        audio.unlock();
        game.buyMetaUpgrade(def.key);
      });

      row.appendChild(info);
      row.appendChild(actionBtn);
      upgradesListEl.appendChild(row);
    }
  };

  const renderShopModal = (state) => {
    if (!state) return;
    shopListEl.innerHTML = '';

    const products = [
      {
        id: SHOP_SKUS.no_ads.id,
        consumable: false,
        icon: '🚫',
        name: t('shopNoAdsName'),
        desc: t('shopNoAdsDesc'),
        owned: state.noAds
      },
      {
        id: SHOP_SKUS.x2_speed_forever.id,
        consumable: false,
        icon: '⚡',
        name: t('shopX2Name'),
        desc: t('shopX2Desc'),
        owned: state.x2SpeedForever
      },
      {
        id: SHOP_SKUS.gems_pack.id,
        consumable: true,
        icon: '💎',
        name: t('shopGemsName'),
        desc: t('shopGemsDesc'),
        owned: false
      }
    ];

    for (const prod of products) {
      const row = document.createElement('div');
      row.className = `modal-list-item${prod.owned ? ' is-owned' : ''}`;

      const info = document.createElement('div');
      info.className = 'item-info';

      const title = document.createElement('div');
      title.className = 'item-title';
      title.textContent = `${prod.icon} ${prod.name}`;

      const desc = document.createElement('div');
      desc.className = 'item-desc';
      desc.textContent = prod.desc;

      info.appendChild(title);
      info.appendChild(desc);

      const buyBtn = document.createElement('button');
      buyBtn.type = 'button';
      buyBtn.className = `item-action-btn shop-buy-btn${prod.owned ? ' is-owned-btn' : ''}`;
      buyBtn.disabled = prod.owned;
      buyBtn.textContent = prod.owned ? t('owned') : (catalogPrices[prod.id] || '14 Votes');
      buyBtn.addEventListener('click', async () => {
        audio.unlock();
        audio.playClick();
        const res = await sdk.purchase(prod.id, {
          consumable: prod.consumable,
          onOpen: () => {
            audio.setPaused(true);
            sdk.gameplayStop();
          },
          onGrant: (grantedId) => {
            game.grantIapReward(grantedId);
          },
          onClose: () => {
            if (!document.hidden && !sdk._adBusy) {
              audio.setPaused(false);
            }
          }
        });
        if (res.ok) {
          audio.playPurchase();
          showToast(t('toastPurchaseSuccess'), 'success');
          renderShopModal(latestState);
        } else if (res.cancelled) {
          showToast(t('toastPurchaseCancel'), 'info');
        }
      });

      row.appendChild(info);
      row.appendChild(buyBtn);
      shopListEl.appendChild(row);
    }
  };

  const renderDailyModal = (state) => {
    if (!state) return;
    dailyGridEl.innerHTML = '';

    const canClaim = Boolean(state.canClaimDaily);
    const activeIdx = state.dailyDayIndex || 0;
    const claimedCutoff = canClaim ? activeIdx : ((state.dailyStreak + 6) % 7) + 1;

    DAILY_REWARDS.forEach((item, idx) => {
      const isClaimed = idx < claimedCutoff;
      const isActive = canClaim && idx === activeIdx;

      const card = document.createElement('div');
      card.className = `daily-card${idx === 6 ? ' is-day7' : ''}${isActive ? ' is-active' : ''}${isClaimed ? ' is-claimed' : ''}`;

      const dayLabel = document.createElement('div');
      dayLabel.className = 'daily-day-label';
      dayLabel.textContent = t('dailyDay', { n: item.day });

      const rewardsRow = document.createElement('div');
      rewardsRow.className = 'daily-rewards-row';

      const goldSpan = document.createElement('span');
      goldSpan.className = 'daily-gold';
      goldSpan.textContent = `🪙 ${item.gold}`;

      const gemsSpan = document.createElement('span');
      gemsSpan.className = 'daily-gems';
      gemsSpan.textContent = `💎 ${item.gems}`;

      rewardsRow.appendChild(goldSpan);
      rewardsRow.appendChild(gemsSpan);

      card.appendChild(dayLabel);
      card.appendChild(rewardsRow);

      if (isClaimed) {
        const badge = document.createElement('div');
        badge.className = 'daily-badge';
        badge.textContent = `✓ ${t('dailyClaimedBadge')}`;
        card.appendChild(badge);
      }

      dailyGridEl.appendChild(card);
    });

    dailyStatusText.classList.toggle('hidden', canClaim);
    dailyActionsEl.classList.toggle('hidden', !canClaim);
    dailyClaimBtn.disabled = !canClaim;
    dailyX2Btn.disabled = !canClaim;
  };

  const game = new Game({
    canvas,
    sdk,
    audio,
    savedData,
    onToast: showToast,
    onStateChange: (state) => {
      latestState = state;
      goldEl.textContent = String(state.gold);
      gemsEl.textContent = String(state.gems);
      waveEl.textContent = String(state.wave);

      buyTowerCostEl.textContent = `🪙 ${state.buyCost}`;
      const canBuy = state.gold >= state.buyCost && state.hasEmptyCell && state.playState === 'PLAYING';
      buyTowerBtn.classList.toggle('is-affordable', canBuy);
      upgradesDot.classList.toggle('hidden', !state.canAffordUpgrade);
      dailyBtn.classList.toggle('is-claimable', Boolean(state.canClaimDaily));
      dailyDot.classList.toggle('hidden', !state.canClaimDaily);

      // Speed booster button state
      if (state.x2SpeedForever) {
        adSpeedLabel.textContent = state.x2ForeverEnabled ? t('adSpeedForeverOn') : t('adSpeedForeverOff');
        adSpeedBadge.classList.add('hidden');
        adSpeedBtn.classList.toggle('is-active-boost', state.x2ForeverEnabled);
      } else if (state.x2AdRemaining > 0) {
        adSpeedLabel.textContent = `⚡ ${formatClock(state.x2AdRemaining)}`;
        adSpeedBadge.classList.add('hidden');
        adSpeedBtn.classList.toggle('is-active-boost', state.x2AdSpeedToggle);
      } else {
        adSpeedLabel.textContent = t('adSpeed');
        adSpeedBadge.classList.remove('hidden');
        adSpeedBtn.classList.remove('is-active-boost');
      }

      const isGameOver = state.playState === 'GAME_OVER';
      gameOverModal.classList.toggle('hidden', !isGameOver);
      if (isGameOver) {
        finalScoreEl.textContent = String(state.score);
        finalWaveEl.textContent = String(state.wave);
        finalKillsEl.textContent = String(state.kills);
        finalBestEl.textContent = String(state.bestScore);
        newRecordPill.classList.toggle('hidden', !state.newRecordReached);
        reviveBtn.classList.toggle('hidden', state.hasUsedRevive);
      }

      if (!upgradesModal.classList.contains('hidden')) {
        renderUpgradesModal(state);
      }
      if (!shopModal.classList.contains('hidden')) {
        renderShopModal(state);
      }
      if (!dailyModal.classList.contains('hidden')) {
        renderDailyModal(state);
      }
    }
  });

  // Restore any pending or permanent IAPs from Yandex Payments on startup
  await sdk.restorePurchases((productId) => {
    game.grantIapReward(productId);
  });

  const updateLangUI = async (lang) => {
    langLabel.textContent = lang.toUpperCase();
    applyTranslations();
    catalogPrices = await sdk.getCatalog();
    if (latestState) {
      if (!upgradesModal.classList.contains('hidden')) renderUpgradesModal(latestState);
      if (!shopModal.classList.contains('hidden')) renderShopModal(latestState);
      if (!dailyModal.classList.contains('hidden')) renderDailyModal(latestState);
      game._emitState();
    }
  };

  const updateSoundUI = () => {
    soundIcon.textContent = audio.muted ? '🔇' : '🔊';
  };

  await updateLangUI(initialLang);
  updateSoundUI();

  // HUD & Modal handlers
  dailyBtn.addEventListener('click', () => {
    audio.unlock();
    audio.playClick();
    shopModal.classList.add('hidden');
    upgradesModal.classList.add('hidden');
    game.pauseForOverlay();
    sdk.gameplayStop();
    renderDailyModal(latestState);
    dailyModal.classList.remove('hidden');
  });

  dailyClaimBtn.addEventListener('click', () => {
    audio.unlock();
    game.claimDailyReward(1);
    renderDailyModal(latestState);
  });

  dailyX2Btn.addEventListener('click', async () => {
    audio.unlock();
    await game.claimDailyWithAd();
    if (!dailyModal.classList.contains('hidden')) {
      game.pauseForOverlay();
      sdk.gameplayStop();
      renderDailyModal(latestState);
    }
  });

  dailyCloseBtn.addEventListener('click', () => {
    audio.unlock();
    audio.playClick();
    dailyModal.classList.add('hidden');
    game.resumeFromOverlay();
    if (game.playState === 'PLAYING') {
      sdk.gameplayStart();
    }
    game.maybePromptShortcut();
  });

  shopBtn.addEventListener('click', () => {
    audio.unlock();
    audio.playClick();
    dailyModal.classList.add('hidden');
    upgradesModal.classList.add('hidden');
    game.pauseForOverlay();
    sdk.gameplayStop();
    renderShopModal(latestState);
    shopModal.classList.remove('hidden');
  });

  shopCloseBtn.addEventListener('click', () => {
    audio.unlock();
    audio.playClick();
    shopModal.classList.add('hidden');
    game.resumeFromOverlay();
    if (game.playState === 'PLAYING') {
      sdk.gameplayStart();
    }
    game.maybePromptShortcut();
  });

  upgradesBtn.addEventListener('click', () => {
    audio.unlock();
    audio.playClick();
    dailyModal.classList.add('hidden');
    shopModal.classList.add('hidden');
    game.pauseForOverlay();
    sdk.gameplayStop();
    renderUpgradesModal(latestState);
    upgradesModal.classList.remove('hidden');
  });

  upgradesCloseBtn.addEventListener('click', () => {
    audio.unlock();
    audio.playClick();
    upgradesModal.classList.add('hidden');
    game.resumeFromOverlay();
    if (game.playState === 'PLAYING') {
      sdk.gameplayStart();
    }
    game.maybePromptShortcut();
  });

  langBtn.addEventListener('click', async () => {
    audio.unlock();
    audio.playClick();
    const nextLang = cycleLang();
    await updateLangUI(nextLang);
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
    dailyModal.classList.add('hidden');
    shopModal.classList.add('hidden');
    upgradesModal.classList.add('hidden');
    game.restart({ showAd: true });
  });

  buyTowerBtn.addEventListener('click', () => {
    audio.unlock();
    game.buyTower();
  });

  adCrateBtn.addEventListener('click', () => {
    audio.unlock();
    game.triggerSupplyCrateAd();
  });

  adSpeedBtn.addEventListener('click', () => {
    audio.unlock();
    game.triggerX2BoostOrToggle();
  });

  adStrikeBtn.addEventListener('click', () => {
    audio.unlock();
    game.triggerOrbitalStrikeAd();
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

  // Yandex Games compliance
  document.addEventListener('contextmenu', (e) => e.preventDefault());

  const hasModalOpen = () => (
    !dailyModal.classList.contains('hidden')
    || !shopModal.classList.contains('hidden')
    || !upgradesModal.classList.contains('hidden')
    || !gameOverModal.classList.contains('hidden')
  );

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      audio.setPaused(true);
      sdk.gameplayStop();
    } else if (!sdk._adBusy && !sdk._iapBusy) {
      audio.setPaused(false);
      if (game.playState === 'PLAYING' && !hasModalOpen()) {
        sdk.gameplayStart();
      }
    }
  });

  window.addEventListener('blur', () => audio.setPaused(true));
  window.addEventListener('focus', () => {
    if (!document.hidden && !sdk._adBusy && !sdk._iapBusy) {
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
      if (!document.hidden && !sdk._adBusy && !sdk._iapBusy) {
        audio.setPaused(false);
        if (!hasModalOpen()) {
          game.resumeFromOverlay();
          if (game.playState === 'PLAYING') {
            sdk.gameplayStart();
          }
        }
      }
    }
  });

  sdk.loadingReady();
  game.start();
}

bootstrap();
