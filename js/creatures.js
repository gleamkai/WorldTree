// Procedural 3D Models & Animations for Player, Blueprint Bosses, and All Monsters
window.GameCreatures = (function () {
  function mat(color, opts = {}) {
    return new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.65, metalness: 0.1 }, opts));
  }

  // Player Character with swinging pickaxe, optional Sky Wings, and Rad-Suit Visor
  function createPlayerMesh() {
    const group = new THREE.Group();

    const body = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.35, 0.72), mat(0x2b82e6));
    body.position.y = 1.45;
    body.castShadow = true;
    group.add(body);

    // Backpack
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.0, 0.45), mat(0xd9862b));
    pack.position.set(0, 1.5, -0.52);
    group.add(pack);

    // Head + Explorer Hat
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.92, 0.92), mat(0xffd7b0));
    head.position.y = 2.6;
    head.castShadow = true;
    group.add(head);

    const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.9, 0.14, 12), mat(0xc44b32));
    hatBrim.position.y = 3.06;
    group.add(hatBrim);
    const hatTop = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 0.48, 10), mat(0xc44b32));
    hatTop.position.y = 3.32;
    group.add(hatTop);

    // Eyes
    [-0.22, 0.22].forEach(ex => {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.08), mat(0x1b2430));
      eye.position.set(ex, 2.66, 0.46);
      group.add(eye);
    });

    // Optional Rad-Suit Glowing Visor
    const radVisor = new THREE.Mesh(
      new THREE.BoxGeometry(0.98, 0.45, 0.24),
      mat(0x88ff4d, { emissive: 0x33b800, transparent: true, opacity: 0.8 })
    );
    radVisor.position.set(0, 2.66, 0.46);
    radVisor.visible = false;
    group.add(radVisor);

    // Legs
    const legGeo = new THREE.BoxGeometry(0.4, 0.85, 0.42);
    const leftLeg = new THREE.Mesh(legGeo, mat(0x2d3c54));
    leftLeg.position.set(-0.28, 0.44, 0);
    const rightLeg = new THREE.Mesh(legGeo, mat(0x2d3c54));
    rightLeg.position.set(0.28, 0.44, 0);
    group.add(leftLeg, rightLeg);

    // Arms + Pickaxe in Right Arm
    const leftArm = new THREE.Group();
    leftArm.position.set(-0.74, 1.95, 0);
    const lMesh = new THREE.Mesh(new THREE.BoxGeometry(0.34, 1.0, 0.36), mat(0x2b82e6));
    lMesh.position.y = -0.4;
    leftArm.add(lMesh);
    group.add(leftArm);

    const rightArm = new THREE.Group();
    rightArm.position.set(0.74, 1.95, 0);
    const rMesh = new THREE.Mesh(new THREE.BoxGeometry(0.34, 1.0, 0.36), mat(0x2b82e6));
    rMesh.position.y = -0.4;
    rightArm.add(rMesh);

    const pickaxe = new THREE.Group();
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.6, 6), mat(0x7d4c24));
    handle.rotation.x = Math.PI / 2;
    handle.position.set(0, -0.78, 0.6);
    pickaxe.add(handle);
    const headPick = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.2, 0.25),
      mat(0xc2d0de, { metalness: 0.7, roughness: 0.25 })
    );
    headPick.position.set(0, -0.78, 1.32);
    pickaxe.add(headPick);
    rightArm.add(pickaxe);

    // 3D Sci-Fi Explorer Gun in Right Arm!
    const gun = new THREE.Group();
    const gunBodyMat = mat(0x3b4d66, { metalness: 0.65, roughness: 0.28 });
    const gunCoreMat = mat(0x5ceeff, { emissive: 0x5ceeff, emissiveIntensity: 0.6, roughness: 0.2 });
    const gunReceiver = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 1.15), gunBodyMat);
    gunReceiver.position.set(0, -0.68, 0.58);
    gun.add(gunReceiver);
    const gunBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.85, 8), gunBodyMat);
    gunBarrel.rotation.x = Math.PI / 2;
    gunBarrel.position.set(0, -0.63, 1.38);
    gun.add(gunBarrel);
    const gunCore = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.65), gunCoreMat);
    gunCore.position.set(0, -0.62, 0.68);
    gun.add(gunCore);
    const muzzleFlash = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xfff59e })
    );
    muzzleFlash.position.set(0, -0.63, 1.9);
    muzzleFlash.visible = false;
    gun.add(muzzleFlash);
    gun.visible = false;
    rightArm.add(gun);

    group.add(rightArm);

    // Optional Golden Sky Wings!
    const wings = new THREE.Group();
    const wingMat = mat(0xffd84d, { emissive: 0x6b4700, roughness: 0.3 });
    const leftWing = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.85, 0.14), wingMat);
    leftWing.position.set(-1.1, 1.85, -0.7);
    leftWing.rotation.y = 0.35;
    const rightWing = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.85, 0.14), wingMat);
    rightWing.position.set(1.1, 1.85, -0.7);
    rightWing.rotation.y = -0.35;
    wings.add(leftWing, rightWing);
    wings.visible = false;
    group.add(wings);

    return {
      group,
      headPick,
      wings,
      radVisor,
      animate(t, moveSpeed, swingTimer, hasGoldTools, hasWings, hasRadSuit, activeTool, gunDef, muzzleTimer) {
        radVisor.visible = !!hasRadSuit;
        wings.visible = !!hasWings;
        headPick.material.color.setHex(hasGoldTools ? 0xffd22e : 0xc2d0de);
        headPick.material.emissive.setHex(hasGoldTools ? 0x6e4d00 : 0x000000);

        const holdingGun = activeTool === 'gun';
        pickaxe.visible = !holdingGun;
        gun.visible = holdingGun;
        if (holdingGun && gunDef) {
          gunBodyMat.color.setHex(gunDef.bodyColor);
          gunCoreMat.color.setHex(gunDef.accentColor);
          gunCoreMat.emissive.setHex(gunDef.accentColor);
          muzzleFlash.material.color.setHex(gunDef.bulletColor);
          muzzleFlash.visible = muzzleTimer > 0;
        }

        const walkAmp = Math.min(1, moveSpeed / 8) * 0.65;
        leftLeg.rotation.x = Math.sin(t * 10) * walkAmp;
        rightLeg.rotation.x = -Math.sin(t * 10) * walkAmp;
        leftArm.rotation.x = -Math.sin(t * 10) * walkAmp * 0.8;

        if (holdingGun) {
          // Aim gun straight forward with crisp recoil kick!
          rightArm.rotation.x = -1.42 - (muzzleTimer > 0 ? muzzleTimer * 2.2 : 0);
        } else if (swingTimer > 0) {
          rightArm.rotation.x = -1.6 + Math.sin(swingTimer * 18) * 1.4;
        } else {
          rightArm.rotation.x = Math.sin(t * 10) * walkAmp * 0.6;
        }

        if (hasWings) {
          const flap = Math.sin(t * 9) * 0.38;
          leftWing.rotation.z = 0.25 + flap;
          rightWing.rotation.z = -0.25 - flap;
        }
      }
    };
  }

  // First-person weapon viewmodel attached to the camera when in 1st-person mode!
  function createFirstPersonWeapon() {
    const root = new THREE.Group();
    root.position.set(0.46, -0.36, -0.82);

    const gun = new THREE.Group();
    const bodyMat = mat(0x3b4d66, { metalness: 0.65, roughness: 0.25 });
    const coreMat = mat(0x5ceeff, { emissive: 0x5ceeff, emissiveIntensity: 0.7, roughness: 0.2 });
    const rec = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.19, 0.66), bodyMat);
    gun.add(rec);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.52, 8), bodyMat);
    bar.rotation.x = Math.PI / 2;
    bar.position.set(0, 0.03, -0.5);
    gun.add(bar);
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.38), coreMat);
    core.position.set(0, 0.04, -0.05);
    gun.add(core);
    const flash = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xfff59e })
    );
    flash.position.set(0, 0.03, -0.82);
    flash.visible = false;
    gun.add(flash);

    const pick = new THREE.Group();
    const hdl = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.72, 6), mat(0x7d4c24));
    hdl.position.set(0, -0.05, 0);
    hdl.rotation.x = -0.35;
    pick.add(hdl);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.09, 0.11), mat(0xc2d0de, { metalness: 0.7, roughness: 0.25 }));
    head.position.set(0, 0.26, -0.14);
    pick.add(head);

    root.add(gun, pick);
    root.visible = false;

    return {
      group: root,
      update(visible, activeTool, gunDef, hasGoldTools, swingTimer, muzzleTimer, t, moving) {
        root.visible = !!visible;
        if (!visible) return;
        const isGun = activeTool === 'gun';
        gun.visible = isGun;
        pick.visible = !isGun;

        const bob = moving ? Math.sin(t * 11) * 0.025 : Math.sin(t * 2.2) * 0.008;
        if (isGun) {
          if (gunDef) {
            bodyMat.color.setHex(gunDef.bodyColor);
            coreMat.color.setHex(gunDef.accentColor);
            coreMat.emissive.setHex(gunDef.accentColor);
            flash.material.color.setHex(gunDef.bulletColor);
          }
          flash.visible = muzzleTimer > 0;
          root.position.set(0.44, -0.34 + bob, -0.8 + (muzzleTimer > 0 ? muzzleTimer * 0.9 : 0));
          root.rotation.set(muzzleTimer > 0 ? muzzleTimer * 1.1 : 0, 0, 0);
        } else {
          head.material.color.setHex(hasGoldTools ? 0xffd22e : 0xc2d0de);
          head.material.emissive.setHex(hasGoldTools ? 0x6e4d00 : 0x000000);
          root.position.set(0.48, -0.36 + bob, -0.78);
          root.rotation.set(swingTimer > 0 ? -Math.sin(swingTimer * 16) * 0.95 : 0, 0, 0);
        }
      }
    };
  }

  // ==================== BLUEPRINT BOSS 1: 심연 레비아탄 (괴물의 천국 보스) ====================
  // Matches the user's top-right sketch: horned angular snout, jagged white teeth, finned head crest,
  // long sinuous segmented body with side gill marks, and broad paddle tail!
  function buildLeviathan(def) {
    const root = new THREE.Group();
    const mainMat = mat(def.color, { roughness: 0.4, metalness: 0.2 });
    const accentMat = mat(def.accent, { emissive: 0x0e6e7d, roughness: 0.3 });
    const toothMat = mat(0xffffff, { roughness: 0.2 });

    // Head Group
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 2.2, 3.6);

    const skull = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.5, 2.8), mainMat);
    headGroup.add(skull);

    // Sharp angular snout horn (from sketch!)
    const snoutHorn = new THREE.Mesh(new THREE.ConeGeometry(0.65, 1.6, 4), accentMat);
    snoutHorn.position.set(0, 0.9, 1.35);
    snoutHorn.rotation.x = 0.45;
    headGroup.add(snoutHorn);

    // Head Crest Fin behind skull (from sketch!)
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.95, 2.4, 4), accentMat);
    crest.position.set(0, 1.35, -0.9);
    crest.rotation.x = -0.5;
    headGroup.add(crest);

    // Lower jaw + Jagged Teeth!
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.55, 2.5), mainMat);
    jaw.position.set(0, -0.85, 0.2);
    headGroup.add(jaw);

    for (let i = 0; i < 4; i++) {
      [-0.65, 0.65].forEach(tx => {
        const upTooth = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.5, 4), toothMat);
        upTooth.position.set(tx, -0.5, 1.1 - i * 0.55);
        upTooth.rotation.x = Math.PI;
        headGroup.add(upTooth);
        const lowTooth = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.42, 4), toothMat);
        lowTooth.position.set(tx * 0.9, -0.5, 0.9 - i * 0.55);
        headGroup.add(lowTooth);
      });
    }

    // Glowing Eyes
    [-0.95, 0.95].forEach(ex => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), mat(0xffe44d, { emissive: 0xffa200 }));
      eye.position.set(ex, 0.35, 0.5);
      headGroup.add(eye);
    });
    root.add(headGroup);

    // 11 Sinuous Body Segments with side gill/scale bars + Paddle Tail!
    const segments = [];
    for (let i = 0; i < 11; i++) {
      const seg = new THREE.Group();
      const radius = 1.08 * (1 - i * 0.055);
      const body = new THREE.Mesh(new THREE.SphereGeometry(radius, 10, 8), mainMat);
      body.scale.set(1.0, 0.92, 1.35);
      body.castShadow = true;
      seg.add(body);

      // Gill / scale stripe accents (matching sketch marks!)
      if (i % 2 === 1) {
        [-radius * 0.95, radius * 0.95].forEach(gx => {
          const gill = new THREE.Mesh(new THREE.BoxGeometry(0.14, radius * 0.9, 0.2), accentMat);
          gill.position.set(gx, 0.1, 0);
          seg.add(gill);
        });
      }
      seg.position.set(0, 1.8, 1.9 - i * 1.45);
      root.add(seg);
      segments.push(seg);
    }

    // Broad Paddle Tail (from sketch!)
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.35, 2.2, 3.0), accentMat);
    tail.position.set(0, 1.8, 1.9 - 11 * 1.45 - 1.0);
    root.add(tail);

    return {
      group: root,
      animate(dt, t, speed) {
        const waveSpeed = 4.2 + speed * 0.25;
        headGroup.position.x = Math.sin(t * waveSpeed) * 0.65;
        headGroup.position.y = 2.3 + Math.cos(t * waveSpeed * 0.7) * 0.35;
        jaw.rotation.x = 0.15 + Math.abs(Math.sin(t * 3.5)) * 0.32;
        segments.forEach((seg, idx) => {
          const phase = t * waveSpeed - (idx + 1) * 0.55;
          seg.position.x = Math.sin(phase) * (0.9 + idx * 0.09);
          seg.position.y = 1.8 + Math.cos(phase * 0.8) * 0.35;
        });
        const tp = t * waveSpeed - 12 * 0.55;
        tail.position.x = Math.sin(tp) * 1.9;
        tail.rotation.y = Math.cos(tp) * 0.5;
      }
    };
  }

  // ==================== BLUEPRINT BOSS 2: 괴장어 (해안 특수 보스) ====================
  // Matches the user's bottom-left sketch labeled "괴장어":
  // Giant sharp triangular dorsal head-crest, toothy snapping mouth, long sinuous eel body!
  function buildGwaejangeo(def) {
    const root = new THREE.Group();
    const mainMat = mat(def.color, { roughness: 0.45 });
    const crestMat = mat(def.accent, { emissive: 0x7a4c00, roughness: 0.3 });
    const toothMat = mat(0xffffff);

    const head = new THREE.Group();
    head.position.set(0, 2.0, 3.2);

    const skull = new THREE.Mesh(new THREE.ConeGeometry(1.2, 2.6, 5), mainMat);
    skull.rotation.x = Math.PI / 2;
    head.add(skull);

    // Signature HUGE triangular crest on head (exact match to "괴장어" drawing!)
    const bigTri = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.9, 3), crestMat);
    bigTri.position.set(0, 1.55, 0.35);
    bigTri.rotation.x = 0.25;
    head.add(bigTri);

    const jaw = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.45, 2.2), mainMat);
    jaw.position.set(0, -0.75, 0.35);
    head.add(jaw);

    for (let i = 0; i < 4; i++) {
      [-0.4, 0.4].forEach(tx => {
        const tMesh = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.45, 4), toothMat);
        tMesh.position.set(tx, -0.45, 1.1 - i * 0.48);
        tMesh.rotation.x = Math.PI;
        head.add(tMesh);
      });
    }

    [-0.65, 0.65].forEach(ex => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), mat(0xff385c, { emissive: 0xb80028 }));
      eye.position.set(ex, 0.25, 0.15);
      head.add(eye);
    });
    root.add(head);

    const segs = [];
    for (let i = 0; i < 9; i++) {
      const r = 0.85 * (1 - i * 0.065);
      const seg = new THREE.Mesh(new THREE.SphereGeometry(r, 9, 8), mainMat);
      seg.scale.set(0.95, 0.95, 1.55);
      seg.position.set(0, 1.6, 1.6 - i * 1.35);
      seg.castShadow = true;
      root.add(seg);
      segs.push(seg);
    }

    return {
      group: root,
      animate(dt, t, speed) {
        const w = 5.0 + speed * 0.25;
        head.position.x = Math.sin(t * w) * 0.7;
        jaw.rotation.x = 0.2 + Math.abs(Math.sin(t * 4.2)) * 0.35;
        segs.forEach((s, idx) => {
          const p = t * w - (idx + 1) * 0.62;
          s.position.x = Math.sin(p) * (0.95 + idx * 0.1);
          s.position.y = 1.55 + Math.sin(p * 1.2) * 0.3;
        });
      }
    };
  }

  // ==================== BLUEPRINT BOSS 3: 천공의 제왕 (새들의 천국 보스) ====================
  // Matches the user's bottom-right sketch: sharp angular spiky wings, long dramatic spear-wing/beak,
  // and 3 dangling clawed talons!
  function buildSkyBoss(def) {
    const root = new THREE.Group();
    const mainMat = mat(def.color, { roughness: 0.42 });
    const goldMat = mat(def.accent, { emissive: 0x704a00, roughness: 0.28 });
    const talonMat = mat(0x2d2438, { roughness: 0.5 });

    const body = new THREE.Group();
    body.position.y = 4.2;

    // Sleek angular raptor torso
    const torso = new THREE.Mesh(new THREE.ConeGeometry(1.35, 3.8, 5), mainMat);
    torso.rotation.x = Math.PI / 2;
    torso.castShadow = true;
    body.add(torso);

    // Long sharp spear-beak + spiky head crown (matching sketch!)
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.55, 3.4, 4), goldMat);
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 0.2, 3.1);
    body.add(beak);

    const crown = new THREE.Mesh(new THREE.ConeGeometry(0.65, 2.2, 4), goldMat);
    crown.position.set(0, 1.45, 0.8);
    crown.rotation.x = -0.35;
    body.add(crown);

    [-0.55, 0.55].forEach(ex => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), mat(0x7bfffa, { emissive: 0x00c8ff }));
      eye.position.set(ex, 0.45, 1.3);
      body.add(eye);
    });

    // Dramatic Multi-Spiked Wings (from sketch!)
    const leftWing = new THREE.Group();
    const rightWing = new THREE.Group();
    const wingSpecs = [
      [2.6, 0.18, 1.3, 0, 0, 0.1],
      [2.1, 0.16, 0.85, 0.6, 0.25, 0.45],
      [1.8, 0.15, 0.75, -0.5, -0.2, -0.35]
    ];
    wingSpecs.forEach(([sx, sy, sz, oz, oy, rz], idx) => {
      const wm = idx === 0 ? mainMat : goldMat;
      const lw = new THREE.Mesh(new THREE.ConeGeometry(sz, sx * 2.1, 4), wm);
      lw.rotation.z = Math.PI / 2 + rz;
      lw.position.set(-sx * 0.95, oy, oz);
      leftWing.add(lw);

      const rw = new THREE.Mesh(new THREE.ConeGeometry(sz, sx * 2.1, 4), wm);
      rw.rotation.z = -Math.PI / 2 - rz;
      rw.position.set(sx * 0.95, oy, oz);
      rightWing.add(rw);
    });
    body.add(leftWing, rightWing);

    // 3 Dangling Articulated Clawed Talons (iconic detail from sketch!)
    const talons = [];
    [-0.75, 0, 0.75].forEach((tx, idx) => {
      const leg = new THREE.Group();
      leg.position.set(tx, -0.8, -0.4 + idx * 0.25);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 2.3, 6), talonMat);
      shaft.position.y = -1.15;
      leg.add(shaft);
      for (let c = -1; c <= 1; c++) {
        const claw = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.65, 4), goldMat);
        claw.position.set(c * 0.22, -2.35, 0.22);
        claw.rotation.x = 0.65;
        leg.add(claw);
      }
      body.add(leg);
      talons.push(leg);
    });

    root.add(body);

    return {
      group: root,
      animate(dt, t) {
        body.position.y = 4.2 + Math.sin(t * 3.8) * 0.65;
        const flap = Math.sin(t * 6.5) * 0.55;
        leftWing.rotation.z = flap;
        rightWing.rotation.z = -flap;
        talons.forEach((leg, i) => {
          leg.rotation.x = Math.sin(t * 4.5 + i) * 0.25;
        });
      }
    };
  }

  // ==================== BLUEPRINT BOSS 4: 그렌웰 (고래의 집 거대 고래!) ====================
  // Colossal deep-ocean royal-blue whale with glowing golden-cyan crown, huge pectoral fins,
  // articulated tail flukes, bioluminescent flank markings, and a tall sparkling water spout!
  function buildGrenwell(def) {
    const root = new THREE.Group();
    const bodyMat = mat(def.color, { roughness: 0.35, metalness: 0.15 });
    const bellyMat = mat(0xc9f2ff, { roughness: 0.5 });
    const glowMat = mat(def.accent, { emissive: 0x1bb8d9, emissiveIntensity: 0.55, roughness: 0.2 });
    const goldMat = mat(0xffd645, { emissive: 0x805500, metalness: 0.65, roughness: 0.22 });

    const body = new THREE.Group();
    body.position.y = 2.6;

    // Massive main whale torso + rounded giant forehead (melon)
    const torso = new THREE.Mesh(new THREE.SphereGeometry(2.1, 16, 12), bodyMat);
    torso.scale.set(1.05, 0.92, 1.95);
    torso.castShadow = true;
    body.add(torso);

    const head = new THREE.Mesh(new THREE.SphereGeometry(1.85, 14, 12), bodyMat);
    head.scale.set(1.02, 0.88, 1.25);
    head.position.set(0, 0.15, 2.7);
    head.castShadow = true;
    body.add(head);

    // Ribbed pale-blue belly & lower jaw
    const belly = new THREE.Mesh(new THREE.SphereGeometry(1.75, 12, 10), bellyMat);
    belly.scale.set(0.95, 0.58, 1.85);
    belly.position.set(0, -0.82, 0.4);
    body.add(belly);

    const jaw = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.55, 2.6), bellyMat);
    jaw.position.set(0, -0.95, 2.75);
    body.add(jaw);

    // Golden Crown Crest on Grenwell's Giant Forehead!
    const crown = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 0), goldMat);
    crown.scale.set(1.2, 0.85, 1.5);
    crown.position.set(0, 1.75, 2.65);
    body.add(crown);

    // Glowing Eyes + Bioluminescent Flank Runes
    [-1.65, 1.65].forEach(ex => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), goldMat);
      eye.position.set(ex, 0.12, 3.0);
      body.add(eye);
      for (let i = 0; i < 4; i++) {
        const spot = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 6), glowMat);
        spot.position.set(ex * 1.15, 0.25 + (i % 2) * 0.3, 1.4 - i * 1.15);
        body.add(spot);
      }
    });

    // Dorsal Fin
    const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.9, 4), bodyMat);
    dorsal.position.set(0, 2.0, -0.8);
    dorsal.rotation.x = -0.5;
    body.add(dorsal);

    // Huge Sweeping Pectoral Flippers!
    const leftFin = new THREE.Group();
    leftFin.position.set(-1.95, -0.45, 1.0);
    const lfMesh = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.28, 1.55), bodyMat);
    lfMesh.position.set(-1.45, 0, -0.2);
    lfMesh.rotation.y = 0.28;
    const lfGlow = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.32, 0.3), glowMat);
    lfGlow.position.set(-1.35, 0.02, 0.35);
    lfGlow.rotation.y = 0.28;
    leftFin.add(lfMesh, lfGlow);

    const rightFin = new THREE.Group();
    rightFin.position.set(1.95, -0.45, 1.0);
    const rfMesh = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.28, 1.55), bodyMat);
    rfMesh.position.set(1.45, 0, -0.2);
    rfMesh.rotation.y = -0.28;
    const rfGlow = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.32, 0.3), glowMat);
    rfGlow.position.set(1.35, 0.02, 0.35);
    rfGlow.rotation.y = -0.28;
    rightFin.add(rfMesh, rfGlow);
    body.add(leftFin, rightFin);

    // Tapered Tail Peduncle + Massive Wide Tail Flukes!
    const tailGroup = new THREE.Group();
    tailGroup.position.set(0, 0.1, -3.5);
    const tailMid = new THREE.Mesh(new THREE.ConeGeometry(1.25, 3.2, 8), bodyMat);
    tailMid.rotation.x = -Math.PI / 2;
    tailMid.position.z = -1.2;
    tailGroup.add(tailMid);

    [-1, 1].forEach(side => {
      const fluke = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.26, 1.6), bodyMat);
      fluke.position.set(side * 1.45, 0.05, -2.8);
      fluke.rotation.y = side * -0.35;
      tailGroup.add(fluke);
      const flukeEdge = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.3, 0.28), glowMat);
      flukeEdge.position.set(side * 1.35, 0.07, -3.45);
      flukeEdge.rotation.y = side * -0.35;
      tailGroup.add(flukeEdge);
    });
    body.add(tailGroup);

    // Animated Sparkling Water Spout from Blowhole!
    const spout = new THREE.Group();
    spout.position.set(0, 1.9, 1.45);
    const jet = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.12, 2.2, 8),
      mat(0xb8f8ff, { emissive: 0x3ad5ff, transparent: true, opacity: 0.78 })
    );
    jet.position.y = 1.1;
    const spray = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.65, 1),
      mat(0xe8fdff, { emissive: 0x62e5ff, transparent: true, opacity: 0.85 })
    );
    spray.position.y = 2.3;
    spout.add(jet, spray);
    body.add(spout);

    // ===== MYSTERIOUS WHALE RIDER STANDING ON TOP OF GRENWELL! (그렌웰을 탄 사람!) =====
    const rider = new THREE.Group();
    rider.position.set(0, 1.92, 0.45);

    // Golden Saddle Cushion on Grenwell's back
    const saddle = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.0, 0.22, 12), goldMat);
    rider.add(saddle);

    // Legs & Boots
    const legMat = mat(0x1f2f4d);
    [-0.18, 0.18].forEach(lx => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.58, 0.24), legMat);
      leg.position.set(lx, 0.36, 0);
      rider.add(leg);
    });

    // Heroic Ocean-Captain Tunic & Flowing Cape!
    const tunic = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.78, 0.42), mat(0x2867cc));
    tunic.position.y = 0.96;
    rider.add(tunic);

    const cape = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.92, 0.08), mat(0x38e5ff, { emissive: 0x0a6d85 }));
    cape.position.set(0, 0.85, -0.34);
    cape.rotation.x = 0.35;
    rider.add(cape);

    // Head, Eyes & Ocean Captain Hat!
    const rHead = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.52, 0.52), mat(0xffd7b0));
    rHead.position.y = 1.62;
    rider.add(rHead);

    [-0.12, 0.12].forEach(ex => {
      const rEye = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 0.06), mat(0x141d29));
      rEye.position.set(ex, 1.65, 0.27);
      rider.add(rEye);
    });

    const rHatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.52, 0.08, 12), mat(0x17325e));
    rHatBrim.position.y = 1.9;
    const rHatTop = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.35, 0.28, 10), mat(0x17325e));
    rHatTop.position.y = 2.06;
    const rGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), goldMat);
    rGem.position.set(0, 2.05, 0.32);
    rider.add(rHatBrim, rHatTop, rGem);

    // Right Arm holding a Glowing Golden Trident Staff!
    const rArm = new THREE.Group();
    rArm.position.set(0.42, 1.24, 0.05);
    const armMesh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.56, 0.18), mat(0x2867cc));
    armMesh.position.y = -0.22;
    rArm.add(armMesh);
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.9, 6), goldMat);
    staff.position.set(0.05, 0.2, 0.15);
    rArm.add(staff);
    const tridentTip = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), glowMat);
    tridentTip.position.set(0.05, 1.2, 0.15);
    rArm.add(tridentTip);
    rArm.rotation.x = -0.45;
    rider.add(rArm);

    const lArm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.56, 0.18), mat(0x2867cc));
    lArm.position.set(-0.42, 1.0, 0.08);
    lArm.rotation.z = 0.25;
    rider.add(lArm);

    body.add(rider);

    root.add(body);

    return {
      group: root,
      animate(dt, t, speed) {
        const w = 2.6 + (speed || 0) * 0.12;
        body.position.y = 2.8 + Math.sin(t * 2.2) * 0.55;
        body.rotation.x = Math.cos(t * 2.2) * 0.06;
        leftFin.rotation.z = Math.sin(t * w) * 0.36;
        rightFin.rotation.z = -Math.sin(t * w) * 0.36;
        tailGroup.rotation.x = Math.sin(t * w * 1.25) * 0.42;
        jaw.rotation.x = 0.05 + Math.abs(Math.sin(t * 1.6)) * 0.18;
        spout.scale.set(1, 0.75 + Math.sin(t * 5.2) * 0.35, 1);
        spray.rotation.y = t * 2.5;
        // Rider cape flutters & trident arm waves heroically!
        cape.rotation.x = 0.35 + Math.sin(t * 6.5) * 0.22;
        rArm.rotation.x = -0.45 + Math.sin(t * 3.2) * 0.22;
      }
    };
  }

  // ==================== REGULAR MONSTER MODELS ====================
  function buildRegularModel(def) {
    const root = new THREE.Group();
    const mMain = mat(def.color);
    const mAcc = mat(def.accent, { emissive: def.accent, emissiveIntensity: 0.18 });
    const eyeMat = mat(0xffffff);
    const pupilMat = mat(0x111111);

    let animFn = (dt, t) => {
      root.children[0].position.y = 1.1 + Math.abs(Math.sin(t * 5)) * 0.25;
    };

    if (def.model === 'golem') {
      const body = new THREE.Group();
      const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(1.35, 0), mMain);
      torso.position.y = 1.6;
      torso.castShadow = true;
      body.add(torso);
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), mAcc);
      crystal.position.set(0, 2.85, 0);
      body.add(crystal);
      const lArm = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.5, 0.65), mMain);
      lArm.position.set(-1.55, 1.4, 0.2);
      const rArm = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.5, 0.65), mMain);
      rArm.position.set(1.55, 1.4, 0.2);
      body.add(lArm, rArm);
      [-0.4, 0.4].forEach(ex => {
        const e = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.2, 0.18), mAcc);
        e.position.set(ex, 1.85, 1.18);
        body.add(e);
      });
      root.add(body);
      animFn = (dt, t, spd, working) => {
        const rate = working ? 11 : 6;
        lArm.rotation.x = Math.sin(t * rate) * (working ? 1.1 : 0.45);
        rArm.rotation.x = -Math.sin(t * rate) * (working ? 1.1 : 0.45);
        body.position.y = Math.abs(Math.sin(t * 5)) * 0.18;
      };
    } else if (def.model === 'crab') {
      const body = new THREE.Group();
      const shell = new THREE.Mesh(new THREE.SphereGeometry(1.15, 10, 8), mMain);
      shell.scale.set(1.25, 0.65, 1.0);
      shell.position.y = 0.85;
      shell.castShadow = true;
      body.add(shell);
      const goldGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.6, 0), mAcc);
      goldGem.position.set(0, 1.55, -0.1);
      body.add(goldGem);
      const lClaw = new THREE.Mesh(new THREE.SphereGeometry(0.45, 7, 7), mMain);
      lClaw.position.set(-1.35, 0.9, 0.85);
      const rClaw = new THREE.Mesh(new THREE.SphereGeometry(0.45, 7, 7), mMain);
      rClaw.position.set(1.35, 0.9, 0.85);
      body.add(lClaw, rClaw);
      [-0.45, 0.45].forEach(ex => {
        const e = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 6), eyeMat);
        e.position.set(ex, 1.35, 0.95);
        body.add(e);
      });
      root.add(body);
      animFn = (dt, t, spd, working) => {
        lClaw.position.y = 0.9 + Math.sin(t * (working ? 12 : 6)) * 0.25;
        rClaw.position.y = 0.9 - Math.sin(t * (working ? 12 : 6)) * 0.25;
        goldGem.rotation.y = t * 1.5;
      };
    } else if (def.model === 'spirit') {
      const body = new THREE.Group();
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 1), mMain);
      orb.position.y = 1.9;
      body.add(orb);
      const halo = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.12, 6, 20), mAcc);
      halo.rotation.x = Math.PI / 2;
      halo.position.y = 1.9;
      body.add(halo);
      [-0.3, 0.3].forEach(ex => {
        const e = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 6), pupilMat);
        e.position.set(ex, 2.0, 0.82);
        body.add(e);
      });
      root.add(body);
      animFn = (dt, t) => {
        body.position.y = Math.sin(t * 3.5) * 0.45;
        halo.rotation.z = t * 2.5;
      };
    } else if (def.model === 'slime') {
      const body = new THREE.Group();
      const blob = new THREE.Mesh(
        new THREE.SphereGeometry(1.15, 12, 10),
        mat(def.color, { emissive: 0x267a00, transparent: true, opacity: 0.88, roughness: 0.2 })
      );
      blob.scale.set(1.1, 0.85, 1.1);
      blob.position.y = 0.9;
      body.add(blob);
      [-0.38, 0.38].forEach(ex => {
        const e = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 6), pupilMat);
        e.position.set(ex, 1.05, 0.98);
        body.add(e);
      });
      root.add(body);
      animFn = (dt, t) => {
        const sq = Math.sin(t * 6);
        blob.scale.set(1.1 - sq * 0.14, 0.85 + sq * 0.18, 1.1 - sq * 0.14);
        body.position.y = Math.max(0, sq) * 0.55;
      };
    } else if (def.model === 'bird') {
      const body = new THREE.Group();
      body.position.y = 2.4;
      const torso = new THREE.Mesh(new THREE.SphereGeometry(0.9, 10, 8), mMain);
      torso.scale.set(0.95, 0.85, 1.45);
      torso.castShadow = true;
      body.add(torso);
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.95, 4), mAcc);
      beak.rotation.x = Math.PI / 2;
      beak.position.set(0, 0.1, 1.55);
      body.add(beak);
      const lw = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 0.95), mAcc);
      lw.position.set(-1.35, 0.15, 0);
      const rw = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 0.95), mAcc);
      rw.position.set(1.35, 0.15, 0);
      body.add(lw, rw);
      root.add(body);
      animFn = (dt, t) => {
        body.position.y = 2.5 + Math.sin(t * 4.5) * 0.45;
        const fl = Math.sin(t * 10) * 0.55;
        lw.rotation.z = fl;
        rw.rotation.z = -fl;
      };
    } else if (def.model === 'raptor') {
      const body = new THREE.Group();
      const torso = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.05, 2.0), mMain);
      torso.position.set(0, 1.45, 0);
      torso.castShadow = true;
      body.add(torso);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.8, 1.3), mMain);
      head.position.set(0, 2.15, 1.25);
      body.add(head);
      const crest = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.45, 1.0), mAcc);
      crest.position.set(0, 2.65, 1.1);
      body.add(crest);
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.4, 5), mMain);
      tail.rotation.x = -Math.PI / 2;
      tail.position.set(0, 1.4, -2.0);
      body.add(tail);
      const lLeg = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.1, 0.4), mAcc);
      lLeg.position.set(-0.45, 0.55, -0.1);
      const rLeg = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.1, 0.4), mAcc);
      rLeg.position.set(0.45, 0.55, -0.1);
      body.add(lLeg, rLeg);
      root.add(body);
      animFn = (dt, t, spd) => {
        const a = Math.min(1, spd / 6) * 0.7;
        lLeg.rotation.x = Math.sin(t * 11) * a;
        rLeg.rotation.x = -Math.sin(t * 11) * a;
        tail.rotation.y = Math.sin(t * 6) * 0.25;
      };
    } else if (def.model === 'whale') {
      const body = new THREE.Group();
      const torso = new THREE.Mesh(new THREE.SphereGeometry(1.25, 12, 10), mMain);
      torso.scale.set(1.0, 0.85, 1.55);
      torso.position.y = 1.45;
      torso.castShadow = true;
      body.add(torso);
      const belly = new THREE.Mesh(new THREE.SphereGeometry(1.05, 10, 8), mAcc);
      belly.scale.set(0.92, 0.55, 1.35);
      belly.position.set(0, 1.05, 0.15);
      body.add(belly);
      const fluke = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.22, 0.9), mMain);
      fluke.position.set(0, 1.5, -2.2);
      body.add(fluke);
      const spout = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.1, 6), mAcc);
      spout.position.set(0, 2.75, 0.25);
      body.add(spout);
      root.add(body);
      animFn = (dt, t) => {
        body.position.y = Math.sin(t * 3.5) * 0.3;
        fluke.rotation.x = Math.sin(t * 6.5) * 0.35;
        spout.scale.y = 0.8 + Math.sin(t * 7) * 0.35;
      };
    }

    return { group: root, animate: animFn };
  }

  // Create any creature + optional buddy golden/emerald aura ring + floating HP bar!
  function createCreatureMesh(def, isBuddy) {
    let built;
    if (def.model === 'leviathan') built = buildLeviathan(def);
    else if (def.model === 'gwaejangeo') built = buildGwaejangeo(def);
    else if (def.model === 'sky_boss') built = buildSkyBoss(def);
    else if (def.model === 'grenwell') built = buildGrenwell(def);
    else built = buildRegularModel(def);

    built.group.scale.setScalar(def.scale || 1.0);

    // Friendly Buddy Aura Ring underneath so players instantly recognize their friends!
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.15, 1.48, 22),
      new THREE.MeshBasicMaterial({
        color: def.isBoss ? 0xffd23b : 0x52ff9e,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.78
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.14;
    ring.visible = !!isBuddy;
    built.group.add(ring);

    built.buddyRing = ring;
    return built;
  }

  // 3D Capture Sphere Mesh
  function createSphereMesh(type) {
    const g = new THREE.Group();
    const topColors = { basic: 0x2b9dff, gold: 0xffcf2e, legend: 0xb24dff };
    const topMat = mat(topColors[type] || 0x2b9dff, { emissive: topColors[type] || 0x2b9dff, emissiveIntensity: 0.25, roughness: 0.25 });
    const botMat = mat(0xf4f8ff, { roughness: 0.3 });
    const bandMat = mat(0x1b2433);

    const topHalf = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), topMat);
    const botHalf = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), botMat);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.05, 6, 18), bandMat);
    band.rotation.x = Math.PI / 2;
    const btn = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), mat(0xffffff, { emissive: 0x88f0ff }));
    btn.position.z = 0.41;

    g.add(topHalf, botHalf, band, btn);
    return g;
  }

  return {
    createPlayerMesh,
    createFirstPersonWeapon,
    createCreatureMesh,
    createSphereMesh
  };
})();
