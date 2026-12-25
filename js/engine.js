// Core 3D Game Engine: Pointer-Lock 360, Guns, Rapid-Fire Capture Spheres, 3D House Building, World Tree Portal & Buddy Work
window.GameEngine = (function () {
  const SAVE_KEY = 'monster_pal_world_3d_v1';

  let scene, camera, renderer, clock;
  let worldObj = null;
  let playerModel = null;
  let fpWeapon = null;
  let running = false;
  let pausedModal = false;

  const cam = { yaw: Math.PI, pitch: 0.28, dist: 14, firstPerson: false, pointerLocked: false, dragging: false, lastX: 0, lastY: 0 };
  let mouseLeftHeld = false;
  let mouseRightHeld = false;
  let buildGhost = null;
  let buildGhostType = null;
  const keys = {};

  const state = {
    player: {
      x: 0, y: 6, z: -136, vx: 0, vy: 0, vz: 0, rotY: 0, onGround: true,
      hp: 120, maxHp: 120, level: 1, xp: 0, nextXp: 100,
      swingTimer: 0, muzzleTimer: 0, attackCd: 0, sphereCd: 0, portalCd: 0, radTick: 0, healTick: 0
    },
    resources: { stone: 6, copper: 4, iron: 2, gold: 4, diamond: 0, radium: 0 },
    spheres: { basic: 25, gold: 5, legend: 1 },
    potions: 2,
    activeTool: 'pickaxe',
    equippedGun: 'basic_gun',
    ownedGuns: { basic_gun: true, gold_rifle: false, plasma_cannon: false },
    selectedSphere: 'basic',
    upgrades: { goldTools: false, radSuit: false, skyWings: false },
    buildMode: false,
    selectedBuildId: 'cabin',
    buildRotY: 0,
    placedBuildings: [],
    drillTimer: 0,
    caughtSpecies: {},
    allBuddies: [],
    wildMonsters: [],
    projectiles: [],
    particles: [],
    ridingBuddyUid: null,
    currentRegion: null,
    activeBoss: null,
    baseWorkTimer: 0,
    totalTime: 0
  };

  let uidCounter = 1;
  function nextUid() { return 'b_' + Date.now().toString(36) + '_' + (uidCounter++); }

  function spawnBurst(x, y, z, colorHex, count = 12, speed = 7) {
    const geo = new THREE.BoxGeometry(0.28, 0.28, 0.28);
    const m = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < count; i++) {
      const p = new THREE.Mesh(geo, m);
      p.position.set(x, y, z);
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.4 + Math.random() * 0.8) * speed;
      scene.add(p);
      state.particles.push({ mesh: p, vx: Math.cos(ang) * spd, vy: 2.5 + Math.random() * speed * 0.8, vz: Math.sin(ang) * spd, life: 0.45 + Math.random() * 0.35 });
    }
  }

  function floatTextAt3D(x, y, z, text, color = '#ffffff') {
    if (!camera || !renderer) return;
    const v = new THREE.Vector3(x, y, z);
    v.project(camera);
    if (v.z > 1) return;
    const sx = (v.x * 0.5 + 0.5) * window.innerWidth;
    const sy = (-v.y * 0.5 + 0.5) * window.innerHeight;
    if (window.GameUI) window.GameUI.spawnFloatingText(sx, sy, text, color);
  }

  function gainXp(amount) {
    state.player.xp += amount;
    while (state.player.xp >= state.player.nextXp) {
      state.player.xp -= state.player.nextXp;
      state.player.level++;
      state.player.nextXp = Math.floor(state.player.nextXp * 1.35);
      state.player.maxHp += 20;
      state.player.hp = state.player.maxHp;
      window.GameAudio.levelUp();
      window.GameUI.toast(`🎉 레벨 업! Lv.${state.player.level} (최대 체력 +20)`, 'gold');
    }
  }

  function createWildEntity(speciesId, homeX, homeZ, forcedY = null) {
    const def = window.GameData.SPECIES[speciesId];
    const y = forcedY !== null ? forcedY : window.GameWorld.getBaseTerrainHeight(homeX, homeZ);
    const model = window.GameCreatures.createCreatureMesh(def, false);
    model.group.position.set(homeX, Math.max(0.5, y), homeZ);
    scene.add(model.group);
    const ent = {
      id: 'w_' + Math.random().toString(36).slice(2, 9), speciesId, def, homeX, homeZ, forcedY,
      x: homeX, y: Math.max(0.5, y), z: homeZ, rotY: Math.random() * Math.PI * 2,
      hp: def.maxHp, maxHp: def.maxHp, model, state: 'wander',
      wanderAngle: Math.random() * Math.PI * 2, wanderTimer: 2 + Math.random() * 3,
      attackCd: 0, respawnTimer: 0, capturing: false, hitFlash: 0
    };
    state.wildMonsters.push(ent);
    return ent;
  }

  function spawnInitialWildlife() {
    const R = window.GameData.REGIONS;
    // 1. Miner's Paradise (Expanded!)
    createWildEntity('crystal_crab', -24, -220);
    createWildEntity('rock_golem', 34, -200);
    createWildEntity('rock_golem', -36, -160);
    createWildEntity('crystal_crab', 56, -145);
    createWildEntity('rock_golem', 18, -118);
    createWildEntity('crystal_crab', -54, -128);

    // 2. World Tree outer sanctuary
    createWildEntity('tree_spirit', -38, 14);
    createWildEntity('tree_spirit', 42, 34);
    createWildEntity('tree_spirit', 4, 68);
    createWildEntity('tree_spirit', -28, 62);

    // 3. Radiation Zone
    createWildEntity('rad_slime', R.radiation.cx - 18, R.radiation.cz - 10);
    createWildEntity('rad_slime', R.radiation.cx + 22, R.radiation.cz + 14);
    createWildEntity('rad_slime', R.radiation.cx + 4, R.radiation.cz - 28);
    createWildEntity('rad_slime', R.radiation.cx - 24, R.radiation.cz + 22);

    // 4. Birds' Paradise + Sky King Boss
    createWildEntity('wind_hawk', R.birds.cx - 34, R.birds.cz - 26);
    createWildEntity('wind_hawk', R.birds.cx + 30, R.birds.cz + 36);
    createWildEntity('flame_parrot', R.birds.cx - 46, R.birds.cz + 32);
    createWildEntity('flame_parrot', R.birds.cx + 18, R.birds.cz - 38);
    createWildEntity('wind_hawk', R.birds.cx - 10, R.birds.cz + 52);
    createWildEntity('boss_sky_king', R.birds.cx - 12, R.birds.cz + 8);

    // 5. OPEN OCEAN BOSS: 괴장어 (Pure deep ocean at (-335, 155), guaranteed water depth -4.2, swimming cleanly above waves!)
    createWildEntity('boss_gwaejangeo', -335, 155, 1.2);

    // 6. Monsters' Paradise + Abyssal Leviathan Boss
    createWildEntity('island_raptor', R.monsters.cx - 34, R.monsters.cz - 28);
    createWildEntity('island_raptor', R.monsters.cx + 42, R.monsters.cz + 26);
    createWildEntity('jungle_gorilla', R.monsters.cx - 26, R.monsters.cz + 46);
    createWildEntity('jungle_gorilla', R.monsters.cx + 38, R.monsters.cz - 38);
    createWildEntity('island_raptor', R.monsters.cx + 12, R.monsters.cz + 58);
    createWildEntity('boss_leviathan', R.monsters.cx + 14, R.monsters.cz + 10);

    // 7. 고래의 집 + Colossal Whale Boss 그렌웰 ONLY (NO trainer here!)
    createWildEntity('whale_pup', R.whale.cx - 24, R.whale.cz - 16);
    createWildEntity('whale_pup', R.whale.cx + 24, R.whale.cz + 16);
    createWildEntity('boss_grenwell', R.whale.cx - 8, R.whale.cz + 6);

    // 8. Sky Island
    createWildEntity('sky_phoenix', R.sky.cx - 14, R.sky.cz + 10, R.sky.skyY + 1);
    createWildEntity('sky_phoenix', R.sky.cx + 18, R.sky.cz - 12, R.sky.skyY + 1);

    // 9. 세계수 내부 전용 보스: 그렌웰 조련사 (ONLY spawns inside the World Tree Secret Interior!)
    if (window.GameWorld.TREE_INTERIOR) {
      const TI = window.GameWorld.TREE_INTERIOR;
      const tr = createWildEntity('boss_grenwell_trainer', TI.cx, TI.cz, TI.y);
      tr.rotY = Math.PI; // Faces straight toward the player entering the World Tree!
    }
  }

  function createBuddyRecord(speciesId, spawnAtPos = null, forceParty = null) {
    const def = window.GameData.SPECIES[speciesId];
    const activeCount = state.allBuddies.filter(b => b.inParty).length;
    const inParty = forceParty !== null ? forceParty : activeCount < 4;
    const rec = { uid: nextUid(), speciesId, name: def.name, hp: def.maxHp, maxHp: def.maxHp, job: def.defaultJob || 'mine', inParty, entity: null };
    state.allBuddies.push(rec);
    state.caughtSpecies[speciesId] = (state.caughtSpecies[speciesId] || 0) + 1;
    spawnBuddyMesh(rec, spawnAtPos);
    return rec;
  }

  function spawnBuddyMesh(rec, pos = null) {
    if (rec.entity) return;
    const def = window.GameData.SPECIES[rec.speciesId];
    const model = window.GameCreatures.createCreatureMesh(def, true);
    const R = window.GameData.REGIONS.village;
    let sx, sy, sz;
    if (pos) { sx = pos.x; sy = pos.y; sz = pos.z; }
    else if (rec.inParty) {
      sx = state.player.x + (Math.random() - 0.5) * 6;
      sz = state.player.z + (Math.random() - 0.5) * 6;
      sy = window.GameWorld.getWalkableHeight(sx, sz, state.player.y + 2);
    } else {
      const ang = Math.random() * Math.PI * 2;
      sx = R.cx + Math.cos(ang) * 10; sz = R.cz + Math.sin(ang) * 10;
      sy = window.GameWorld.getBaseTerrainHeight(sx, sz);
    }
    model.group.position.set(sx, sy, sz);
    scene.add(model.group);
    rec.entity = { x: sx, y: sy, z: sz, rotY: 0, model, workCd: 0.4 + Math.random() * 0.6, isWorking: false, speed: 0 };
  }

  function hitOre(ore, damage, actorName) {
    if (!ore || ore.respawnTimer > 0) return;
    ore.hp -= damage;
    ore.shakeTimer = 0.25;
    const isGold = ore.type === 'gold';
    window.GameAudio.mineHit(isGold);
    spawnBurst(ore.x, ore.y + 1.5, ore.z, ore.def.color, isGold ? 10 : 6, 6);
    floatTextAt3D(ore.x, ore.y + 2.6, ore.z, `-${damage}`, isGold ? '#ffe24d' : '#ffffff');

    if (ore.hp <= 0) {
      const amt = ore.def.yieldMin + Math.floor(Math.random() * (ore.def.yieldMax - ore.def.yieldMin + 1));
      state.resources[ore.type] = (state.resources[ore.type] || 0) + amt;
      gainXp(ore.def.xp);
      window.GameAudio.oreBreak(isGold);
      spawnBurst(ore.x, ore.y + 1.6, ore.z, ore.def.color, 18, 9);
      const who = actorName ? `${actorName}: ` : '';
      floatTextAt3D(ore.x, ore.y + 3.1, ore.z, `${who}+${amt} ${ore.def.icon} ${ore.def.name}`, isGold ? '#ffd84d' : '#8ef7ff');
      if (isGold) window.GameUI.toast(`🪙 ${who}금(Gold) +${amt} 획득!`, 'gold');
      ore.mesh.visible = false;
      ore.respawnTimer = 28;
      saveGame();
    }
  }

  function damageWildMonster(mon, damage, fromBuddy = false) {
    if (!mon || mon.respawnTimer > 0 || mon.capturing) return;
    if (fromBuddy && mon.def.isBoss && mon.hp - damage < 18) {
      damage = Math.max(0, mon.hp - 18);
      if (damage <= 0) return;
    }
    mon.hp -= damage;
    mon.hitFlash = 0.16;
    mon.state = 'aggro';
    spawnBurst(mon.x, mon.y + 1.8, mon.z, 0xff7755, 8, 6);
    floatTextAt3D(mon.x, mon.y + 3.2, mon.z, `-${damage}`, '#ff947a');

    if (mon.hp <= 0) {
      const drop = mon.def.baseDrop || { gold: 1 };
      const msg = [];
      for (const [k, v] of Object.entries(drop)) {
        state.resources[k] = (state.resources[k] || 0) + v;
        msg.push(`${window.GameData.ORES[k].icon}+${v}`);
      }
      gainXp(mon.def.isBoss ? 120 : 28);
      window.GameUI.toast(`💥 ${mon.def.name} 처치! (${msg.join(' ')})`, 'success');
      spawnBurst(mon.x, mon.y + 2, mon.z, 0xffd24d, 22, 10);
      mon.model.group.visible = false;
      mon.respawnTimer = mon.def.isBoss ? 40 : 22;
      saveGame();
    }
  }

  function findAimedTarget(maxRange) {
    const px = state.player.x, py = state.player.y + 1.5, pz = state.player.z;
    const fwdX = -Math.sin(cam.yaw), fwdZ = -Math.cos(cam.yaw);

    let bestMon = null, bestMonScore = Infinity;
    for (const m of state.wildMonsters) {
      if (m.respawnTimer > 0 || m.capturing) continue;
      const dx = m.x - px, dy = m.y - py, dz = m.z - pz;
      const d = Math.hypot(dx, dy, dz);
      if (d > maxRange) continue;
      const dot = (dx * fwdX + dz * fwdZ) / (Math.hypot(dx, dz) + 0.001);
      if (dot < 0.15 && d > 5.5) continue;
      const score = d - dot * 6;
      if (score < bestMonScore) { bestMonScore = score; bestMon = m; }
    }

    let bestOre = null, bestOreScore = Infinity;
    if (worldObj) {
      for (const o of worldObj.ores) {
        if (o.respawnTimer > 0) continue;
        const d = Math.hypot(o.x - px, o.y - py, o.z - pz);
        if (d > 8.5) continue;
        const dot = ((o.x - px) * fwdX + (o.z - pz) * fwdZ) / (d + 0.001);
        const score = d - dot * 3.5;
        if (score < bestOreScore) { bestOreScore = score; bestOre = o; }
      }
    }
    return { monster: bestMon, ore: bestOre };
  }

  function shootGun() {
    const gunDef = window.GameData.GUNS[state.equippedGun] || window.GameData.GUNS.basic_gun;
    state.player.attackCd = gunDef.fireRate;
    state.player.muzzleTimer = 0.09;
    window.GameAudio.shoot(gunDef.tier);
    state.player.rotY = cam.yaw + Math.PI;

    const p = state.player;
    const ridingDef = state.ridingBuddyUid ? window.GameData.SPECIES[(state.allBuddies.find(b => b.uid === state.ridingBuddyUid) || {}).speciesId] : null;
    const rideOffset = ridingDef ? (ridingDef.id === 'boss_grenwell' ? 5.6 : (ridingDef.isBoss ? 3.2 : 2.1)) : 0;
    const startX = p.x, startY = p.y + 2.25 + rideOffset, startZ = p.z;

    let dirX = -Math.sin(cam.yaw) * Math.cos(cam.pitch);
    let dirY = -Math.sin(cam.pitch);
    let dirZ = -Math.cos(cam.yaw) * Math.cos(cam.pitch);
    if (!cam.firstPerson) dirY = Math.max(-0.45, Math.min(0.45, -Math.sin(cam.pitch - 0.16)));
    const dLen = Math.hypot(dirX, dirY, dirZ) || 1;
    dirX /= dLen; dirY /= dLen; dirZ /= dLen;

    const { monster } = findAimedTarget(gunDef.range);
    if (monster) {
      const tx = monster.x - startX, ty = (monster.y + (monster.def.isBoss ? 2.4 : 1.5)) - startY, tz = monster.z - startZ;
      const td = Math.hypot(tx, ty, tz) || 1;
      if ((tx / td) * dirX + (tz / td) * dirZ > 0.72) { dirX = tx / td; dirY = ty / td; dirZ = tz / td; }
    }

    const radius = gunDef.tier >= 3 ? 0.34 : (gunDef.tier === 2 ? 0.2 : 0.16);
    const bulletMesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 8, 8), new THREE.MeshBasicMaterial({ color: gunDef.bulletColor }));
    bulletMesh.scale.set(1, 1, 2.4);
    bulletMesh.position.set(startX + dirX * 1.6, startY + dirY * 1.6, startZ + dirZ * 1.6);
    bulletMesh.lookAt(startX + dirX * 12, startY + dirY * 12, startZ + dirZ * 12);
    scene.add(bulletMesh);
    spawnBurst(bulletMesh.position.x, bulletMesh.position.y, bulletMesh.position.z, gunDef.bulletColor, 4, 4);

    state.projectiles.push({
      type: 'bullet', mesh: bulletMesh, x: bulletMesh.position.x, y: bulletMesh.position.y, z: bulletMesh.position.z,
      vx: dirX * 92, vy: dirY * 92, vz: dirZ * 92, damage: gunDef.damage + state.player.level * 2,
      splash: gunDef.splash || 0, color: gunDef.bulletColor, life: gunDef.range / 92
    });
  }

  function doPrimaryAction() {
    if (!running || pausedModal) return;
    if (state.buildMode) {
      if (state.player.attackCd > 0) return;
      state.player.attackCd = 0.25;
      placeCurrentBuilding();
      return;
    }
    if (state.player.attackCd > 0) return;
    if (state.activeTool === 'gun') { shootGun(); return; }

    state.player.swingTimer = 0.28;
    state.player.attackCd = 0.34;
    const { monster, ore } = findAimedTarget(16);
    const dmgBonus = state.upgrades.goldTools ? 2 : 1;
    const distOre = ore ? Math.hypot(ore.x - state.player.x, ore.z - state.player.z) : 999;
    const distMon = monster ? Math.hypot(monster.x - state.player.x, monster.z - state.player.z) : 999;

    if (ore && distOre <= 7.8 && distOre <= distMon + 1.5) {
      hitOre(ore, (22 + state.player.level * 2) * dmgBonus, null);
      return;
    }
    window.GameAudio.attack();
    if (monster && distMon <= 16) {
      const boltMesh = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 8), new THREE.MeshBasicMaterial({ color: state.upgrades.goldTools ? 0xffd84d : 0x5ce8ff }));
      boltMesh.position.set(state.player.x, state.player.y + 2.0, state.player.z);
      scene.add(boltMesh);
      state.projectiles.push({
        type: 'bolt', mesh: boltMesh, x: boltMesh.position.x, y: boltMesh.position.y, z: boltMesh.position.z,
        target: monster, damage: (24 + state.player.level * 3) * dmgBonus, speed: 38, life: 1.2
      });
    }
  }

  // ==================== 3D HOUSE & BASE BUILDING ====================
  function createBuildingMesh(type, isGhost = false) {
    const g = new THREE.Group();
    const m = (col, opts = {}) => isGhost
      ? new THREE.MeshBasicMaterial({ color: 0x6bffc8, transparent: true, opacity: 0.48 })
      : new THREE.MeshStandardMaterial(Object.assign({ color: col, roughness: 0.78 }, opts));

    if (type === 'cabin') {
      const base = new THREE.Mesh(new THREE.BoxGeometry(7.2, 4.6, 6.2), m(0xe3c89e)); base.position.y = 2.3; g.add(base);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(5.8, 3.4, 4), m(0xd9483b)); roof.position.y = 6.2; roof.rotation.y = Math.PI / 4; g.add(roof);
      const door = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.6, 0.25), m(0x6e3f1d)); door.position.set(0, 1.3, 3.12); g.add(door);
      const winMat = m(0xffe680, { emissive: 0xffb300, emissiveIntensity: 0.7 });
      [-2.1, 2.1].forEach(wx => { const w = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, 0.25), winMat); w.position.set(wx, 2.8, 3.12); g.add(w); });
      const ch = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.4, 0.95), m(0x7c6f66)); ch.position.set(2.0, 6.4, -1.2); g.add(ch);
    } else if (type === 'gold_mansion') {
      const f1 = new THREE.Mesh(new THREE.BoxGeometry(10, 4.5, 8), m(0xf5ecd8)); f1.position.y = 2.25; g.add(f1);
      const f2 = new THREE.Mesh(new THREE.BoxGeometry(8.6, 3.8, 6.8), m(0xfff5e0)); f2.position.y = 6.2; g.add(f2);
      const goldMat = m(0xffd236, { emissive: 0x6e4c00, metalness: 0.7, roughness: 0.22 });
      const roof = new THREE.Mesh(new THREE.ConeGeometry(7.2, 3.6, 4), goldMat); roof.position.y = 9.8; roof.rotation.y = Math.PI / 4; g.add(roof);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.45, 8.4), goldMat); trim.position.y = 4.45; g.add(trim);
      const door = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.0, 0.3), m(0x78441a)); door.position.set(0, 1.5, 4.02); g.add(door);
      const winMat = m(0xfff2a6, { emissive: 0xffc830, emissiveIntensity: 0.8 });
      [-3.1, 3.1].forEach(wx => {
        const w1 = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.5, 0.25), winMat); w1.position.set(wx, 2.5, 4.02); g.add(w1);
        const w2 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 0.25), winMat); w2.position.set(wx * 0.8, 6.3, 3.45); g.add(w2);
      });
    } else if (type === 'wood_block') {
      const blk = new THREE.Mesh(new THREE.BoxGeometry(3, 3, 3), m(0xb8844c)); blk.position.y = 1.5; g.add(blk);
    } else if (type === 'window_wall') {
      const blk = new THREE.Mesh(new THREE.BoxGeometry(3, 3, 3), m(0xb8844c)); blk.position.y = 1.5; g.add(blk);
      const wm = m(0xfff099, { emissive: 0xffbf24, emissiveIntensity: 0.75 });
      const wx = new THREE.Mesh(new THREE.BoxGeometry(3.08, 1.4, 1.4), wm); wx.position.y = 1.6;
      const wz = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 3.08), wm); wz.position.y = 1.6;
      g.add(wx, wz);
    } else if (type === 'roof_block') {
      const rf = new THREE.Mesh(new THREE.ConeGeometry(2.45, 2.2, 4), m(0xd9483b)); rf.position.y = 1.1; rf.rotation.y = Math.PI / 4; g.add(rf);
    } else if (type === 'campfire') {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.26, 6, 10), m(0x7c828a)); ring.rotation.x = Math.PI / 2; ring.position.y = 0.25; g.add(ring);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.85, 6), m(0xff7b24, { emissive: 0xff4500 })); flame.position.y = 1.05; g.add(flame);
      if (!isGhost) { const fl = new THREE.PointLight(0xffa447, 1.5, 24); fl.position.y = 2.4; g.add(fl); }
    } else if (type === 'gold_drill') {
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.2, 2.8), m(0x4b5768)); base.position.y = 0.6; g.add(base);
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 2.4, 8), m(0xffcf33, { emissive: 0x6b4700, metalness: 0.7, roughness: 0.25 })); body.position.y = 2.2; g.add(body);
      const top = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 0), m(0x66f5ff, { emissive: 0x00b4d8 })); top.position.y = 3.9; g.add(top);
    }
    return g;
  }

  function getBuildPlacementPos() {
    const p = state.player;
    const dist = (state.selectedBuildId === 'cabin' || state.selectedBuildId === 'gold_mansion') ? 11 : 7.5;
    const rawX = p.x - Math.sin(cam.yaw) * dist;
    const rawZ = p.z - Math.cos(cam.yaw) * dist;
    const sx = Math.round(rawX / 3) * 3;
    const sz = Math.round(rawZ / 3) * 3;
    let sy = Math.max(0.2, window.GameWorld.getWalkableHeight(sx, sz, p.y + 4));
    for (const b of state.placedBuildings) {
      if (Math.hypot(b.x - sx, b.z - sz) < 1.6) {
        const def = window.GameData.BUILDINGS.find(d => d.id === b.type);
        const topY = b.y + (def ? def.size[1] : 3);
        if (topY > sy) sy = topY;
      }
    }
    return { x: sx, y: sy, z: sz };
  }

  function updateBuildGhost() {
    if (!state.buildMode || !running) { if (buildGhost) buildGhost.visible = false; return; }
    if (!buildGhost || buildGhostType !== state.selectedBuildId) {
      if (buildGhost) scene.remove(buildGhost);
      buildGhost = createBuildingMesh(state.selectedBuildId, true);
      buildGhostType = state.selectedBuildId;
      scene.add(buildGhost);
    }
    const pos = getBuildPlacementPos();
    buildGhost.visible = true;
    buildGhost.position.set(pos.x, pos.y, pos.z);
    buildGhost.rotation.y = state.buildRotY;
  }

  function placeCurrentBuilding() {
    const def = window.GameData.BUILDINGS.find(d => d.id === state.selectedBuildId);
    if (!def) return;
    for (const [k, need] of Object.entries(def.cost)) {
      if ((state.resources[k] || 0) < need) {
        window.GameUI.toast(`재료가 부족해! (${window.GameData.ORES[k].icon}${window.GameData.ORES[k].name} ${need}개 필요)`, 'warn');
        return;
      }
    }
    for (const [k, need] of Object.entries(def.cost)) state.resources[k] -= need;
    const pos = getBuildPlacementPos();
    const mesh = createBuildingMesh(def.id, false);
    mesh.position.set(pos.x, pos.y, pos.z);
    mesh.rotation.y = state.buildRotY;
    scene.add(mesh);
    state.placedBuildings.push({ id: 'bld_' + Date.now().toString(36), type: def.id, x: pos.x, y: pos.y, z: pos.z, rotY: state.buildRotY, mesh });
    window.GameAudio.buildPlace();
    spawnBurst(pos.x, pos.y + 2, pos.z, 0xffe46b, 16, 8);
    window.GameUI.toast(`🏠 ${def.icon} ${def.name} 건축 완료!`, 'gold');
    saveGame();
  }

  function removeNearestBuilding() {
    if (state.placedBuildings.length === 0) return;
    const pos = getBuildPlacementPos();
    let bestIdx = -1, bestD = 9;
    state.placedBuildings.forEach((b, idx) => {
      const d = Math.hypot(b.x - pos.x, b.z - pos.z);
      if (d < bestD) { bestD = d; bestIdx = idx; }
    });
    if (bestIdx < 0) { window.GameUI.toast('앞쪽에 철거할 내 건축물이 없어요!', 'warn'); return; }
    const b = state.placedBuildings[bestIdx];
    const def = window.GameData.BUILDINGS.find(d => d.id === b.type);
    if (def) for (const [k, amt] of Object.entries(def.cost)) state.resources[k] = (state.resources[k] || 0) + amt;
    scene.remove(b.mesh);
    state.placedBuildings.splice(bestIdx, 1);
    window.GameAudio.buildRemove();
    spawnBurst(b.x, b.y + 1.5, b.z, 0xffaa55, 12, 6);
    window.GameUI.toast(`🧱 ${def ? def.name : '건축물'} 철거 완료 (재료 100% 반환)`, 'success');
    saveGame();
  }

  function toggleBuildMode(forceVal = null) {
    state.buildMode = forceVal !== null ? forceVal : !state.buildMode;
    mouseLeftHeld = false;
    mouseRightHeld = false;
    if (window.GameUI) window.GameUI.updateBuildBar();
    window.GameUI.toast(
      state.buildMode ? '🏠 집 짓기 모드 ON! (좌클릭: 설치 · 우클릭/X: 철거 · R: 회전 · 1~7: 건축물 변경)' : '🏠 집 짓기 모드 종료!',
      state.buildMode ? 'gold' : 'success'
    );
  }
  function selectBuildType(id) { state.selectedBuildId = id; if (!state.buildMode) state.buildMode = true; if (window.GameUI) window.GameUI.updateBuildBar(); }
  function rotateBuilding() { state.buildRotY += Math.PI / 2; window.GameUI.toast('🔄 건축물 90° 회전!', 'success'); }

  // ==================== 3D CAPTURE SPHERE SYSTEM (SINGLE-SHOT PER CLICK/PRESS) ====================
  function throwCaptureSphere() {
    if (!running || pausedModal) return;
    if (state.buildMode) { removeNearestBuilding(); return; }
    if (state.player.sphereCd > 0) return;

    const stype = state.selectedSphere;
    if ((state.spheres[stype] || 0) <= 0) {
      window.GameUI.toast('포획구가 부족해! 제작대(B)에서 만들어 보자!', 'warn');
      state.player.sphereCd = 0.6;
      return;
    }

    state.player.sphereCd = 0.45; // Single shot per click/press (no continuous auto-fire!)
    state.spheres[stype]--;
    window.GameAudio.throwSphere();

    const p = state.player;
    const ridingDef = state.ridingBuddyUid ? window.GameData.SPECIES[(state.allBuddies.find(b => b.uid === state.ridingBuddyUid) || {}).speciesId] : null;
    const rideOffset = ridingDef ? (ridingDef.id === 'boss_grenwell' ? 5.6 : (ridingDef.isBoss ? 3.2 : 2.1)) : 0;
    const startX = p.x, startY = p.y + 2.3 + rideOffset, startZ = p.z;

    const sphereMesh = window.GameCreatures.createSphereMesh(stype);
    sphereMesh.position.set(startX, startY, startZ);
    scene.add(sphereMesh);

    const { monster } = findAimedTarget(42);
    if (monster) {
      state.projectiles.push({ type: 'sphere', sphereType: stype, mesh: sphereMesh, startX, startY, startZ, target: monster, t: 0, phase: 'fly', wobbleCount: 0, wobbleTimer: 0, chance: 0 });
    } else {
      const dirX = -Math.sin(cam.yaw) * Math.cos(Math.max(-0.5, Math.min(0.45, cam.pitch - 0.15)));
      const dirZ = -Math.cos(cam.yaw) * Math.cos(Math.max(-0.5, Math.min(0.45, cam.pitch - 0.15)));
      state.projectiles.push({
        type: 'sphere', sphereType: stype, mesh: sphereMesh, x: startX, y: startY, z: startZ,
        vx: dirX * 42, vy: 11.5 - Math.sin(cam.pitch) * 10, vz: dirZ * 42,
        target: null, phase: 'freefly', life: 1.4, wobbleCount: 0, wobbleTimer: 0, chance: 0
      });
    }
  }

  function computeCaptureChance(mon, sphereType) {
    const mult = sphereType === 'legend' ? 3.4 : (sphereType === 'gold' ? 2.0 : 1.0);
    const hpFactor = 1 + (1 - Math.max(0, mon.hp) / mon.maxHp) * 1.85;
    return Math.min(0.96, mon.def.catchRate * mult * hpFactor);
  }

  function updateProjectiles(dt) {
    for (let i = state.projectiles.length - 1; i >= 0; i--) {
      const p = state.projectiles[i];

      if (p.type === 'bullet') {
        p.life -= dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        p.mesh.position.set(p.x, p.y, p.z);
        let hit = false;
        for (const m of state.wildMonsters) {
          if (m.respawnTimer > 0 || m.capturing) continue;
          const hitRad = (m.speciesId === 'boss_grenwell' || m.speciesId === 'boss_grenwell_trainer') ? 7.2 : (m.def.isBoss ? 4.4 : 2.4);
          if (Math.hypot(m.x - p.x, (m.y + 1.8) - p.y, m.z - p.z) <= hitRad) {
            damageWildMonster(m, p.damage, false);
            spawnBurst(p.x, p.y, p.z, p.color, p.splash ? 18 : 10, p.splash ? 10 : 7);
            if (p.splash > 0) {
              for (const other of state.wildMonsters) {
                if (other === m || other.respawnTimer > 0 || other.capturing) continue;
                if (Math.hypot(other.x - p.x, other.z - p.z) <= p.splash) damageWildMonster(other, Math.round(p.damage * 0.6), false);
              }
            }
            hit = true; break;
          }
        }
        if (!hit && worldObj) {
          for (const o of worldObj.ores) {
            if (o.respawnTimer > 0) continue;
            if (Math.hypot(o.x - p.x, (o.y + 1.2) - p.y, o.z - p.z) <= 2.3) { hitOre(o, Math.round(p.damage * 0.75), null); hit = true; break; }
          }
        }
        if (!hit && p.y <= window.GameWorld.getBaseTerrainHeight(p.x, p.z)) { spawnBurst(p.x, p.y + 0.3, p.z, p.color, 6, 4); hit = true; }
        if (hit || p.life <= 0) { scene.remove(p.mesh); state.projectiles.splice(i, 1); }
        continue;
      }

      if (p.type === 'bolt') {
        p.life -= dt;
        if (p.life <= 0 || !p.target || p.target.respawnTimer > 0) { scene.remove(p.mesh); state.projectiles.splice(i, 1); continue; }
        const dx = p.target.x - p.x, dy = (p.target.y + 1.8) - p.y, dz = p.target.z - p.z;
        const d = Math.hypot(dx, dy, dz);
        if (d < 1.8) { damageWildMonster(p.target, p.damage, false); scene.remove(p.mesh); state.projectiles.splice(i, 1); }
        else { p.x += (dx / d) * p.speed * dt; p.y += (dy / d) * p.speed * dt; p.z += (dz / d) * p.speed * dt; p.mesh.position.set(p.x, p.y, p.z); }
        continue;
      }

      if (p.type === 'sphere') {
        if (p.phase === 'freefly') {
          p.life -= dt;
          p.vy -= 26 * dt;
          p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
          p.mesh.position.set(p.x, p.y, p.z); p.mesh.rotation.x += dt * 14;
          let caughtMon = null;
          for (const m of state.wildMonsters) {
            if (m.respawnTimer > 0 || m.capturing) continue;
            const hr = (m.speciesId === 'boss_grenwell' || m.speciesId === 'boss_grenwell_trainer') ? 7.0 : (m.def.isBoss ? 4.5 : 3.0);
            if (Math.hypot(m.x - p.x, (m.y + 1.8) - p.y, m.z - p.z) <= hr) { caughtMon = m; break; }
          }
          if (caughtMon) {
            p.target = caughtMon; p.phase = 'wobble'; caughtMon.capturing = true; caughtMon.model.group.visible = false;
            p.chance = computeCaptureChance(caughtMon, p.sphereType); p.wobbleTimer = 0.5; p.wobbleCount = 0;
            spawnBurst(caughtMon.x, caughtMon.y + 1.8, caughtMon.z, 0x6be8ff, 16, 8);
            floatTextAt3D(caughtMon.x, caughtMon.y + 3.2, caughtMon.z, `🎯 포획 확률 ${Math.round(p.chance * 100)}%`, '#ffe77a');
            window.GameAudio.wobble();
            continue;
          }
          const gh = window.GameWorld.getBaseTerrainHeight(p.x, p.z) + 0.4;
          if (p.y <= gh) { p.y = gh; p.vy = Math.abs(p.vy) * 0.45; p.vx *= 0.6; p.vz *= 0.6; spawnBurst(p.x, p.y, p.z, 0x7be8ff, 5, 4); }
          if (p.life <= 0) { scene.remove(p.mesh); state.projectiles.splice(i, 1); }
          continue;
        }

        if (!p.target || p.target.respawnTimer > 0) { scene.remove(p.mesh); state.projectiles.splice(i, 1); continue; }
        if (p.phase === 'fly') {
          if (p.target.capturing) { state.spheres[p.sphereType]++; scene.remove(p.mesh); state.projectiles.splice(i, 1); continue; }
          p.t += dt * 2.7;
          const t = Math.min(1, p.t);
          const tx = p.target.x, ty = p.target.y + 1.8, tz = p.target.z;
          p.mesh.position.set(p.startX + (tx - p.startX) * t, p.startY + (ty - p.startY) * t + Math.sin(t * Math.PI) * 5.2, p.startZ + (tz - p.startZ) * t);
          p.mesh.rotation.x += dt * 12;
          if (t >= 1) {
            p.phase = 'wobble'; p.target.capturing = true; p.target.model.group.visible = false;
            p.chance = computeCaptureChance(p.target, p.sphereType); p.wobbleTimer = 0.55; p.wobbleCount = 0;
            spawnBurst(tx, ty, tz, 0x6be8ff, 16, 8);
            floatTextAt3D(tx, ty + 2.2, tz, `🎯 포획 확률 ${Math.round(p.chance * 100)}%`, '#ffe77a');
            window.GameAudio.wobble();
          }
        } else if (p.phase === 'wobble') {
          p.wobbleTimer -= dt;
          p.mesh.rotation.z = Math.sin(p.wobbleTimer * 22) * 0.55;
          p.mesh.position.y = p.target.y + 0.65 + Math.abs(Math.sin(p.wobbleTimer * 10)) * 0.35;
          if (p.wobbleTimer <= 0) {
            p.wobbleCount++;
            if (p.wobbleCount < 3) {
              p.wobbleTimer = 0.48; window.GameAudio.wobble();
              spawnBurst(p.mesh.position.x, p.mesh.position.y, p.mesh.position.z, 0xffe266, 6, 4);
            } else {
              const mon = p.target;
              if (Math.random() < p.chance) {
                window.GameAudio.captureSuccess();
                spawnBurst(mon.x, mon.y + 1.5, mon.z, 0x66ffaa, 28, 11);
                spawnBurst(mon.x, mon.y + 2.2, mon.z, 0xffdf4d, 22, 9);
                const newBuddy = createBuddyRecord(mon.speciesId, { x: mon.x, y: mon.y, z: mon.z });
                gainXp(mon.def.isBoss ? 150 : 45);
                const where = newBuddy.inParty ? '파티에 합류해서 함께 일할 거야!' : '마을 일꾼으로 배치되었어!';
                window.GameUI.toast(`🎉 ${mon.def.emoji} ${mon.def.name} 포획 성공! ${where}`, 'success');
                floatTextAt3D(mon.x, mon.y + 3.4, mon.z, `✨ 포획 성공! 친구가 되었어!`, '#7dffb3');
                mon.capturing = false; mon.respawnTimer = mon.def.isBoss ? 55 : 28;
                saveGame();
              } else {
                window.GameAudio.captureFail();
                spawnBurst(mon.x, mon.y + 1.5, mon.z, 0xff5a5a, 14, 7);
                floatTextAt3D(mon.x, mon.y + 3.0, mon.z, `💨 빠져나왔다! 체력을 더 낮춰봐!`, '#ff9e9e');
                mon.capturing = false; mon.model.group.visible = true; mon.state = 'aggro';
              }
              scene.remove(p.mesh); state.projectiles.splice(i, 1);
            }
          }
        }
      }
    }
  }

  function updateBuddies(dt) {
    const t = state.totalTime;
    const R = window.GameData.REGIONS.village;
    let partyIndex = 0;

    for (const rec of state.allBuddies) {
      const def = window.GameData.SPECIES[rec.speciesId];
      if (!rec.entity) spawnBuddyMesh(rec);
      const ent = rec.entity;
      ent.isWorking = false;

      if (state.ridingBuddyUid === rec.uid) {
        ent.x = state.player.x; ent.y = state.player.y - 0.1; ent.z = state.player.z; ent.rotY = state.player.rotY;
        ent.model.group.position.set(ent.x, ent.y, ent.z); ent.model.group.rotation.y = ent.rotY;
        ent.model.animate(dt, t, Math.hypot(state.player.vx, state.player.vz), false);
        continue;
      }

      if (!rec.inParty) {
        const idx = state.allBuddies.indexOf(rec);
        const ang = t * 0.45 + idx * 1.4;
        moveEntityToward(ent, R.cx + Math.cos(ang) * (8 + (idx % 3) * 4), R.cz + Math.sin(ang) * (8 + (idx % 3) * 4), def.speed * 0.45, dt, false);
        ent.model.animate(dt, t, ent.speed, true);
        continue;
      }

      const pIdx = partyIndex++;
      if (Math.hypot(state.player.x - ent.x, state.player.z - ent.z) > 46 || Math.abs(state.player.y - ent.y) > 25) {
        ent.x = state.player.x + (Math.random() - 0.5) * 6;
        ent.z = state.player.z + (Math.random() - 0.5) * 6;
        ent.y = state.player.y;
      }
      ent.workCd -= dt;

      if (rec.job === 'mine' && worldObj) {
        let bestOre = null, bestD = 30;
        for (const o of worldObj.ores) {
          if (o.respawnTimer > 0) continue;
          const d = Math.hypot(o.x - state.player.x, o.z - state.player.z);
          if (d < bestD && Math.abs(o.y - state.player.y) < 12) { bestD = d; bestOre = o; }
        }
        if (bestOre) {
          if (Math.hypot(bestOre.x - ent.x, bestOre.z - ent.z) > 3.2) {
            moveEntityToward(ent, bestOre.x, bestOre.z, def.speed, dt, def.flyer || def.swimmer);
          } else {
            ent.isWorking = true; ent.rotY = Math.atan2(bestOre.x - ent.x, bestOre.z - ent.z); ent.speed = 0;
            if (ent.workCd <= 0) { ent.workCd = 0.85; hitOre(bestOre, def.minePower, `${def.emoji}${rec.name}`); }
          }
          ent.model.group.position.set(ent.x, ent.y, ent.z); ent.model.group.rotation.y = ent.rotY;
          ent.model.animate(dt, t, ent.speed, ent.isWorking);
          continue;
        }
      }

      if (rec.job === 'fight') {
        let bestMon = null, bestD = 32;
        for (const m of state.wildMonsters) {
          if (m.respawnTimer > 0 || m.capturing) continue;
          const d = Math.hypot(m.x - state.player.x, m.z - state.player.z);
          if (d < bestD && Math.abs(m.y - state.player.y) < 14) { bestD = d; bestMon = m; }
        }
        if (bestMon) {
          if (Math.hypot(bestMon.x - ent.x, bestMon.z - ent.z) > 4.2) {
            moveEntityToward(ent, bestMon.x, bestMon.z, def.speed * 1.08, dt, def.flyer || def.swimmer);
          } else {
            ent.isWorking = true; ent.rotY = Math.atan2(bestMon.x - ent.x, bestMon.z - ent.z); ent.speed = 0;
            if (ent.workCd <= 0) { ent.workCd = 0.95; damageWildMonster(bestMon, def.atk, true); }
          }
          ent.model.group.position.set(ent.x, ent.y, ent.z); ent.model.group.rotation.y = ent.rotY;
          ent.model.animate(dt, t, ent.speed, ent.isWorking);
          continue;
        }
      }

      const formAng = state.player.rotY + Math.PI + (pIdx - 1.5) * 0.85;
      const fx = state.player.x + Math.sin(formAng) * 4.8, fz = state.player.z + Math.cos(formAng) * 4.8;
      if (Math.hypot(fx - ent.x, fz - ent.z) > 1.8) moveEntityToward(ent, fx, fz, Math.max(def.speed, 10.5), dt, def.flyer || def.swimmer);
      else ent.speed = 0;
      ent.model.group.position.set(ent.x, ent.y, ent.z); ent.model.group.rotation.y = ent.rotY;
      ent.model.animate(dt, t, ent.speed, false);
    }

    const baseWorkers = state.allBuddies.filter(b => !b.inParty);
    if (baseWorkers.length > 0) {
      state.baseWorkTimer += dt;
      if (state.baseWorkTimer >= 8.0) {
        state.baseWorkTimer = 0;
        let goldGain = 0, oreGain = 0;
        baseWorkers.forEach(w => { goldGain += window.GameData.SPECIES[w.speciesId].isBoss ? 2 : 1; oreGain += 1; });
        state.resources.gold += goldGain; state.resources.iron += oreGain;
        window.GameUI.toast(`🏠 마을 일꾼 ${baseWorkers.length}마리가 🪙금 +${goldGain}, ⚙️철 +${oreGain} 생산!`, 'gold');
      }
    }
  }

  function moveEntityToward(ent, tx, tz, spd, dt, ignoreWater) {
    const dx = tx - ent.x, dz = tz - ent.z, d = Math.hypot(dx, dz);
    if (d < 0.05) { ent.speed = 0; return; }
    const step = Math.min(d, spd * dt);
    const nx = ent.x + (dx / d) * step, nz = ent.z + (dz / d) * step;
    const gh = window.GameWorld.getWalkableHeight(nx, nz, ent.y + 3);
    if (ignoreWater || gh > -0.6) {
      ent.x = nx; ent.z = nz;
      const targetY = Math.max(ignoreWater ? 0.6 : -0.4, gh);
      ent.y += (targetY - ent.y) * Math.min(1, dt * 10);
    }
    ent.rotY = Math.atan2(dx, dz); ent.speed = spd;
  }

  function updateWildMonsters(dt) {
    const t = state.totalTime;
    let nearestBoss = null, nearestBossDist = 145;
    for (const m of state.wildMonsters) {
      if (m.respawnTimer > 0) {
        m.respawnTimer -= dt;
        if (m.respawnTimer <= 0) {
          m.hp = m.maxHp; m.x = m.homeX; m.z = m.homeZ;
          m.y = m.forcedY !== null ? m.forcedY : Math.max(0.5, window.GameWorld.getBaseTerrainHeight(m.homeX, m.homeZ));
          m.state = 'wander'; m.capturing = false; m.model.group.visible = true;
        }
        continue;
      }
      if (m.capturing) continue;
      const dPlayer = Math.hypot(state.player.x - m.x, state.player.z - m.z);
      if (m.def.isBoss && dPlayer < nearestBossDist && Math.abs(state.player.y - m.y) < 30) { nearestBossDist = dPlayer; nearestBoss = m; }
      if (m.hitFlash > 0) { m.hitFlash -= dt; m.model.group.scale.setScalar((m.def.scale || 1) * (1 + Math.sin(m.hitFlash * 40) * 0.12)); }
      else m.model.group.scale.setScalar(m.def.scale || 1);

      m.attackCd -= dt;
      const inSameLevel = Math.abs(state.player.y - m.y) < 35;
      if (m.state === 'aggro' && dPlayer < 110 && inSameLevel) {
        if (dPlayer > 4.2) {
          if (m.speciesId === 'boss_grenwell_trainer') {
            const TI = window.GameWorld.TREE_INTERIOR;
            const dx = state.player.x - m.x, dz = state.player.z - m.z, d = Math.hypot(dx, dz) || 1;
            const nx = m.x + (dx / d) * m.def.speed * 0.76 * dt;
            const nz = m.z + (dz / d) * m.def.speed * 0.76 * dt;
            if (Math.hypot(nx - TI.cx, nz - TI.cz) < TI.radius - 10) { m.x = nx; m.z = nz; }
            m.y = TI.y; m.rotY = Math.atan2(dx, dz); m.speed = m.def.speed * 0.76;
          } else if (m.speciesId === 'boss_gwaejangeo') {
            // Swim across the deep ocean waves toward the player (never clips into land!)
            const dx = state.player.x - m.x, dz = state.player.z - m.z, d = Math.hypot(dx, dz) || 1;
            const nx = m.x + (dx / d) * m.def.speed * 0.78 * dt;
            const nz = m.z + (dz / d) * m.def.speed * 0.78 * dt;
            if (window.GameWorld.getBaseTerrainHeight(nx, nz) < -1.0) { m.x = nx; m.z = nz; }
            m.y = Math.max(1.2, window.GameWorld.getBaseTerrainHeight(m.x, m.z) + 0.6);
            m.rotY = Math.atan2(dx, dz); m.speed = m.def.speed * 0.78;
          } else {
            moveEntityToward(m, state.player.x, state.player.z, m.def.speed * 0.72, dt, m.def.flyer || m.def.swimmer);
          }
        } else if (m.attackCd <= 0) {
          m.attackCd = 1.6;
          const dmg = Math.max(4, Math.floor(m.def.atk * 0.38));
          state.player.hp = Math.max(0, state.player.hp - dmg);
          window.GameAudio.hurt();
          floatTextAt3D(state.player.x, state.player.y + 3.4, state.player.z, `-${dmg} HP`, '#ff5566');
          if (state.player.hp <= 0) {
            state.player.hp = state.player.maxHp;
            teleportToRegion('village');
            window.GameUI.toast('💫 기절해서 마을로 돌아왔어요! 체력이 모두 회복됐어!', 'warn');
          }
        }
      } else {
        m.state = 'wander'; m.wanderTimer -= dt;
        if (m.wanderTimer <= 0) {
          m.wanderTimer = 2.5 + Math.random() * 3.5;
          const maxHome = m.speciesId === 'boss_gwaejangeo' ? 55 : 22;
          m.wanderAngle = Math.hypot(m.homeX - m.x, m.homeZ - m.z) > maxHome ? Math.atan2(m.homeX - m.x, m.homeZ - m.z) : Math.random() * Math.PI * 2;
        }
        const tx = m.x + Math.sin(m.wanderAngle) * 5, tz = m.z + Math.cos(m.wanderAngle) * 5;
        if (m.speciesId === 'boss_grenwell_trainer') {
          const TI = window.GameWorld.TREE_INTERIOR;
          if (Math.hypot(tx - TI.cx, tz - TI.cz) < 48) {
            m.x += Math.sin(m.wanderAngle) * m.def.speed * 0.35 * dt;
            m.z += Math.cos(m.wanderAngle) * m.def.speed * 0.35 * dt;
            m.y = TI.y; m.rotY = m.wanderAngle; m.speed = m.def.speed * 0.35;
          }
        } else if (m.speciesId === 'boss_gwaejangeo') {
          // Patrol freely in pure deep ocean (guaranteed below -1.0 seabed so never buried in land!)
          if (window.GameWorld.getBaseTerrainHeight(tx, tz) < -1.0 && Math.hypot(tx, tz) < 430) {
            m.x += Math.sin(m.wanderAngle) * m.def.speed * 0.55 * dt;
            m.z += Math.cos(m.wanderAngle) * m.def.speed * 0.55 * dt;
            m.y = Math.max(1.2, window.GameWorld.getBaseTerrainHeight(m.x, m.z) + 0.6);
            m.rotY = m.wanderAngle; m.speed = m.def.speed * 0.55;
          } else {
            m.wanderAngle += 1.4;
          }
        } else if (m.forcedY !== null) {
          const R = window.GameData.REGIONS.sky;
          if (Math.hypot(tx - R.cx, tz - R.cz) < R.radius - 6) {
            m.x += Math.sin(m.wanderAngle) * m.def.speed * 0.35 * dt;
            m.z += Math.cos(m.wanderAngle) * m.def.speed * 0.35 * dt;
            m.y = R.skyY + 0.8; m.rotY = m.wanderAngle;
          }
        } else moveEntityToward(m, tx, tz, m.def.speed * 0.38, dt, m.def.flyer || m.def.swimmer);
      }
      m.model.group.position.set(m.x, m.y, m.z); m.model.group.rotation.y = m.rotY;
      m.model.animate(dt, t, m.speed || 3, m.state === 'aggro');
    }

    if (nearestBoss && state.activeBoss !== nearestBoss) {
      window.GameAudio.bossRoar();
      if (nearestBoss.speciesId === 'boss_grenwell') {
        window.GameUI.toast('🐋 고래의 집의 거대한 전설 고래 [그렌웰]이 나타났다!', 'gold');
      } else if (nearestBoss.speciesId === 'boss_grenwell_trainer') {
        window.GameUI.toast('🔱 [세계수 내부 전용 보스] 그렌웰 조련사: "세계수 안까지 왔구나! 내 황금 삼지창을 이기고 나를 포획해 봐라!"', 'gold');
      } else if (nearestBoss.speciesId === 'boss_gwaejangeo') {
        window.GameUI.toast('🐍 깊은 바다에서 거대 바다 보스 [괴장어]가 모습을 드러냈다!', 'gold');
      }
    }
    state.activeBoss = nearestBoss;
  }

  function updatePlayer(dt) {
    const p = state.player;
    if (p.swingTimer > 0) p.swingTimer -= dt;
    if (p.muzzleTimer > 0) p.muzzleTimer -= dt;
    if (p.attackCd > 0) p.attackCd -= dt;
    if (p.sphereCd > 0) p.sphereCd -= dt;
    if (p.portalCd > 0) p.portalCd -= dt;

    if (keys['KeyQ']) cam.yaw += 2.1 * dt;
    if (keys['KeyR'] && !state.buildMode) cam.yaw -= 2.1 * dt;

    let mx = 0, mz = 0;
    if (keys['KeyW'] || keys['ArrowUp']) mz -= 1;
    if (keys['KeyS'] || keys['ArrowDown']) mz += 1;
    if (keys['KeyA'] || keys['ArrowLeft']) mx -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) mx += 1;

    const ridingRec = state.ridingBuddyUid ? state.allBuddies.find(b => b.uid === state.ridingBuddyUid) : null;
    const ridingDef = ridingRec ? window.GameData.SPECIES[ridingRec.speciesId] : null;
    let moveSpd = (keys['ShiftLeft'] || keys['ShiftRight']) ? 30 : 18;
    if (ridingDef) moveSpd = Math.max(moveSpd, ridingDef.speed * 2.4);

    const len = Math.hypot(mx, mz);
    if (len > 0) {
      mx /= len; mz /= len;
      const sinY = Math.sin(cam.yaw), cosY = Math.cos(cam.yaw);
      const wx = mx * cosY + mz * sinY, wz = -mx * sinY + mz * cosY;
      p.vx = wx * moveSpd; p.vz = wz * moveSpd; p.rotY = Math.atan2(wx, wz);
    } else {
      p.vx *= Math.max(0, 1 - 12 * dt); p.vz *= Math.max(0, 1 - 12 * dt);
    }

    const isFlyingMount = ridingDef && ridingDef.flyer;
    const canSwim = ridingDef && ridingDef.swimmer;
    if (isFlyingMount) {
      if (keys['Space']) p.vy = 16;
      else if (keys['ControlLeft']) p.vy = -14;
      else p.vy *= Math.max(0, 1 - 6 * dt);
    } else {
      if (keys['Space'] && p.onGround) { p.vy = state.upgrades.skyWings ? 19.5 : 13.5; p.onGround = false; window.GameAudio.jump(); }
      p.vy -= ((state.upgrades.skyWings && keys['Space'] && p.vy < 0) ? 7.5 : 32) * dt;
    }

    const nx = Math.max(-440, Math.min(440, p.x + p.vx * dt));
    const nz = Math.max(-440, Math.min(440, p.z + p.vz * dt));
    const groundY = window.GameWorld.getWalkableHeight(nx, nz, p.y);
    const floorY = Math.max(canSwim || isFlyingMount ? 0.35 : -0.35, groundY);
    p.x = nx; p.z = nz; p.y += p.vy * dt;
    if (p.y <= floorY) { p.y = floorY; p.vy = 0; p.onGround = true; }
    else if (isFlyingMount) { p.y = Math.min(p.y > 130 ? 245 : 85, p.y); p.onGround = false; }
    else p.onGround = false;

    const rideOffset = ridingDef ? (ridingDef.id === 'boss_grenwell' ? 5.6 : (ridingDef.isBoss ? 3.2 : 2.1)) : 0;
    const gunDef = window.GameData.GUNS[state.equippedGun] || window.GameData.GUNS.basic_gun;
    playerModel.group.visible = !cam.firstPerson;
    playerModel.group.position.set(p.x, p.y + rideOffset, p.z);
    playerModel.group.rotation.y = cam.firstPerson ? (cam.yaw + Math.PI) : p.rotY;
    playerModel.animate(state.totalTime, ridingDef ? 0 : Math.hypot(p.vx, p.vz), p.swingTimer, state.upgrades.goldTools, state.upgrades.skyWings, state.upgrades.radSuit, state.activeTool, gunDef, p.muzzleTimer);

    if (fpWeapon) fpWeapon.update(cam.firstPerson, state.activeTool, gunDef, state.upgrades.goldTools, p.swingTimer, p.muzzleTimer, state.totalTime, Math.hypot(p.vx, p.vz) > 1);

    if (mouseLeftHeld && !state.buildMode && p.attackCd <= 0) doPrimaryAction();

    updateBuildGhost();

    let nearCampfire = false, drillCount = 0;
    for (const b of state.placedBuildings) {
      if (b.type === 'campfire' && Math.hypot(b.x - p.x, b.z - p.z) < 12) nearCampfire = true;
      if (b.type === 'gold_drill') { drillCount++; if (b.mesh && b.mesh.children[2]) b.mesh.children[2].rotation.y += dt * 3; }
    }
    if (nearCampfire && p.hp < p.maxHp) p.hp = Math.min(p.maxHp, p.hp + 10 * dt);
    if (drillCount > 0) {
      state.drillTimer += dt;
      if (state.drillTimer >= 10) {
        state.drillTimer = 0;
        const gain = drillCount * 2;
        state.resources.gold += gain;
        window.GameUI.toast(`⚙️ 자동 금 채굴기 ${drillCount}대가 🪙금 +${gain} 채굴 완료!`, 'gold');
      }
    }

    const reg = window.GameWorld.getRegionAt(p.x, p.y, p.z);
    if (!state.currentRegion || state.currentRegion.id !== reg.id) { state.currentRegion = reg; if (window.GameUI) window.GameUI.showRegionBanner(reg); }
    if (reg.id === 'worldtree' || reg.id === 'worldtree_inside' || reg.id === 'village') {
      p.healTick += dt;
      if (p.healTick >= 1.2 && p.hp < p.maxHp) { p.healTick = 0; p.hp = Math.min(p.maxHp, p.hp + 8); }
    }

    // World Tree Portal Teleport! (Player enters facing straight SOUTH toward 그렌웰 조련사 보스!)
    if (p.portalCd <= 0 && window.GameWorld.TREE_INTERIOR) {
      const TI = window.GameWorld.TREE_INTERIOR;
      if (p.y < 80 && Math.hypot(p.x - TI.outerPortal.x, p.z - TI.outerPortal.z) < 6.5) {
        p.portalCd = 2.0; p.x = TI.enterPos.x; p.y = TI.y + 1.2; p.z = TI.enterPos.z; p.vy = 0;
        cam.yaw = Math.PI;
        window.GameAudio.portal(); spawnBurst(p.x, p.y + 1.5, p.z, 0x6bffd4, 26, 10);
        window.GameUI.toast('🌀 광활한 세계수 내부 비밀 세계에 들어왔어! 정면 중앙에 그렌웰을 탄 조련사 보스가 있어!', 'gold');
      } else if (p.y > 130 && Math.hypot(p.x - TI.innerPortal.x, p.z - TI.innerPortal.z) < 6.5) {
        p.portalCd = 2.0; p.x = TI.outerPortal.x; p.z = TI.outerPortal.z - 12; p.y = window.GameWorld.getBaseTerrainHeight(p.x, p.z) + 1.2; p.vy = 0;
        window.GameAudio.portal(); spawnBurst(p.x, p.y + 1.5, p.z, 0xffd84d, 22, 9);
        window.GameUI.toast('🌳 세계수 바깥으로 나왔어!', 'success');
      }
    }

    if (reg.id === 'radiation' && !state.upgrades.radSuit) {
      p.radTick += dt;
      if (p.radTick >= 1.8) { p.radTick = 0; p.hp = Math.max(10, p.hp - 5); floatTextAt3D(p.x, p.y + 3.4, p.z, '☢️ -5 (방호복 필요!)', '#9eff54'); }
    }

    if (cam.firstPerson) {
      const eyeX = p.x, eyeY = p.y + 2.65 + rideOffset, eyeZ = p.z;
      camera.position.set(eyeX, eyeY, eyeZ);
      camera.lookAt(eyeX - Math.sin(cam.yaw) * Math.cos(cam.pitch) * 14, eyeY - Math.sin(cam.pitch) * 14, eyeZ - Math.cos(cam.yaw) * Math.cos(cam.pitch) * 14);
    } else {
      const camX = p.x + Math.sin(cam.yaw) * Math.cos(cam.pitch) * cam.dist;
      const camY = p.y + 3.2 + Math.sin(cam.pitch) * cam.dist;
      const camZ = p.z + Math.cos(cam.yaw) * Math.cos(cam.pitch) * cam.dist;
      camera.position.lerp(new THREE.Vector3(camX, camY, camZ), Math.min(1, dt * 14));
      camera.lookAt(p.x, p.y + 2.2 + rideOffset * 0.5, p.z);
    }
  }

  function updateWorldAnimations(dt) {
    const t = state.totalTime;
    if (!worldObj) return;
    worldObj.ocean.position.y = Math.sin(t * 1.4) * 0.18;
    if (worldObj.whaleIsland && worldObj.whaleIsland.spoutGroup) worldObj.whaleIsland.spoutGroup.scale.y = 0.85 + Math.sin(t * 4.5) * 0.2;
    if (worldObj.village && worldObj.village.fire) worldObj.village.fire.scale.y = 0.9 + Math.sin(t * 12) * 0.22;
    if (worldObj.worldTree && worldObj.worldTree.outerPortal) {
      const wt = worldObj.worldTree;
      wt.outerPortal.inner.rotation.z = t * 1.8;
      wt.outerPortal.vortex.scale.setScalar(0.94 + Math.sin(t * 4) * 0.06);
      wt.innerPortal.inner.rotation.z = -t * 1.8;
      wt.innerPortal.vortex.scale.setScalar(0.94 + Math.sin(t * 4) * 0.06);
      wt.heart.rotation.y = t * 0.9;
      wt.heart.position.y = 54 + Math.sin(t * 2.2) * 2.2;
      wt.heartRing.rotation.x = t * 0.7;
      wt.heartRing.rotation.y = t * 1.1;
    }
    worldObj.animatedProps.forEach(p => { if (p.type === 'spin') p.mesh.rotation.y += dt * 1.4; });
    for (const o of worldObj.ores) {
      if (o.respawnTimer > 0) { o.respawnTimer -= dt; if (o.respawnTimer <= 0) { o.hp = o.maxHp; o.mesh.visible = true; } }
      else if (o.shakeTimer > 0) { o.shakeTimer -= dt; o.mesh.position.x = o.x + Math.sin(o.shakeTimer * 55) * 0.22; if (o.shakeTimer <= 0) o.mesh.position.x = o.x; }
    }
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) { scene.remove(pt.mesh); state.particles.splice(i, 1); }
      else { pt.vy -= 18 * dt; pt.mesh.position.x += pt.vx * dt; pt.mesh.position.y += pt.vy * dt; pt.mesh.position.z += pt.vz * dt; pt.mesh.scale.setScalar(Math.max(0.05, pt.life * 1.5)); }
    }
  }

  function teleportToRegion(regionId) {
    if (regionId === 'worldtree_inside' && window.GameWorld.TREE_INTERIOR) {
      const TI = window.GameWorld.TREE_INTERIOR;
      state.player.portalCd = 2.0;
      state.player.x = TI.enterPos.x; state.player.y = TI.y + 1.2; state.player.z = TI.enterPos.z; state.player.vy = 0;
      cam.yaw = Math.PI;
      window.GameAudio.portal();
      spawnBurst(TI.enterPos.x, TI.y + 2, TI.enterPos.z, 0x6bffd4, 24, 10);
      window.GameUI.toast('🌀 세계수 내부 비밀 성소로 이동! 정면에 그렌웰 조련사 보스가 있어!', 'gold');
      return;
    }
    const R = window.GameData.REGIONS[regionId];
    if (!R) return;
    const tx = R.cx, tz = R.id === 'worldtree' ? R.cz - 46 : R.cz + 10;
    const ty = R.skyY ? R.skyY + 2 : window.GameWorld.getBaseTerrainHeight(tx, tz) + 1.5;
    state.player.x = tx; state.player.y = ty; state.player.z = tz; state.player.vy = 0;
    if (R.id === 'worldtree') cam.yaw = Math.PI;
    spawnBurst(tx, ty + 1, tz, 0x7ef5ff, 18, 8);
    window.GameUI.toast(`✨ ${R.icon} ${R.name}(으)로 이동했어요!`, 'success');
  }

  function cycleAllBuddyJobs() {
    const order = ['mine', 'fight', 'follow'];
    const party = state.allBuddies.filter(b => b.inParty);
    if (party.length === 0) { window.GameUI.toast('아직 함께하는 동료가 없어! E/우클릭으로 괴물을 포획해 보자!', 'warn'); return; }
    const nextJob = order[(order.indexOf(party[0].job) + 1) % order.length];
    party.forEach(b => { b.job = nextJob; });
    const labels = { mine: '⛏️ 광석·금 채굴', fight: '⚔️ 전투 지원', follow: '🐾 따라오기' };
    window.GameUI.toast(`동료 전체 작업 변경: ${labels[nextJob]}`, 'success');
  }

  function cycleSingleBuddyJob(uid) {
    const b = state.allBuddies.find(x => x.uid === uid);
    if (!b) return;
    const order = ['mine', 'fight', 'follow'];
    b.job = order[(order.indexOf(b.job) + 1) % order.length];
    const labels = { mine: '⛏️ 채굴', fight: '⚔️ 전투', follow: '🐾 따라오기' };
    window.GameUI.toast(`${b.name} 작업: ${labels[b.job]}`, 'success');
  }

  function toggleRide() {
    if (state.ridingBuddyUid) { state.ridingBuddyUid = null; window.GameUI.toast('동료에서 내렸어요!', 'success'); return; }
    const party = state.allBuddies.filter(b => b.inParty);
    const mount = party.find(b => window.GameData.SPECIES[b.speciesId].rideable) || party[0];
    if (!mount) { window.GameUI.toast('탈 수 있는 동료가 파티에 없어! 괴물이나 보스를 포획해 보자!', 'warn'); return; }
    state.ridingBuddyUid = mount.uid;
    const def = window.GameData.SPECIES[mount.speciesId];
    const extra = def.flyer ? ' (Space로 하늘 비행!)' : (def.swimmer ? ' (바다 위 질주 가능!)' : '');
    window.GameUI.toast(`🏇 ${def.emoji} ${mount.name} 탑승!${extra}`, 'gold');
  }

  function toggleBuddyInParty(uid) {
    const rec = state.allBuddies.find(b => b.uid === uid);
    if (!rec) return;
    if (rec.inParty) {
      if (state.ridingBuddyUid === rec.uid) state.ridingBuddyUid = null;
      rec.inParty = false;
      const R = window.GameData.REGIONS.village;
      if (rec.entity) { rec.entity.x = R.cx + (Math.random() - 0.5) * 12; rec.entity.z = R.cz + (Math.random() - 0.5) * 12; rec.entity.y = window.GameWorld.getBaseTerrainHeight(rec.entity.x, rec.entity.z); }
      window.GameUI.toast(`🏠 ${rec.name}이(가) 마을 일꾼으로 자동 생산을 시작했어요!`, 'gold');
    } else {
      if (state.allBuddies.filter(b => b.inParty).length >= 4) { window.GameUI.toast('파티는 최대 4마리까지야! 다른 동료를 마을 일꾼으로 보내고 넣어줘.', 'warn'); return; }
      rec.inParty = true;
      if (rec.entity) { rec.entity.x = state.player.x + 3; rec.entity.z = state.player.z + 3; rec.entity.y = state.player.y; }
      window.GameUI.toast(`🐾 ${rec.name}이(가) 모험 파티에 합류했어요!`, 'success');
    }
    saveGame();
  }

  function craftRecipe(recipeId) {
    const rec = window.GameData.RECIPES.find(r => r.id === recipeId);
    if (!rec) return false;
    if (rec.type === 'upgrade' && state.upgrades[rec.upgradeKey]) return false;
    if (rec.type === 'gun' && state.ownedGuns[rec.gunId]) return false;
    for (const [k, need] of Object.entries(rec.cost)) {
      if ((state.resources[k] || 0) < need) { window.GameUI.toast('재료가 부족해요! 광부의 천국에서 광석과 금을 캐 보자!', 'warn'); return false; }
    }
    for (const [k, need] of Object.entries(rec.cost)) state.resources[k] -= need;
    if (rec.type === 'consumable') {
      if (rec.reward.sphereBasic) state.spheres.basic += rec.reward.sphereBasic;
      if (rec.reward.sphereGold) state.spheres.gold += rec.reward.sphereGold;
      if (rec.reward.sphereLegend) state.spheres.legend += rec.reward.sphereLegend;
      if (rec.reward.potions) state.potions += rec.reward.potions;
    } else if (rec.type === 'gun') { state.ownedGuns[rec.gunId] = true; state.equippedGun = rec.gunId; state.activeTool = 'gun'; }
    else if (rec.type === 'upgrade') state.upgrades[rec.upgradeKey] = true;
    window.GameAudio.craft();
    window.GameUI.toast(`🔨 ${rec.icon} ${rec.name} 제작 완료!`, 'gold');
    saveGame();
    return true;
  }

  function selectTool(tool) {
    state.activeTool = tool;
    if (window.GameUI) {
      window.GameUI.updateHotbar();
      const gunDef = window.GameData.GUNS[state.equippedGun] || window.GameData.GUNS.basic_gun;
      window.GameUI.toast(tool === 'gun' ? `${gunDef.icon} ${gunDef.name} 장착!` : '⛏️ 곡괭이 장착!', 'success');
    }
  }
  function equipGun(gunId) {
    if (!state.ownedGuns[gunId]) return false;
    state.equippedGun = gunId; state.activeTool = 'gun';
    const gunDef = window.GameData.GUNS[gunId];
    window.GameUI.toast(`${gunDef.icon} ${gunDef.name} 장착 완료!`, 'gold');
    saveGame();
    return true;
  }
  function usePotion() {
    if (state.potions <= 0) { window.GameUI.toast('회복 물약이 없어! 제작대(B)에서 만들어 보자!', 'warn'); return false; }
    state.potions--; state.player.hp = state.player.maxHp; state.allBuddies.forEach(b => { b.hp = b.maxHp; });
    window.GameAudio.heal(); spawnBurst(state.player.x, state.player.y + 2, state.player.z, 0x5effa0, 18, 7);
    window.GameUI.toast('💚 세계수 회복 물약 사용! 나와 동료 체력 100% 회복!', 'success');
    saveGame();
    return true;
  }

  function clearAllBuddies() {
    state.allBuddies.forEach(b => { if (b.entity && b.entity.model) scene.remove(b.entity.model.group); });
    state.allBuddies = []; state.ridingBuddyUid = null;
  }
  function clearAllBuildings() {
    state.placedBuildings.forEach(b => { if (b.mesh) scene.remove(b.mesh); });
    state.placedBuildings = [];
  }

  function saveGame() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        player: { x: state.player.x, y: state.player.y, z: state.player.z, hp: state.player.hp, maxHp: state.player.maxHp, level: state.player.level, xp: state.player.xp, nextXp: state.player.nextXp },
        resources: state.resources, spheres: state.spheres, potions: state.potions,
        activeTool: state.activeTool, equippedGun: state.equippedGun, ownedGuns: state.ownedGuns,
        upgrades: state.upgrades, caughtSpecies: state.caughtSpecies,
        placedBuildings: state.placedBuildings.map(b => ({ type: b.type, x: b.x, y: b.y, z: b.z, rotY: b.rotY })),
        buddies: state.allBuddies.map(b => ({ speciesId: b.speciesId, name: b.name, job: b.job, inParty: b.inParty }))
      }));
    } catch (e) {}
  }
  function hasSave() { try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; } }
  function loadGame() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      const data = JSON.parse(raw);
      Object.assign(state.player, data.player || {});
      Object.assign(state.resources, data.resources || {});
      Object.assign(state.spheres, data.spheres || {});
      state.potions = data.potions !== undefined ? data.potions : 2;
      state.activeTool = data.activeTool || 'pickaxe';
      state.equippedGun = data.equippedGun || 'basic_gun';
      state.ownedGuns = Object.assign({ basic_gun: true, gold_rifle: false, plasma_cannon: false }, data.ownedGuns || {});
      Object.assign(state.upgrades, data.upgrades || {});
      state.caughtSpecies = data.caughtSpecies || {};
      clearAllBuddies();
      (data.buddies || []).forEach(b => { const c = createBuddyRecord(b.speciesId, null, b.inParty); c.job = b.job || 'mine'; });
      clearAllBuildings();
      (data.placedBuildings || []).forEach(b => {
        const mesh = createBuildingMesh(b.type, false);
        mesh.position.set(b.x, b.y, b.z); mesh.rotation.y = b.rotY || 0; scene.add(mesh);
        state.placedBuildings.push({ id: 'bld_' + Math.random().toString(36).slice(2, 8), type: b.type, x: b.x, y: b.y, z: b.z, rotY: b.rotY || 0, mesh });
      });
      return true;
    } catch (e) { return false; }
  }

  function init() {
    const container = document.getElementById('game-container');
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x7ac7f5);
    scene.fog = new THREE.FogExp2(0x8fd2f7, 0.0011);

    camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.2, 1400);
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xd9f2ff, 0x3b6645, 0.92));
    const sun = new THREE.DirectionalLight(0xfff5d6, 1.05);
    sun.position.set(220, 310, -160); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 20; sun.shadow.camera.far = 920;
    const d = 340; sun.shadow.camera.left = -d; sun.shadow.camera.right = d; sun.shadow.camera.top = d; sun.shadow.camera.bottom = -d;
    scene.add(sun);

    worldObj = window.GameWorld.build(scene);
    playerModel = window.GameCreatures.createPlayerMesh();
    scene.add(playerModel.group);
    fpWeapon = window.GameCreatures.createFirstPersonWeapon();
    camera.add(fpWeapon.group);
    scene.add(camera);
    spawnInitialWildlife();

    clock = new THREE.Clock();
    bindInputs(renderer.domElement);
    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', handleResize);
    document.addEventListener('fullscreenchange', () => setTimeout(handleResize, 60));
    animate();
  }

  function toggleFirstPerson() {
    cam.firstPerson = !cam.firstPerson;
    cam.pitch = Math.max(cam.firstPerson ? -1.1 : -0.15, Math.min(1.15, cam.pitch));
    window.GameUI.toast(cam.firstPerson ? '👁️ 1인칭 시점으로 전환했어요!' : '👁️ 3인칭 시점으로 전환했어요!', 'success');
  }

  function bindInputs(canvas) {
    window.addEventListener('keydown', e => {
      keys[e.code] = true;
      if (!running) return;
      if (state.buildMode) {
        const bIdx = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7'].indexOf(e.code);
        if (bIdx >= 0 && window.GameData.BUILDINGS[bIdx]) { selectBuildType(window.GameData.BUILDINGS[bIdx].id); return; }
        if (e.code === 'KeyR') { rotateBuilding(); return; }
        if (e.code === 'KeyX') { removeNearestBuilding(); return; }
      }
      if (e.code === 'Digit1') selectTool('pickaxe');
      if (e.code === 'Digit2') selectTool('gun');
      if (e.code === 'Digit3') selectSphere('basic');
      if (e.code === 'Digit4') selectSphere('gold');
      if (e.code === 'Digit5') selectSphere('legend');
      if (e.code === 'Digit6') usePotion();
      if (e.code === 'KeyC') toggleBuildMode();
      if (e.code === 'KeyI') window.GameUI.toggleModal('modal-inventory');
      if (e.code === 'KeyF') doPrimaryAction();
      if (e.code === 'KeyE' && !e.repeat) throwCaptureSphere();
      if (e.code === 'KeyT') cycleAllBuddyJobs();
      if (e.code === 'KeyG') toggleRide();
      if (e.code === 'KeyV') toggleFirstPerson();
      if (e.code === 'KeyH') teleportToRegion('village');
      if (e.code === 'KeyB') window.GameUI.toggleModal('modal-craft');
      if (e.code === 'KeyM') window.GameUI.toggleModal('modal-map');
      if (e.code === 'Tab') { e.preventDefault(); window.GameUI.toggleModal('modal-dex'); }
      if (e.code === 'Escape') window.GameUI.closeAllModals();
    });
    window.addEventListener('keyup', e => { keys[e.code] = false; });

    document.addEventListener('pointerlockchange', () => {
      cam.pointerLocked = document.pointerLockElement === canvas;
      if (!cam.pointerLocked) { mouseLeftHeld = false; mouseRightHeld = false; }
      const hint = document.getElementById('pointer-hint');
      if (hint) hint.classList.toggle('hidden', cam.pointerLocked);
    });

    let movedDist = 0;
    canvas.addEventListener('mousedown', e => {
      if (!running || pausedModal) return;
      if (!cam.pointerLocked && canvas.requestPointerLock) { try { canvas.requestPointerLock(); } catch (err) {} }
      if (cam.pointerLocked) {
        if (e.button === 0) { mouseLeftHeld = true; doPrimaryAction(); }
        else if (e.button === 2) { mouseRightHeld = true; throwCaptureSphere(); }
        return;
      }
      if (e.button === 0 || e.button === 2) {
        cam.dragging = true; cam.lastX = e.clientX; cam.lastY = e.clientY; movedDist = 0;
        if (e.button === 0) mouseLeftHeld = true;
        if (e.button === 2) mouseRightHeld = true;
      }
    });
    window.addEventListener('mousemove', e => {
      if (!running || pausedModal) return;
      const minPitch = cam.firstPerson ? -1.15 : -0.15;
      if (cam.pointerLocked) {
        cam.yaw -= (e.movementX || 0) * 0.0028;
        cam.pitch = Math.max(minPitch, Math.min(1.18, cam.pitch + (e.movementY || 0) * 0.0024));
        return;
      }
      if (!cam.dragging) return;
      const dx = e.clientX - cam.lastX, dy = e.clientY - cam.lastY;
      movedDist += Math.hypot(dx, dy);
      cam.yaw -= dx * 0.0065;
      cam.pitch = Math.max(minPitch, Math.min(1.18, cam.pitch + dy * 0.0055));
      cam.lastX = e.clientX; cam.lastY = e.clientY;
    });
    window.addEventListener('mouseup', e => {
      if (e.button === 0) mouseLeftHeld = false;
      if (e.button === 2) mouseRightHeld = false;
      if (!cam.dragging) return;
      cam.dragging = false;
      if (!cam.pointerLocked && movedDist < 7 && running && !pausedModal) {
        if (e.button === 0) doPrimaryAction();
        else if (e.button === 2) throwCaptureSphere();
      }
    });
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    canvas.addEventListener('wheel', e => {
      if (cam.firstPerson && e.deltaY > 0) { cam.firstPerson = false; cam.dist = 8; return; }
      cam.dist = Math.max(4, Math.min(34, cam.dist + e.deltaY * 0.014));
      if (cam.dist <= 4.2 && e.deltaY < 0) cam.firstPerson = true;
    }, { passive: true });
  }

  function selectSphere(type) { state.selectedSphere = type; if (window.GameUI) window.GameUI.updateHotbar(); }

  function startNewGame() {
    state.resources = { stone: 6, copper: 4, iron: 2, gold: 4, diamond: 0, radium: 0 };
    state.spheres = { basic: 25, gold: 5, legend: 1 };
    state.potions = 2; state.activeTool = 'pickaxe'; state.equippedGun = 'basic_gun';
    state.ownedGuns = { basic_gun: true, gold_rifle: false, plasma_cannon: false };
    state.upgrades = { goldTools: false, radSuit: false, skyWings: false };
    state.buildMode = false; clearAllBuildings();
    state.caughtSpecies = {};
    state.player.level = 1; state.player.xp = 0; state.player.nextXp = 100; state.player.maxHp = 120; state.player.hp = 120;
    state.player.x = 0; state.player.z = -278; state.player.y = window.GameWorld.getBaseTerrainHeight(0, -278) + 1;
    clearAllBuddies();
    createBuddyRecord('crystal_crab', { x: 6, y: state.player.y, z: -274 }, true);
    running = true;
    saveGame();
    window.GameUI.toast('🦀 첫 동료 [황금 수정게]가 합류했어! 남쪽 세계수 포털과 고래의 집(그렌웰)을 탐험해 보자!', 'gold');
  }

  function continueGame() {
    if (!loadGame()) { startNewGame(); return; }
    running = true;
    window.GameUI.toast('💾 저장된 모험을 이어서 시작해요!', 'success');
  }

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, clock.getDelta());
    state.totalTime += dt;
    if (running && !pausedModal) {
      updatePlayer(dt); updateBuddies(dt); updateWildMonsters(dt); updateProjectiles(dt); updateWorldAnimations(dt);
      if (window.GameUI) window.GameUI.updateHUD(findAimedTarget(22));
    } else {
      const ang = state.totalTime * 0.16;
      camera.position.set(Math.cos(ang) * 190, 110, 24 + Math.sin(ang) * 190);
      camera.lookAt(0, 28, 24);
      updateWorldAnimations(dt);
    }
    renderer.render(scene, camera);
  }

  return {
    init, startNewGame, continueGame, hasSave, getState: () => state,
    setPaused: v => {
      pausedModal = v;
      if (v) {
        mouseLeftHeld = false; mouseRightHeld = false;
        if (document.pointerLockElement && document.exitPointerLock) { try { document.exitPointerLock(); } catch (e) {} }
      }
    },
    toggleFirstPerson, toggleBuildMode, selectBuildType, rotateBuilding, removeNearestBuilding,
    selectTool, equipGun, usePotion, selectSphere, doPrimaryAction, throwCaptureSphere,
    cycleAllBuddyJobs, cycleSingleBuddyJob, toggleRide, toggleBuddyInParty, teleportToRegion, craftRecipe
  };
})();
