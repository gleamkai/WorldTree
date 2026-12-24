// UI Controller: HUD, Blueprint Minimap & Full Map, Crafting Workbench, Buddy Manager & Dex
window.GameUI = (function () {
  let bannerTimer = null;
  let lastPartySig = '';

  const JOB_LABELS = {
    mine: { text: '⛏️ 채굴중', cls: 'mine' },
    fight: { text: '⚔️ 전투중', cls: 'fight' },
    follow: { text: '🐾 따라오기', cls: '' }
  };

  function el(id) {
    return document.getElementById(id);
  }

  function toast(msg, kind = '') {
    const box = el('toast-container');
    if (!box) return;
    const div = document.createElement('div');
    div.className = 'toast-msg ' + kind;
    div.textContent = msg;
    box.appendChild(div);
    setTimeout(() => {
      div.style.opacity = '0';
      div.style.transition = 'opacity 0.3s';
      setTimeout(() => div.remove(), 320);
    }, 3200);
  }

  function spawnFloatingText(x, y, text, color = '#ffffff') {
    const layer = el('floating-layer');
    if (!layer) return;
    const d = document.createElement('div');
    d.className = 'float-num';
    d.style.left = x + 'px';
    d.style.top = y + 'px';
    d.style.color = color;
    d.textContent = text;
    layer.appendChild(d);
    setTimeout(() => d.remove(), 1080);
  }

  function showRegionBanner(reg) {
    const pillIcon = el('region-icon');
    const pillName = el('region-name');
    if (pillIcon) pillIcon.textContent = reg.icon;
    if (pillName) pillName.textContent = reg.name;

    const banner = el('region-banner');
    if (!banner) return;
    banner.textContent = `${reg.icon} ${reg.name}`;
    banner.classList.remove('hidden');
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => banner.classList.add('hidden'), 2400);
  }

  // Draw the user's 8-region blueprint map on either minimap or full map canvas!
  function drawMapCanvas(canvas, isFull) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    const st = window.GameEngine.getState();
    const R = window.GameData.REGIONS;

    // Ocean background
    ctx.fillStyle = '#124673';
    ctx.fillRect(0, 0, W, H);

    // Coordinate mapper: world [-190..190] -> canvas [12..W-12]
    const pad = isFull ? 28 : 12;
    const scale = (W - pad * 2) / 380;
    const toX = wx => W / 2 + wx * scale;
    const toY = wz => H / 2 + wz * scale;

    // Draw bridges (Sky Rainbow Bridge + Whale Wooden Pier)
    ctx.strokeStyle = '#ffdf6b';
    ctx.lineWidth = isFull ? 6 : 3;
    ctx.beginPath();
    ctx.moveTo(toX(-52), toY(-92));
    ctx.lineTo(toX(-95), toY(-104));
    ctx.stroke();

    ctx.strokeStyle = '#b57c45';
    ctx.beginPath();
    ctx.moveTo(toX(-74), toY(12));
    ctx.lineTo(toX(-112), toY(12));
    ctx.stroke();

    // Draw all 8 regions matching the user's blueprint layout!
    const drawOrder = ['miner', 'birds', 'monsters', 'worldtree', 'village', 'radiation', 'whale', 'sky'];
    drawOrder.forEach(k => {
      const reg = R[k];
      const cx = toX(reg.cx);
      const cy = toY(reg.cz);
      const rad = reg.radius * scale * (k === 'miner' || k === 'birds' || k === 'monsters' ? 1.05 : 1.0);

      ctx.beginPath();
      if (k === 'whale') {
        ctx.ellipse(cx, cy, rad * 1.15, rad * 0.72, 0, 0, Math.PI * 2);
      } else {
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      }
      ctx.fillStyle = reg.mapColor;
      ctx.fill();
      ctx.strokeStyle = k === 'sky' ? '#ffffff' : 'rgba(15, 30, 48, 0.55)';
      ctx.lineWidth = isFull ? 2 : 1.2;
      ctx.stroke();

      // Label
      ctx.fillStyle = '#0c1b2e';
      ctx.font = `bold ${isFull ? 13 : 9}px "Malgun Gothic", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(isFull ? `${reg.icon} ${reg.shortName}` : reg.shortName, cx, cy);
    });

    // Draw Bosses on map!
    st.wildMonsters.forEach(m => {
      if (!m.def.isBoss || m.respawnTimer > 0) return;
      const bx = toX(m.x);
      const by = toY(m.z);
      ctx.beginPath();
      ctx.arc(bx, by, isFull ? 7 : 4.2, 0, Math.PI * 2);
      ctx.fillStyle = '#ff2e63';
      ctx.fill();
      ctx.strokeStyle = '#ffe47a';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      if (isFull) {
        ctx.fillStyle = '#fff5b8';
        ctx.font = 'bold 11px "Malgun Gothic", sans-serif';
        ctx.fillText(`☠️${m.def.name}`, bx, by - 11);
      }
    });

    // Draw Active Party Buddies (emerald dots)
    st.allBuddies.forEach(b => {
      if (!b.inParty || !b.entity) return;
      ctx.beginPath();
      ctx.arc(toX(b.entity.x), toY(b.entity.z), isFull ? 4.5 : 2.8, 0, Math.PI * 2);
      ctx.fillStyle = '#52ff9e';
      ctx.fill();
    });

    // Draw Player Marker (bright yellow-white arrow dot)
    const px = toX(st.player.x);
    const py = toY(st.player.z);
    ctx.beginPath();
    ctx.arc(px, py, isFull ? 6.5 : 4.2, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#ff6a00';
    ctx.lineWidth = 2.2;
    ctx.stroke();
  }

  function updateBuildBar() {
    const st = window.GameEngine.getState();
    const bar = el('build-bar');
    const btn = el('btn-open-build');
    if (btn) btn.classList.toggle('active', !!st.buildMode);
    if (!bar) return;
    bar.classList.toggle('hidden', !st.buildMode);
    if (!st.buildMode) return;

    const slots = el('build-slots');
    slots.innerHTML = '';
    window.GameData.BUILDINGS.forEach((b, idx) => {
      const costStr = Object.entries(b.cost)
        .map(([k, v]) => `${window.GameData.ORES[k].icon}${v}`)
        .join(' ');
      const s = document.createElement('button');
      s.className = 'build-slot' + (st.selectedBuildId === b.id ? ' active' : '');
      s.title = b.desc;
      s.innerHTML = `
        <span class="slot-key">${idx + 1}</span>
        <span style="font-size:19px">${b.icon}</span>
        <span style="font-size:10.5px;font-weight:800">${b.name}</span>
        <span class="build-slot-cost">${costStr}</span>
      `;
      s.addEventListener('click', () => window.GameEngine.selectBuildType(b.id));
      slots.appendChild(s);
    });
  }

  function updateHotbar() {
    const st = window.GameEngine.getState();
    el('count-sphere-basic').textContent = st.spheres.basic;
    el('count-sphere-gold').textContent = st.spheres.gold;
    el('count-sphere-legend').textContent = st.spheres.legend;

    const gunDef = window.GameData.GUNS[st.equippedGun] || window.GameData.GUNS.basic_gun;
    const gunIcon = el('hotbar-gun-icon');
    const gunName = el('hotbar-gun-name');
    if (gunIcon) gunIcon.textContent = gunDef.icon;
    if (gunName) gunName.textContent = gunDef.tier === 3 ? '플라즈마' : (gunDef.tier === 2 ? '황금총' : '레이저총');

    document.querySelectorAll('.tool-slot').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tool === st.activeTool);
    });
    document.querySelectorAll('.sphere-slot').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.sphere === st.selectedSphere);
    });
  }

  function updatePartyUI() {
    const st = window.GameEngine.getState();
    const party = st.allBuddies.filter(b => b.inParty);
    const baseWorkers = st.allBuddies.filter(b => !b.inParty);

    el('party-count').textContent = party.length;
    el('base-worker-count').textContent = baseWorkers.length;

    const sig = party.map(b => `${b.uid}:${b.job}:${Math.round(b.hp)}:${st.ridingBuddyUid === b.uid}`).join('|');
    if (sig === lastPartySig) return;
    lastPartySig = sig;

    const container = el('party-slots');
    container.innerHTML = '';
    if (party.length === 0) {
      container.innerHTML = '<div class="buddy-card"><span>🎯 E / 우클릭으로 괴물을 포획해 친구를 만들자!</span></div>';
      return;
    }

    party.forEach(b => {
      const def = window.GameData.SPECIES[b.speciesId];
      const jobInfo = JOB_LABELS[b.job] || JOB_LABELS.follow;
      const ridingTag = st.ridingBuddyUid === b.uid ? ' 🏇' : '';
      const card = document.createElement('div');
      card.className = 'buddy-card' + (def.isBoss ? ' boss-buddy' : '');
      card.title = '클릭하면 이 동료의 작업을 바꿀 수 있어요!';
      card.innerHTML = `
        <div class="buddy-emoji">${def.emoji}</div>
        <div class="buddy-info">
          <div class="buddy-name-row">
            <span>${b.name}${ridingTag}</span>
            <span class="buddy-job-badge ${jobInfo.cls}">${jobInfo.text}</span>
          </div>
          <div class="buddy-hp-mini"><div style="width:${Math.round((b.hp / b.maxHp) * 100)}%"></div></div>
        </div>
      `;
      card.addEventListener('click', () => {
        window.GameEngine.cycleSingleBuddyJob(b.uid);
        lastPartySig = '';
      });
      container.appendChild(card);
    });
  }

  function updateHUD(aimed) {
    const st = window.GameEngine.getState();
    const p = st.player;

    // Player stats
    el('hud-level').textContent = `Lv.${p.level}`;
    el('hud-hp-bar').style.width = `${Math.max(0, Math.min(100, (p.hp / p.maxHp) * 100))}%`;
    el('hud-hp-text').textContent = `HP ${Math.ceil(p.hp)} / ${p.maxHp}`;
    el('hud-xp-bar').style.width = `${Math.max(0, Math.min(100, (p.xp / p.nextXp) * 100))}%`;
    el('hud-xp-text').textContent = `EXP ${p.xp} / ${p.nextXp}`;

    // Gear badges
    const badges = [];
    if (st.upgrades.goldTools) badges.push('⛏️');
    if (st.upgrades.radSuit) badges.push('🧪');
    if (st.upgrades.skyWings) badges.push('🪽');
    el('hud-suit-badges').textContent = badges.join('');

    // Radiation warning
    const inDangerRad = st.currentRegion && st.currentRegion.id === 'radiation' && !st.upgrades.radSuit;
    el('rad-warning').classList.toggle('hidden', !inDangerRad);

    // Resources
    el('res-gold').textContent = st.resources.gold;
    el('res-iron').textContent = st.resources.iron;
    el('res-copper').textContent = st.resources.copper;
    el('res-stone').textContent = st.resources.stone;
    el('res-diamond').textContent = st.resources.diamond;
    el('res-radium').textContent = st.resources.radium;

    updateHotbar();
    updatePartyUI();

    // Boss HP Bar
    const bossWrap = el('boss-bar-wrap');
    if (st.activeBoss && st.activeBoss.respawnTimer <= 0) {
      bossWrap.classList.remove('hidden');
      const b = st.activeBoss;
      el('boss-name-label').textContent = `${b.def.emoji} [${b.def.bossTitle}] ${b.def.name}`;
      el('boss-hp-label').textContent = `${Math.max(0, Math.ceil(b.hp))} / ${b.maxHp}`;
      el('boss-hp-fill').style.width = `${Math.max(0, (b.hp / b.maxHp) * 100)}%`;
    } else {
      bossWrap.classList.add('hidden');
    }

    // Center Target Tooltip
    const tip = el('target-tooltip');
    if (aimed && aimed.monster) {
      const m = aimed.monster;
      tip.classList.remove('hidden');
      tip.innerHTML = `${m.def.emoji} <b>${m.def.name}</b> · HP ${Math.ceil(m.hp)}/${m.maxHp} · <span style="color:#ffe47a">F/좌클릭 공격 · E/우클릭 포획</span>`;
    } else if (aimed && aimed.ore) {
      const o = aimed.ore;
      tip.classList.remove('hidden');
      tip.innerHTML = `${o.def.icon} <b>${o.def.name}</b> · HP ${Math.ceil(o.hp)}/${o.maxHp} · <span style="color:#8ef7ff">F/좌클릭 채굴</span>`;
    } else {
      tip.classList.add('hidden');
    }

    // Minimap
    drawMapCanvas(el('minimap-canvas'), false);
  }

  // ==================== MODALS ====================
  function renderCraftModal() {
    const st = window.GameEngine.getState();
    const grid = el('craft-grid');
    grid.innerHTML = '';

    window.GameData.RECIPES.forEach(r => {
      const owned = (r.type === 'upgrade' && st.upgrades[r.upgradeKey]) || (r.type === 'gun' && st.ownedGuns[r.gunId]);
      let canAfford = !owned;
      const costParts = [];
      for (const [k, v] of Object.entries(r.cost)) {
        const ore = window.GameData.ORES[k];
        const have = st.resources[k] || 0;
        if (have < v) canAfford = false;
        costParts.push(`${ore.icon}${ore.name} ${have}/${v}`);
      }

      const card = document.createElement('div');
      card.className = 'craft-item';
      card.innerHTML = `
        <div class="craft-top"><span>${r.icon}</span><span>${r.name}</span></div>
        <div class="craft-desc">${r.desc}</div>
        <div class="craft-cost">${owned ? '✅ 이미 장착 중!' : costParts.join(' · ')}</div>
      `;
      const btn = document.createElement('button');
      btn.className = 'craft-btn-do';
      btn.disabled = !canAfford;
      btn.textContent = owned ? '완료됨' : (canAfford ? '🔨 제작하기' : '재료 부족');
      btn.addEventListener('click', () => {
        if (window.GameEngine.craftRecipe(r.id)) {
          renderCraftModal();
          updateHotbar();
        }
      });
      card.appendChild(btn);
      grid.appendChild(card);
    });
  }

  function renderDexModal() {
    const st = window.GameEngine.getState();
    const allSpec = Object.values(window.GameData.SPECIES);
    const caughtTypes = Object.keys(st.caughtSpecies).length;
    el('total-caught-count').textContent = st.allBuddies.length;
    el('dex-progress').textContent = `${caughtTypes}/${allSpec.length}`;

    // Tab 1: Captured Buddies
    const bList = el('buddies-list');
    bList.innerHTML = '';
    if (st.allBuddies.length === 0) {
      bList.innerHTML = '<p style="color:#aac6e6">아직 잡은 동료가 없어요! E 또는 우클릭으로 괴물을 포획해 보세요.</p>';
    } else {
      st.allBuddies.forEach(b => {
        const def = window.GameData.SPECIES[b.speciesId];
        const card = document.createElement('div');
        card.className = 'buddy-manage-card ' + (b.inParty ? 'in-party' : 'in-base');
        card.innerHTML = `
          <div style="display:flex;justify-content:space-between;font-weight:900;font-size:14.5px">
            <span>${def.emoji} ${b.name} ${def.isBoss ? '👑' : ''}</span>
            <span style="font-size:11.5px;color:${b.inParty ? '#7effbe' : '#ffe27a'}">${b.inParty ? '🐾 모험 파티' : '🏠 마을 일꾼'}</span>
          </div>
          <div style="font-size:11.5px;color:#c7def5">⛏️ 채굴력 ${def.minePower} · ⚔️ 공격력 ${def.atk} · 💨 속도 ${def.speed}</div>
          <div style="font-size:11px;color:#9eb9d6">${def.rideable ? '🏇 탑승 가능' : ''}${def.flyer ? ' · 🪽 비행' : ''}${def.swimmer ? ' · 🌊 수영' : ''}</div>
        `;
        const row = document.createElement('div');
        row.className = 'card-actions';

        const toggleBtn = document.createElement('button');
        toggleBtn.className = 'sm-btn ' + (b.inParty ? '' : 'active-btn');
        toggleBtn.textContent = b.inParty ? '🏠 마을 일꾼으로' : '🐾 파티에 넣기';
        toggleBtn.addEventListener('click', () => {
          window.GameEngine.toggleBuddyInParty(b.uid);
          lastPartySig = '';
          renderDexModal();
        });
        row.appendChild(toggleBtn);

        if (b.inParty) {
          const jobBtn = document.createElement('button');
          jobBtn.className = 'sm-btn';
          jobBtn.textContent = `일: ${(JOB_LABELS[b.job] || JOB_LABELS.follow).text}`;
          jobBtn.addEventListener('click', () => {
            window.GameEngine.cycleSingleBuddyJob(b.uid);
            lastPartySig = '';
            renderDexModal();
          });
          row.appendChild(jobBtn);
        }

        card.appendChild(row);
        bList.appendChild(card);
      });
    }

    // Tab 2: Monster & Boss Dex
    const dGrid = el('dex-grid');
    dGrid.innerHTML = '';
    allSpec.forEach(def => {
      const cnt = st.caughtSpecies[def.id] || 0;
      const reg = window.GameData.REGIONS[def.region];
      const card = document.createElement('div');
      card.className = 'dex-card' + (cnt > 0 ? ' caught' : '') + (def.isBoss ? ' boss-card' : '');
      card.innerHTML = `
        <div style="display:flex;justify-content:space-between;font-weight:900;font-size:14px">
          <span>${def.emoji} ${def.name}</span>
          <span style="font-size:11px;color:${cnt > 0 ? '#78ffbc' : '#94a8bf'}">${cnt > 0 ? `포획 ${cnt}마리` : '미포획'}</span>
        </div>
        <div style="font-size:11px;color:#ffe27a">${def.isBoss ? `👑 ${def.bossTitle} · ` : ''}${reg.icon} ${reg.name}</div>
        <div style="font-size:11.5px;color:#c3daf2;line-height:1.45">${def.desc}</div>
      `;
      dGrid.appendChild(card);
    });
  }

  function renderMapModal() {
    drawMapCanvas(el('fullmap-canvas'), true);
    const row = el('map-teleport-buttons');
    row.innerHTML = '';
    Object.values(window.GameData.REGIONS).forEach(reg => {
      const btn = document.createElement('button');
      btn.className = 'sm-btn';
      btn.style.flex = '0 1 auto';
      btn.textContent = `${reg.icon} ${reg.name}`;
      btn.addEventListener('click', () => {
        window.GameEngine.teleportToRegion(reg.id);
        closeAllModals();
      });
      row.appendChild(btn);
    });
  }

  let selectedInvId = null;

  function renderInventoryModal() {
    const st = window.GameEngine.getState();
    const gearGrid = el('inv-grid-gear');
    const usableGrid = el('inv-grid-usable');
    const oreGrid = el('inv-grid-ores');
    if (!gearGrid) return;

    const gearItems = [
      {
        id: 'tool_pickaxe',
        icon: '⛏️',
        name: st.upgrades.goldTools ? '황금 곡괭이' : '탐험 곡괭이',
        owned: true,
        equipped: st.activeTool === 'pickaxe',
        desc: st.upgrades.goldTools
          ? '금으로 강화된 채굴력 2배 곡괭이! 광석과 금을 순식간에 캐요.'
          : '광석과 금을 캐는 기본 곡괭이. 제작대(B)에서 황금 곡괭이로 강화할 수 있어요.',
        actionLabel: st.activeTool === 'pickaxe' ? '장착 중' : '⛏️ 손에 들기',
        canAct: st.activeTool !== 'pickaxe',
        onAct: () => window.GameEngine.selectTool('pickaxe')
      },
      ...Object.values(window.GameData.GUNS).map(g => ({
        id: 'gun_' + g.id,
        icon: g.icon,
        name: g.name,
        owned: !!st.ownedGuns[g.id],
        equipped: st.activeTool === 'gun' && st.equippedGun === g.id,
        desc: `${g.desc} (공격력 ${g.damage} · 사거리 ${g.range}m)`,
        actionLabel: !st.ownedGuns[g.id] ? '🔨 제작대 열기' : (st.activeTool === 'gun' && st.equippedGun === g.id ? '장착 중' : '🔫 장착하기'),
        canAct: !(st.ownedGuns[g.id] && st.activeTool === 'gun' && st.equippedGun === g.id),
        onAct: () => {
          if (!st.ownedGuns[g.id]) toggleModal('modal-craft');
          else window.GameEngine.equipGun(g.id);
        }
      })),
      {
        id: 'gear_radsuit',
        icon: '🧪',
        name: '방사능 방호복',
        owned: !!st.upgrades.radSuit,
        equipped: !!st.upgrades.radSuit,
        desc: '방사능 지역에서도 전혀 피해를 입지 않게 지켜주는 특수 방호복!',
        actionLabel: st.upgrades.radSuit ? '장착 중' : '🔨 제작대 열기',
        canAct: !st.upgrades.radSuit,
        onAct: () => toggleModal('modal-craft')
      },
      {
        id: 'gear_wings',
        icon: '🪽',
        name: '하늘섬 날개',
        owned: !!st.upgrades.skyWings,
        equipped: !!st.upgrades.skyWings,
        desc: '점프력이 크게 오르고 Space를 꾹 누르면 공중에서 활강할 수 있어요!',
        actionLabel: st.upgrades.skyWings ? '장착 중' : '🔨 제작대 열기',
        canAct: !st.upgrades.skyWings,
        onAct: () => toggleModal('modal-craft')
      }
    ];

    const usableItems = [
      {
        id: 'item_potion',
        icon: '💚',
        name: '회복 물약',
        qty: st.potions,
        owned: st.potions > 0,
        desc: '마시면 나와 모든 동료 괴물의 체력을 100% 즉시 회복해요!',
        actionLabel: '💚 지금 마시기',
        canAct: st.potions > 0,
        onAct: () => window.GameEngine.usePotion()
      },
      {
        id: 'sphere_basic',
        icon: '🔵',
        name: '일반 포획구',
        qty: st.spheres.basic,
        owned: st.spheres.basic > 0,
        equipped: st.selectedSphere === 'basic',
        desc: '우클릭 또는 E키로 던져 야생 괴물을 친구로 만들어요.',
        actionLabel: '🔵 기본 포획구 선택',
        canAct: st.selectedSphere !== 'basic',
        onAct: () => window.GameEngine.selectSphere('basic')
      },
      {
        id: 'sphere_gold',
        icon: '🟡',
        name: '황금 포획구',
        qty: st.spheres.gold,
        owned: st.spheres.gold > 0,
        equipped: st.selectedSphere === 'gold',
        desc: '금으로 제작한 고급 포획구! 포획 성공률이 2배 올라가요.',
        actionLabel: '🟡 황금 포획구 선택',
        canAct: st.selectedSphere !== 'gold',
        onAct: () => window.GameEngine.selectSphere('gold')
      },
      {
        id: 'sphere_legend',
        icon: '🟣',
        name: '전설 포획구',
        qty: st.spheres.legend,
        owned: st.spheres.legend > 0,
        equipped: st.selectedSphere === 'legend',
        desc: '심연 레비아탄·괴장어·천공의 제왕 등 거대 보스 포획에 특화!',
        actionLabel: '🟣 전설 포획구 선택',
        canAct: st.selectedSphere !== 'legend',
        onAct: () => window.GameEngine.selectSphere('legend')
      }
    ];

    const oreItems = Object.values(window.GameData.ORES).map(o => ({
      id: 'ore_' + o.id,
      icon: o.icon,
      name: o.name,
      qty: st.resources[o.id] || 0,
      owned: (st.resources[o.id] || 0) > 0,
      desc: `${o.name} 보유량: ${st.resources[o.id] || 0}개 · 제작대(B)에서 강력한 총, 포획구, 장비를 만들 수 있어요!`,
      actionLabel: '🔨 제작대 열기',
      canAct: true,
      onAct: () => toggleModal('modal-craft')
    }));

    const allItems = [...gearItems, ...usableItems, ...oreItems];
    if (!selectedInvId) selectedInvId = gearItems[1].id; // Default highlight Gun!

    const renderGroup = (container, items) => {
      container.innerHTML = '';
      items.forEach(it => {
        const div = document.createElement('div');
        div.className = 'inv-slot'
          + (selectedInvId === it.id ? ' selected' : '')
          + (it.equipped ? ' equipped' : '')
          + (!it.owned ? ' locked' : '');
        div.innerHTML = `
          ${it.equipped ? '<span class="inv-slot-tag">장착</span>' : ''}
          ${it.qty !== undefined ? `<span class="inv-slot-qty">×${it.qty}</span>` : ''}
          <div class="inv-slot-icon">${it.icon}</div>
          <div class="inv-slot-name">${it.name}</div>
        `;
        div.addEventListener('click', () => {
          selectedInvId = it.id;
          renderInventoryModal();
        });
        div.addEventListener('dblclick', () => {
          selectedInvId = it.id;
          if (it.canAct) {
            it.onAct();
            if (!el('modal-inventory').classList.contains('hidden')) {
              renderInventoryModal();
            }
            updateHotbar();
          }
        });
        container.appendChild(div);
      });
    };

    renderGroup(gearGrid, gearItems);
    renderGroup(usableGrid, usableItems);
    renderGroup(oreGrid, oreItems);

    const cur = allItems.find(x => x.id === selectedInvId) || allItems[0];
    if (cur) {
      el('inv-detail-title').textContent = `${cur.icon} ${cur.name}` + (cur.qty !== undefined ? ` (×${cur.qty})` : '');
      el('inv-detail-desc').textContent = cur.desc;
      const actBtn = el('inv-detail-action');
      actBtn.classList.remove('hidden');
      actBtn.textContent = cur.actionLabel;
      actBtn.disabled = !cur.canAct;
      actBtn.onclick = () => {
        cur.onAct();
        if (!el('modal-inventory').classList.contains('hidden')) {
          renderInventoryModal();
        }
        updateHotbar();
      };
    }
  }

  function closeAllModals() {
    document.querySelectorAll('.modal').forEach(m => m.classList.add('hidden'));
    window.GameEngine.setPaused(false);
  }

  function toggleModal(modalId) {
    const target = el(modalId);
    if (!target) return;
    const isOpen = !target.classList.contains('hidden');
    closeAllModals();
    if (!isOpen) {
      target.classList.remove('hidden');
      window.GameEngine.setPaused(true);
      if (modalId === 'modal-inventory') renderInventoryModal();
      if (modalId === 'modal-craft') renderCraftModal();
      if (modalId === 'modal-dex') renderDexModal();
      if (modalId === 'modal-map') renderMapModal();
    }
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      const req = document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen;
      if (req) req.call(document.documentElement).catch(() => {});
    } else {
      const exit = document.exitFullscreen || document.webkitExitFullscreen;
      if (exit) exit.call(document).catch(() => {});
    }
  }

  function updateFullscreenButtons() {
    const isFs = !!document.fullscreenElement;
    const hudBtn = el('btn-fullscreen');
    const titleBtn = el('btn-title-fullscreen');
    if (hudBtn) hudBtn.textContent = isFs ? '🗗' : '⛶';
    if (titleBtn) titleBtn.textContent = isFs ? '🗗 창모드' : '⛶ 전체화면';
  }

  // Wire all DOM events once page loads
  function bindUI() {
    document.addEventListener('fullscreenchange', updateFullscreenButtons);
    el('btn-fullscreen').addEventListener('click', toggleFullscreen);
    el('btn-title-fullscreen').addEventListener('click', toggleFullscreen);
    el('btn-view-toggle').addEventListener('click', () => window.GameEngine.toggleFirstPerson());

    if (window.GameEngine.hasSave()) {
      el('btn-continue-game').classList.remove('hidden');
    }

    el('btn-start-game').addEventListener('click', () => {
      el('title-screen').classList.add('hidden');
      el('hud').classList.remove('hidden');
      window.GameEngine.startNewGame();
    });

    el('btn-continue-game').addEventListener('click', () => {
      el('title-screen').classList.add('hidden');
      el('hud').classList.remove('hidden');
      window.GameEngine.continueGame();
    });

    document.querySelectorAll('.tool-slot').forEach(btn => {
      btn.addEventListener('click', () => window.GameEngine.selectTool(btn.dataset.tool));
    });
    document.querySelectorAll('.sphere-slot').forEach(btn => {
      btn.addEventListener('click', () => window.GameEngine.selectSphere(btn.dataset.sphere));
    });

    el('btn-open-build').addEventListener('click', () => window.GameEngine.toggleBuildMode());
    el('btn-build-rotate').addEventListener('click', () => window.GameEngine.rotateBuilding());
    el('btn-build-remove').addEventListener('click', () => window.GameEngine.removeNearestBuilding());
    el('btn-build-close').addEventListener('click', () => window.GameEngine.toggleBuildMode(false));
    el('btn-open-inv').addEventListener('click', () => toggleModal('modal-inventory'));
    el('btn-open-craft').addEventListener('click', () => toggleModal('modal-craft'));
    el('btn-open-dex').addEventListener('click', () => toggleModal('modal-dex'));
    el('btn-open-map').addEventListener('click', () => toggleModal('modal-map'));
    el('minimap-canvas').addEventListener('click', () => toggleModal('modal-map'));
    el('btn-go-home').addEventListener('click', () => window.GameEngine.teleportToRegion('village'));
    el('btn-cycle-job').addEventListener('click', () => window.GameEngine.cycleAllBuddyJobs());
    el('btn-ride-toggle').addEventListener('click', () => window.GameEngine.toggleRide());

    el('btn-mute').addEventListener('click', () => {
      const m = window.GameAudio.toggleMute();
      el('btn-mute').textContent = m ? '🔇' : '🔊';
    });

    document.querySelectorAll('.modal-close').forEach(btn => {
      btn.addEventListener('click', closeAllModals);
    });
    document.querySelectorAll('.modal').forEach(m => {
      m.addEventListener('click', e => {
        if (e.target === m) closeAllModals();
      });
    });

    // Dex modal tabs
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        el('tab-buddies').classList.toggle('hidden', btn.dataset.tab !== 'buddies');
        el('tab-dex').classList.toggle('hidden', btn.dataset.tab !== 'dex');
      });
    });

    // Clicking directly on the Full Map teleports to the clicked region!
    el('fullmap-canvas').addEventListener('click', e => {
      const rect = e.target.getBoundingClientRect();
      const cx = (e.clientX - rect.left) * (e.target.width / rect.width);
      const cy = (e.clientY - rect.top) * (e.target.height / rect.height);
      const scale = (e.target.width - 56) / 380;
      const wx = (cx - e.target.width / 2) / scale;
      const wz = (cy - e.target.height / 2) / scale;
      let nearest = null;
      let bestD = Infinity;
      Object.values(window.GameData.REGIONS).forEach(r => {
        const d = Math.hypot(wx - r.cx, wz - r.cz);
        if (d < bestD) { bestD = d; nearest = r; }
      });
      if (nearest) {
        window.GameEngine.teleportToRegion(nearest.id);
        closeAllModals();
      }
    });
  }

  window.addEventListener('DOMContentLoaded', () => {
    function boot(tries) {
      if (typeof THREE !== 'undefined') {
        window.GameEngine.init();
        bindUI();
      } else if (tries > 0) {
        setTimeout(() => boot(tries - 1), 150);
      } else {
        alert('3D 엔진(Three.js)을 불러오지 못했습니다. 인터넷 연결을 확인한 뒤 새로고침해 주세요.');
      }
    }
    boot(30);
  });

  return {
    toast,
    spawnFloatingText,
    showRegionBanner,
    updateHUD,
    updateHotbar,
    updateBuildBar,
    toggleModal,
    closeAllModals
  };
})();
