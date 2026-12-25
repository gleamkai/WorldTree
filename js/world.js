// 3D World Builder: MASSIVE 2.2x Expanded 8-Region World, Huge World Tree Interior Sanctum, Sky Island, 고래의 집 & Ores
window.GameWorld = (function () {
  const WORLD_SIZE = 960;
  const SEGMENTS = 180;

  function hash2(x, z) {
    const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
    return s - Math.floor(s);
  }
  function noise2(x, z) {
    const ix = Math.floor(x), iz = Math.floor(z);
    const fx = x - ix, fz = z - iz;
    const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
    const a = hash2(ix, iz), b = hash2(ix + 1, iz), c = hash2(ix, iz + 1), d = hash2(ix + 1, iz + 1);
    return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
  }
  function fbm(x, z) { return noise2(x, z) * 0.65 + noise2(x * 2.1, z * 2.1) * 0.35; }
  function dist2(x1, z1, x2, z2) { return Math.hypot(x1 - x2, z1 - z2); }
  function smoothstep(e0, e1, x) {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  }

  // Grand Rainbow Sky Bridge from 광부의 천국 up to 하늘섬!
  const SKY_BRIDGE = { x0: -108, z0: -190, y0: 7.5, x1: -198, z1: -214, y1: 42.2, halfWidth: 7.0 };
  // Grand Ocean Wooden Pier Bridge to 고래의 집!
  const WHALE_BRIDGE = { x0: -152, x1: -236, z: 24, y: 2.5, halfWidth: 6.0 };

  // MASSIVE World Tree Secret Interior Sanctum (radius 150 — 300m-wide hidden world inside the World Tree!)
  const TREE_INTERIOR = {
    cx: 0, cz: 24, y: 160, radius: 150,
    outerPortal: { x: 0, z: -6 },
    innerPortal: { x: 0, z: -104 },
    enterPos: { x: 0, z: -88 }
  };

  function getSkyBridgeHeight(x, z) {
    const dx = SKY_BRIDGE.x1 - SKY_BRIDGE.x0, dz = SKY_BRIDGE.z1 - SKY_BRIDGE.z0;
    const lenSq = dx * dx + dz * dz;
    const t = ((x - SKY_BRIDGE.x0) * dx + (z - SKY_BRIDGE.z0) * dz) / lenSq;
    if (t < -0.04 || t > 1.04) return null;
    const tc = Math.max(0, Math.min(1, t));
    const px = SKY_BRIDGE.x0 + dx * tc, pz = SKY_BRIDGE.z0 + dz * tc;
    if (Math.hypot(x - px, z - pz) <= SKY_BRIDGE.halfWidth) {
      return SKY_BRIDGE.y0 + (SKY_BRIDGE.y1 - SKY_BRIDGE.y0) * tc + Math.sin(tc * Math.PI) * 2.5;
    }
    return null;
  }

  function getWhaleBridgeHeight(x, z) {
    if (x <= WHALE_BRIDGE.x0 + 3 && x >= WHALE_BRIDGE.x1 - 3 && Math.abs(z - WHALE_BRIDGE.z) <= WHALE_BRIDGE.halfWidth) {
      return WHALE_BRIDGE.y;
    }
    return null;
  }

  function getBaseTerrainHeight(x, z) {
    const R = window.GameData.REGIONS;
    const dVillage = dist2(x, z, R.village.cx, R.village.cz) / 72;
    const dRad = dist2(x, z, R.radiation.cx, R.radiation.cz) / 78;
    const dMiner = dist2(x, z, R.miner.cx, R.miner.cz) / 155;
    const dTree = dist2(x, z, R.worldtree.cx, R.worldtree.cz) / 140;
    const dBirds = dist2(x, z, R.birds.cx, R.birds.cz) / 152;
    const dMonsters = dist2(x, z, R.monsters.cx, R.monsters.cz) / 156;
    const dWhale = Math.hypot((x - R.whale.cx) / 72, (z - R.whale.cz) / 44);

    const minLobe = Math.min(dVillage, dRad, dMiner, dTree, dBirds, dMonsters, dWhale);
    const n = fbm(x * 0.011, z * 0.011);
    const mask = 1 - smoothstep(0.76, 1.08, minLobe + (n - 0.5) * 0.16);
    if (mask <= 0.001) return -4.2;

    let h = -4.2 + mask * 10.2 + (n - 0.45) * 6.0 * mask;
    const vFlat = 1 - smoothstep(28, 56, dist2(x, z, R.village.cx, R.village.cz));
    h = h * (1 - vFlat) + 5.6 * vFlat;
    const tFlat = 1 - smoothstep(42, 86, dist2(x, z, R.worldtree.cx, R.worldtree.cz));
    h = h * (1 - tFlat) + 6.0 * tFlat;
    h += (1 - smoothstep(32, 118, dist2(x, z, R.miner.cx, R.miner.cz))) * 3.8;
    h += (1 - smoothstep(36, 115, dist2(x, z, R.birds.cx, R.birds.cz))) * 4.5;
    const wFlat = 1 - smoothstep(22, 54, dist2(x, z, R.whale.cx, R.whale.cz));
    h = h * (1 - wFlat * 0.72) + 4.8 * (wFlat * 0.72);
    return h;
  }

  function getWalkableHeight(x, z, currentY) {
    const baseH = getBaseTerrainHeight(x, z);
    const R = window.GameData.REGIONS;
    const yRef = currentY !== undefined ? currentY : 180;

    if (yRef >= TREE_INTERIOR.y - 16 && dist2(x, z, TREE_INTERIOR.cx, TREE_INTERIOR.cz) <= TREE_INTERIOR.radius + 2) {
      return TREE_INTERIOR.y;
    }

    const dSky = dist2(x, z, R.sky.cx, R.sky.cz);
    let skyH = null;
    if (dSky < R.sky.radius + 2.5) {
      const edge = 1 - smoothstep(R.sky.radius - 10, R.sky.radius + 2.5, dSky);
      skyH = R.sky.skyY + edge * 1.4;
    }

    const skyBridgeH = getSkyBridgeHeight(x, z);
    const whaleBridgeH = getWhaleBridgeHeight(x, z);

    let best = baseH;
    if (whaleBridgeH !== null && whaleBridgeH > best) best = whaleBridgeH;
    if (skyBridgeH !== null && yRef >= skyBridgeH - 6.0) best = Math.max(best, skyBridgeH);
    if (skyH !== null && yRef >= skyH - 8.0) best = Math.max(best, skyH);
    return best;
  }

  function getRegionAt(x, y, z) {
    const R = window.GameData.REGIONS;
    if (y >= TREE_INTERIOR.y - 16 && dist2(x, z, TREE_INTERIOR.cx, TREE_INTERIOR.cz) <= TREE_INTERIOR.radius + 10) {
      return { id: 'worldtree_inside', name: '세계수 내부 (초대형 비밀 세계)', shortName: '세계수 내부', icon: '🌀', cx: 0, cz: 24, radius: 150, mapColor: '#75ffcf' };
    }
    if (dist2(x, z, R.sky.cx, R.sky.cz) < R.sky.radius + 14 && y > 26) return R.sky;
    if (dist2(x, z, R.whale.cx, R.whale.cz) < R.whale.radius + 16) return R.whale;
    if (dist2(x, z, R.village.cx, R.village.cz) < R.village.radius) return R.village;
    if (dist2(x, z, R.radiation.cx, R.radiation.cz) < R.radiation.radius + 8) return R.radiation;
    if (dist2(x, z, R.worldtree.cx, R.worldtree.cz) < R.worldtree.radius) return R.worldtree;

    const candidates = [R.miner, R.birds, R.monsters];
    let best = R.worldtree, bestD = Infinity;
    for (const c of candidates) {
      const d = dist2(x, z, c.cx, c.cz);
      if (d < bestD) { bestD = d; best = c; }
    }
    return best;
  }

  function getBiomeColor(x, z, h) {
    const R = window.GameData.REGIONS;
    if (h < 0.8) return new THREE.Color(0xdcc78f);
    const c = new THREE.Color(0x52b860);
    const dTree = dist2(x, z, R.worldtree.cx, R.worldtree.cz);
    const dVillage = dist2(x, z, R.village.cx, R.village.cz);
    const dRad = dist2(x, z, R.radiation.cx, R.radiation.cz);
    const dMiner = dist2(x, z, R.miner.cx, R.miner.cz);
    const dBirds = dist2(x, z, R.birds.cx, R.birds.cz);
    const dMonsters = dist2(x, z, R.monsters.cx, R.monsters.cz);
    const dWhale = dist2(x, z, R.whale.cx, R.whale.cz);

    if (dWhale < 84) c.setHex(0x45a3d4);
    else if (dRad < 80) c.setHex(0x4c8a28).lerp(new THREE.Color(0x7bff33), 1 - smoothstep(0, 68, dRad));
    else if (dVillage < 66) c.setHex(0x6ec968);
    else if (dTree < 105) c.setHex(0x2eb877);
    else if (dMiner < 135 && z < -55) c.setHex(0x9e835c);
    else if (dBirds < 150 && x < 10 && z > 60) c.setHex(0x88c750);
    else if (dMonsters < 155 && x >= 0 && z > 60) c.setHex(0x523b45);

    const n = hash2(Math.floor(x * 0.25), Math.floor(z * 0.25)) * 0.08 - 0.04;
    c.offsetHSL(0, 0, n);
    return c;
  }

  function createTree(x, y, z, scale = 1, leafColor = 0x2ea858) {
    const g = new THREE.Group();
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38 * scale, 0.62 * scale, 4.2 * scale, 7),
      new THREE.MeshStandardMaterial({ color: 0x6b4428, roughness: 0.9 })
    );
    trunk.position.y = 2.1 * scale; trunk.castShadow = true; g.add(trunk);
    const leaves = new THREE.Mesh(
      new THREE.DodecahedronGeometry(2.6 * scale, 1),
      new THREE.MeshStandardMaterial({ color: leafColor, roughness: 0.78 })
    );
    leaves.position.y = 4.9 * scale; leaves.castShadow = true; g.add(leaves);
    g.position.set(x, y, z);
    return g;
  }

  function createWorldTree(scene) {
    const R = window.GameData.REGIONS.worldtree;
    const baseY = getBaseTerrainHeight(R.cx, R.cz);
    const group = new THREE.Group();
    group.position.set(R.cx, baseY, R.cz);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(34, 1.2, 10, 56),
      new THREE.MeshStandardMaterial({ color: 0x7ef5c9, emissive: 0x1b664b, roughness: 0.4 })
    );
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.45; group.add(ring);

    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b462a, roughness: 0.9 });
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(5.0, 9.5, 42, 12), trunkMat);
    trunk.position.y = 21; trunk.castShadow = true; group.add(trunk);

    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const root = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 2.8, 16, 6), trunkMat);
      root.position.set(Math.cos(ang) * 8.5, 4.0, Math.sin(ang) * 8.5);
      root.rotation.z = Math.cos(ang) * 0.75; root.rotation.x = -Math.sin(ang) * 0.75;
      group.add(root);
    }

    const canopyMat = new THREE.MeshStandardMaterial({ color: 0x2ce08c, emissive: 0x0a4a30, roughness: 0.6 });
    const canopyGoldMat = new THREE.MeshStandardMaterial({ color: 0x72ffb8, emissive: 0x1a7548, roughness: 0.5 });
    [
      [0, 46, 0, 19, canopyMat], [-17, 35, 3, 13, canopyGoldMat], [17, 36, -3, 13.5, canopyGoldMat],
      [0, 38, 16, 12.5, canopyMat], [0, 39, -16, 12.5, canopyMat], [0, 58, 0, 12, canopyGoldMat]
    ].forEach(([px, py, pz, r, mat]) => {
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), mat);
      m.position.set(px, py, pz); m.castShadow = true; group.add(m);
    });

    const vineMat = new THREE.MeshStandardMaterial({ color: 0xa6ff8c, emissive: 0x3ba842, roughness: 0.4 });
    for (let i = 0; i < 18; i++) {
      const ang = (i / 18) * Math.PI * 2;
      const rad = 12 + (i % 3) * 5.5;
      const len = 18 + (i % 4) * 4.5;
      const vine = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.14, len, 5), vineMat);
      vine.position.set(Math.cos(ang) * rad, 32 - len / 2, Math.sin(ang) * rad);
      group.add(vine);
    }

    const light = new THREE.PointLight(0x66ffbb, 2.4, 95);
    light.position.set(0, 18, 0); group.add(light);

    const makePortalGate = (px, py, pz, ringColor, coreColor, scale = 1.25) => {
      const pg = new THREE.Group();
      pg.position.set(px, py, pz);
      pg.scale.setScalar(scale);
      const outer = new THREE.Mesh(
        new THREE.TorusGeometry(3.2, 0.44, 10, 28),
        new THREE.MeshStandardMaterial({ color: ringColor, emissive: ringColor, emissiveIntensity: 0.75, metalness: 0.5, roughness: 0.2 })
      );
      outer.position.y = 3.5; pg.add(outer);
      const inner = new THREE.Mesh(
        new THREE.TorusGeometry(2.5, 0.18, 8, 24),
        new THREE.MeshStandardMaterial({ color: 0xffe46b, emissive: 0xffb700, emissiveIntensity: 0.8 })
      );
      inner.position.y = 3.5; pg.add(inner);
      const vortex = new THREE.Mesh(
        new THREE.CircleGeometry(2.85, 24),
        new THREE.MeshBasicMaterial({ color: coreColor, transparent: true, opacity: 0.78, side: THREE.DoubleSide })
      );
      vortex.position.y = 3.5; pg.add(vortex);
      const ped = new THREE.Mesh(
        new THREE.CylinderGeometry(3.9, 4.6, 0.7, 16),
        new THREE.MeshStandardMaterial({ color: 0x5c422c, roughness: 0.85 })
      );
      ped.position.y = 0.35; pg.add(ped);
      const pLight = new THREE.PointLight(coreColor, 2.6, 38);
      pLight.position.y = 4.2; pg.add(pLight);
      return { group: pg, outer, inner, vortex };
    };

    const outerPortal = makePortalGate(TREE_INTERIOR.outerPortal.x - R.cx, 0, TREE_INTERIOR.outerPortal.z - R.cz, 0x4dffb8, 0x38e8ff, 1.35);
    group.add(outerPortal.group);

    // ===== MASSIVE WORLD TREE SECRET INTERIOR WORLD (Radius 150 — 300m Wide!) =====
    const sanctum = new THREE.Group();
    sanctum.position.set(TREE_INTERIOR.cx, TREE_INTERIOR.y, TREE_INTERIOR.cz);

    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(TREE_INTERIOR.radius, TREE_INTERIOR.radius + 5, 4.0, 64),
      new THREE.MeshStandardMaterial({ color: 0x2a855e, emissive: 0x0d3826, roughness: 0.62 })
    );
    floor.position.y = -2.0; floor.receiveShadow = true; sanctum.add(floor);

    // Grand Central Golden Boss Arena Circle + Outer Meadow Ring!
    const arenaFloor = new THREE.Mesh(
      new THREE.CylinderGeometry(42, 44, 0.3, 48),
      new THREE.MeshStandardMaterial({ color: 0x3ba87c, emissive: 0x165e44, roughness: 0.45 })
    );
    arenaFloor.position.y = 0.12; sanctum.add(arenaFloor);

    const arenaRing = new THREE.Mesh(
      new THREE.TorusGeometry(43, 0.9, 8, 56),
      new THREE.MeshStandardMaterial({ color: 0xffd84d, emissive: 0xb37b00, emissiveIntensity: 0.65 })
    );
    arenaRing.rotation.x = Math.PI / 2; arenaRing.position.y = 0.5; sanctum.add(arenaRing);

    const outerRing = new THREE.Mesh(
      new THREE.TorusGeometry(98, 1.1, 8, 64),
      new THREE.MeshStandardMaterial({ color: 0x6bffd4, emissive: 0x1c996f, emissiveIntensity: 0.5 })
    );
    outerRing.rotation.x = Math.PI / 2; outerRing.position.y = 0.4; sanctum.add(outerRing);

    // Soaring Cathedral Tree-Bark Dome Overhead!
    const barkDome = new THREE.Mesh(
      new THREE.SphereGeometry(TREE_INTERIOR.radius + 2.0, 36, 22, 0, Math.PI * 2, 0, Math.PI * 0.54),
      new THREE.MeshStandardMaterial({ color: 0x543720, emissive: 0x183826, side: THREE.BackSide, roughness: 0.85 })
    );
    sanctum.add(barkDome);

    // Colossal Floating World Tree Heart Crystal HIGH overhead!
    const heart = new THREE.Mesh(
      new THREE.OctahedronGeometry(12.5, 0),
      new THREE.MeshStandardMaterial({ color: 0x7effd4, emissive: 0x24d499, emissiveIntensity: 0.85, roughness: 0.15, metalness: 0.3 })
    );
    heart.position.y = 54; sanctum.add(heart);

    const heartRing = new THREE.Mesh(
      new THREE.TorusGeometry(21, 0.85, 8, 44),
      new THREE.MeshStandardMaterial({ color: 0xffe266, emissive: 0xd99b00, emissiveIntensity: 0.65 })
    );
    heartRing.position.y = 54; sanctum.add(heartRing);

    // 20 Giant Illuminated Ancient Tree Pillars + Floating Mana Orbs + Interior Mini-Forest!
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      const pil = new THREE.Mesh(
        new THREE.CylinderGeometry(2.8, 4.2, 72, 8),
        new THREE.MeshStandardMaterial({ color: 0x6b4528, roughness: 0.88 })
      );
      pil.position.set(Math.cos(a) * 124, 36, Math.sin(a) * 124);
      sanctum.add(pil);

      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(2.4, 10, 10),
        new THREE.MeshStandardMaterial({ color: 0x8effca, emissive: 0x32e098, emissiveIntensity: 0.85 })
      );
      orb.position.set(Math.cos(a) * 108, 18, Math.sin(a) * 108);
      sanctum.add(orb);

      // Glowing interior forest trees around the outer park ring!
      if (Math.abs(Math.sin(a)) > 0.2 || Math.cos(a) > 0) {
        const tr = createTree(Math.cos(a) * 84, 0, Math.sin(a) * 84, 1.5 + (i % 3) * 0.4, 0x3ae89a);
        sanctum.add(tr);
      }
    }

    // Bright Multi-Zone Illumination across the entire 300m interior!
    const innerLight1 = new THREE.PointLight(0xc4ffea, 3.0, 260);
    innerLight1.position.set(0, 52, 0); sanctum.add(innerLight1);
    const innerLight2 = new THREE.PointLight(0xfff0b8, 2.2, 180);
    innerLight2.position.set(0, 22, -70); sanctum.add(innerLight2);
    const innerLight3 = new THREE.PointLight(0x88f2ff, 2.2, 180);
    innerLight3.position.set(0, 22, 70); sanctum.add(innerLight3);
    const innerLight4 = new THREE.PointLight(0xa6ffd4, 2.0, 180);
    innerLight4.position.set(-75, 22, 0); sanctum.add(innerLight4);
    const innerLight5 = new THREE.PointLight(0xa6ffd4, 2.0, 180);
    innerLight5.position.set(75, 22, 0); sanctum.add(innerLight5);

    // Return Portal on the North side of the huge World Tree Interior!
    const innerPortal = makePortalGate(
      TREE_INTERIOR.innerPortal.x - TREE_INTERIOR.cx,
      0,
      TREE_INTERIOR.innerPortal.z - TREE_INTERIOR.cz,
      0xffd84d, 0xff944d, 1.6
    );
    sanctum.add(innerPortal.group);

    scene.add(sanctum);
    scene.add(group);
    return { group, sanctum, outerPortal, innerPortal, heart, heartRing };
  }

  function createVillage(scene) {
    const R = window.GameData.REGIONS.village;
    const group = new THREE.Group();
    const baseY = getBaseTerrainHeight(R.cx, R.cz);

    const buildHouse = (hx, hz, rotY, roofColor) => {
      const h = new THREE.Group();
      const y = getBaseTerrainHeight(hx, hz);
      const wall = new THREE.Mesh(new THREE.BoxGeometry(8.5, 5.4, 7.2), new THREE.MeshStandardMaterial({ color: 0xe6cfa8, roughness: 0.85 }));
      wall.position.y = 2.7; wall.castShadow = true; wall.receiveShadow = true; h.add(wall);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(6.6, 4.2, 4), new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.7 }));
      roof.position.y = 7.4; roof.rotation.y = Math.PI / 4; roof.castShadow = true; h.add(roof);
      const door = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.8, 0.25), new THREE.MeshStandardMaterial({ color: 0x6b3e1e }));
      door.position.set(0, 1.4, 3.65); h.add(door);
      const winMat = new THREE.MeshStandardMaterial({ color: 0xffe484, emissive: 0xffb300 });
      [-2.4, 2.4].forEach(wx => { const w = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.3, 0.25), winMat); w.position.set(wx, 3.1, 3.65); h.add(w); });
      h.position.set(hx, y, hz); h.rotation.y = rotY; group.add(h);
    };

    buildHouse(R.cx - 24, R.cz - 14, 0.45, 0xd94c3d);
    buildHouse(R.cx + 25, R.cz - 12, -0.5, 0x3b7dd8);
    buildHouse(R.cx - 22, R.cz + 16, 1.2, 0xe08e36);
    buildHouse(R.cx + 24, R.cz + 18, -1.1, 0x3eb878);

    const plaza = new THREE.Mesh(new THREE.CylinderGeometry(13, 14, 0.4, 28), new THREE.MeshStandardMaterial({ color: 0xc2b299, roughness: 0.9 }));
    plaza.position.set(R.cx, baseY + 0.14, R.cz); plaza.receiveShadow = true; group.add(plaza);

    const bench = new THREE.Group();
    const table = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.8, 2.6), new THREE.MeshStandardMaterial({ color: 0x8a5528 })); table.position.y = 0.9; bench.add(table);
    const anvil = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.0, 1.2), new THREE.MeshStandardMaterial({ color: 0xffd23b, metalness: 0.7, roughness: 0.25, emissive: 0x553b00 })); anvil.position.y = 2.2; bench.add(anvil);
    bench.position.set(R.cx + 7, baseY + 0.25, R.cz - 5); group.add(bench);

    const fire = new THREE.Mesh(new THREE.ConeGeometry(1.2, 2.6, 6), new THREE.MeshStandardMaterial({ color: 0xff7b24, emissive: 0xff4d00 }));
    fire.position.set(R.cx, baseY + 1.4, R.cz); group.add(fire);
    const fireLight = new THREE.PointLight(0xffa447, 2.0, 48);
    fireLight.position.set(R.cx, baseY + 4, R.cz); group.add(fireLight);

    scene.add(group);
    return { group, fire };
  }

  function createSkyIsland(scene) {
    const R = window.GameData.REGIONS.sky;
    const group = new THREE.Group();
    const topDisc = new THREE.Mesh(new THREE.CylinderGeometry(R.radius, R.radius * 0.85, 5.2, 28), new THREE.MeshStandardMaterial({ color: 0x69e0c8, roughness: 0.65 }));
    topDisc.position.set(R.cx, R.skyY - 2.0, R.cz); topDisc.receiveShadow = true; group.add(topDisc);
    const underRock = new THREE.Mesh(new THREE.ConeGeometry(R.radius * 0.86, 30, 16), new THREE.MeshStandardMaterial({ color: 0x90a3b8, roughness: 0.9 }));
    underRock.rotation.x = Math.PI; underRock.position.set(R.cx, R.skyY - 19, R.cz); group.add(underRock);

    const pillarMat = new THREE.MeshStandardMaterial({ color: 0xfff2c2, emissive: 0x3b2c00, roughness: 0.4 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const p = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.8, 14, 8), pillarMat);
      p.position.set(R.cx + Math.cos(a) * 28, R.skyY + 7, R.cz + Math.sin(a) * 28); group.add(p);
    }

    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const r = R.radius + 6 + (i % 3) * 8;
      const cl = new THREE.Mesh(new THREE.DodecahedronGeometry(8 + (i % 3) * 2.5, 1), cloudMat);
      cl.position.set(R.cx + Math.cos(a) * r, R.skyY - 7 - (i % 2) * 5, R.cz + Math.sin(a) * r);
      cl.scale.set(1.5, 0.7, 1.2); group.add(cl);
    }

    const steps = 34;
    const rainbowColors = [0xff5e7e, 0xff9f43, 0xffe047, 0x4ef09c, 0x4cc9ff, 0x9d75ff];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const bx = SKY_BRIDGE.x0 + (SKY_BRIDGE.x1 - SKY_BRIDGE.x0) * t;
      const bz = SKY_BRIDGE.z0 + (SKY_BRIDGE.z1 - SKY_BRIDGE.z0) * t;
      const by = SKY_BRIDGE.y0 + (SKY_BRIDGE.y1 - SKY_BRIDGE.y0) * t + Math.sin(t * Math.PI) * 2.5;
      const plank = new THREE.Mesh(
        new THREE.BoxGeometry(10.5, 0.9, 4.2),
        new THREE.MeshStandardMaterial({ color: rainbowColors[i % rainbowColors.length], emissive: rainbowColors[i % rainbowColors.length], emissiveIntensity: 0.35, roughness: 0.35 })
      );
      plank.position.set(bx, by - 0.45, bz);
      plank.rotation.y = Math.atan2(SKY_BRIDGE.x1 - SKY_BRIDGE.x0, SKY_BRIDGE.z1 - SKY_BRIDGE.z0);
      group.add(plank);
    }

    scene.add(group);
    return group;
  }

  function createWhaleIsland(scene) {
    const R = window.GameData.REGIONS.whale;
    const group = new THREE.Group();
    const baseY = getBaseTerrainHeight(R.cx, R.cz);

    const tailMat = new THREE.MeshStandardMaterial({ color: 0x2f7ec2, roughness: 0.65 });
    [-1, 1].forEach(side => {
      const fluke = new THREE.Mesh(new THREE.BoxGeometry(18, 3.6, 14), tailMat);
      fluke.position.set(R.cx - 60, 10, R.cz + side * 10);
      fluke.rotation.z = 0.52; fluke.rotation.y = side * 0.42; group.add(fluke);
    });

    const spoutGroup = new THREE.Group();
    spoutGroup.position.set(R.cx + 22, baseY + 0.5, R.cz - 14);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 3.2, 22, 10), new THREE.MeshStandardMaterial({ color: 0x99ecff, emissive: 0x2688b8, transparent: true, opacity: 0.75 }));
    col.position.y = 11; spoutGroup.add(col);
    const splash = new THREE.Mesh(new THREE.DodecahedronGeometry(5.5, 1), new THREE.MeshStandardMaterial({ color: 0xd9faff, transparent: true, opacity: 0.85 }));
    splash.position.y = 22.5; spoutGroup.add(splash);
    group.add(spoutGroup);

    const pierLen = Math.abs(WHALE_BRIDGE.x1 - WHALE_BRIDGE.x0);
    const pier = new THREE.Mesh(new THREE.BoxGeometry(pierLen + 8, 0.9, WHALE_BRIDGE.halfWidth * 1.9), new THREE.MeshStandardMaterial({ color: 0x8f5c30, roughness: 0.85 }));
    pier.position.set((WHALE_BRIDGE.x0 + WHALE_BRIDGE.x1) / 2, WHALE_BRIDGE.y - 0.45, WHALE_BRIDGE.z);
    pier.receiveShadow = true; group.add(pier);

    for (let x = WHALE_BRIDGE.x1; x <= WHALE_BRIDGE.x0; x += 10) {
      [-5.2, 5.2].forEach(offZ => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.46, 7.5, 6), new THREE.MeshStandardMaterial({ color: 0x5c381a }));
        post.position.set(x, 0.8, WHALE_BRIDGE.z + offZ); group.add(post);
      });
    }

    scene.add(group);
    return { group, spoutGroup };
  }

  function createBiomeProps(scene) {
    const R = window.GameData.REGIONS;
    const group = new THREE.Group();
    const animatedProps = [];

    const radMat = new THREE.MeshStandardMaterial({ color: 0x7bff2e, emissive: 0x329c00, roughness: 0.3 });
    const barrelMat = new THREE.MeshStandardMaterial({ color: 0xd4b820, roughness: 0.5 });
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const dist = 14 + (i % 4) * 14;
      const px = R.radiation.cx + Math.cos(a) * dist, pz = R.radiation.cz + Math.sin(a) * dist;
      const py = getBaseTerrainHeight(px, pz);
      if (py < 0.8) continue;
      if (i % 2 === 0) {
        const spire = new THREE.Mesh(new THREE.ConeGeometry(2.1, 10, 5), radMat);
        spire.position.set(px, py + 4.5, pz); spire.rotation.z = (i % 3 - 1) * 0.18; group.add(spire);
      } else {
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 3.0, 10), barrelMat);
        barrel.position.set(px, py + 1.5, pz); group.add(barrel);
        const puddle = new THREE.Mesh(new THREE.CircleGeometry(3.4, 10), radMat);
        puddle.rotation.x = -Math.PI / 2; puddle.position.set(px, py + 0.1, pz); group.add(puddle);
      }
    }

    const rockMat = new THREE.MeshStandardMaterial({ color: 0x7d6b58, roughness: 0.92 });
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2;
      const px = R.miner.cx + Math.cos(a) * (42 + (i % 4) * 24);
      const pz = R.miner.cz + Math.sin(a) * (32 + (i % 3) * 24);
      const py = getBaseTerrainHeight(px, pz);
      if (py < 1.2) continue;
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(5.2 + (i % 3) * 2.2, 0), rockMat);
      rock.position.set(px, py + 2.8, pz); rock.scale.set(1.2, 1.6, 1.0); group.add(rock);
    }

    const ringMat = new THREE.MeshStandardMaterial({ color: 0x99f2ff, emissive: 0x2ea8d9, roughness: 0.25 });
    for (let i = 0; i < 8; i++) {
      const px = R.birds.cx - 50 + i * 18;
      const pz = R.birds.cz - 30 + (i % 2) * 52;
      const py = getBaseTerrainHeight(px, pz);
      if (py < 1.5) continue;
      const windRing = new THREE.Mesh(new THREE.TorusGeometry(5.5, 0.5, 8, 22), ringMat);
      windRing.position.set(px, py + 12 + (i % 2) * 5, pz); group.add(windRing);
      animatedProps.push({ mesh: windRing, type: 'spin' });
    }

    const obsMat = new THREE.MeshStandardMaterial({ color: 0x2c2233, roughness: 0.85 });
    const magmaMat = new THREE.MeshStandardMaterial({ color: 0xff5a1f, emissive: 0xd93200, roughness: 0.3 });
    const boneMat = new THREE.MeshStandardMaterial({ color: 0xeae2cf, roughness: 0.8 });
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const px = R.monsters.cx + Math.cos(a) * (34 + (i % 4) * 22);
      const pz = R.monsters.cz + Math.sin(a) * (34 + (i % 3) * 22);
      const py = getBaseTerrainHeight(px, pz);
      if (py < 1.2) continue;
      if (i % 3 === 0) {
        const magma = new THREE.Mesh(new THREE.CircleGeometry(7.2, 12), magmaMat);
        magma.rotation.x = -Math.PI / 2; magma.position.set(px, py + 0.1, pz); group.add(magma);
      } else {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(3.4, 14, 5), obsMat);
        spike.position.set(px, py + 6.5, pz); group.add(spike);
      }
    }
    for (let i = 0; i < 7; i++) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(9.5, 0.9, 7, 14, Math.PI), boneMat);
      const rx = R.monsters.cx - 18 + i * 7.5, rz = R.monsters.cz + 30;
      rib.position.set(rx, getBaseTerrainHeight(rx, rz) - 0.8, rz); rib.rotation.y = Math.PI / 2; group.add(rib);
    }

    // Lush forest trees scaled across the massive continent!
    for (let i = 0; i < 65; i++) {
      const a = i * 2.39996;
      const rad = 45 + Math.sqrt(i / 65) * 265;
      const tx = Math.cos(a) * rad, tz = Math.sin(a) * rad + 10;
      if (dist2(tx, tz, R.village.cx, R.village.cz) < 42) continue;
      if (dist2(tx, tz, R.worldtree.cx, R.worldtree.cz) < 44) continue;
      if (dist2(tx, tz, R.miner.cx, R.miner.cz) < 95) continue;
      if (dist2(tx, tz, R.radiation.cx, R.radiation.cz) < 75) continue;
      const ty = getBaseTerrainHeight(tx, tz);
      if (ty > 1.8) {
        const leaf = tz > 110 && tx < 0 ? 0x9cd948 : (tz > 110 ? 0x267a48 : 0x34b864);
        group.add(createTree(tx, ty, tz, 1.15 + (i % 4) * 0.35, leaf));
      }
    }

    scene.add(group);
    return { group, animatedProps };
  }

  function spawnOres(scene) {
    const ores = [];
    const O = window.GameData.ORES;
    const R = window.GameData.REGIONS;

    function addOre(typeKey, x, z, forcedY = null) {
      const def = O[typeKey];
      const y = forcedY !== null ? forcedY : getBaseTerrainHeight(x, z);
      if (y < 0.8) return;

      const group = new THREE.Group();
      const baseRock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.75, 0), new THREE.MeshStandardMaterial({ color: 0x5c6066, roughness: 0.9 }));
      baseRock.position.y = 1.0; baseRock.scale.set(1.15, 0.8, 1.1); baseRock.castShadow = true; group.add(baseRock);

      const crystalMat = new THREE.MeshStandardMaterial({
        color: def.color, emissive: def.emissive,
        metalness: typeKey === 'gold' || typeKey === 'iron' || typeKey === 'copper' ? 0.72 : 0.25,
        roughness: typeKey === 'gold' || typeKey === 'diamond' ? 0.18 : 0.4
      });

      const count = typeKey === 'gold' || typeKey === 'diamond' ? 5 : 4;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + 0.3;
        const crystal = new THREE.Mesh(
          typeKey === 'diamond' || typeKey === 'radium' ? new THREE.OctahedronGeometry(0.75, 0) : new THREE.DodecahedronGeometry(0.7, 0),
          crystalMat
        );
        crystal.position.set(Math.cos(a) * 1.1, 1.5 + (i % 2) * 0.5, Math.sin(a) * 1.1);
        crystal.rotation.set(i * 0.7, a, 0.4); group.add(crystal);
      }
      if (typeKey === 'gold') {
        const crown = new THREE.Mesh(new THREE.OctahedronGeometry(0.88, 0), crystalMat);
        crown.position.y = 2.35; group.add(crown);
      }

      group.position.set(x, y, z);
      scene.add(group);
      ores.push({ id: 'ore_' + ores.length, type: typeKey, def, x, y, z, hp: def.hp, maxHp: def.hp, mesh: group, respawnTimer: 0, shakeTimer: 0 });
    }

    // Starter ores right outside Village!
    addOre('stone', -16, -245); addOre('copper', 16, -245); addOre('iron', -8, -230); addOre('gold', 22, -230);

    // Rich Miner's Paradise (45 ore veins including tons of Gold!)
    const minerTypes = ['gold', 'gold', 'gold', 'iron', 'iron', 'copper', 'copper', 'stone', 'diamond'];
    for (let i = 0; i < 45; i++) {
      const a = i * 2.39996;
      const rad = 18 + Math.sqrt(i / 45) * 98;
      addOre(minerTypes[i % minerTypes.length], R.miner.cx + Math.cos(a) * rad, R.miner.cz + Math.sin(a) * (rad * 0.8));
    }

    // Radiation Zone
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const r = 16 + (i % 3) * 16;
      addOre(i % 3 === 0 ? 'gold' : 'radium', R.radiation.cx + Math.cos(a) * r, R.radiation.cz + Math.sin(a) * r);
    }

    // Sky Island: Pure Gold & Diamond!
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const r = 14 + (i % 3) * 14;
      addOre(i % 3 === 0 ? 'diamond' : 'gold', R.sky.cx + Math.cos(a) * r, R.sky.cz + Math.sin(a) * r, R.sky.skyY + 0.6);
    }

    // Whale's House
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      addOre(i % 2 === 0 ? 'gold' : 'diamond', R.whale.cx + Math.cos(a) * 32, R.whale.cz + Math.sin(a) * 20);
    }

    // World Tree outer, Birds' & Monsters' Paradise scattered ores
    [
      ['gold', -62, 24], ['diamond', 62, 28], ['gold', 0, 88],
      ['gold', -130, 155], ['iron', -175, 195], ['copper', -110, 225], ['gold', -160, 240],
      ['gold', 130, 160], ['diamond', 180, 215], ['iron', 115, 235], ['gold', 190, 170], ['diamond', 145, 250]
    ].forEach(([tk, ox, oz]) => addOre(tk, ox, oz));

    // MASSIVE World Tree Secret Interior Treasure Ores (22 Gold & Diamond veins across the 300m sanctum!)
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2 + 0.2;
      const rad = i % 2 === 0 ? 58 : 96;
      addOre(i % 3 === 0 ? 'diamond' : 'gold', TREE_INTERIOR.cx + Math.cos(a) * rad, TREE_INTERIOR.cz + Math.sin(a) * rad, TREE_INTERIOR.y);
    }

    return ores;
  }

  function build(scene) {
    const geo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, SEGMENTS, SEGMENTS);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors = [];
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const h = getBaseTerrainHeight(x, z);
      pos.setY(i, h);
      const col = getBiomeColor(x, z, h);
      colors.push(col.r, col.g, col.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const terrain = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0.04 }));
    terrain.receiveShadow = true;
    scene.add(terrain);

    const oceanGeo = new THREE.PlaneGeometry(1800, 1800, 64, 64);
    oceanGeo.rotateX(-Math.PI / 2);
    const ocean = new THREE.Mesh(
      oceanGeo,
      new THREE.MeshStandardMaterial({ color: 0x1a82c4, emissive: 0x062742, roughness: 0.22, metalness: 0.15, transparent: true, opacity: 0.88 })
    );
    scene.add(ocean);

    const worldTree = createWorldTree(scene);
    const village = createVillage(scene);
    const skyIsland = createSkyIsland(scene);
    const whaleIsland = createWhaleIsland(scene);
    const props = createBiomeProps(scene);
    const ores = spawnOres(scene);

    return { terrain, ocean, worldTree, village, skyIsland, whaleIsland, animatedProps: props.animatedProps, ores };
  }

  return { WORLD_SIZE, TREE_INTERIOR, getBaseTerrainHeight, getWalkableHeight, getRegionAt, build };
})();
