import {
  ARENA_MAPS,
  DAILY_REWARDS,
  HEROES,
  HERO_MAP,
  META_UPGRADES,
  SHOP_ITEMS,
  getMetaUpgradeCost
} from './data.js';
import {
  applyTranslations,
  cycleLanguage,
  detectLanguage,
  getLanguage,
  setLanguage,
  t
} from './i18n.js';
import { SoundManager } from './audio.js';
import { YandexSDK, DEFAULT_CATALOG } from './yandex.js';
import { NeonSurvivorGame } from './game.js';

function formatTime(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function getLocalDateStr(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getDaysBetween(isoA, isoB) {
  if (!isoA || !isoB) return 999;
  const [ya, ma, da] = isoA.split('-').map(Number);
  const [yb, mb, db] = isoB.split('-').map(Number);
  if (!ya || !ma || !da || !yb || !mb || !db) return 999;
  const utcA = Date.UTC(ya, ma - 1, da);
  const utcB = Date.UTC(yb, mb - 1, db);
  return Math.round((utcB - utcA) / 86400000);
}

async function bootstrap() {
  document.addEventListener('contextmenu', (e) => e.preventDefault());

  const sdk = new YandexSDK();
  await sdk.init();

  const save = await sdk.loadData();
  const initialLang = sdk.lang ? detectLanguage(sdk.lang) : (save.lang || detectLanguage(null));
  setLanguage(initialLang);
  save.lang = initialLang;
  applyTranslations();

  const audio = new SoundManager();
  audio.setMuted(save.muted);

  let catalog = await sdk.getCatalog();
  let currentDraft = [];
  let creditedGoldThisRun = 0;
  let creditedTimeThisRun = 0;
  let stateBeforeShop = null;
  let bossBannerTimer = null;
  let phaseBannerTimer = null;
  let toastTimer = null;

  // DOM References
  const canvas = document.getElementById('game-canvas');
  const hudTime = document.getElementById('hud-time');
  const hudKills = document.getElementById('hud-kills');
  const hudGold = document.getElementById('hud-gold');
  const hudLevel = document.getElementById('hud-level');
  const hudHp = document.getElementById('hud-hp');
  const xpFill = document.getElementById('xp-fill');

  const btnShop = document.getElementById('btn-shop');
  const btnLang = document.getElementById('btn-lang');
  const btnSound = document.getElementById('btn-sound');
  const soundIcon = document.getElementById('sound-icon');
  const btnPause = document.getElementById('btn-pause');

  const bossBanner = document.getElementById('boss-banner');
  const phaseBanner = document.getElementById('phase-banner');
  const onboardingHint = document.getElementById('onboarding-hint');
  const toastBanner = document.getElementById('toast-banner');

  const menuModal = document.getElementById('menu-modal');
  const btnDaily = document.getElementById('btn-daily');
  const menuBest = document.getElementById('menu-best');
  const menuGold = document.getElementById('menu-gold');
  const tabHeroes = document.getElementById('tab-heroes');
  const tabUpgrades = document.getElementById('tab-upgrades');
  const tabArenas = document.getElementById('tab-arenas');
  const panelHeroes = document.getElementById('panel-heroes');
  const panelUpgrades = document.getElementById('panel-upgrades');
  const panelArenas = document.getElementById('panel-arenas');
  const heroesList = document.getElementById('heroes-list');
  const upgradesList = document.getElementById('upgrades-list');
  const arenasList = document.getElementById('arenas-list');
  const btnPlay = document.getElementById('btn-play');

  const dailyModal = document.getElementById('daily-modal');
  const dailyGrid = document.getElementById('daily-grid');
  const dailyStatusMsg = document.getElementById('daily-status-msg');
  const dailyActions = document.getElementById('daily-actions');
  const btnDailyClaim = document.getElementById('btn-daily-claim');
  const btnDailyX2 = document.getElementById('btn-daily-x2');
  const dailyX2Text = document.getElementById('daily-x2-text');
  const btnDailyClose = document.getElementById('btn-daily-close');

  const pauseModal = document.getElementById('pause-modal');
  const btnResume = document.getElementById('btn-resume');
  const btnPauseShop = document.getElementById('btn-pause-shop');
  const btnExitMenu = document.getElementById('btn-exit-menu');

  const levelupModal = document.getElementById('levelup-modal');
  const levelupBadge = document.getElementById('levelup-badge');
  const skillCardsEl = document.getElementById('skill-cards');
  const btnTakeAll = document.getElementById('btn-take-all');
  const btnRerollSkills = document.getElementById('btn-reroll-skills');

  const gameoverModal = document.getElementById('gameover-modal');
  const newRecordPill = document.getElementById('new-record-pill');
  const goKills = document.getElementById('go-kills');
  const goTime = document.getElementById('go-time');
  const goGold = document.getElementById('go-gold');
  const goScore = document.getElementById('go-score');
  const btnRevive = document.getElementById('btn-revive');
  const btnDoubleGold = document.getElementById('btn-double-gold');
  const doubleGoldText = document.getElementById('double-gold-text');
  const btnPlayAgain = document.getElementById('btn-play-again');
  const btnToHangar = document.getElementById('btn-to-hangar');

  const shopModal = document.getElementById('shop-modal');
  const shopGoldBalance = document.getElementById('shop-gold-balance');
  const shopItemsEl = document.getElementById('shop-items');
  const btnShopClose = document.getElementById('btn-shop-close');

  const updateSoundIcon = () => {
    soundIcon.textContent = audio.muted ? '🔇' : '🔊';
  };
  updateSoundIcon();

  const showToast = (msg) => {
    if (!toastBanner) return;
    toastBanner.textContent = msg;
    toastBanner.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastBanner.classList.add('hidden');
    }, 2200);
  };

  const syncGameMeta = () => {
    game.setMetaConfig({
      heroId: save.selectedHero,
      mapId: save.selectedMap,
      metaUpgrades: save.metaUpgrades,
      cyberGoldBonus: Boolean(save.cyberHeroPack || save.selectedHero === 'samurai')
    });
  };

  const persist = () => {
    sdk.saveData(save);
  };

  const grantProduct = async (productId, { silent = false } = {}) => {
    let changed = false;
    if (productId === 'no_ads') {
      if (!save.noAds) {
        save.noAds = true;
        sdk.noAds = true;
        changed = true;
      }
    } else if (productId === 'cyber_hero') {
      if (!save.cyberHeroPack || !save.unlockedHeroes.includes('samurai')) {
        save.cyberHeroPack = true;
        if (!save.unlockedHeroes.includes('samurai')) {
          save.unlockedHeroes.push('samurai');
        }
        save.selectedHero = 'samurai';
        changed = true;
      }
    } else if (productId === 'gold_pack') {
      save.gold += 1500;
      changed = true;
    }

    if (changed) {
      syncGameMeta();
      persist();
      renderMenu();
      renderShop();
      if (game.state === 'menu') {
        hudGold.textContent = String(save.gold);
      }
      if (!silent) {
        audio.playBuy();
        showToast(t('iapPurchasedToast'));
      }
    }
  };

  const triggerPurchase = async (productId) => {
    const def = SHOP_ITEMS.find((i) => i.id === productId);
    if (!def) return;
    audio.playClick();
    audio.setPaused(true);
    sdk.gameplayStop();
    try {
      const res = await sdk.purchase(productId, {
        consumable: def.consumable,
        onGrant: (id) => grantProduct(id)
      });
      if (res.ok) {
        renderShop();
        renderMenu();
      }
    } finally {
      if (!document.hidden && !sdk._adBusy) {
        audio.setPaused(false);
      }
    }
  };

  const renderHeroes = () => {
    heroesList.innerHTML = '';
    for (const hero of HEROES) {
      const owned = save.unlockedHeroes.includes(hero.id);
      const selected = save.selectedHero === hero.id;

      const row = document.createElement('div');
      row.className = `hero-row${selected ? ' is-selected' : ''}${hero.id === 'samurai' ? ' is-samurai' : ''}`;

      const left = document.createElement('div');
      left.className = 'row-left';

      const icon = document.createElement('div');
      icon.className = 'row-icon';
      icon.textContent = hero.icon;
      icon.style.borderColor = hero.color;

      const info = document.createElement('div');
      info.className = 'row-info';

      const title = document.createElement('div');
      title.className = 'row-title';
      title.textContent = t(`hero_${hero.id}_name`);

      if (hero.goldBonus > 0) {
        const tag = document.createElement('span');
        tag.className = 'perk-tag';
        tag.textContent = t('heroCyberPerk');
        title.appendChild(tag);
      }

      const desc = document.createElement('div');
      desc.className = 'row-desc';
      desc.textContent = t(`hero_${hero.id}_desc`);

      info.appendChild(title);
      info.appendChild(desc);
      left.appendChild(icon);
      left.appendChild(info);

      const actions = document.createElement('div');
      actions.className = 'row-actions';

      if (owned) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `mini-btn${selected ? ' btn-owned' : ''}`;
        btn.textContent = selected ? t('selected') : t('select');
        btn.disabled = selected;
        btn.addEventListener('click', () => {
          audio.unlock();
          audio.playClick();
          save.selectedHero = hero.id;
          syncGameMeta();
          persist();
          renderHeroes();
        });
        actions.appendChild(btn);
      } else {
        const btnGold = document.createElement('button');
        btnGold.type = 'button';
        btnGold.className = 'mini-btn btn-gold';
        btnGold.textContent = `🪙 ${hero.unlockGold}`;
        btnGold.disabled = save.gold < hero.unlockGold;
        btnGold.addEventListener('click', () => {
          audio.unlock();
          if (save.gold < hero.unlockGold) return;
          save.gold -= hero.unlockGold;
          save.unlockedHeroes.push(hero.id);
          save.selectedHero = hero.id;
          audio.playBuy();
          syncGameMeta();
          persist();
          renderMenu();
        });
        actions.appendChild(btnGold);

        if (hero.iapId) {
          const unit = getLanguage() === 'ru' ? 'гол.' : 'Votes';
          const priceStr = catalog[hero.iapId] || `${DEFAULT_CATALOG[hero.iapId].priceValue} ${unit}`;
          const btnYan = document.createElement('button');
          btnYan.type = 'button';
          btnYan.className = 'mini-btn btn-yan';
          btnYan.textContent = `💎 ${priceStr}`;
          btnYan.addEventListener('click', () => {
            audio.unlock();
            triggerPurchase(hero.iapId);
          });
          actions.appendChild(btnYan);
        }
      }

      row.appendChild(left);
      row.appendChild(actions);
      heroesList.appendChild(row);
    }
  };

  const renderUpgrades = () => {
    upgradesList.innerHTML = '';
    for (const upg of META_UPGRADES) {
      const lv = save.metaUpgrades[upg.id] || 0;
      const isMax = lv >= upg.maxLevel;
      const cost = getMetaUpgradeCost(upg, lv);

      const row = document.createElement('div');
      row.className = 'upgrade-row';

      const left = document.createElement('div');
      left.className = 'row-left';

      const icon = document.createElement('div');
      icon.className = 'row-icon';
      icon.textContent = upg.icon;

      const info = document.createElement('div');
      info.className = 'row-info';

      const title = document.createElement('div');
      title.className = 'row-title';
      title.textContent = `${t(`meta_${upg.id}_name`)} (${t('lvlShort')} ${lv}/${upg.maxLevel})`;

      const desc = document.createElement('div');
      desc.className = 'row-desc';
      desc.textContent = t(`meta_${upg.id}_desc`);

      info.appendChild(title);
      info.appendChild(desc);
      left.appendChild(icon);
      left.appendChild(info);

      const actions = document.createElement('div');
      actions.className = 'row-actions';

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `mini-btn${isMax ? ' btn-owned' : ' btn-gold'}`;
      btn.textContent = isMax ? t('maxed') : `🪙 ${cost}`;
      btn.disabled = isMax || save.gold < cost;
      btn.addEventListener('click', () => {
        audio.unlock();
        if (isMax || save.gold < cost) return;
        save.gold -= cost;
        save.metaUpgrades[upg.id] = lv + 1;
        audio.playBuy();
        syncGameMeta();
        persist();
        renderMenu();
      });

      actions.appendChild(btn);
      row.appendChild(left);
      row.appendChild(actions);
      upgradesList.appendChild(row);
    }
  };

  const renderArenas = () => {
    arenasList.innerHTML = '';
    for (const map of ARENA_MAPS) {
      const selected = save.selectedMap === map.id;

      const row = document.createElement('div');
      row.className = `arena-row${selected ? ' is-selected' : ''}`;

      const left = document.createElement('div');
      left.className = 'row-left';

      const icon = document.createElement('div');
      icon.className = 'row-icon';
      icon.textContent = map.icon;
      icon.style.borderColor = map.accent;

      const info = document.createElement('div');
      info.className = 'row-info';

      const title = document.createElement('div');
      title.className = 'row-title';
      title.textContent = t(`map_${map.id}_name`);

      const desc = document.createElement('div');
      desc.className = 'row-desc';
      desc.textContent = t(`map_${map.id}_desc`);

      info.appendChild(title);
      info.appendChild(desc);
      left.appendChild(icon);
      left.appendChild(info);

      const actions = document.createElement('div');
      actions.className = 'row-actions';

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `mini-btn${selected ? ' btn-owned' : ''}`;
      btn.textContent = selected ? t('selected') : t('select');
      btn.disabled = selected;
      btn.addEventListener('click', () => {
        audio.unlock();
        audio.playClick();
        save.selectedMap = map.id;
        syncGameMeta();
        persist();
        renderArenas();
      });

      actions.appendChild(btn);
      row.appendChild(left);
      row.appendChild(actions);
      arenasList.appendChild(row);
    }
  };

  const isDailyClaimable = () => {
    const today = getLocalDateStr();
    return save.dailyLastClaimDate !== today;
  };

  const getEffectiveStreak = () => {
    if (!save.dailyLastClaimDate) return 0;
    const today = getLocalDateStr();
    const diff = getDaysBetween(save.dailyLastClaimDate, today);
    if (diff === 0) return save.dailyStreak;
    if (diff === 1) return save.dailyStreak;
    return 0;
  };

  const renderDaily = () => {
    const claimable = isDailyClaimable();
    const streakIdx = getEffectiveStreak();
    const todayReward = DAILY_REWARDS[streakIdx] || DAILY_REWARDS[0];

    dailyGrid.innerHTML = '';
    for (let i = 0; i < DAILY_REWARDS.length; i++) {
      const reward = DAILY_REWARDS[i];
      const isDay7 = i === 6;
      const isClaimed = claimable ? i < streakIdx : i <= (streakIdx === 0 ? 6 : streakIdx - 1);
      const isToday = claimable && i === streakIdx;

      const cell = document.createElement('div');
      cell.className = `daily-day-card${isDay7 ? ' is-day7' : ''}${isClaimed ? ' is-claimed' : ''}${isToday ? ' is-today' : ''}`;
      cell.innerHTML = `
        <span class="daily-day-label">${t('dailyDay', { day: i + 1 })}</span>
        <span class="daily-day-ico">${isClaimed ? '✅' : isDay7 ? '💎' : '🪙'}</span>
        <span class="daily-day-val">+${reward}</span>
      `;
      dailyGrid.appendChild(cell);
    }

    if (claimable) {
      dailyStatusMsg.classList.add('hidden');
      dailyActions.classList.remove('hidden');
      btnDailyClaim.disabled = false;
      btnDailyX2.disabled = false;
      btnDailyClaim.textContent = t('dailyClaim', { gold: todayReward });
      dailyX2Text.textContent = t('dailyClaimX2', { gold: todayReward * 2 });
    } else {
      dailyStatusMsg.classList.remove('hidden');
      dailyActions.classList.add('hidden');
    }
  };

  const claimDailyReward = (multiplier = 1) => {
    if (!isDailyClaimable()) return;
    const streakIdx = getEffectiveStreak();
    const base = DAILY_REWARDS[streakIdx] || DAILY_REWARDS[0];
    const amount = base * multiplier;

    save.gold += amount;
    save.dailyLastClaimDate = getLocalDateStr();
    save.dailyStreak = (streakIdx + 1) % 7;
    persist();
    audio.playBuy();
    renderMenu();
    renderDaily();
    renderShop();
    showToast(t('dailyRewardToast', { gold: amount }));
  };

  const renderMenu = () => {
    menuBest.textContent = String(save.bestScore);
    menuGold.textContent = String(save.gold);
    if (game.state === 'menu') {
      hudGold.textContent = String(save.gold);
    }
    btnDaily.classList.toggle('is-claimable', isDailyClaimable());
    renderHeroes();
    renderUpgrades();
    renderArenas();
  };

  const renderShop = () => {
    shopGoldBalance.textContent = String(save.gold);
    shopItemsEl.innerHTML = '';
    const unit = getLanguage() === 'ru' ? 'гол.' : 'Votes';

    for (const item of SHOP_ITEMS) {
      const owned =
        (item.id === 'no_ads' && save.noAds) ||
        (item.id === 'cyber_hero' && (save.cyberHeroPack || save.unlockedHeroes.includes('samurai')));

      const row = document.createElement('div');
      row.className = 'shop-row';

      const left = document.createElement('div');
      left.className = 'row-left';

      const icon = document.createElement('div');
      icon.className = 'row-icon';
      icon.textContent = item.icon;
      icon.style.borderColor = item.accent;

      const info = document.createElement('div');
      info.className = 'row-info';

      const title = document.createElement('div');
      title.className = 'row-title';
      title.textContent = t(`iap_${item.id}_name`);

      const desc = document.createElement('div');
      desc.className = 'row-desc';
      desc.textContent = t(`iap_${item.id}_desc`);

      info.appendChild(title);
      info.appendChild(desc);
      left.appendChild(icon);
      left.appendChild(info);

      const actions = document.createElement('div');
      actions.className = 'row-actions';

      const priceText = catalog[item.id] || `${DEFAULT_CATALOG[item.id].priceValue} ${unit}`;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `mini-btn${owned ? ' btn-owned' : ' btn-yan'}`;
      btn.textContent = owned ? t('owned') : priceText;
      btn.disabled = owned;
      btn.addEventListener('click', () => {
        audio.unlock();
        triggerPurchase(item.id);
      });

      actions.appendChild(btn);
      row.appendChild(left);
      row.appendChild(actions);
      shopItemsEl.appendChild(row);
    }
  };

  const renderLevelUpCards = () => {
    skillCardsEl.innerHTML = '';

    if (currentDraft.length === 0) {
      // All 6 skills maxed out -> Overcharge fallback card
      btnTakeAll.classList.add('hidden');
      btnRerollSkills.classList.add('hidden');

      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'skill-card';
      card.innerHTML = `
        <span class="skill-icon">🔋</span>
        <div class="skill-body">
          <div class="skill-head">
            <span class="skill-name">${t('overchargeTitle')}</span>
            <span class="skill-lvl is-new">+15%</span>
          </div>
          <div class="skill-desc">${t('overchargeDesc')}</div>
        </div>
      `;
      card.addEventListener('click', () => {
        audio.playClick();
        game.applySkill('overcharge');
        closeLevelUpAndResume();
      });
      skillCardsEl.appendChild(card);
      return;
    }

    btnTakeAll.classList.remove('hidden');
    btnRerollSkills.classList.remove('hidden');

    for (const sk of currentDraft) {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'skill-card';
      card.style.borderColor = sk.color;

      const isNew = sk.currentLevel === 0;
      const lvlBadgeText = isNew
        ? `${t('skillNew')} ${t('lvlShort')}1`
        : `${t('lvlShort')}${sk.currentLevel} → ${sk.nextLevel}`;

      card.innerHTML = `
        <span class="skill-icon" style="border-color:${sk.color}">${sk.icon}</span>
        <div class="skill-body">
          <div class="skill-head">
            <span class="skill-name">${t(`skill_${sk.id}_name`)}</span>
            <span class="skill-lvl${isNew ? ' is-new' : ''}">${lvlBadgeText}</span>
          </div>
          <div class="skill-desc">${t(`skill_${sk.id}_desc`)}</div>
        </div>
      `;
      card.addEventListener('click', () => {
        audio.playClick();
        game.applySkill(sk.id);
        closeLevelUpAndResume();
      });
      skillCardsEl.appendChild(card);
    }
  };

  const closeLevelUpAndResume = () => {
    levelupModal.classList.add('hidden');
    game.setState('playing');
    sdk.gameplayStart();
  };

  const openShop = () => {
    if (!shopModal.classList.contains('hidden')) return;
    stateBeforeShop = game.state;
    if (game.state === 'playing') {
      game.setState('paused');
      sdk.gameplayStop();
    }
    renderShop();
    shopModal.classList.remove('hidden');
  };

  const closeShop = () => {
    shopModal.classList.add('hidden');
    if (stateBeforeShop === 'playing') {
      game.setState('playing');
      sdk.gameplayStart();
    }
    stateBeforeShop = null;
  };

  const openMenu = () => {
    // Credit any uncounted survival time when leaving a run cleanly
    const currentSec = Math.floor(game.elapsed);
    const deltaTime = Math.max(0, currentSec - creditedTimeThisRun);
    if (deltaTime > 0 && game.state !== 'menu') {
      save.totalPlaySeconds += deltaTime;
      creditedTimeThisRun = currentSec;
      persist();
    }

    pauseModal.classList.add('hidden');
    gameoverModal.classList.add('hidden');
    levelupModal.classList.add('hidden');
    onboardingHint.classList.add('hidden');
    game.setState('menu');
    sdk.gameplayStop();
    syncGameMeta();
    renderMenu();
    menuModal.classList.remove('hidden');

    if (!save.shortcutPrompted && save.totalPlaySeconds >= 120) {
      save.shortcutPrompted = true;
      persist();
      sdk.tryShowShortcut();
    }
  };

  const startNewRun = () => {
    creditedGoldThisRun = 0;
    creditedTimeThisRun = 0;
    menuModal.classList.add('hidden');
    dailyModal.classList.add('hidden');
    pauseModal.classList.add('hidden');
    gameoverModal.classList.add('hidden');
    levelupModal.classList.add('hidden');
    phaseBanner.classList.add('hidden');

    if (!save.onboardingDone) {
      onboardingHint.classList.remove('hidden', 'is-fading');
    } else {
      onboardingHint.classList.add('hidden');
    }

    syncGameMeta();
    game.startRun();
    sdk.gameplayStart();
  };

  const game = new NeonSurvivorGame(canvas, {
    audio,
    onHudUpdate: ({ elapsed, kills, runGold, level, xp, xpToNext, hp, maxHp }) => {
      hudTime.textContent = formatTime(elapsed);
      hudKills.textContent = String(kills);
      hudGold.textContent = game.state === 'menu' ? String(save.gold) : String(runGold);
      hudLevel.textContent = `${t('lvlShort')} ${level}`;
      hudHp.textContent = `❤ ${hp}/${maxHp}`;
      const pct = Math.min(100, Math.max(0, (xp / Math.max(1, xpToNext)) * 100));
      xpFill.style.width = `${pct}%`;
    },
    onBossAlert: () => {
      bossBanner.textContent = t('bossIncoming');
      bossBanner.classList.remove('hidden');
      clearTimeout(bossBannerTimer);
      bossBannerTimer = setTimeout(() => {
        bossBanner.classList.add('hidden');
      }, 2400);
    },
    onPhaseShift: (phase) => {
      const phaseKey = phase >= 4 ? 'phase_4_name' : phase === 3 ? 'phase_3_name' : 'phase_2_name';
      phaseBanner.textContent = t('phaseBanner', { phase, name: t(phaseKey) });
      phaseBanner.classList.remove('hidden');
      clearTimeout(phaseBannerTimer);
      phaseBannerTimer = setTimeout(() => {
        phaseBanner.classList.add('hidden');
      }, 2600);
    },
    onFirstMove: () => {
      if (save.onboardingDone) return;
      save.onboardingDone = true;
      persist();
      if (!onboardingHint.classList.contains('hidden')) {
        onboardingHint.classList.add('is-fading');
        setTimeout(() => {
          onboardingHint.classList.add('hidden');
        }, 460);
      }
    },
    onLevelUp: (newLevel) => {
      sdk.gameplayStop();
      levelupBadge.textContent = `${t('lvlShort')} ${newLevel}`;
      currentDraft = game.getAvailableSkillDraft();
      renderLevelUpCards();
      levelupModal.classList.remove('hidden');
    },
    onGameOver: (summary) => {
      sdk.gameplayStop();
      onboardingHint.classList.add('hidden');

      // Credit newly earned gold & play time without double-counting across revives
      const deltaGold = Math.max(0, summary.runGold - creditedGoldThisRun);
      save.gold += deltaGold;
      creditedGoldThisRun = summary.runGold;

      const deltaTime = Math.max(0, summary.survivalSeconds - creditedTimeThisRun);
      save.totalPlaySeconds += deltaTime;
      creditedTimeThisRun = summary.survivalSeconds;

      const isRecord = summary.score > save.bestScore;
      if (isRecord) {
        save.bestScore = summary.score;
      }
      persist();
      sdk.submitScore(summary.score);

      goKills.textContent = String(summary.kills);
      goTime.textContent = formatTime(summary.survivalSeconds);
      goGold.textContent = String(summary.runGold);
      goScore.textContent = String(summary.score);
      newRecordPill.classList.toggle('hidden', !isRecord);

      if (summary.reviveUsed) {
        btnRevive.classList.add('hidden');
      } else {
        btnRevive.classList.remove('hidden');
        btnRevive.disabled = false;
      }

      if (summary.doubleGoldClaimed || summary.runGold <= 0) {
        btnDoubleGold.disabled = true;
        doubleGoldText.textContent = summary.doubleGoldClaimed
          ? t('doubleGoldClaimed')
          : t('doubleGoldBtn');
      } else {
        btnDoubleGold.disabled = false;
        doubleGoldText.textContent = `${t('doubleGoldBtn')} (+${summary.runGold})`;
      }

      gameoverModal.classList.remove('hidden');

      // Yandex Review & Shortcut Prompts (non-blocking, once each)
      if (!save.reviewPrompted && (isRecord || summary.bossesDefeated >= 1)) {
        save.reviewPrompted = true;
        persist();
        sdk.tryRequestReview();
      } else if (!save.shortcutPrompted && save.totalPlaySeconds >= 120) {
        save.shortcutPrompted = true;
        persist();
        sdk.tryShowShortcut();
      }
    }
  });

  // Resize Handling
  const resizeObserver = new ResizeObserver(() => game.resize());
  resizeObserver.observe(canvas.parentElement);
  window.addEventListener('resize', () => game.resize());

  // Tab Switching in Hangar
  const setActiveTab = (tabName) => {
    tabHeroes.classList.toggle('is-active', tabName === 'heroes');
    tabUpgrades.classList.toggle('is-active', tabName === 'upgrades');
    tabArenas.classList.toggle('is-active', tabName === 'arenas');
    panelHeroes.classList.toggle('hidden', tabName !== 'heroes');
    panelUpgrades.classList.toggle('hidden', tabName !== 'upgrades');
    panelArenas.classList.toggle('hidden', tabName !== 'arenas');
  };

  tabHeroes.addEventListener('click', () => {
    audio.unlock();
    audio.playClick();
    setActiveTab('heroes');
  });

  tabUpgrades.addEventListener('click', () => {
    audio.unlock();
    audio.playClick();
    setActiveTab('upgrades');
  });

  tabArenas.addEventListener('click', () => {
    audio.unlock();
    audio.playClick();
    setActiveTab('arenas');
  });

  // Daily Reward Modal
  btnDaily.addEventListener('click', () => {
    audio.unlock();
    audio.playClick();
    renderDaily();
    dailyModal.classList.remove('hidden');
  });

  btnDailyClose.addEventListener('click', () => {
    audio.playClick();
    dailyModal.classList.add('hidden');
  });

  btnDailyClaim.addEventListener('click', () => {
    audio.unlock();
    claimDailyReward(1);
  });

  btnDailyX2.addEventListener('click', async () => {
    if (!isDailyClaimable()) return;
    audio.unlock();
    audio.playClick();
    btnDailyClaim.disabled = true;
    btnDailyX2.disabled = true;

    let rewarded = false;
    await sdk.showRewardedVideo({
      onOpen: () => audio.setPaused(true),
      onRewarded: () => {
        rewarded = true;
      },
      onClose: () => {
        if (!document.hidden) audio.setPaused(false);
      }
    });

    if (rewarded) {
      claimDailyReward(2);
    } else {
      btnDailyClaim.disabled = false;
      btnDailyX2.disabled = false;
    }
  });

  btnPlay.addEventListener('click', () => {
    audio.unlock();
    audio.playClick();
    startNewRun();
  });

  // Top HUD Controls
  btnShop.addEventListener('click', () => {
    audio.unlock();
    audio.playClick();
    openShop();
  });

  btnShopClose.addEventListener('click', () => {
    audio.playClick();
    closeShop();
  });

  btnLang.addEventListener('click', async () => {
    audio.unlock();
    audio.playClick();
    const next = cycleLanguage();
    save.lang = next;
    applyTranslations();
    catalog = await sdk.getCatalog();
    persist();
    renderMenu();
    renderShop();
    if (!dailyModal.classList.contains('hidden')) {
      renderDaily();
    }
    if (!levelupModal.classList.contains('hidden')) {
      levelupBadge.textContent = `${t('lvlShort')} ${game.level}`;
      renderLevelUpCards();
    }
  });

  btnSound.addEventListener('click', () => {
    audio.unlock();
    const muted = !audio.muted;
    audio.setMuted(muted);
    save.muted = muted;
    updateSoundIcon();
    if (!muted) audio.playClick();
    persist();
  });

  btnPause.addEventListener('click', () => {
    audio.unlock();
    audio.playClick();
    if (game.state === 'playing') {
      game.setState('paused');
      sdk.gameplayStop();
      pauseModal.classList.remove('hidden');
    } else if (game.state === 'paused' && !pauseModal.classList.contains('hidden')) {
      pauseModal.classList.add('hidden');
      game.setState('playing');
      sdk.gameplayStart();
    }
  });

  btnResume.addEventListener('click', () => {
    audio.playClick();
    pauseModal.classList.add('hidden');
    game.setState('playing');
    sdk.gameplayStart();
  });

  btnPauseShop.addEventListener('click', () => {
    audio.playClick();
    openShop();
  });

  btnExitMenu.addEventListener('click', () => {
    audio.playClick();
    openMenu();
  });

  // Level-Up Rewarded Ad Actions (#1 & #2)
  btnTakeAll.addEventListener('click', async () => {
    if (!currentDraft.length) return;
    audio.playClick();
    btnTakeAll.disabled = true;
    btnRerollSkills.disabled = true;

    let rewarded = false;
    await sdk.showRewarded({
      onOpen: () => audio.setPaused(true),
      onRewarded: () => {
        rewarded = true;
      },
      onClose: () => {
        audio.setPaused(false);
      }
    });

    btnTakeAll.disabled = false;
    btnRerollSkills.disabled = false;

    if (rewarded) {
      audio.playRevive();
      game.applyAllSkills(currentDraft.map((s) => s.id));
      closeLevelUpAndResume();
    }
  });

  btnRerollSkills.addEventListener('click', async () => {
    audio.playClick();
    btnTakeAll.disabled = true;
    btnRerollSkills.disabled = true;

    let rewarded = false;
    await sdk.showRewarded({
      onOpen: () => audio.setPaused(true),
      onRewarded: () => {
        rewarded = true;
      },
      onClose: () => {
        audio.setPaused(false);
      }
    });

    btnTakeAll.disabled = false;
    btnRerollSkills.disabled = false;

    if (rewarded) {
      currentDraft = game.getAvailableSkillDraft();
      renderLevelUpCards();
    }
  });

  // Game Over Rewarded Ad Actions (#3 & #4) + Interstitial
  btnRevive.addEventListener('click', async () => {
    if (game.reviveUsed) return;
    audio.playClick();
    btnRevive.disabled = true;

    let rewarded = false;
    await sdk.showRewarded({
      onOpen: () => audio.setPaused(true),
      onRewarded: () => {
        rewarded = true;
      },
      onClose: () => {
        audio.setPaused(false);
      }
    });

    if (rewarded && game.reviveHero()) {
      gameoverModal.classList.add('hidden');
      sdk.gameplayStart();
    } else {
      btnRevive.disabled = false;
    }
  });

  btnDoubleGold.addEventListener('click', async () => {
    const summary = game.getRunSummary();
    if (game.doubleGoldClaimed || summary.runGold <= 0) return;
    audio.playClick();
    btnDoubleGold.disabled = true;

    let rewarded = false;
    await sdk.showRewarded({
      onOpen: () => audio.setPaused(true),
      onRewarded: () => {
        rewarded = true;
      },
      onClose: () => {
        audio.setPaused(false);
      }
    });

    if (rewarded) {
      game.doubleGoldClaimed = true;
      save.gold += summary.runGold;
      persist();
      audio.playBuy();
      goGold.textContent = String(summary.runGold * 2);
      doubleGoldText.textContent = t('doubleGoldClaimed');
      renderMenu();
      renderShop();
    } else {
      btnDoubleGold.disabled = false;
    }
  });

  btnPlayAgain.addEventListener('click', async () => {
    audio.playClick();
    btnPlayAgain.disabled = true;
    await sdk.showInterstitial({
      onOpen: () => audio.setPaused(true),
      onClose: () => audio.setPaused(false)
    });
    btnPlayAgain.disabled = false;
    startNewRun();
  });

  btnToHangar.addEventListener('click', async () => {
    audio.playClick();
    btnToHangar.disabled = true;
    await sdk.showInterstitial({
      onOpen: () => audio.setPaused(true),
      onClose: () => audio.setPaused(false)
    });
    btnToHangar.disabled = false;
    openMenu();
  });

  // Platform & Visibility Lifecycle
  const handleSystemPause = () => {
    audio.setPaused(true);
    sdk.gameplayStop();
    if (game.state === 'playing') {
      game.setState('paused');
      pauseModal.classList.remove('hidden');
    }
  };

  const handleSystemResume = () => {
    if (!sdk._adBusy && !sdk._iapBusy && !document.hidden) {
      audio.setPaused(false);
    }
  };

  sdk.bindLifecycleEvents({
    onPause: handleSystemPause,
    onResume: handleSystemResume
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      handleSystemPause();
    } else {
      handleSystemResume();
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Escape') {
      if (!shopModal.classList.contains('hidden')) {
        closeShop();
      } else if (!dailyModal.classList.contains('hidden')) {
        dailyModal.classList.add('hidden');
      } else if (game.state === 'playing') {
        game.setState('paused');
        sdk.gameplayStop();
        pauseModal.classList.remove('hidden');
      } else if (game.state === 'paused' && !pauseModal.classList.contains('hidden')) {
        pauseModal.classList.add('hidden');
        game.setState('playing');
        sdk.gameplayStart();
      }
    }
  });

  // Restore unconsumed / permanent YAN purchases on startup
  await sdk.restorePurchases((productId) => grantProduct(productId, { silent: true }));

  syncGameMeta();
  renderMenu();
  renderShop();
  game.startLoop();
  sdk.loadingReady();
}

bootstrap().catch((err) => {
  console.error('[Bootstrap Error]', err);
});
