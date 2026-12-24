// 3D World Builder: Exact 8-Region Blueprint Map, Terrain, Landmarks & Ore Nodes
window.GameWorld = (function () {
  const WORLD_SIZE = 440;
  const SEGMENTS = 140;

  // Deterministic simple 2D value noise for gentle organic hills
  function hash2(x, z) {
    const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
    return s - Math.floor(s);
  }
  function noise2(x, z) {
    const ix = Math.floor(x);
    const iz = Math.floor(z);
    const fx = x - ix;
    const fz = z - iz;
    const ux = fx * fx * (3 - 2 * fx);
    const uz = fz * fz * (3 - 2 * fz);
    const a = hash2(ix, iz);
    const b = hash2(ix + 1, iz);
    const c = hash2(ix, iz + 1);
    const d = hash2(ix + 1, iz + 1);
    return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
  }
  function fbm(x, z) {
    return noise2(x, z) * 0.65 + noise2(x * 2.1, z * 2.1) * 0.35;
  }
  function dist2(x1, z1, x2, z2) {
    return Math.hypot(x1 - x2, z1 - z2);
  }
  function smoothstep(e0, e1, x) {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  }

  // Sky Bridge geometry constants: connects 광부의 천국 (-52, -92) up to 하늘섬 (-95, -104)
  const SKY_BRIDGE = {
    x0: -52, z0: -92, y0: 6.5,
    x1: -95, z1: -104, y1: 26.2,
    halfWidth: 4.8
  };

  // Whale Pier bridge: connects West shore (-74, 12) across ocean to 고래섬 (-112, 12)
  const WHALE_BRIDGE = {
    x0: -74, x1: -112, z: 12, y: 2.3, halfWidth: 4.2
  };

  // World Tree Secret Interior Sanctum (floating luminous crystal-wood dome high inside the World Tree!)
  const TREE_INTERIOR = {
    cx: 0, cz: 12, y: 82, radius: 26,
    outerPortal: { x: 0, z: -2.5 },
    innerPortal: { x: 0, z: 31 }
  };

  function getSkyBridgeHeight(x, z) {
    const dx = SKY_BRIDGE.x1 - SKY_BRIDGE.x0;
    const dz = SKY_BRIDGE.z1 - SKY_BRIDGE.z0;
    const lenSq = dx * dx + dz * dz;
    const t = ((x - SKY_BRIDGE.x0) * dx + (z - SKY_BRIDGE.z0) * dz) / lenSq;
    if (t < -0.04 || t > 1.04) return null;
    const tc = Math.max(0, Math.min(1, t));
    const px = SKY_BRIDGE.x0 + dx * tc;
    const pz = SKY_BRIDGE.z0 + dz * tc;
    if (Math.hypot(x - px, z - pz) <= SKY_BRIDGE.halfWidth) {
      return SKY_BRIDGE.y0 + (SKY_BRIDGE.y1 - SKY_BRIDGE.y0) * tc + Math.sin(tc * Math.PI) * 1.4;
    }
    return null;
  }

  function getWhaleBridgeHeight(x, z) {
    if (x <= WHALE_BRIDGE.x0 + 2 && x >= WHALE_BRIDGE.x1 - 2 && Math.abs(z - WHALE_BRIDGE.z) <= WHALE_BRIDGE.halfWidth) {
      return WHALE_BRIDGE.y;
    }
    return null;
  }

  // Base landmass terrain height (without sky island)
  function getBaseTerrainHeight(x, z) {
    const R = window.GameData.REGIONS;

    // Main continent lobes matching the user's hand-drawn map silhouette!
    const dVillage = dist2(x, z, R.village.cx, R.village.cz) / 36;
    const dRad = dist2(x, z, R.radiation.cx, R.radiation.cz) / 38;
    const dMiner = dist2(x, z, R.miner.cx, R.miner.cz) / 76;
    const dTree = dist2(x, z, R.worldtree.cx, R.worldtree.cz) / 68;
    const dBirds = dist2(x, z, R.birds.cx, R.birds.cz) / 74;
    const dMonsters = dist2(x, z, R.monsters.cx, R.monsters.cz) / 76;
    // Whale island (elongated east-west whale body + tail to west)
    const dWhale = Math.hypot((x - R.whale.cx) / 34, (z - R.whale.cz) / 21);

    const minLobe = Math.min(dVillage, dRad, dMiner, dTree, dBirds, dMonsters, dWhale);
    const n = fbm(x * 0.022, z * 0.022);
    const mask = 1 - smoothstep(0.76, 1.08, minLobe + (n - 0.5) * 0.16);

    if (mask <= 0.001) return -3.2;

    // Base elevation per region
    let h = -3.2 + mask * 8.0;
    // Gentle hills
    h += (n - 0.45) * 3.8 * mask;

    // Keep village flat and cozy
    const vFlat = 1 - smoothstep(14, 30, dist2(x, z, R.village.cx, R.village.cz));
    h = h * (1 - vFlat) + 5.2 * vFlat;

    // Keep World Tree sanctuary flat & elevated
    const tFlat = 1 - smoothstep(20, 44, dist2(x, z, R.worldtree.cx, R.worldtree.cz));
    h = h * (1 - tFlat) + 5.5 * tFlat;

    // Miner's Paradise rocky plateau rise
    const mRise = 1 - smoothstep(15, 58, dist2(x, z, R.miner.cx, R.miner.cz));
    h += mRise * 2.2;

    // Birds' Paradise rolling high cliffs
    const bRise = 1 - smoothstep(18, 55, dist2(x, z, R.birds.cx, R.birds.cz));
    h += bRise * 2.6;

    // Whale Island smooth dome
    const wFlat = 1 - smoothstep(10, 26, dist2(x, z, R.whale.cx, R.whale.cz));
    h = h * (1 - wFlat * 0.7) + 4.4 * (wFlat * 0.7);

    return h;
  }

  // Full walkable height including Sky Island, Sky Bridge, and Whale Pier!
  function getWalkableHeight(x, z, currentY) {
    const baseH = getBaseTerrainHeight(x, z);
    const R = window.GameData.REGIONS;

    // Check Sky Island plateau (when player is high enough or near bridge end)
    const dSky = dist2(x, z, R.sky.cx, R.sky.cz);
    let skyH = null;
    if (dSky < R.sky.radius + 1.5) {
      const edge = 1 - smoothstep(R.sky.radius - 5, R.sky.radius + 1.5, dSky);
      skyH = R.sky.skyY + edge * 1.1;
    }

    const skyBridgeH = getSkyBridgeHeight(x, z);
    const whaleBridgeH = getWhaleBridgeHeight(x, z);

    let best = baseH;
    if (whaleBridgeH !== null && whaleBridgeH > best) best = whaleBridgeH;

    // If entity is near or above sky bridge/island height (or walking from bridge start)
    const yRef = currentY !== undefined ? currentY : 100;
    // World Tree Secret Interior floor when inside!
    if (yRef >= TREE_INTERIOR.y - 8 && dist2(x, z, TREE_INTERIOR.cx, TREE_INTERIOR.cz) <= TREE_INTERIOR.radius + 1) {
      return TREE_INTERIOR.y;
    }
    if (skyBridgeH !== null && yRef >= skyBridgeH - 4.5) {
      best = Math.max(best, skyBridgeH);
    }
    if (skyH !== null && yRef >= skyH - 6.0) {
      best = Math.max(best, skyH);
    }
    return best;
  }

  // Determine which of the 8 blueprint regions a point (x, y, z) belongs to
  function getRegionAt(x, y, z) {
    const R = window.GameData.REGIONS;
    if (y >= TREE_INTERIOR.y - 8 && dist2(x, z, TREE_INTERIOR.cx, TREE_INTERIOR.cz) <= TREE_INTERIOR.radius + 6) {
      return {
        id: 'worldtree_inside',
        name: '세계수 내부 (비밀 성소)',
        shortName: '세계수 내부',
        icon: '🌀',
        cx: 0,
        cz: 12,
        radius: 26,
        mapColor: '#75ffcf'
      };
    }
    if (dist2(x, z, R.sky.cx, R.sky.cz) < R.sky.radius + 8 && y > 16) return R.sky;
    if (dist2(x, z, R.whale.cx, R.whale.cz) < R.whale.radius + 10) return R.whale;
    if (dist2(x, z, R.village.cx, R.village.cz) < R.village.radius) return R.village;
    if (dist2(x, z, R.radiation.cx, R.radiation.cz) < R.radiation.radius + 4) return R.radiation;
    if (dist2(x, z, R.worldtree.cx, R.worldtree.cz) < R.worldtree.radius) return R.worldtree;

    // Otherwise nearest of the 3 big zones
    const candidates = [R.miner, R.birds, R.monsters];
    let best = R.worldtree;
    let bestD = Infinity;
    for (const c of candidates) {
      const d = dist2(x, z, c.cx, c.cz);
      if (d < bestD) {
        bestD = d;
        best = c;
      }
    }
    return best;
  }

  function getBiomeColor(x, z, h) {
    const R = window.GameData.REGIONS;
    if (h < 0.7) return new THREE.Color(0xdcc78f); // sandy beach / shallow
    const c = new THREE.Color(0x52b860);

    // Blend region colors smoothly
    const dTree = dist2(x, z, R.worldtree.cx, R.worldtree.cz);
    const dVillage = dist2(x, z, R.village.cx, R.village.cz);
    const dRad = dist2(x, z, R.radiation.cx, R.radiation.cz);
    const dMiner = dist2(x, z, R.miner.cx, R.miner.cz);
    const dBirds = dist2(x, z, R.birds.cx, R.birds.cz);
    const dMonsters = dist2(x, z, R.monsters.cx, R.monsters.cz);
    const dWhale = dist2(x, z, R.whale.cx, R.whale.cz);

    if (dWhale < 42) {
      c.setHex(0x45a3d4);
    } else if (dRad < 40) {
      c.setHex(0x4c8a28).lerp(new THREE.Color(0x7bff33), 1 - smoothstep(0, 34, dRad));
    } else if (dVillage < 34) {
      c.setHex(0x6ec968);
    } else if (dTree < 50) {
      c.setHex(0x2eb877);
    } else if (dMiner < 64 && z < -28) {
      c.setHex(0x9e835c);
    } else if (dBirds < 72 && x < 5 && z > 30) {
      c.setHex(0x88c750);
    } else if (dMonsters < 76 && x >= 0 && z > 30) {
      c.setHex(0x523b45);
    }

    // Subtle height brightness variation
    const n = hash2(Math.floor(x * 0.5), Math.floor(z * 0.5)) * 0.08 - 0.04;
    c.offsetHSL(0, 0, n);
    return c;
  }

  // Helper to build a stylized low-poly rock/tree/building
  function createTree(x, y, z, scale = 1, leafColor = 0x2ea858) {
    const g = new THREE.Group();
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32 * scale, 0.52 * scale, 3.2 * scale, 7),
      new THREE.MeshStandardMaterial({ color: 0x6b4428, roughness: 0.9 })
    );
    trunk.position.y = 1.6 * scale;
    trunk.castShadow = true;
    g.add(trunk);

    const leaves = new THREE.Mesh(
      new THREE.DodecahedronGeometry(2.0 * scale, 1),
      new THREE.MeshStandardMaterial({ color: leafColor, roughness: 0.78 })
    );
    leaves.position.y = 3.8 * scale;
    leaves.castShadow = true;
    g.add(leaves);

    g.position.set(x, y, z);
    return g;
  }

  // Build the Iconic Giant World Tree (세계수) matching the user's drawing!
  function createWorldTree(scene) {
    const R = window.GameData.REGIONS.worldtree;
    const baseY = getBaseTerrainHeight(R.cx, R.cz);
    const group = new THREE.Group();
    group.position.set(R.cx, baseY, R.cz);

    // Glowing stone sanctuary ring
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(18, 0.75, 10, 48),
      new THREE.MeshStandardMaterial({ color: 0x7ef5c9, emissive: 0x1b664b, roughness: 0.4 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.35;
    group.add(ring);

    // Massive trunk & roots
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b462a, roughness: 0.9 });
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 5.2, 22, 10), trunkMat);
    trunk.position.y = 11;
    trunk.castShadow = true;
    group.add(trunk);

    // Spreading roots
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const root = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.6, 9, 6), trunkMat);
      root.position.set(Math.cos(ang) * 4.5, 2.2, Math.sin(ang) * 4.5);
      root.rotation.z = Math.cos(ang) * 0.75;
      root.rotation.x = -Math.sin(ang) * 0.75;
      group.add(root);
    }

    // Main branching limbs + 3+ lush cloud canopies just like the drawing!
    const canopyMat = new THREE.MeshStandardMaterial({
      color: 0x2ce08c,
      emissive: 0x0a4a30,
      roughness: 0.6
    });
    const canopyGoldMat = new THREE.MeshStandardMaterial({
      color: 0x72ffb8,
      emissive: 0x1a7548,
      roughness: 0.5
    });

    const puffs = [
      [0, 25, 0, 10.5, canopyMat],
      [-9.5, 18.5, 2, 7.2, canopyGoldMat],
      [9.5, 19.5, -1.5, 7.6, canopyGoldMat],
      [0, 21, 8.5, 6.8, canopyMat],
      [0, 22, -8.5, 6.8, canopyMat],
      [0, 31, 0, 6.5, canopyGoldMat]
    ];
    puffs.forEach(([px, py, pz, r, mat]) => {
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), mat);
      m.position.set(px, py, pz);
      m.castShadow = true;
      group.add(m);
    });

    // Hanging glowing vines (drawn in the blueprint!)
    const vineMat = new THREE.MeshStandardMaterial({
      color: 0xa6ff8c,
      emissive: 0x3ba842,
      roughness: 0.4
    });
    for (let i = 0; i < 14; i++) {
      const ang = (i / 14) * Math.PI * 2;
      const rad = 6.5 + (i % 3) * 3.2;
      const len = 10 + (i % 4) * 2.5;
      const vine = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.08, len, 5), vineMat);
      vine.position.set(Math.cos(ang) * rad, 17 - len / 2, Math.sin(ang) * rad);
      group.add(vine);
    }

    // Healing aura light
    const light = new THREE.PointLight(0x66ffbb, 2.0, 55);
    light.position.set(0, 10, 0);
    group.add(light);

    // ===== GLOWING PORTAL INTO THE WORLD TREE (세계수로 들어가는 포털!) =====
    const makePortalGate = (px, py, pz, ringColor, coreColor) => {
      const pg = new THREE.Group();
      pg.position.set(px, py, pz);
      const outer = new THREE.Mesh(
        new THREE.TorusGeometry(3.2, 0.42, 10, 28),
        new THREE.MeshStandardMaterial({ color: ringColor, emissive: ringColor, emissiveIntensity: 0.65, metalness: 0.5, roughness: 0.2 })
      );
      outer.position.y = 3.5;
      pg.add(outer);

      const inner = new THREE.Mesh(
        new THREE.TorusGeometry(2.5, 0.16, 8, 24),
        new THREE.MeshStandardMaterial({ color: 0xffe46b, emissive: 0xffb700, emissiveIntensity: 0.7 })
      );
      inner.position.y = 3.5;
      pg.add(inner);

      const vortex = new THREE.Mesh(
        new THREE.CircleGeometry(2.85, 24),
        new THREE.MeshBasicMaterial({ color: coreColor, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
      );
      vortex.position.y = 3.5;
      pg.add(vortex);

      const ped = new THREE.Mesh(
        new THREE.CylinderGeometry(3.8, 4.4, 0.7, 16),
        new THREE.MeshStandardMaterial({ color: 0x5c422c, roughness: 0.85 })
      );
      ped.position.y = 0.35;
      pg.add(ped);

      const pLight = new THREE.PointLight(coreColor, 2.2, 26);
      pLight.position.y = 3.8;
      pg.add(pLight);

      return { group: pg, outer, inner, vortex };
    };

    const outerPortal = makePortalGate(
      TREE_INTERIOR.outerPortal.x - R.cx,
      0,
      TREE_INTERIOR.outerPortal.z - R.cz,
      0x4dffb8,
      0x38e8ff
    );
    group.add(outerPortal.group);

    // ===== SECRET WORLD TREE INTERIOR SANCTUM (세계수 내부 비밀 공간!) =====
    const sanctum = new THREE.Group();
    sanctum.position.set(TREE_INTERIOR.cx, TREE_INTERIOR.y, TREE_INTERIOR.cz);

    // Glowing emerald-gold floor disc
    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(TREE_INTERIOR.radius, TREE_INTERIOR.radius + 2, 2.4, 32),
      new THREE.MeshStandardMaterial({ color: 0x267554, emissive: 0x0b2e20, roughness: 0.65 })
    );
    floor.position.y = -1.2;
    floor.receiveShadow = true;
    sanctum.add(floor);

    // Hollow wooden tree-bark dome walls enclosing the secret interior!
    const barkDome = new THREE.Mesh(
      new THREE.SphereGeometry(TREE_INTERIOR.radius + 0.5, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55),
      new THREE.MeshStandardMaterial({ color: 0x4f331d, emissive: 0x162b1b, side: THREE.BackSide, roughness: 0.85 })
    );
    sanctum.add(barkDome);

    // Giant Luminous World Tree Heart Crystal in the center!
    const heart = new THREE.Mesh(
      new THREE.OctahedronGeometry(4.4, 0),
      new THREE.MeshStandardMaterial({ color: 0x7effd4, emissive: 0x24d499, emissiveIntensity: 0.75, roughness: 0.15, metalness: 0.3 })
    );
    heart.position.y = 8.5;
    sanctum.add(heart);

    const heartRing = new THREE.Mesh(
      new THREE.TorusGeometry(6.8, 0.35, 8, 32),
      new THREE.MeshStandardMaterial({ color: 0xffe266, emissive: 0xd99b00, emissiveIntensity: 0.6 })
    );
    heartRing.position.y = 8.5;
    sanctum.add(heartRing);

    // Glowing wooden sanctuary pillars around the inside
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const pil = new THREE.Mesh(
        new THREE.CylinderGeometry(1.1, 1.5, 16, 8),
        new THREE.MeshStandardMaterial({ color: 0x6b4528, roughness: 0.88 })
      );
      pil.position.set(Math.cos(a) * 19, 8, Math.sin(a) * 19);
      sanctum.add(pil);

      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(0.95, 10, 10),
        new THREE.MeshStandardMaterial({ color: 0x8effca, emissive: 0x32e098, emissiveIntensity: 0.8 })
      );
      orb.position.set(Math.cos(a) * 16.5, 6.2, Math.sin(a) * 16.5);
      sanctum.add(orb);
    }

    const innerLight = new THREE.PointLight(0x88ffd6, 2.6, 60);
    innerLight.position.set(0, 12, 0);
    sanctum.add(innerLight);

    // Return Portal inside the World Tree Sanctum!
    const innerPortal = makePortalGate(
      TREE_INTERIOR.innerPortal.x - TREE_INTERIOR.cx,
      0,
      TREE_INTERIOR.innerPortal.z - TREE_INTERIOR.cz,
      0xffd84d,
      0xff944d
    );
    sanctum.add(innerPortal.group);

    scene.add(sanctum);
    scene.add(group);
    return { group, sanctum, outerPortal, innerPortal, heart, heartRing };
  }

  // Build Starting Village (마을(시작))
  function createVillage(scene) {
    const R = window.GameData.REGIONS.village;
    const group = new THREE.Group();
    const baseY = getBaseTerrainHeight(R.cx, R.cz);

    const buildHouse = (hx, hz, rotY, roofColor) => {
      const h = new THREE.Group();
      const y = getBaseTerrainHeight(hx, hz);
      const wall = new THREE.Mesh(
        new THREE.BoxGeometry(7.2, 4.8, 6.2),
        new THREE.MeshStandardMaterial({ color: 0xe6cfa8, roughness: 0.85 })
      );
      wall.position.y = 2.4;
      wall.castShadow = true;
      wall.receiveShadow = true;
      h.add(wall);

      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(5.6, 3.6, 4),
        new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.7 })
      );
      roof.position.y = 6.5;
      roof.rotation.y = Math.PI / 4;
      roof.castShadow = true;
      h.add(roof);

      const door = new THREE.Mesh(
        new THREE.BoxGeometry(1.6, 2.5, 0.25),
        new THREE.MeshStandardMaterial({ color: 0x6b3e1e })
      );
      door.position.set(0, 1.25, 3.15);
      h.add(door);

      const winMat = new THREE.MeshStandardMaterial({ color: 0xffe484, emissive: 0xffb300 });
      [-2, 2].forEach(wx => {
        const w = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 0.25), winMat);
        w.position.set(wx, 2.8, 3.15);
        h.add(w);
      });

      h.position.set(hx, y, hz);
      h.rotation.y = rotY;
      group.add(h);
    };

    buildHouse(R.cx - 14, R.cz - 8, 0.45, 0xd94c3d);
    buildHouse(R.cx + 15, R.cz - 7, -0.5, 0x3b7dd8);
    buildHouse(R.cx - 13, R.cz + 10, 1.2, 0xe08e36);

    // Central Golden Workbench & Campfire Plaza
    const plaza = new THREE.Mesh(
      new THREE.CylinderGeometry(8.5, 9.2, 0.35, 24),
      new THREE.MeshStandardMaterial({ color: 0xc2b299, roughness: 0.9 })
    );
    plaza.position.set(R.cx, baseY + 0.12, R.cz);
    plaza.receiveShadow = true;
    group.add(plaza);

    // Village Workbench (제작대)
    const bench = new THREE.Group();
    const table = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 1.6, 2.2),
      new THREE.MeshStandardMaterial({ color: 0x8a5528 })
    );
    table.position.y = 0.8;
    bench.add(table);
    const anvil = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.9, 1.0),
      new THREE.MeshStandardMaterial({ color: 0xffd23b, metalness: 0.7, roughness: 0.25, emissive: 0x553b00 })
    );
    anvil.position.set(0, 2.0, 0);
    bench.add(anvil);
    bench.position.set(R.cx + 5, baseY + 0.25, R.cz - 4);
    group.add(bench);

    // Warm campfire
    const fire = new THREE.Mesh(
      new THREE.ConeGeometry(0.95, 2.1, 6),
      new THREE.MeshStandardMaterial({ color: 0xff7b24, emissive: 0xff4d00 })
    );
    fire.position.set(R.cx, baseY + 1.2, R.cz);
    group.add(fire);
    const fireLight = new THREE.PointLight(0xffa447, 1.8, 35);
    fireLight.position.set(R.cx, baseY + 3.2, R.cz);
    group.add(fireLight);

    scene.add(group);
    return { group, fire };
  }

  // Build Floating Sky Island (하늘섬) + Rainbow Cloud Bridge!
  function createSkyIsland(scene) {
    const R = window.GameData.REGIONS.sky;
    const group = new THREE.Group();

    // Floating inverted cone island rock + lush golden-turquoise top
    const topDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(R.radius, R.radius * 0.85, 3.2, 24),
      new THREE.MeshStandardMaterial({ color: 0x69e0c8, roughness: 0.65 })
    );
    topDisc.position.set(R.cx, R.skyY - 1.2, R.cz);
    topDisc.receiveShadow = true;
    group.add(topDisc);

    const underRock = new THREE.Mesh(
      new THREE.ConeGeometry(R.radius * 0.86, 18, 14),
      new THREE.MeshStandardMaterial({ color: 0x90a3b8, roughness: 0.9 })
    );
    underRock.rotation.x = Math.PI;
    underRock.position.set(R.cx, R.skyY - 11.5, R.cz);
    group.add(underRock);

    // Golden Temple Pillars on Sky Island
    const pillarMat = new THREE.MeshStandardMaterial({
      color: 0xfff2c2,
      emissive: 0x3b2c00,
      roughness: 0.4
    });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.1, 8.5, 8), pillarMat);
      p.position.set(R.cx + Math.cos(a) * 14, R.skyY + 4.5, R.cz + Math.sin(a) * 14);
      group.add(p);
    }

    // Fluffy Clouds around Sky Island
    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const r = R.radius + 3 + (i % 3) * 4;
      const cl = new THREE.Mesh(new THREE.DodecahedronGeometry(4.5 + (i % 3) * 1.4, 1), cloudMat);
      cl.position.set(R.cx + Math.cos(a) * r, R.skyY - 4 - (i % 2) * 3, R.cz + Math.sin(a) * r);
      cl.scale.set(1.4, 0.7, 1.2);
      group.add(cl);
    }

    // Ascending Rainbow Wind Bridge from Miner's Paradise to Sky Island!
    const steps = 22;
    const rainbowColors = [0xff5e7e, 0xff9f43, 0xffe047, 0x4ef09c, 0x4cc9ff, 0x9d75ff];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const bx = SKY_BRIDGE.x0 + (SKY_BRIDGE.x1 - SKY_BRIDGE.x0) * t;
      const bz = SKY_BRIDGE.z0 + (SKY_BRIDGE.z1 - SKY_BRIDGE.z0) * t;
      const by = SKY_BRIDGE.y0 + (SKY_BRIDGE.y1 - SKY_BRIDGE.y0) * t + Math.sin(t * Math.PI) * 1.4;
      const plank = new THREE.Mesh(
        new THREE.BoxGeometry(6.8, 0.7, 3.6),
        new THREE.MeshStandardMaterial({
          color: rainbowColors[i % rainbowColors.length],
          emissive: rainbowColors[i % rainbowColors.length],
          emissiveIntensity: 0.32,
          roughness: 0.35
        })
      );
      plank.position.set(bx, by - 0.35, bz);
      plank.rotation.y = Math.atan2(SKY_BRIDGE.x1 - SKY_BRIDGE.x0, SKY_BRIDGE.z1 - SKY_BRIDGE.z0);
      group.add(plank);
    }

    scene.add(group);
    return group;
  }

  // Build Whale Island (고래섬) + Water Spout + Wooden Pier Bridge!
  function createWhaleIsland(scene) {
    const R = window.GameData.REGIONS.whale;
    const group = new THREE.Group();
    const baseY = getBaseTerrainHeight(R.cx, R.cz);

    // Giant Whale Tail Fluke at western tip!
    const tailMat = new THREE.MeshStandardMaterial({ color: 0x2f7ec2, roughness: 0.65 });
    [-1, 1].forEach(side => {
      const fluke = new THREE.Mesh(new THREE.BoxGeometry(10, 2.2, 8), tailMat);
      fluke.position.set(R.cx - 29, 6.5, R.cz + side * 5.2);
      fluke.rotation.z = 0.55;
      fluke.rotation.y = side * 0.45;
      group.add(fluke);
    });

    // Animated Water Spout Geyser on Whale's back!
    const spoutGroup = new THREE.Group();
    spoutGroup.position.set(R.cx + 4, baseY + 0.5, R.cz);
    const col = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 2.0, 14, 10),
      new THREE.MeshStandardMaterial({
        color: 0x99ecff,
        emissive: 0x2688b8,
        transparent: true,
        opacity: 0.75
      })
    );
    col.position.y = 7;
    spoutGroup.add(col);
    const splash = new THREE.Mesh(
      new THREE.DodecahedronGeometry(3.4, 1),
      new THREE.MeshStandardMaterial({ color: 0xd9faff, transparent: true, opacity: 0.85 })
    );
    splash.position.y = 14.2;
    spoutGroup.add(splash);
    group.add(spoutGroup);

    // Wooden Pier Bridge connecting continent west coast to Whale Island!
    const pierLen = Math.abs(WHALE_BRIDGE.x1 - WHALE_BRIDGE.x0);
    const pier = new THREE.Mesh(
      new THREE.BoxGeometry(pierLen + 4, 0.7, WHALE_BRIDGE.halfWidth * 1.9),
      new THREE.MeshStandardMaterial({ color: 0x8f5c30, roughness: 0.85 })
    );
    pier.position.set((WHALE_BRIDGE.x0 + WHALE_BRIDGE.x1) / 2, WHALE_BRIDGE.y - 0.35, WHALE_BRIDGE.z);
    pier.receiveShadow = true;
    group.add(pier);

    for (let x = WHALE_BRIDGE.x1; x <= WHALE_BRIDGE.x0; x += 6) {
      [-3.4, 3.4].forEach(offZ => {
        const post = new THREE.Mesh(
          new THREE.CylinderGeometry(0.28, 0.32, 6, 6),
          new THREE.MeshStandardMaterial({ color: 0x5c381a })
        );
        post.position.set(x, 0.8, WHALE_BRIDGE.z + offZ);
        group.add(post);
      });
    }

    scene.add(group);
    return { group, spoutGroup };
  }

  // Build Biome Props (Radiation barrels/crystals, Miner arches, Birds nests/rings, Monsters magma/ribs)
  function createBiomeProps(scene) {
    const R = window.GameData.REGIONS;
    const group = new THREE.Group();
    const animatedProps = [];

    // 1. Radiation Zone: glowing neon barrels & crystal spires
    const radMat = new THREE.MeshStandardMaterial({ color: 0x7bff2e, emissive: 0x329c00, roughness: 0.3 });
    const barrelMat = new THREE.MeshStandardMaterial({ color: 0xd4b820, roughness: 0.5 });
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const dist = 7 + (i % 3) * 8.5;
      const px = R.radiation.cx + Math.cos(a) * dist;
      const pz = R.radiation.cz + Math.sin(a) * dist;
      const py = getBaseTerrainHeight(px, pz);
      if (py < 0.8) continue;

      if (i % 2 === 0) {
        const spire = new THREE.Mesh(new THREE.ConeGeometry(1.3, 6.2, 5), radMat);
        spire.position.set(px, py + 2.8, pz);
        spire.rotation.z = (i % 3 - 1) * 0.18;
        group.add(spire);
      } else {
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 2.3, 10), barrelMat);
        barrel.position.set(px, py + 1.15, pz);
        group.add(barrel);
        const puddle = new THREE.Mesh(new THREE.CircleGeometry(2.1, 10), radMat);
        puddle.rotation.x = -Math.PI / 2;
        puddle.position.set(px, py + 0.08, pz);
        group.add(puddle);
      }
    }

    // 2. Miner's Paradise: giant rock pillars & glowing mining lanterns
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x7d6b58, roughness: 0.92 });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const px = R.miner.cx + Math.cos(a) * (24 + (i % 3) * 14);
      const pz = R.miner.cz + Math.sin(a) * (18 + (i % 2) * 14);
      const py = getBaseTerrainHeight(px, pz);
      if (py < 1.2) continue;
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(3.2 + (i % 3) * 1.4, 0), rockMat);
      rock.position.set(px, py + 1.8, pz);
      rock.scale.set(1.2, 1.6, 1.0);
      group.add(rock);
    }

    // 3. Birds' Paradise: glowing wind rings & tall spires
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0x99f2ff,
      emissive: 0x2ea8d9,
      roughness: 0.25
    });
    for (let i = 0; i < 5; i++) {
      const px = R.birds.cx - 20 + i * 13;
      const pz = R.birds.cz - 12 + (i % 2) * 24;
      const py = getBaseTerrainHeight(px, pz);
      if (py < 1.5) continue;
      const windRing = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.35, 8, 22), ringMat);
      windRing.position.set(px, py + 7.5 + (i % 2) * 3, pz);
      group.add(windRing);
      animatedProps.push({ mesh: windRing, type: 'spin' });
    }

    // 4. Monsters' Paradise: volcanic obsidian spikes, glowing magma pools & giant bones
    const obsMat = new THREE.MeshStandardMaterial({ color: 0x2c2233, roughness: 0.85 });
    const magmaMat = new THREE.MeshStandardMaterial({ color: 0xff5a1f, emissive: 0xd93200, roughness: 0.3 });
    const boneMat = new THREE.MeshStandardMaterial({ color: 0xeae2cf, roughness: 0.8 });

    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const px = R.monsters.cx + Math.cos(a) * (18 + (i % 3) * 12);
      const pz = R.monsters.cz + Math.sin(a) * (18 + (i % 2) * 12);
      const py = getBaseTerrainHeight(px, pz);
      if (py < 1.2) continue;

      if (i % 3 === 0) {
        const magma = new THREE.Mesh(new THREE.CircleGeometry(4.2, 12), magmaMat);
        magma.rotation.x = -Math.PI / 2;
        magma.position.set(px, py + 0.08, pz);
        group.add(magma);
      } else {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(2.1, 8.5, 5), obsMat);
        spike.position.set(px, py + 4, pz);
        group.add(spike);
      }
    }
    // Giant ancient monster ribcage landmark!
    for (let i = 0; i < 5; i++) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(5.5, 0.55, 7, 14, Math.PI), boneMat);
      const rx = R.monsters.cx - 8 + i * 4.2;
      const rz = R.monsters.cz + 14;
      rib.position.set(rx, getBaseTerrainHeight(rx, rz) - 0.5, rz);
      rib.rotation.y = Math.PI / 2;
      group.add(rib);
    }

    // 5. Lush trees across World Tree, Village, Birds & Monsters edges
    const treeSpots = [
      // World tree perimeter
      [-26, 2], [26, 4], [-22, 26], [24, 24], [-18, -18], [20, -16],
      [-34, 14], [34, 16], [0, 38], [-12, 34], [14, 34],
      // Village perimeter
      [-22, -135], [22, -135], [-18, -156], [18, -154], [0, -162],
      // Birds' Paradise golden-green trees
      [-85, 82], [-50, 112], [-90, 110], [-42, 75], [-74, 128],
      // Jungle trees (무인도 대탐험 vibe!)
      [42, 72], [95, 75], [52, 124], [98, 112], [65, 62]
    ];
    treeSpots.forEach(([tx, tz], idx) => {
      const ty = getBaseTerrainHeight(tx, tz);
      if (ty > 1.2) {
        const leaf = tz > 60 && tx < 0 ? 0x9cd948 : (tz > 60 ? 0x267a48 : 0x34b864);
        group.add(createTree(tx, ty, tz, 0.95 + (idx % 3) * 0.25, leaf));
      }
    });

    scene.add(group);
    return { group, animatedProps };
  }

  // Spawn Sparkling 3D Ore Nodes across the map (Rich Gold in Miner's Paradise & Sky Island!)
  function spawnOres(scene) {
    const ores = [];
    const O = window.GameData.ORES;
    const R = window.GameData.REGIONS;

    function addOre(typeKey, x, z, forcedY = null) {
      const def = O[typeKey];
      const y = forcedY !== null ? forcedY : getBaseTerrainHeight(x, z);
      if (y < 0.8) return;

      const group = new THREE.Group();
      const baseRock = new THREE.Mesh(
        new THREE.DodecahedronGeometry(1.55, 0),
        new THREE.MeshStandardMaterial({ color: 0x5c6066, roughness: 0.9 })
      );
      baseRock.position.y = 0.9;
      baseRock.scale.set(1.15, 0.8, 1.1);
      baseRock.castShadow = true;
      group.add(baseRock);

      // Metallic / crystal ore veins protruding from the rock!
      const crystalMat = new THREE.MeshStandardMaterial({
        color: def.color,
        emissive: def.emissive,
        metalness: typeKey === 'gold' || typeKey === 'iron' || typeKey === 'copper' ? 0.72 : 0.25,
        roughness: typeKey === 'gold' || typeKey === 'diamond' ? 0.18 : 0.4
      });

      const count = typeKey === 'gold' || typeKey === 'diamond' ? 5 : 4;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + 0.3;
        const crystal = new THREE.Mesh(
          typeKey === 'diamond' || typeKey === 'radium'
            ? new THREE.OctahedronGeometry(0.65, 0)
            : new THREE.DodecahedronGeometry(0.62, 0),
          crystalMat
        );
        crystal.position.set(Math.cos(a) * 0.95, 1.35 + (i % 2) * 0.45, Math.sin(a) * 0.95);
        crystal.rotation.set(i * 0.7, a, 0.4);
        group.add(crystal);
      }

      // Extra golden top crown so Gold ores really gleam!
      if (typeKey === 'gold') {
        const crown = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 0), crystalMat);
        crown.position.y = 2.05;
        group.add(crown);
      }

      group.position.set(x, y, z);
      scene.add(group);

      ores.push({
        id: 'ore_' + ores.length,
        type: typeKey,
        def,
        x, y, z,
        hp: def.hp,
        maxHp: def.hp,
        mesh: group,
        respawnTimer: 0,
        shakeTimer: 0
      });
    }

    // 1. Starter ores near Village south edge so player can mine right away!
    addOre('stone', -10, -118);
    addOre('copper', 10, -118);
    addOre('iron', -4, -110);
    addOre('gold', 14, -110);

    // 2. 광부의 천국 (Miner's Paradise): packed with Stone, Copper, Iron, GOLD, Diamond!
    const minerPlan = [
      'gold', 'gold', 'gold', 'gold', 'gold', 'gold', 'gold', 'gold',
      'iron', 'iron', 'iron', 'iron', 'iron', 'iron',
      'copper', 'copper', 'copper', 'copper', 'copper',
      'stone', 'stone', 'stone', 'stone',
      'diamond', 'diamond', 'diamond', 'diamond'
    ];
    minerPlan.forEach((tk, i) => {
      const a = i * 2.39996; // golden angle spiral
      const rad = 10 + Math.sqrt(i / minerPlan.length) * 46;
      const ox = R.miner.cx + Math.cos(a) * rad;
      const oz = R.miner.cz + Math.sin(a) * (rad * 0.78);
      addOre(tk, ox, oz);
    });

    // 3. 방사능 지역: Radium crystals + Gold!
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const r = 9 + (i % 3) * 7;
      addOre(i % 3 === 0 ? 'gold' : 'radium', R.radiation.cx + Math.cos(a) * r, R.radiation.cz + Math.sin(a) * r);
    }

    // 4. 하늘섬 (Sky Island): Pure Gold & Diamond veins!
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const r = 8 + (i % 2) * 8;
      addOre(i % 3 === 0 ? 'diamond' : 'gold', R.sky.cx + Math.cos(a) * r, R.sky.cz + Math.sin(a) * r, R.sky.skyY + 0.5);
    }

    // 5. 고래섬 (Whale Island): Gold & Diamond!
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      addOre(i % 2 === 0 ? 'gold' : 'diamond', R.whale.cx + Math.cos(a) * 14, R.whale.cz + Math.sin(a) * 9);
    }

    // 6. Scattered ores in World Tree, Birds' & Monsters' Paradise
    const extra = [
      ['gold', -30, 12], ['diamond', 30, 14],
      ['gold', -62, 76], ['iron', -84, 92], ['copper', -52, 108],
      ['gold', 62, 78], ['diamond', 86, 106], ['iron', 55, 112], ['gold', 90, 82]
    ];
    extra.forEach(([tk, ox, oz]) => addOre(tk, ox, oz));

    // 7. World Tree Interior Sanctum Treasure Ores (Pure Gold & Diamonds inside the secret portal!)
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.5;
      addOre(i % 2 === 0 ? 'gold' : 'diamond', TREE_INTERIOR.cx + Math.cos(a) * 12, TREE_INTERIOR.cz + Math.sin(a) * 12, TREE_INTERIOR.y);
    }

    return ores;
  }

  // Build Complete 3D World
  function build(scene) {
    // 1. Terrain Mesh with Vertex Colors
    const geo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, SEGMENTS, SEGMENTS);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = [];
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const h = getBaseTerrainHeight(x, z);
      pos.setY(i, h);
      const col = getBiomeColor(x, z, h);
      colors.push(col.r, col.g, col.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const terrain = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0.04 })
    );
    terrain.receiveShadow = true;
    scene.add(terrain);

    // 2. Sparkling Animated Ocean
    const oceanGeo = new THREE.PlaneGeometry(760, 760, 48, 48);
    oceanGeo.rotateX(-Math.PI / 2);
    const ocean = new THREE.Mesh(
      oceanGeo,
      new THREE.MeshStandardMaterial({
        color: 0x1a82c4,
        emissive: 0x062742,
        roughness: 0.22,
        metalness: 0.15,
        transparent: true,
        opacity: 0.88
      })
    );
    ocean.position.y = 0.0;
    scene.add(ocean);

    // 3. Landmarks
    const worldTree = createWorldTree(scene);
    const village = createVillage(scene);
    const skyIsland = createSkyIsland(scene);
    const whaleIsland = createWhaleIsland(scene);
    const props = createBiomeProps(scene);
    const ores = spawnOres(scene);

    return {
      terrain,
      ocean,
      worldTree,
      village,
      skyIsland,
      whaleIsland,
      animatedProps: props.animatedProps,
      ores
    };
  }

  return {
    WORLD_SIZE,
    TREE_INTERIOR,
    getBaseTerrainHeight,
    getWalkableHeight,
    getRegionAt,
    build
  };
})();
