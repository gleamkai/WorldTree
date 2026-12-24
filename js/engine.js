// Core 3D Game Engine: Player, Camera, Mining, Combat, 3D Capture Spheres, Autonomous Buddy Work & Riding
window.GameEngine = (function () {
  const SAVE_KEY = 'monster_pal_world_3d_v1';

  let scene, camera, renderer, clock;
  let worldObj = null;
  let playerModel = null;
  let fpWeapon = null;
  let running = false;
  let pausedModal = false;

  // Camera spherical coords around player + Pointer Lock & 1st/3rd person view
  const cam = {
    yaw: Math.PI,
    pitch: 0.28,
    dist: 14,
    firstPerson: false,
    pointerLocked: false,
    dragging: false,
    lastX: 0,
    lastY: 0
  };
  let mouseLeftHeld = false;
  let mouseRightHeld = false;
  let buildGhost = null;
  let buildGhostType = null;
  const keys = {};

  // Core mutable game state
  const state = {
    player: {
      x: 0, y: 6, z: -136,
      vx: 0, vy: 0, vz: 0,
      rotY: 0,
      onGround: true,
      hp: 120, maxHp: 120,
      level: 1, xp: 0, nextXp: 100,
      swingTimer: 0,
      muzzleTimer: 0,
      attackCd: 0,
      sphereCd: 0,
      portalCd: 0,
      radTick: 0,
      healTick: 0
    },
    resources: { stone: 0, copper: 0, iron: 0, gold: 0, diamond: 0, radium: 0 },
    spheres: { basic: 25, gold: 5, legend: 1 },
    potions: 2,
    activeTool: 'pickaxe', // 'pickaxe' | 'gun'
    equippedGun: 'basic_gun',
    ownedGuns: { basic_gun: true, gold_rifle: false, plasma_cannon: false },
    selectedSphere: 'basic',
    upgrades: { goldTools: false, radSuit: false, skyWings: false },
    buildMode: false,
    selectedBuildId: 'cabin',
    buildRotY: 0,
    placedBuildings: [], // [{ id, type, x, y, z, rotY, mesh }]
    drillTimer: 0,
    caughtSpecies: {}, // speciesId -> count
    allBuddies: [],    // [{ uid, speciesId, name, hp, maxHp, job, inParty, entity }]
    wildMonsters: [],  // active wild entities in world
    projectiles: [],   // thrown capture spheres & combat bolts
    particles: [],     // burst sparkles
    ridingBuddyUid: null,
    currentRegion: null,
    activeBoss: null,
    baseWorkTimer: 0,
    totalTime: 0
  };

  let uidCounter = 1;
  function nextUid() {
    return 'b_' + Date.now().toString(36) + '_' + (uidCounter++);
  }

  // ==================== PARTICLE & FLOATING TEXT HELPERS ====================
  function spawnBurst(x, y, z, colorHex, count = 12, speed = 7) {
    const geo = new THREE.BoxGeometry(0.28, 0.28, 0.28);
    const m = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < count; i++) {
      const p = new THREE.Mesh(geo, m);
      p.position.set(x, y, z);
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.4 + Math.random() * 0.8) * speed;
      scene.add(p);
      state.particles.push({
        mesh: p,
        vx: Math.cos(ang) * spd,
        vy: 2.5 + Math.random() * speed * 0.8,
        vz: Math.sin(ang) * spd,
        life: 0.45 + Math.random() * 0.35
      });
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

  // ==================== WILD MONSTER & BOSS SPAWNING ====================
  function createWildEntity(speciesId, homeX, homeZ, forcedY = null) {
    const def = window.GameData.SPECIES[speciesId];
    const y = forcedY !== null ? forcedY : window.GameWorld.getBaseTerrainHeight(homeX, homeZ);
    const model = window.GameCreatures.createCreatureMesh(def, false);
    model.group.position.set(homeX, Math.max(0.5, y), homeZ);
    scene.add(model.group);

    const ent = {
      id: 'w_' + Math.random().toString(36).slice(2, 9),
      speciesId,
      def,
      homeX,
      homeZ,
      forcedY,
      x: homeX,
      y: Math.max(0.5, y),
      z: homeZ,
      rotY: Math.random() * Math.PI * 2,
      hp: def.maxHp,
      maxHp: def.maxHp,
      model,
      state: 'wander',
      wanderAngle: Math.random() * Math.PI * 2,
      wanderTimer: 2 + Math.random() * 3,
      attackCd: 0,
      respawnTimer: 0,
      capturing: false,
      hitFlash: 0
    };
    state.wildMonsters.push(ent);
    return ent;
  }

  function spawnInitialWildlife() {
    const R = window.GameData.REGIONS;

    // 1. Miner's Paradise: 바위 골렘 & 황금 수정게 (also 1 friendly-range crab right near south of Village!)
    createWildEntity('crystal_crab', -12, -104);
    createWildEntity('rock_golem', 18, -94);
    createWildEntity('rock_golem', -16, -74);
    createWildEntity('crystal_crab', 28, -68);
    createWildEntity('rock_golem', 8, -56);

    // 2. World Tree's Domain: 세계수 정령
    createWildEntity('tree_spirit', -18, 8);
    createWildEntity('tree_spirit', 20, 18);
    createWildEntity('tree_spirit', 2, 34);

    // 3. Radiation Zone: 방사능 슬라임
    createWildEntity('rad_slime', R.radiation.cx - 8, R.radiation.cz - 4);
    createWildEntity('rad_slime', R.radiation.cx + 10, R.radiation.cz + 6);
    createWildEntity('rad_slime', R.radiation.cx + 2, R.radiation.cz - 14);

    // 4. Birds' Paradise: 바람 매, 불꽃 앵무 + TWO BLUEPRINT BOSSES (천공의 제왕 & 괴장어!)
    createWildEntity('wind_hawk', R.birds.cx - 16, R.birds.cz - 12);
    createWildEntity('wind_hawk', R.birds.cx + 14, R.birds.cz + 18);
    createWildEntity('flame_parrot', R.birds.cx - 22, R.birds.cz + 16);
    createWildEntity('flame_parrot', R.birds.cx + 8, R.birds.cz - 18);
    // Blueprint Boss: 천공의 제왕 (새들의 천국 보스)
    createWildEntity('boss_sky_king', R.birds.cx - 6, R.birds.cz + 4);
    // Blueprint Boss: 괴장어 (coastal lagoon edge of 새들의 천국)
    createWildEntity('boss_gwaejangeo', R.birds.cx - 32, R.birds.cz - 18);

    // 5. Monsters' Paradise: 무인도 대탐험 괴물들 + BLUEPRINT BOSS 심연 레비아탄!
    createWildEntity('island_raptor', R.monsters.cx - 16, R.monsters.cz - 14);
    createWildEntity('island_raptor', R.monsters.cx + 20, R.monsters.cz + 12);
    createWildEntity('jungle_gorilla', R.monsters.cx - 12, R.monsters.cz + 22);
    createWildEntity('jungle_gorilla', R.monsters.cx + 18, R.monsters.cz - 18);
    // Blueprint Boss: 심연 레비아탄 (괴물의 천국 보스)
    createWildEntity('boss_leviathan', R.monsters.cx + 6, R.monsters.cz + 4);

    // 6. 고래의 집 (Whale's House): 아기 고래 정령 + GIANT LEGENDARY WHALE 그렌웰!
    createWildEntity('whale_pup', R.whale.cx - 12, R.whale.cz - 8);
    createWildEntity('whale_pup', R.whale.cx + 12, R.whale.cz + 8);
    // Colossal Boss Whale: 그렌웰!
    createWildEntity('boss_grenwell', R.whale.cx - 2, R.whale.cz + 2);

    // 7. Sky Island: 천공 피닉스!
    createWildEntity('sky_phoenix', R.sky.cx - 6, R.sky.cz + 4, R.sky.skyY + 1);
    createWildEntity('sky_phoenix', R.sky.cx + 8, R.sky.cz - 6, R.sky.skyY + 1);
  }

  // ==================== BUDDY CREATION & WORLD PRESENCE ====================
  function createBuddyRecord(speciesId, spawnAtPos = null, forceParty = null) {
    const def = window.GameData.SPECIES[speciesId];
    const activeCount = state.allBuddies.filter(b => b.inParty).length;
    const inParty = forceParty !== null ? forceParty : activeCount < 4;

    const rec = {
      uid: nextUid(),
      speciesId,
      name: def.name,
      hp: def.maxHp,
      maxHp: def.maxHp,
      job: def.defaultJob || 'mine', // 'mine' | 'fight' | 'follow'
      inParty,
      entity: null
    };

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
    if (pos) {
      sx = pos.x; sy = pos.y; sz = pos.z;
    } else if (rec.inParty) {
      sx = state.player.x + (Math.random() - 0.5) * 6;
      sz = state.player.z + (Math.random() - 0.5) * 6;
      sy = window.GameWorld.getWalkableHeight(sx, sz, state.player.y + 2);
    } else {
      const ang = Math.random() * Math.PI * 2;
      sx = R.cx + Math.cos(ang) * 10;
      sz = R.cz + Math.sin(ang) * 10;
      sy = window.GameWorld.getBaseTerrainHeight(sx, sz);
    }

    model.group.position.set(sx, sy, sz);
    scene.add(model.group);

    rec.entity = {
      x: sx, y: sy, z: sz,
      rotY: 0,
      model,
      workCd: 0.4 + Math.random() * 0.6,
      isWorking: false,
      speed: 0
    };
  }

  // ==================== MINING & COMBAT ====================
  function hitOre(ore, damage, actorName, actorX, actorY, actorZ) {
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
      if (isGold) {
        window.GameUI.toast(`🪙 ${who}금(Gold) +${amt} 획득!`, 'gold');
      }
      ore.mesh.visible = false;
      ore.respawnTimer = 28;
      saveGame();
    }
  }

  function damageWildMonster(mon, damage, fromBuddy = false) {
    if (!mon || mon.respawnTimer > 0 || mon.capturing) return;
    // Smart buddy mercy: buddies leave bosses at >= 15 HP so the player can capture them!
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
      // Drop ores + gold + respawn later!
      const drop = mon.def.baseDrop || { gold: 1 };
      let msg = [];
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
    const px = state.player.x;
    const py = state.player.y + 1.5;
    const pz = state.player.z;
    const fwdX = -Math.sin(cam.yaw);
    const fwdZ = -Math.cos(cam.yaw);

    let bestMon = null;
    let bestMonScore = Infinity;
    for (const m of state.wildMonsters) {
      if (m.respawnTimer > 0 || m.capturing) continue;
      const dx = m.x - px;
      const dy = m.y - py;
      const dz = m.z - pz;
      const d = Math.hypot(dx, dy, dz);
      if (d > maxRange) continue;
      const dot = (dx * fwdX + dz * fwdZ) / (Math.hypot(dx, dz) + 0.001);
      if (dot < 0.15 && d > 5.5) continue;
      const score = d - dot * 6;
      if (score < bestMonScore) {
        bestMonScore = score;
        bestMon = m;
      }
    }

    let bestOre = null;
    let bestOreScore = Infinity;
    if (worldObj) {
      for (const o of worldObj.ores) {
        if (o.respawnTimer > 0) continue;
        const d = Math.hypot(o.x - px, o.y - py, o.z - pz);
        if (d > 8.5) continue;
        const dot = ((o.x - px) * fwdX + (o.z - pz) * fwdZ) / (d + 0.001);
        const score = d - dot * 3.5;
        if (score < bestOreScore) {
          bestOreScore = score;
          bestOre = o;
        }
      }
    }
    return { monster: bestMon, ore: bestOre };
  }

  function shootGun() {
    const gunDef = window.GameData.GUNS[state.equippedGun] || window.GameData.GUNS.basic_gun;
    state.player.attackCd = gunDef.fireRate;
    state.player.muzzleTimer = 0.09;
    window.GameAudio.shoot(gunDef.tier);

    // Face player toward camera aim when firing!
    state.player.rotY = cam.yaw + Math.PI;

    const p = state.player;
    const ridingDef = state.ridingBuddyUid
      ? window.GameData.SPECIES[(state.allBuddies.find(b => b.uid === state.ridingBuddyUid) || {}).speciesId]
      : null;
    const rideOffset = ridingDef ? (ridingDef.id === 'boss_grenwell' ? 5.6 : (ridingDef.isBoss ? 3.2 : 2.1)) : 0;

    // Bullet spawn point near gun barrel
    const startX = p.x;
    const startY = p.y + 2.25 + rideOffset;
    const startZ = p.z;

    // Base aim direction straight down the camera crosshair!
    let dirX = -Math.sin(cam.yaw) * Math.cos(cam.pitch);
    let dirY = -Math.sin(cam.pitch);
    let dirZ = -Math.cos(cam.yaw) * Math.cos(cam.pitch);
    // In 3rd person, gently flatten pitch so aiming at monsters ahead feels super natural
    if (!cam.firstPerson) {
      dirY = Math.max(-0.45, Math.min(0.45, -Math.sin(cam.pitch - 0.16)));
    }
    const dLen = Math.hypot(dirX, dirY, dirZ) || 1;
    dirX /= dLen; dirY /= dLen; dirZ /= dLen;

    // Gentle smart aim-assist toward an aimed monster or boss in front of crosshair
    const { monster } = findAimedTarget(gunDef.range);
    if (monster) {
      const tx = monster.x - startX;
      const ty = (monster.y + (monster.def.isBoss ? 2.4 : 1.5)) - startY;
      const tz = monster.z - startZ;
      const td = Math.hypot(tx, ty, tz) || 1;
      const dot = (tx / td) * dirX + (tz / td) * dirZ;
      if (dot > 0.72) {
        dirX = tx / td;
        dirY = ty / td;
        dirZ = tz / td;
      }
    }

    // Glowing elongated laser/plasma bullet mesh!
    const radius = gunDef.tier >= 3 ? 0.34 : (gunDef.tier === 2 ? 0.2 : 0.16);
    const bulletMesh = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 8, 8),
      new THREE.MeshBasicMaterial({ color: gunDef.bulletColor })
    );
    bulletMesh.scale.set(1, 1, 2.4);
    bulletMesh.position.set(startX + dirX * 1.6, startY + dirY * 1.6, startZ + dirZ * 1.6);
    bulletMesh.lookAt(startX + dirX * 12, startY + dirY * 12, startZ + dirZ * 12);
    scene.add(bulletMesh);

    spawnBurst(bulletMesh.position.x, bulletMesh.position.y, bulletMesh.position.z, gunDef.bulletColor, 4, 4);

    state.projectiles.push({
      type: 'bullet',
      mesh: bulletMesh,
      x: bulletMesh.position.x,
      y: bulletMesh.position.y,
      z: bulletMesh.position.z,
      vx: dirX * 92,
      vy: dirY * 92,
      vz: dirZ * 92,
      damage: gunDef.damage + state.player.level * 2,
      splash: gunDef.splash || 0,
      color: gunDef.bulletColor,
      life: gunDef.range / 92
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

    if (state.activeTool === 'gun') {
      shootGun();
      return;
    }

    state.player.swingTimer = 0.28;
    state.player.attackCd = 0.34;

    const { monster, ore } = findAimedTarget(16);
    const dmgBonus = state.upgrades.goldTools ? 2 : 1;

    // Prefer nearby ore if within pickaxe reach and closer than monster
    const distOre = ore ? Math.hypot(ore.x - state.player.x, ore.z - state.player.z) : 999;
    const distMon = monster ? Math.hypot(monster.x - state.player.x, monster.z - state.player.z) : 999;

    if (ore && distOre <= 7.8 && distOre <= distMon + 1.5) {
      hitOre(ore, (22 + state.player.level * 2) * dmgBonus, null);
      return;
    }

    // Attack monster (melee or energy bolt!)
    window.GameAudio.attack();
    if (monster && distMon <= 16) {
      const boltMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.42, 8, 8),
        new THREE.MeshBasicMaterial({ color: state.upgrades.goldTools ? 0xffd84d : 0x5ce8ff })
      );
      boltMesh.position.set(state.player.x, state.player.y + 2.0, state.player.z);
      scene.add(boltMesh);
      state.projectiles.push({
        type: 'bolt',
        mesh: boltMesh,
        x: boltMesh.position.x,
        y: boltMesh.position.y,
        z: boltMesh.position.z,
        target: monster,
        damage: (24 + state.player.level * 3) * dmgBonus,
        speed: 38,
        life: 1.2
      });
    }
  }

  // ==================== 3D HOUSE & BASE BUILDING SYSTEM ====================
  function createBuildingMesh(type, isGhost = false) {
    const g = new THREE.Group();
    const m = (col, opts = {}) => {
      if (isGhost) {
        return new THREE.MeshBasicMaterial({
          color: 0x6bffc8,
          transparent: true,
          opacity: 0.48,
          wireframe: false
        });
      }
      return new THREE.MeshStandardMaterial(Object.assign({ color: col, roughness: 0.78 }, opts));
    };

    if (type === 'cabin') {
      const base = new THREE.Mesh(new THREE.BoxGeometry(7.2, 4.6, 6.2), m(0xe3c89e));
      base.position.y = 2.3;
      base.castShadow = !isGhost;
      base.receiveShadow = !isGhost;
      g.add(base);

      const roof = new THREE.Mesh(new THREE.ConeGeometry(5.8, 3.4, 4), m(0xd9483b));
      roof.position.y = 6.2;
      roof.rotation.y = Math.PI / 4;
      roof.castShadow = !isGhost;
      g.add(roof);

      const door = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.6, 0.25), m(0x6e3f1d));
      door.position.set(0, 1.3, 3.12);
      g.add(door);

      const winMat = m(0xffe680, { emissive: 0xffb300, emissiveIntensity: 0.7 });
      [-2.1, 2.1].forEach(wx => {
        const w = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, 0.25), winMat);
        w.position.set(wx, 2.8, 3.12);
        g.add(w);
      });
      const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.4, 0.95), m(0x7c6f66));
      chimney.position.set(2.0, 6.4, -1.2);
      g.add(chimney);
    } else if (type === 'gold_mansion') {
      const floor1 = new THREE.Mesh(new THREE.BoxGeometry(10, 4.5, 8), m(0xf5ecd8));
      floor1.position.y = 2.25;
      floor1.castShadow = !isGhost;
      g.add(floor1);

      const floor2 = new THREE.Mesh(new THREE.BoxGeometry(8.6, 3.8, 6.8), m(0xfff5e0));
      floor2.position.y = 6.2;
      floor2.castShadow = !isGhost;
      g.add(floor2);

      const goldMat = m(0xffd236, { emissive: 0x6e4c00, metalness: 0.7, roughness: 0.22 });
      const roof = new THREE.Mesh(new THREE.ConeGeometry(7.2, 3.6, 4), goldMat);
      roof.position.y = 9.8;
      roof.rotation.y = Math.PI / 4;
      g.add(roof);

      const trim = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.45, 8.4), goldMat);
      trim.position.y = 4.45;
      g.add(trim);

      const door = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.0, 0.3), m(0x78441a));
      door.position.set(0, 1.5, 4.02);
      g.add(door);

      const winMat = m(0xfff2a6, { emissive: 0xffc830, emissiveIntensity: 0.8 });
      [-3.1, 3.1].forEach(wx => {
        const w1 = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.5, 0.25), winMat);
        w1.position.set(wx, 2.5, 4.02);
        g.add(w1);
        const w2 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 0.25), winMat);
        w2.position.set(wx * 0.8, 6.3, 3.45);
        g.add(w2);
      });
    } else if (type === 'wood_block') {
      const blk = new THREE.Mesh(new THREE.BoxGeometry(3, 3, 3), m(0xb8844c));
      blk.position.y = 1.5;
      blk.castShadow = !isGhost;
      blk.receiveShadow = !isGhost;
      g.add(blk);
    } else if (type === 'window_wall') {
      const blk = new THREE.Mesh(new THREE.BoxGeometry(3, 3, 3), m(0xb8844c));
      blk.position.y = 1.5;
      g.add(blk);
      const winMat = m(0xfff099, { emissive: 0xffbf24, emissiveIntensity: 0.75 });
      const wx = new THREE.Mesh(new THREE.BoxGeometry(3.08, 1.4, 1.4), winMat);
      wx.position.y = 1.6;
      const wz = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 3.08), winMat);
      wz.position.y = 1.6;
      g.add(wx, wz);
    } else if (type === 'roof_block') {
      const rf = new THREE.Mesh(new THREE.ConeGeometry(2.45, 2.2, 4), m(0xd9483b));
      rf.position.y = 1.1;
      rf.rotation.y = Math.PI / 4;
      g.add(rf);
    } else if (type === 'campfire') {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.26, 6, 10), m(0x7c828a));
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.25;
      g.add(ring);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.85, 6), m(0xff7b24, { emissive: 0xff4500 }));
      flame.position.y = 1.05;
      g.add(flame);
      if (!isGhost) {
        const fl = new THREE.PointLight(0xffa447, 1.5, 24);
        fl.position.y = 2.4;
        g.add(fl);
      }
    } else if (type === 'gold_drill') {
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.2, 2.8), m(0x4b5768));
      base.position.y = 0.6;
      g.add(base);
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.95, 1.15, 2.4, 8),
        m(0xffcf33, { emissive: 0x6b4700, metalness: 0.7, roughness: 0.25 })
      );
      body.position.y = 2.2;
      g.add(body);
      const top = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 0), m(0x66f5ff, { emissive: 0x00b4d8 }));
      top.position.y = 3.9;
      g.add(top);
    }
    return g;
  }

  function getBuildPlacementPos() {
    const p = state.player;
    const dist = (state.selectedBuildId === 'cabin' || state.selectedBuildId === 'gold_mansion') ? 11 : 7.5;
    const rawX = p.x - Math.sin(cam.yaw) * dist;
    const rawZ = p.z - Math.cos(cam.yaw) * dist;
    const snap = 3;
    const sx = Math.round(rawX / snap) * snap;
    const sz = Math.round(rawZ / snap) * snap;
    let sy = Math.max(0.2, window.GameWorld.getWalkableHeight(sx, sz, p.y + 4));

    // Stack neatly on top of any existing placed block at the same snapped X, Z!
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
    if (!state.buildMode || !running) {
      if (buildGhost) buildGhost.visible = false;
      return;
    }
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
    for (const [k, need] of Object.entries(def.cost)) {
      state.resources[k] -= need;
    }
    const pos = getBuildPlacementPos();
    const mesh = createBuildingMesh(def.id, false);
    mesh.position.set(pos.x, pos.y, pos.z);
    mesh.rotation.y = state.buildRotY;
    scene.add(mesh);

    state.placedBuildings.push({
      id: 'bld_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
      type: def.id,
      x: pos.x,
      y: pos.y,
      z: pos.z,
      rotY: state.buildRotY,
      mesh
    });
    window.GameAudio.buildPlace();
    spawnBurst(pos.x, pos.y + 2, pos.z, 0xffe46b, 16, 8);
    window.GameUI.toast(`🏠 ${def.icon} ${def.name} 건축 완료!`, 'gold');
    saveGame();
  }

  function removeNearestBuilding() {
    if (state.placedBuildings.length === 0) return;
    const pos = getBuildPlacementPos();
    let bestIdx = -1;
    let bestD = 9;
    state.placedBuildings.forEach((b, idx) => {
      const d = Math.hypot(b.x - pos.x, b.z - pos.z);
      if (d < bestD) {
        bestD = d;
        bestIdx = idx;
      }
    });
    if (bestIdx < 0) {
      window.GameUI.toast('앞쪽에 철거할 내 건축물이 없어요!', 'warn');
      return;
    }
    const b = state.placedBuildings[bestIdx];
    const def = window.GameData.BUILDINGS.find(d => d.id === b.type);
    if (def) {
      for (const [k, amt] of Object.entries(def.cost)) {
        state.resources[k] = (state.resources[k] || 0) + amt;
      }
    }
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
      state.buildMode
        ? '🏠 집 짓기 모드 ON! (좌클릭: 설치 · 우클릭/X: 철거 · R: 회전 · 1~7: 건축물 변경)'
        : '🏠 집 짓기 모드 종료!',
      state.buildMode ? 'gold' : 'success'
    );
  }

  function selectBuildType(id) {
    state.selectedBuildId = id;
    if (!state.buildMode) state.buildMode = true;
    if (window.GameUI) window.GameUI.updateBuildBar();
  }

  function rotateBuilding() {
    state.buildRotY += Math.PI / 2;
    window.GameUI.toast('🔄 건축물 90° 회전!', 'success');
  }

  // ==================== 3D CAPTURE SPHERE SYSTEM (RAPID-FIRE SUPPORT!) ====================
  function throwCaptureSphere() {
    if (!running || pausedModal) return;
    if (state.buildMode) {
      removeNearestBuilding();
      return;
    }
    if (state.player.sphereCd > 0) return;

    const stype = state.selectedSphere;
    if ((state.spheres[stype] || 0) <= 0) {
      window.GameUI.toast('포획구가 부족해! 제작대(B)에서 만들어 보자!', 'warn');
      state.player.sphereCd = 0.6;
      return;
    }

    state.player.sphereCd = 0.22; // Rapid-fire continuous throwing!
    state.spheres[stype]--;
    window.GameAudio.throwSphere();

    const p = state.player;
    const ridingDef = state.ridingBuddyUid
      ? window.GameData.SPECIES[(state.allBuddies.find(b => b.uid === state.ridingBuddyUid) || {}).speciesId]
      : null;
    const rideOffset = ridingDef ? (ridingDef.id === 'boss_grenwell' ? 5.6 : (ridingDef.isBoss ? 3.2 : 2.1)) : 0;

    const startX = p.x;
    const startY = p.y + 2.3 + rideOffset;
    const startZ = p.z;

    const sphereMesh = window.GameCreatures.createSphereMesh(stype);
    sphereMesh.position.set(startX, startY, startZ);
    scene.add(sphereMesh);

    const { monster } = findAimedTarget(42);
    if (monster) {
      state.projectiles.push({
        type: 'sphere',
        sphereType: stype,
        mesh: sphereMesh,
        startX, startY, startZ,
        target: monster,
        t: 0,
        phase: 'fly',
        wobbleCount: 0,
        wobbleTimer: 0,
        chance: 0
      });
    } else {
      // Free-aim throw forward so balls fly continuously even when firing freely!
      const dirX = -Math.sin(cam.yaw) * Math.cos(Math.max(-0.5, Math.min(0.45, cam.pitch - 0.15)));
      const dirZ = -Math.cos(cam.yaw) * Math.cos(Math.max(-0.5, Math.min(0.45, cam.pitch - 0.15)));
      state.projectiles.push({
        type: 'sphere',
        sphereType: stype,
        mesh: sphereMesh,
        x: startX,
        y: startY,
        z: startZ,
        vx: dirX * 42,
        vy: 11.5 - Math.sin(cam.pitch) * 10,
        vz: dirZ * 42,
        target: null,
        phase: 'freefly',
        life: 1.4,
        wobbleCount: 0,
        wobbleTimer: 0,
        chance: 0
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
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        p.mesh.position.set(p.x, p.y, p.z);

        let hit = false;
        // Check hit on wild monsters & bosses
        for (const m of state.wildMonsters) {
          if (m.respawnTimer > 0 || m.capturing) continue;
          const hitRad = m.speciesId === 'boss_grenwell' ? 7.2 : (m.def.isBoss ? 4.4 : 2.4);
          const d = Math.hypot(m.x - p.x, (m.y + 1.8) - p.y, m.z - p.z);
          if (d <= hitRad) {
            damageWildMonster(m, p.damage, false);
            spawnBurst(p.x, p.y, p.z, p.color, p.splash ? 18 : 10, p.splash ? 10 : 7);
            if (p.splash > 0) {
              for (const other of state.wildMonsters) {
                if (other === m || other.respawnTimer > 0 || other.capturing) continue;
                if (Math.hypot(other.x - p.x, other.z - p.z) <= p.splash) {
                  damageWildMonster(other, Math.round(p.damage * 0.6), false);
                }
              }
            }
            hit = true;
            break;
          }
        }

        // Check hit on ores (guns can also shoot & mine distant ores!)
        if (!hit && worldObj) {
          for (const o of worldObj.ores) {
            if (o.respawnTimer > 0) continue;
            if (Math.hypot(o.x - p.x, (o.y + 1.2) - p.y, o.z - p.z) <= 2.3) {
              hitOre(o, Math.round(p.damage * 0.75), null);
              hit = true;
              break;
            }
          }
        }

        // Ground collision
        if (!hit && p.y <= window.GameWorld.getBaseTerrainHeight(p.x, p.z)) {
          spawnBurst(p.x, p.y + 0.3, p.z, p.color, 6, 4);
          hit = true;
        }

        if (hit || p.life <= 0) {
          scene.remove(p.mesh);
          state.projectiles.splice(i, 1);
        }
        continue;
      }

      if (p.type === 'bolt') {
        p.life -= dt;
        if (p.life <= 0 || !p.target || p.target.respawnTimer > 0) {
          scene.remove(p.mesh);
          state.projectiles.splice(i, 1);
          continue;
        }
        const tx = p.target.x;
        const ty = p.target.y + 1.8;
        const tz = p.target.z;
        const dx = tx - p.x, dy = ty - p.y, dz = tz - p.z;
        const d = Math.hypot(dx, dy, dz);
        if (d < 1.8) {
          damageWildMonster(p.target, p.damage, false);
          scene.remove(p.mesh);
          state.projectiles.splice(i, 1);
        } else {
          p.x += (dx / d) * p.speed * dt;
          p.y += (dy / d) * p.speed * dt;
          p.z += (dz / d) * p.speed * dt;
          p.mesh.position.set(p.x, p.y, p.z);
        }
        continue;
      }

      if (p.type === 'sphere') {
        if (p.phase === 'freefly') {
          p.life -= dt;
          p.vy -= 26 * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.z += p.vz * dt;
          p.mesh.position.set(p.x, p.y, p.z);
          p.mesh.rotation.x += dt * 14;

          // Check if free-thrown sphere hits ANY wild monster or boss!
          let caughtMon = null;
          for (const m of state.wildMonsters) {
            if (m.respawnTimer > 0 || m.capturing) continue;
            const hr = m.speciesId === 'boss_grenwell' ? 7.0 : (m.def.isBoss ? 4.5 : 3.0);
            if (Math.hypot(m.x - p.x, (m.y + 1.8) - p.y, m.z - p.z) <= hr) {
              caughtMon = m;
              break;
            }
          }
          if (caughtMon) {
            p.target = caughtMon;
            p.phase = 'wobble';
            caughtMon.capturing = true;
            caughtMon.model.group.visible = false;
            p.chance = computeCaptureChance(caughtMon, p.sphereType);
            p.wobbleTimer = 0.5;
            p.wobbleCount = 0;
            spawnBurst(caughtMon.x, caughtMon.y + 1.8, caughtMon.z, 0x6be8ff, 16, 8);
            floatTextAt3D(caughtMon.x, caughtMon.y + 3.2, caughtMon.z, `🎯 포획 확률 ${Math.round(p.chance * 100)}%`, '#ffe77a');
            window.GameAudio.wobble();
            continue;
          }

          const gh = window.GameWorld.getBaseTerrainHeight(p.x, p.z) + 0.4;
          if (p.y <= gh) {
            p.y = gh;
            p.vy = Math.abs(p.vy) * 0.45;
            p.vx *= 0.6;
            p.vz *= 0.6;
            spawnBurst(p.x, p.y, p.z, 0x7be8ff, 5, 4);
          }
          if (p.life <= 0) {
            scene.remove(p.mesh);
            state.projectiles.splice(i, 1);
          }
          continue;
        }

        if (!p.target || p.target.respawnTimer > 0) {
          scene.remove(p.mesh);
          state.projectiles.splice(i, 1);
          continue;
        }

        if (p.phase === 'fly') {
          if (p.target.capturing) {
            // Another ball already trapped this monster! Refund this ball cleanly!
            state.spheres[p.sphereType]++;
            scene.remove(p.mesh);
            state.projectiles.splice(i, 1);
            continue;
          }
          p.t += dt * 2.7;
          const t = Math.min(1, p.t);
          const tx = p.target.x;
          const ty = p.target.y + 1.8;
          const tz = p.target.z;
          const x = p.startX + (tx - p.startX) * t;
          const z = p.startZ + (tz - p.startZ) * t;
          const y = p.startY + (ty - p.startY) * t + Math.sin(t * Math.PI) * 5.2;
          p.mesh.position.set(x, y, z);
          p.mesh.rotation.x += dt * 12;

          if (t >= 1) {
            // Hit monster -> start wobble capture!
            p.phase = 'wobble';
            p.target.capturing = true;
            p.target.model.group.visible = false;
            p.chance = computeCaptureChance(p.target, p.sphereType);
            p.wobbleTimer = 0.55;
            p.wobbleCount = 0;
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
              p.wobbleTimer = 0.48;
              window.GameAudio.wobble();
              spawnBurst(p.mesh.position.x, p.mesh.position.y, p.mesh.position.z, 0xffe266, 6, 4);
            } else {
              // Resolve Capture!
              const success = Math.random() < p.chance;
              const mon = p.target;
              if (success) {
                window.GameAudio.captureSuccess();
                spawnBurst(mon.x, mon.y + 1.5, mon.z, 0x66ffaa, 28, 11);
                spawnBurst(mon.x, mon.y + 2.2, mon.z, 0xffdf4d, 22, 9);
                const newBuddy = createBuddyRecord(mon.speciesId, { x: mon.x, y: mon.y, z: mon.z });
                gainXp(mon.def.isBoss ? 150 : 45);
                const where = newBuddy.inParty ? '파티에 합류해서 함께 일할 거야!' : '마을 일꾼으로 배치되었어!';
                window.GameUI.toast(`🎉 ${mon.def.emoji} ${mon.def.name} 포획 성공! ${where}`, 'success');
                floatTextAt3D(mon.x, mon.y + 3.4, mon.z, `✨ 포획 성공! 친구가 되었어!`, '#7dffb3');
                mon.capturing = false;
                mon.respawnTimer = mon.def.isBoss ? 55 : 28;
                saveGame();
              } else {
                window.GameAudio.captureFail();
                spawnBurst(mon.x, mon.y + 1.5, mon.z, 0xff5a5a, 14, 7);
                floatTextAt3D(mon.x, mon.y + 3.0, mon.z, `💨 빠져나왔다! 체력을 더 낮춰봐!`, '#ff9e9e');
                mon.capturing = false;
                mon.model.group.visible = true;
                mon.state = 'aggro';
              }
              scene.remove(p.mesh);
              state.projectiles.splice(i, 1);
            }
          }
        }
      }
    }
  }

  // ==================== AUTONOMOUS BUDDY WORK & AI ====================
  function updateBuddies(dt) {
    const t = state.totalTime;
    const R = window.GameData.REGIONS.village;
    let partyIndex = 0;

    for (const rec of state.allBuddies) {
      const def = window.GameData.SPECIES[rec.speciesId];
      if (!rec.entity) spawnBuddyMesh(rec);
      const ent = rec.entity;
      ent.isWorking = false;

      // If player is currently riding this buddy, lock buddy under player!
      if (state.ridingBuddyUid === rec.uid) {
        ent.x = state.player.x;
        ent.y = state.player.y - 0.1;
        ent.z = state.player.z;
        ent.rotY = state.player.rotY;
        ent.model.group.position.set(ent.x, ent.y, ent.z);
        ent.model.group.rotation.y = ent.rotY;
        ent.model.animate(dt, t, Math.hypot(state.player.vx, state.player.vz), false);
        continue;
      }

      if (!rec.inParty) {
        // VILLAGE BASE WORKER AI: happily patrol Village plaza & workbench!
        const idx = state.allBuddies.indexOf(rec);
        const ang = t * 0.45 + idx * 1.4;
        const tx = R.cx + Math.cos(ang) * (8 + (idx % 3) * 4);
        const tz = R.cz + Math.sin(ang) * (8 + (idx % 3) * 4);
        moveEntityToward(ent, tx, tz, def.speed * 0.45, dt, false);
        ent.model.animate(dt, t, ent.speed, true);
        continue;
      }

      // ACTIVE PARTY BUDDY AI!
      const pIdx = partyIndex++;
      const distToPlayer = Math.hypot(state.player.x - ent.x, state.player.z - ent.z);

      // Teleport buddy if too far behind (e.g., after teleport or sky island jump)
      if (distToPlayer > 46) {
        ent.x = state.player.x + (Math.random() - 0.5) * 6;
        ent.z = state.player.z + (Math.random() - 0.5) * 6;
        ent.y = state.player.y;
      }

      ent.workCd -= dt;

      if (rec.job === 'mine' && worldObj) {
        // Find nearest active ore near player!
        let bestOre = null;
        let bestD = 30;
        for (const o of worldObj.ores) {
          if (o.respawnTimer > 0) continue;
          const d = Math.hypot(o.x - state.player.x, o.z - state.player.z);
          if (d < bestD && Math.abs(o.y - state.player.y) < 12) {
            bestD = d;
            bestOre = o;
          }
        }
        if (bestOre) {
          const dOre = Math.hypot(bestOre.x - ent.x, bestOre.z - ent.z);
          if (dOre > 3.2) {
            moveEntityToward(ent, bestOre.x, bestOre.z, def.speed, dt, def.flyer || def.swimmer);
          } else {
            ent.isWorking = true;
            ent.rotY = Math.atan2(bestOre.x - ent.x, bestOre.z - ent.z);
            ent.speed = 0;
            if (ent.workCd <= 0) {
              ent.workCd = 0.85;
              hitOre(bestOre, def.minePower, `${def.emoji}${rec.name}`, ent.x, ent.y, ent.z);
            }
          }
          ent.model.group.position.set(ent.x, ent.y, ent.z);
          ent.model.group.rotation.y = ent.rotY;
          ent.model.animate(dt, t, ent.speed, ent.isWorking);
          continue;
        }
      }

      if (rec.job === 'fight') {
        // Find nearest wild monster near player!
        let bestMon = null;
        let bestD = 32;
        for (const m of state.wildMonsters) {
          if (m.respawnTimer > 0 || m.capturing) continue;
          const d = Math.hypot(m.x - state.player.x, m.z - state.player.z);
          if (d < bestD && Math.abs(m.y - state.player.y) < 14) {
            bestD = d;
            bestMon = m;
          }
        }
        if (bestMon) {
          const dMon = Math.hypot(bestMon.x - ent.x, bestMon.z - ent.z);
          if (dMon > 4.2) {
            moveEntityToward(ent, bestMon.x, bestMon.z, def.speed * 1.08, dt, def.flyer || def.swimmer);
          } else {
            ent.isWorking = true;
            ent.rotY = Math.atan2(bestMon.x - ent.x, bestMon.z - ent.z);
            ent.speed = 0;
            if (ent.workCd <= 0) {
              ent.workCd = 0.95;
              damageWildMonster(bestMon, def.atk, true);
            }
          }
          ent.model.group.position.set(ent.x, ent.y, ent.z);
          ent.model.group.rotation.y = ent.rotY;
          ent.model.animate(dt, t, ent.speed, ent.isWorking);
          continue;
        }
      }

      // Default: Follow happily in formation beside player!
      const formAng = state.player.rotY + Math.PI + (pIdx - 1.5) * 0.85;
      const fx = state.player.x + Math.sin(formAng) * 4.8;
      const fz = state.player.z + Math.cos(formAng) * 4.8;
      if (Math.hypot(fx - ent.x, fz - ent.z) > 1.8) {
        moveEntityToward(ent, fx, fz, Math.max(def.speed, 10.5), dt, def.flyer || def.swimmer);
      } else {
        ent.speed = 0;
      }
      ent.model.group.position.set(ent.x, ent.y, ent.z);
      ent.model.group.rotation.y = ent.rotY;
      ent.model.animate(dt, t, ent.speed, false);
    }

    // Village Base Auto-Production Timer!
    const baseWorkers = state.allBuddies.filter(b => !b.inParty);
    if (baseWorkers.length > 0) {
      state.baseWorkTimer += dt;
      if (state.baseWorkTimer >= 8.0) {
        state.baseWorkTimer = 0;
        let goldGain = 0;
        let oreGain = 0;
        baseWorkers.forEach(w => {
          const def = window.GameData.SPECIES[w.speciesId];
          goldGain += def.isBoss ? 2 : 1;
          oreGain += 1;
        });
        state.resources.gold += goldGain;
        state.resources.iron += oreGain;
        window.GameUI.toast(`🏠 마을 일꾼 ${baseWorkers.length}마리가 🪙금 +${goldGain}, ⚙️철 +${oreGain} 생산!`, 'gold');
      }
    }
  }

  function moveEntityToward(ent, tx, tz, spd, dt, ignoreWater) {
    const dx = tx - ent.x;
    const dz = tz - ent.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.05) {
      ent.speed = 0;
      return;
    }
    const step = Math.min(d, spd * dt);
    const nx = ent.x + (dx / d) * step;
    const nz = ent.z + (dz / d) * step;
    const gh = window.GameWorld.getWalkableHeight(nx, nz, ent.y + 3);
    if (ignoreWater || gh > -0.6) {
      ent.x = nx;
      ent.z = nz;
      const targetY = Math.max(ignoreWater ? 0.6 : -0.4, gh);
      ent.y += (targetY - ent.y) * Math.min(1, dt * 10);
    }
    ent.rotY = Math.atan2(dx, dz);
    ent.speed = spd;
  }

  // ==================== WILD MONSTER AI & BOSS TRACKING ====================
  function updateWildMonsters(dt) {
    const t = state.totalTime;
    let nearestBoss = null;
    let nearestBossDist = 52;

    for (const m of state.wildMonsters) {
      if (m.respawnTimer > 0) {
        m.respawnTimer -= dt;
        if (m.respawnTimer <= 0) {
          m.hp = m.maxHp;
          m.x = m.homeX;
          m.z = m.homeZ;
          m.y = m.forcedY !== null ? m.forcedY : Math.max(0.5, window.GameWorld.getBaseTerrainHeight(m.homeX, m.homeZ));
          m.state = 'wander';
          m.capturing = false;
          m.model.group.visible = true;
        }
        continue;
      }
      if (m.capturing) continue;

      const dPlayer = Math.hypot(state.player.x - m.x, state.player.z - m.z);
      if (m.def.isBoss && dPlayer < nearestBossDist && Math.abs(state.player.y - m.y) < 22) {
        nearestBossDist = dPlayer;
        nearestBoss = m;
      }

      if (m.hitFlash > 0) {
        m.hitFlash -= dt;
        m.model.group.scale.setScalar((m.def.scale || 1) * (1 + Math.sin(m.hitFlash * 40) * 0.12));
      } else {
        m.model.group.scale.setScalar(m.def.scale || 1);
      }

      m.attackCd -= dt;

      if (m.state === 'aggro' && dPlayer < 32) {
        if (dPlayer > 3.6) {
          moveEntityToward(m, state.player.x, state.player.z, m.def.speed * 0.72, dt, m.def.flyer || m.def.swimmer);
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
        m.state = 'wander';
        m.wanderTimer -= dt;
        if (m.wanderTimer <= 0) {
          m.wanderTimer = 2.5 + Math.random() * 3.5;
          const distHome = Math.hypot(m.homeX - m.x, m.homeZ - m.z);
          if (distHome > 18) {
            m.wanderAngle = Math.atan2(m.homeX - m.x, m.homeZ - m.z);
          } else {
            m.wanderAngle = Math.random() * Math.PI * 2;
          }
        }
        const tx = m.x + Math.sin(m.wanderAngle) * 4;
        const tz = m.z + Math.cos(m.wanderAngle) * 4;
        if (m.forcedY !== null) {
          // Keep Sky Island monsters safely on Sky Island!
          const R = window.GameData.REGIONS.sky;
          if (Math.hypot(tx - R.cx, tz - R.cz) < R.radius - 4) {
            m.x += Math.sin(m.wanderAngle) * m.def.speed * 0.35 * dt;
            m.z += Math.cos(m.wanderAngle) * m.def.speed * 0.35 * dt;
            m.y = R.skyY + 0.8;
            m.rotY = m.wanderAngle;
          }
        } else {
          moveEntityToward(m, tx, tz, m.def.speed * 0.38, dt, m.def.flyer || m.def.swimmer);
        }
      }

      m.model.group.position.set(m.x, m.y, m.z);
      m.model.group.rotation.y = m.rotY;
      m.model.animate(dt, t, m.speed || 3, false);
    }

    if (nearestBoss && state.activeBoss !== nearestBoss) {
      window.GameAudio.bossRoar();
      if (nearestBoss.speciesId === 'boss_grenwell') {
        window.GameUI.toast('🐋 그렌웰을 탄 고래 조련사: "전설의 거대 고래 그렌웰이 깨어났어! 포획에 도전해 봐!"', 'gold');
      }
    }
    state.activeBoss = nearestBoss;
  }

  // ==================== PLAYER MOVEMENT & ENVIRONMENT ====================
  function updatePlayer(dt) {
    const p = state.player;
    if (p.swingTimer > 0) p.swingTimer -= dt;
    if (p.muzzleTimer > 0) p.muzzleTimer -= dt;
    if (p.attackCd > 0) p.attackCd -= dt;
    if (p.sphereCd > 0) p.sphereCd -= dt;
    if (p.portalCd > 0) p.portalCd -= dt;

    // Keyboard camera yaw rotate (Q only; R rotates building in build mode!)
    if (keys['KeyQ']) cam.yaw += 2.1 * dt;
    if (keys['KeyR'] && !state.buildMode) cam.yaw -= 2.1 * dt;

    let mx = 0, mz = 0;
    if (keys['KeyW'] || keys['ArrowUp']) mz -= 1;
    if (keys['KeyS'] || keys['ArrowDown']) mz += 1;
    if (keys['KeyA'] || keys['ArrowLeft']) mx -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) mx += 1;

    const ridingRec = state.ridingBuddyUid ? state.allBuddies.find(b => b.uid === state.ridingBuddyUid) : null;
    const ridingDef = ridingRec ? window.GameData.SPECIES[ridingRec.speciesId] : null;

    let moveSpd = (keys['ShiftLeft'] || keys['ShiftRight']) ? 22 : 14;
    if (ridingDef) moveSpd = Math.max(moveSpd, ridingDef.speed * 1.9);

    const len = Math.hypot(mx, mz);
    if (len > 0) {
      mx /= len; mz /= len;
      const sinY = Math.sin(cam.yaw);
      const cosY = Math.cos(cam.yaw);
      const wx = mx * cosY + mz * sinY;
      const wz = -mx * sinY + mz * cosY;
      p.vx = wx * moveSpd;
      p.vz = wz * moveSpd;
      p.rotY = Math.atan2(wx, wz);
    } else {
      p.vx *= Math.max(0, 1 - 12 * dt);
      p.vz *= Math.max(0, 1 - 12 * dt);
    }

    // Flying or Swimming or Jumping!
    const isFlyingMount = ridingDef && ridingDef.flyer;
    const canSwim = ridingDef && ridingDef.swimmer;

    if (isFlyingMount) {
      if (keys['Space']) p.vy = 16;
      else if (keys['ControlLeft'] || keys['KeyC']) p.vy = -14;
      else p.vy *= Math.max(0, 1 - 6 * dt);
    } else {
      if (keys['Space'] && p.onGround) {
        p.vy = state.upgrades.skyWings ? 19.5 : 13.5;
        p.onGround = false;
        window.GameAudio.jump();
      }
      // Glide with Sky Wings while holding Space in midair!
      const grav = (state.upgrades.skyWings && keys['Space'] && p.vy < 0) ? 7.5 : 32;
      p.vy -= grav * dt;
    }

    const nx = Math.max(-200, Math.min(200, p.x + p.vx * dt));
    const nz = Math.max(-200, Math.min(200, p.z + p.vz * dt));
    const groundY = window.GameWorld.getWalkableHeight(nx, nz, p.y);

    // Prevent walking deep into ocean unless flying/swimming, gentle float on water otherwise
    const floorY = Math.max(canSwim || isFlyingMount ? 0.35 : -0.35, groundY);
    p.x = nx;
    p.z = nz;
    p.y += p.vy * dt;

    if (p.y <= floorY) {
      p.y = floorY;
      p.vy = 0;
      p.onGround = true;
    } else if (isFlyingMount) {
      p.y = Math.min(54, p.y);
      p.onGround = false;
    } else {
      p.onGround = false;
    }

    // Update 3D player mesh (raised up when riding a buddy! Hidden in 1st-person mode)
    const rideOffset = ridingDef ? (ridingDef.id === 'boss_grenwell' ? 5.6 : (ridingDef.isBoss ? 3.2 : 2.1)) : 0;
    playerModel.group.visible = !cam.firstPerson;
    playerModel.group.position.set(p.x, p.y + rideOffset, p.z);
    playerModel.group.rotation.y = cam.firstPerson ? (cam.yaw + Math.PI) : p.rotY;
    const gunDef = window.GameData.GUNS[state.equippedGun] || window.GameData.GUNS.basic_gun;
    playerModel.animate(
      state.totalTime,
      ridingDef ? 0 : Math.hypot(p.vx, p.vz),
      p.swingTimer,
      state.upgrades.goldTools,
      state.upgrades.skyWings,
      state.upgrades.radSuit,
      state.activeTool,
      gunDef,
      p.muzzleTimer
    );

    if (fpWeapon) {
      fpWeapon.update(
        cam.firstPerson,
        state.activeTool,
        gunDef,
        state.upgrades.goldTools,
        p.swingTimer,
        p.muzzleTimer,
        state.totalTime,
        Math.hypot(p.vx, p.vz) > 1
      );
    }

    // Continuous mining/shooting while holding left mouse button!
    if (mouseLeftHeld && !state.buildMode && p.attackCd <= 0) {
      doPrimaryAction();
    }
    // Continuous rapid-fire Capture Spheres while holding Right-Click OR holding E!
    if ((mouseRightHeld || keys['KeyE']) && !state.buildMode && p.sphereCd <= 0) {
      throwCaptureSphere();
    }

    updateBuildGhost();

    // Placed Campfire Healing + Placed Gold Drill Auto-Production!
    let nearCampfire = false;
    let drillCount = 0;
    for (const b of state.placedBuildings) {
      if (b.type === 'campfire' && Math.hypot(b.x - p.x, b.z - p.z) < 12) nearCampfire = true;
      if (b.type === 'gold_drill') {
        drillCount++;
        if (b.mesh && b.mesh.children[2]) b.mesh.children[2].rotation.y += dt * 3;
      }
    }
    if (nearCampfire && p.hp < p.maxHp) {
      p.hp = Math.min(p.maxHp, p.hp + 10 * dt);
    }
    if (drillCount > 0) {
      state.drillTimer += dt;
      if (state.drillTimer >= 10) {
        state.drillTimer = 0;
        const gain = drillCount * 2;
        state.resources.gold += gain;
        window.GameUI.toast(`⚙️ 자동 금 채굴기 ${drillCount}대가 🪙금 +${gain} 채굴 완료!`, 'gold');
      }
    }

    // Region Detection + World Tree Healing + Radiation Hazard
    const reg = window.GameWorld.getRegionAt(p.x, p.y, p.z);
    if (!state.currentRegion || state.currentRegion.id !== reg.id) {
      state.currentRegion = reg;
      if (window.GameUI) window.GameUI.showRegionBanner(reg);
    }

    // Healing near World Tree, World Tree Interior, or Village
    if (reg.id === 'worldtree' || reg.id === 'worldtree_inside' || reg.id === 'village') {
      p.healTick += dt;
      if (p.healTick >= 1.2 && p.hp < p.maxHp) {
        p.healTick = 0;
        p.hp = Math.min(p.maxHp, p.hp + 8);
      }
    }

    // ===== WORLD TREE PORTAL TELEPORTATION (세계수로 들어가는 포털!) =====
    if (p.portalCd <= 0 && window.GameWorld.TREE_INTERIOR) {
      const TI = window.GameWorld.TREE_INTERIOR;
      const dOuter = Math.hypot(p.x - TI.outerPortal.x, p.z - TI.outerPortal.z);
      const dInner = Math.hypot(p.x - TI.innerPortal.x, p.z - TI.innerPortal.z);
      if (p.y < 30 && dOuter < 3.6) {
        // Enter Secret World Tree Interior Sanctum!
        p.portalCd = 2.0;
        p.x = TI.cx;
        p.y = TI.y + 1.2;
        p.z = TI.cz + 11;
        p.vy = 0;
        window.GameAudio.portal();
        spawnBurst(p.x, p.y + 1.5, p.z, 0x6bffd4, 26, 10);
        window.GameUI.toast('🌀 세계수 내부 비밀 성소에 들어왔어! 순금과 다이아몬드가 가득해!', 'gold');
      } else if (p.y > 65 && dInner < 3.6) {
        // Exit back outside the World Tree!
        p.portalCd = 2.0;
        p.x = TI.outerPortal.x;
        p.z = TI.outerPortal.z - 6.5;
        p.y = window.GameWorld.getBaseTerrainHeight(p.x, p.z) + 1.2;
        p.vy = 0;
        window.GameAudio.portal();
        spawnBurst(p.x, p.y + 1.5, p.z, 0xffd84d, 22, 9);
        window.GameUI.toast('🌳 세계수 바깥으로 나왔어!', 'success');
      }
    }

    // Gentle Radiation warning & damage without Rad Suit
    if (reg.id === 'radiation' && !state.upgrades.radSuit) {
      p.radTick += dt;
      if (p.radTick >= 1.8) {
        p.radTick = 0;
        p.hp = Math.max(10, p.hp - 5);
        floatTextAt3D(p.x, p.y + 3.4, p.z, '☢️ -5 (방호복 필요!)', '#9eff54');
      }
    }

    // Smooth 1st-person or 3rd-person camera follow
    if (cam.firstPerson) {
      const eyeX = p.x;
      const eyeY = p.y + 2.65 + rideOffset;
      const eyeZ = p.z;
      camera.position.set(eyeX, eyeY, eyeZ);
      const lookX = eyeX - Math.sin(cam.yaw) * Math.cos(cam.pitch) * 14;
      const lookY = eyeY - Math.sin(cam.pitch) * 14;
      const lookZ = eyeZ - Math.cos(cam.yaw) * Math.cos(cam.pitch) * 14;
      camera.lookAt(lookX, lookY, lookZ);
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

    // Gentle ocean wave shimmer
    worldObj.ocean.position.y = Math.sin(t * 1.4) * 0.18;

    // Whale Island spout pulse
    if (worldObj.whaleIsland && worldObj.whaleIsland.spoutGroup) {
      worldObj.whaleIsland.spoutGroup.scale.y = 0.85 + Math.sin(t * 4.5) * 0.2;
    }

    // Village campfire flicker
    if (worldObj.village && worldObj.village.fire) {
      worldObj.village.fire.scale.y = 0.9 + Math.sin(t * 12) * 0.22;
    }

    // World Tree Portal & Interior Heart Crystal Animations!
    if (worldObj.worldTree && worldObj.worldTree.outerPortal) {
      const wt = worldObj.worldTree;
      wt.outerPortal.inner.rotation.z = t * 1.8;
      wt.outerPortal.vortex.scale.setScalar(0.94 + Math.sin(t * 4) * 0.06);
      wt.innerPortal.inner.rotation.z = -t * 1.8;
      wt.innerPortal.vortex.scale.setScalar(0.94 + Math.sin(t * 4) * 0.06);
      wt.heart.rotation.y = t * 0.9;
      wt.heart.position.y = 8.5 + Math.sin(t * 2.2) * 0.9;
      wt.heartRing.rotation.x = t * 0.7;
      wt.heartRing.rotation.y = t * 1.1;
    }

    // Spinning wind rings in Birds' Paradise
    worldObj.animatedProps.forEach(p => {
      if (p.type === 'spin') p.mesh.rotation.y += dt * 1.4;
    });

    // Ore hit-shake & respawns
    for (const o of worldObj.ores) {
      if (o.respawnTimer > 0) {
        o.respawnTimer -= dt;
        if (o.respawnTimer <= 0) {
          o.hp = o.maxHp;
          o.mesh.visible = true;
        }
      } else if (o.shakeTimer > 0) {
        o.shakeTimer -= dt;
        o.mesh.position.x = o.x + Math.sin(o.shakeTimer * 55) * 0.22;
        if (o.shakeTimer <= 0) o.mesh.position.x = o.x;
      }
    }

    // Particles
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        scene.remove(pt.mesh);
        state.particles.splice(i, 1);
      } else {
        pt.vy -= 18 * dt;
        pt.mesh.position.x += pt.vx * dt;
        pt.mesh.position.y += pt.vy * dt;
        pt.mesh.position.z += pt.vz * dt;
        pt.mesh.scale.setScalar(Math.max(0.05, pt.life * 1.5));
      }
    }
  }

  // ==================== PUBLIC PLAYER ACTIONS & SAVE/LOAD ====================
  function teleportToRegion(regionId) {
    const R = window.GameData.REGIONS[regionId];
    if (!R) return;
    const tx = R.cx;
    const tz = R.id === 'worldtree' ? R.cz - 22 : R.cz + 6;
    const ty = R.skyY ? R.skyY + 2 : window.GameWorld.getBaseTerrainHeight(tx, tz) + 1.5;
    state.player.x = tx;
    state.player.y = ty;
    state.player.z = tz;
    state.player.vy = 0;
    spawnBurst(tx, ty + 1, tz, 0x7ef5ff, 18, 8);
    window.GameUI.toast(`✨ ${R.icon} ${R.name}(으)로 이동했어요!`, 'success');
  }

  function cycleAllBuddyJobs() {
    const order = ['mine', 'fight', 'follow'];
    const party = state.allBuddies.filter(b => b.inParty);
    if (party.length === 0) {
      window.GameUI.toast('아직 함께하는 동료가 없어! E/우클릭으로 괴물을 포획해 보자!', 'warn');
      return;
    }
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
    if (state.ridingBuddyUid) {
      state.ridingBuddyUid = null;
      window.GameUI.toast('동료에서 내렸어요!', 'success');
      return;
    }
    const party = state.allBuddies.filter(b => b.inParty);
    // Prefer bosses or flyers or rideable buddies
    const mount = party.find(b => window.GameData.SPECIES[b.speciesId].rideable) || party[0];
    if (!mount) {
      window.GameUI.toast('탈 수 있는 동료가 파티에 없어! 괴물이나 보스를 포획해 보자!', 'warn');
      return;
    }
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
      if (rec.entity) {
        rec.entity.x = R.cx + (Math.random() - 0.5) * 12;
        rec.entity.z = R.cz + (Math.random() - 0.5) * 12;
        rec.entity.y = window.GameWorld.getBaseTerrainHeight(rec.entity.x, rec.entity.z);
      }
      window.GameUI.toast(`🏠 ${rec.name}이(가) 마을 일꾼으로 자동 생산을 시작했어요!`, 'gold');
    } else {
      const cnt = state.allBuddies.filter(b => b.inParty).length;
      if (cnt >= 4) {
        window.GameUI.toast('파티는 최대 4마리까지야! 다른 동료를 마을 일꾼으로 보내고 넣어줘.', 'warn');
        return;
      }
      rec.inParty = true;
      if (rec.entity) {
        rec.entity.x = state.player.x + 3;
        rec.entity.z = state.player.z + 3;
        rec.entity.y = state.player.y;
      }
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
      if ((state.resources[k] || 0) < need) {
        window.GameUI.toast('재료가 부족해요! 광부의 천국에서 광석과 금을 캐 보자!', 'warn');
        return false;
      }
    }
    for (const [k, need] of Object.entries(rec.cost)) {
      state.resources[k] -= need;
    }

    if (rec.type === 'consumable') {
      if (rec.reward.sphereBasic) state.spheres.basic += rec.reward.sphereBasic;
      if (rec.reward.sphereGold) state.spheres.gold += rec.reward.sphereGold;
      if (rec.reward.sphereLegend) state.spheres.legend += rec.reward.sphereLegend;
      if (rec.reward.potions) state.potions += rec.reward.potions;
    } else if (rec.type === 'gun') {
      state.ownedGuns[rec.gunId] = true;
      state.equippedGun = rec.gunId;
      state.activeTool = 'gun';
    } else if (rec.type === 'upgrade') {
      state.upgrades[rec.upgradeKey] = true;
    } else if (rec.type === 'instant' && rec.action === 'healAll') {
      state.player.hp = state.player.maxHp;
      state.allBuddies.forEach(b => { b.hp = b.maxHp; });
    }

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
    state.equippedGun = gunId;
    state.activeTool = 'gun';
    const gunDef = window.GameData.GUNS[gunId];
    window.GameUI.toast(`${gunDef.icon} ${gunDef.name} 장착 완료!`, 'gold');
    saveGame();
    return true;
  }

  function usePotion() {
    if (state.potions <= 0) {
      window.GameUI.toast('회복 물약이 없어! 제작대(B)에서 만들어 보자!', 'warn');
      return false;
    }
    state.potions--;
    state.player.hp = state.player.maxHp;
    state.allBuddies.forEach(b => { b.hp = b.maxHp; });
    window.GameAudio.heal();
    spawnBurst(state.player.x, state.player.y + 2, state.player.z, 0x5effa0, 18, 7);
    window.GameUI.toast('💚 세계수 회복 물약 사용! 나와 동료 체력 100% 회복!', 'success');
    saveGame();
    return true;
  }

  function saveGame() {
    try {
      const payload = {
        player: {
          x: state.player.x, y: state.player.y, z: state.player.z,
          hp: state.player.hp, maxHp: state.player.maxHp,
          level: state.player.level, xp: state.player.xp, nextXp: state.player.nextXp
        },
        resources: state.resources,
        spheres: state.spheres,
        potions: state.potions,
        activeTool: state.activeTool,
        equippedGun: state.equippedGun,
        ownedGuns: state.ownedGuns,
        upgrades: state.upgrades,
        caughtSpecies: state.caughtSpecies,
        placedBuildings: state.placedBuildings.map(b => ({
          type: b.type, x: b.x, y: b.y, z: b.z, rotY: b.rotY
        })),
        buddies: state.allBuddies.map(b => ({
          speciesId: b.speciesId,
          name: b.name,
          job: b.job,
          inParty: b.inParty
        }))
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
    } catch (e) {}
  }

  function hasSave() {
    try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; }
  }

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
      (data.buddies || []).forEach(b => {
        const created = createBuddyRecord(b.speciesId, null, b.inParty);
        created.job = b.job || 'mine';
      });
      clearAllBuildings();
      (data.placedBuildings || []).forEach(b => {
        const mesh = createBuildingMesh(b.type, false);
        mesh.position.set(b.x, b.y, b.z);
        mesh.rotation.y = b.rotY || 0;
        scene.add(mesh);
        state.placedBuildings.push({
          id: 'bld_' + Math.random().toString(36).slice(2, 8),
          type: b.type, x: b.x, y: b.y, z: b.z, rotY: b.rotY || 0, mesh
        });
      });
      return true;
    } catch (e) {
      return false;
    }
  }

  function clearAllBuildings() {
    state.placedBuildings.forEach(b => {
      if (b.mesh) scene.remove(b.mesh);
    });
    state.placedBuildings = [];
  }

  function clearAllBuddies() {
    state.allBuddies.forEach(b => {
      if (b.entity && b.entity.model) scene.remove(b.entity.model.group);
    });
    state.allBuddies = [];
    state.ridingBuddyUid = null;
  }

  // ==================== INITIALIZATION & LOOP ====================
  function init() {
    const container = document.getElementById('game-container');
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x7ac7f5);
    scene.fog = new THREE.FogExp2(0x8fd2f7, 0.0028);

    camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.2, 650);

    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // Bright cheerful sunlight + hemisphere bounce
    const hemi = new THREE.HemisphereLight(0xd9f2ff, 0x3b6645, 0.88);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff5d6, 1.05);
    sun.position.set(110, 160, -80);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 20;
    sun.shadow.camera.far = 420;
    const d = 160;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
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
        const buildKeys = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7'];
        const bIdx = buildKeys.indexOf(e.code);
        if (bIdx >= 0 && window.GameData.BUILDINGS[bIdx]) {
          selectBuildType(window.GameData.BUILDINGS[bIdx].id);
          return;
        }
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
      if (e.code === 'KeyE') throwCaptureSphere();
      if (e.code === 'KeyT') cycleAllBuddyJobs();
      if (e.code === 'KeyG') toggleRide();
      if (e.code === 'KeyV') toggleFirstPerson();
      if (e.code === 'KeyH') teleportToRegion('village');
      if (e.code === 'KeyB') window.GameUI.toggleModal('modal-craft');
      if (e.code === 'KeyM') window.GameUI.toggleModal('modal-map');
      if (e.code === 'Tab') {
        e.preventDefault();
        window.GameUI.toggleModal('modal-dex');
      }
      if (e.code === 'Escape') window.GameUI.closeAllModals();
    });

    window.addEventListener('keyup', e => {
      keys[e.code] = false;
    });

    document.addEventListener('pointerlockchange', () => {
      cam.pointerLocked = document.pointerLockElement === canvas;
      if (!cam.pointerLocked) {
        mouseLeftHeld = false;
        mouseRightHeld = false;
      }
      const hint = document.getElementById('pointer-hint');
      if (hint) hint.classList.toggle('hidden', cam.pointerLocked);
    });

    let movedDist = 0;
    canvas.addEventListener('mousedown', e => {
      if (!running || pausedModal) return;

      // Request Pointer Lock on canvas click for smooth 360 mouse-look (like 무인도 대탐험 3D!)
      if (!cam.pointerLocked && canvas.requestPointerLock) {
        try { canvas.requestPointerLock(); } catch (err) {}
      }

      if (cam.pointerLocked) {
        if (e.button === 0) {
          mouseLeftHeld = true;
          doPrimaryAction();
        } else if (e.button === 2) {
          mouseRightHeld = true;
          throwCaptureSphere();
        }
        return;
      }

      // Fallback drag/click when pointer lock is not active
      if (e.button === 0 || e.button === 2) {
        cam.dragging = true;
        cam.lastX = e.clientX;
        cam.lastY = e.clientY;
        movedDist = 0;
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
      const dx = e.clientX - cam.lastX;
      const dy = e.clientY - cam.lastY;
      movedDist += Math.hypot(dx, dy);
      cam.yaw -= dx * 0.0065;
      cam.pitch = Math.max(minPitch, Math.min(1.18, cam.pitch + dy * 0.0055));
      cam.lastX = e.clientX;
      cam.lastY = e.clientY;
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
      if (cam.firstPerson && e.deltaY > 0) {
        cam.firstPerson = false;
        cam.dist = 8;
        return;
      }
      cam.dist = Math.max(4, Math.min(34, cam.dist + e.deltaY * 0.014));
      if (cam.dist <= 4.2 && e.deltaY < 0) cam.firstPerson = true;
    }, { passive: true });
  }

  function selectSphere(type) {
    state.selectedSphere = type;
    if (window.GameUI) window.GameUI.updateHotbar();
  }

  function startNewGame() {
    state.resources = { stone: 6, copper: 4, iron: 2, gold: 4, diamond: 0, radium: 0 };
    state.spheres = { basic: 25, gold: 5, legend: 1 };
    state.potions = 2;
    state.activeTool = 'pickaxe';
    state.equippedGun = 'basic_gun';
    state.ownedGuns = { basic_gun: true, gold_rifle: false, plasma_cannon: false };
    state.upgrades = { goldTools: false, radSuit: false, skyWings: false };
    state.buildMode = false;
    clearAllBuildings();
    state.caughtSpecies = {};
    state.player.level = 1;
    state.player.xp = 0;
    state.player.nextXp = 100;
    state.player.maxHp = 120;
    state.player.hp = 120;
    state.player.x = 0;
    state.player.z = -134;
    state.player.y = window.GameWorld.getBaseTerrainHeight(0, -134) + 1;
    clearAllBuddies();
    // Give the player 1 cute starter helper buddy (황금 수정게) so "같이 일하기" works from second 1!
    createBuddyRecord('crystal_crab', { x: 4, y: state.player.y, z: -132 }, true);
    running = true;
    saveGame();
    window.GameUI.toast('🦀 첫 동료 [황금 수정게]가 합류했어! 남쪽 광부의 천국에서 함께 금을 캐고 괴물을 포획해 보자!', 'gold');
  }

  function continueGame() {
    if (!loadGame()) {
      startNewGame();
      return;
    }
    running = true;
    window.GameUI.toast('💾 저장된 모험을 이어서 시작해요!', 'success');
  }

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, clock.getDelta());
    state.totalTime += dt;

    if (running && !pausedModal) {
      updatePlayer(dt);
      updateBuddies(dt);
      updateWildMonsters(dt);
      updateProjectiles(dt);
      updateWorldAnimations(dt);
      if (window.GameUI) window.GameUI.updateHUD(findAimedTarget(22));
    } else {
      // Gentle scenic fly-around on title screen centered on the Giant World Tree!
      const ang = state.totalTime * 0.16;
      camera.position.set(Math.cos(ang) * 95, 58, 12 + Math.sin(ang) * 95);
      camera.lookAt(0, 14, 12);
      updateWorldAnimations(dt);
    }

    renderer.render(scene, camera);
  }

  return {
    init,
    startNewGame,
    continueGame,
    hasSave,
    getState: () => state,
    setPaused: v => {
      pausedModal = v;
      if (v) {
        mouseLeftHeld = false;
        mouseRightHeld = false;
        if (document.pointerLockElement && document.exitPointerLock) {
          try { document.exitPointerLock(); } catch (e) {}
        }
      }
    },
    toggleFirstPerson,
    toggleBuildMode,
    selectBuildType,
    rotateBuilding,
    removeNearestBuilding,
    selectTool,
    equipGun,
    usePotion,
    selectSphere,
    doPrimaryAction,
    throwCaptureSphere,
    cycleAllBuddyJobs,
    cycleSingleBuddyJob,
    toggleRide,
    toggleBuddyInParty,
    teleportToRegion,
    craftRecipe
  };
})();
