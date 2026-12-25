// Procedural 3D Models: Player (+ 3D Gun & 1st-Person Weapon), 4 Bosses (incl. 그렌웰 + Whale Rider!), & All Monsters
window.GameCreatures = (function () {
  function mat(color, opts = {}) {
    return new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.65, metalness: 0.1 }, opts));
  }

  function createPlayerMesh() {
    const group = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.35, 0.72), mat(0x2b82e6));
    body.position.y = 1.45;
    body.castShadow = true;
    group.add(body);

    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.0, 0.45), mat(0xd9862b));
    pack.position.set(0, 1.5, -0.52);
    group.add(pack);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.92, 0.92), mat(0xffd7b0));
    head.position.y = 2.6;
    head.castShadow = true;
    group.add(head);

    const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.9, 0.14, 12), mat(0xc44b32));
    hatBrim.position.y = 3.06;
    const hatTop = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 0.48, 10), mat(0xc44b32));
    hatTop.position.y = 3.32;
    group.add(hatBrim, hatTop);

    [-0.22, 0.22].forEach(ex => {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.08), mat(0x1b2430));
      eye.position.set(ex, 2.66, 0.46);
      group.add(eye);
    });

    const radVisor = new THREE.Mesh(
      new THREE.BoxGeometry(0.98, 0.45, 0.24),
      mat(0x88ff4d, { emissive: 0x33b800, transparent: true, opacity: 0.8 })
    );
    radVisor.position.set(0, 2.66, 0.46);
    radVisor.visible = false;
    group.add(radVisor);

    const legGeo = new THREE.BoxGeometry(0.4, 0.85, 0.42);
    const leftLeg = new THREE.Mesh(legGeo, mat(0x2d3c54));
    leftLeg.position.set(-0.28, 0.44, 0);
    const rightLeg = new THREE.Mesh(legGeo, mat(0x2d3c54));
    rightLeg.position.set(0.28, 0.44, 0);
    group.add(leftLeg, rightLeg);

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
    const headPick = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.2, 0.25), mat(0xc2d0de, { metalness: 0.7, roughness: 0.25 }));
    headPick.position.set(0, -0.78, 1.32);
    pickaxe.add(headPick);
    rightArm.add(pickaxe);

    const gun = new THREE.Group();
    const gunBodyMat = mat(0x3b4d66, { metalness: 0.65, roughness: 0.28 });
    const gunCoreMat = mat(0x5ceeff, { emissive: 0x5ceeff, emissiveIntensity: 0.6, roughness: 0.2 });
    const gunReceiver = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 1.15), gunBodyMat);
    gunReceiver.position.set(0, -0.68, 0.58);
    const gunBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.85, 8), gunBodyMat);
    gunBarrel.rotation.x = Math.PI / 2;
    gunBarrel.position.set(0, -0.63, 1.38);
    const gunCore = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.65), gunCoreMat);
    gunCore.position.set(0, -0.62, 0.68);
    const muzzleFlash = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfff59e }));
    muzzleFlash.position.set(0, -0.63, 1.9);
    muzzleFlash.visible = false;
    gun.add(gunReceiver, gunBarrel, gunCore, muzzleFlash);
    gun.visible = false;
    rightArm.add(gun);
    group.add(rightArm);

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
      group, headPick, wings, radVisor,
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

        if (holdingGun) rightArm.rotation.x = -1.42 - (muzzleTimer > 0 ? muzzleTimer * 2.2 : 0);
        else if (swingTimer > 0) rightArm.rotation.x = -1.6 + Math.sin(swingTimer * 18) * 1.4;
        else rightArm.rotation.x = Math.sin(t * 10) * walkAmp * 0.6;

        if (hasWings) {
          const flap = Math.sin(t * 9) * 0.38;
          leftWing.rotation.z = 0.25 + flap;
          rightWing.rotation.z = -0.25 - flap;
        }
      }
    };
  }

  function createFirstPersonWeapon() {
    const root = new THREE.Group();
    root.position.set(0.46, -0.36, -0.82);

    const gun = new THREE.Group();
    const bodyMat = mat(0x3b4d66, { metalness: 0.65, roughness: 0.25 });
    const coreMat = mat(0x5ceeff, { emissive: 0x5ceeff, emissiveIntensity: 0.7, roughness: 0.2 });
    const rec = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.19, 0.66), bodyMat);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.52, 8), bodyMat);
    bar.rotation.x = Math.PI / 2;
    bar.position.set(0, 0.03, -0.5);
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.38), coreMat);
    core.position.set(0, 0.04, -0.05);
    const flash = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfff59e }));
    flash.position.set(0, 0.03, -0.82);
    flash.visible = false;
    gun.add(rec, bar, core, flash);

    const pick = new THREE.Group();
    const hdl = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.72, 6), mat(0x7d4c24));
    hdl.position.set(0, -0.05, 0);
    hdl.rotation.x = -0.35;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.09, 0.11), mat(0xc2d0de, { metalness: 0.7, roughness: 0.25 }));
    head.position.set(0, 0.26, -0.14);
    pick.add(hdl, head);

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

  function buildLeviathan(def) {
    const root = new THREE.Group();
    const mainMat = mat(def.color, { roughness: 0.4, metalness: 0.2 });
    const accentMat = mat(def.accent, { emissive: 0x0e6e7d, roughness: 0.3 });
    const toothMat = mat(0xffffff, { roughness: 0.2 });

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 2.2, 3.6);
    headGroup.add(new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.5, 2.8), mainMat));
    const snoutHorn = new THREE.Mesh(new THREE.ConeGeometry(0.65, 1.6, 4), accentMat);
    snoutHorn.position.set(0, 0.9, 1.35); snoutHorn.rotation.x = 0.45; headGroup.add(snoutHorn);
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.95, 2.4, 4), accentMat);
    crest.position.set(0, 1.35, -0.9); crest.rotation.x = -0.5; headGroup.add(crest);
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.55, 2.5), mainMat);
    jaw.position.set(0, -0.85, 0.2); headGroup.add(jaw);

    for (let i = 0; i < 4; i++) {
      [-0.65, 0.65].forEach(tx => {
        const up = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.5, 4), toothMat);
        up.position.set(tx, -0.5, 1.1 - i * 0.55); up.rotation.x = Math.PI; headGroup.add(up);
        const low = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.42, 4), toothMat);
        low.position.set(tx * 0.9, -0.5, 0.9 - i * 0.55); headGroup.add(low);
      });
    }
    [-0.95, 0.95].forEach(ex => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), mat(0xffe44d, { emissive: 0xffa200 }));
      eye.position.set(ex, 0.35, 0.5); headGroup.add(eye);
    });
    root.add(headGroup);

    const segments = [];
    for (let i = 0; i < 11; i++) {
      const seg = new THREE.Group();
      const radius = 1.08 * (1 - i * 0.055);
      const body = new THREE.Mesh(new THREE.SphereGeometry(radius, 10, 8), mainMat);
      body.scale.set(1.0, 0.92, 1.35); body.castShadow = true; seg.add(body);
      if (i % 2 === 1) {
        [-radius * 0.95, radius * 0.95].forEach(gx => {
          const gill = new THREE.Mesh(new THREE.BoxGeometry(0.14, radius * 0.9, 0.2), accentMat);
          gill.position.set(gx, 0.1, 0); seg.add(gill);
        });
      }
      seg.position.set(0, 1.8, 1.9 - i * 1.45);
      root.add(seg); segments.push(seg);
    }
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.35, 2.2, 3.0), accentMat);
    tail.position.set(0, 1.8, 1.9 - 11 * 1.45 - 1.0);
    root.add(tail);

    return {
      group: root,
      animate(dt, t, speed) {
        const w = 4.2 + speed * 0.25;
        headGroup.position.x = Math.sin(t * w) * 0.65;
        headGroup.position.y = 2.3 + Math.cos(t * w * 0.7) * 0.35;
        jaw.rotation.x = 0.15 + Math.abs(Math.sin(t * 3.5)) * 0.32;
        segments.forEach((seg, idx) => {
          const p = t * w - (idx + 1) * 0.55;
          seg.position.x = Math.sin(p) * (0.9 + idx * 0.09);
          seg.position.y = 1.8 + Math.cos(p * 0.8) * 0.35;
        });
        const tp = t * w - 12 * 0.55;
        tail.position.x = Math.sin(tp) * 1.9;
        tail.rotation.y = Math.cos(tp) * 0.5;
      }
    };
  }

  function buildGwaejangeo(def) {
    const root = new THREE.Group();
    const mainMat = mat(def.color, { roughness: 0.45 });
    const crestMat = mat(def.accent, { emissive: 0x7a4c00, roughness: 0.3 });
    const toothMat = mat(0xffffff);

    const head = new THREE.Group();
    head.position.set(0, 2.0, 3.2);
    const skull = new THREE.Mesh(new THREE.ConeGeometry(1.2, 2.6, 5), mainMat);
    skull.rotation.x = Math.PI / 2; head.add(skull);
    const bigTri = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.9, 3), crestMat);
    bigTri.position.set(0, 1.55, 0.35); bigTri.rotation.x = 0.25; head.add(bigTri);
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.45, 2.2), mainMat);
    jaw.position.set(0, -0.75, 0.35); head.add(jaw);

    for (let i = 0; i < 4; i++) {
      [-0.4, 0.4].forEach(tx => {
        const tm = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.45, 4), toothMat);
        tm.position.set(tx, -0.45, 1.1 - i * 0.48); tm.rotation.x = Math.PI; head.add(tm);
      });
    }
    [-0.65, 0.65].forEach(ex => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), mat(0xff385c, { emissive: 0xb80028 }));
      eye.position.set(ex, 0.25, 0.15); head.add(eye);
    });
    root.add(head);

    const segs = [];
    for (let i = 0; i < 9; i++) {
      const r = 0.85 * (1 - i * 0.065);
      const seg = new THREE.Mesh(new THREE.SphereGeometry(r, 9, 8), mainMat);
      seg.scale.set(0.95, 0.95, 1.55); seg.position.set(0, 1.6, 1.6 - i * 1.35); seg.castShadow = true;
      root.add(seg); segs.push(seg);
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

  function buildSkyBoss(def) {
    const root = new THREE.Group();
    const mainMat = mat(def.color, { roughness: 0.42 });
    const goldMat = mat(def.accent, { emissive: 0x704a00, roughness: 0.28 });
    const talonMat = mat(0x2d2438, { roughness: 0.5 });

    const body = new THREE.Group();
    body.position.y = 4.2;
    const torso = new THREE.Mesh(new THREE.ConeGeometry(1.35, 3.8, 5), mainMat);
    torso.rotation.x = Math.PI / 2; torso.castShadow = true; body.add(torso);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.55, 3.4, 4), goldMat);
    beak.rotation.x = Math.PI / 2; beak.position.set(0, 0.2, 3.1); body.add(beak);
    const crown = new THREE.Mesh(new THREE.ConeGeometry(0.65, 2.2, 4), goldMat);
    crown.position.set(0, 1.45, 0.8); crown.rotation.x = -0.35; body.add(crown);

    [-0.55, 0.55].forEach(ex => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), mat(0x7bfffa, { emissive: 0x00c8ff }));
      eye.position.set(ex, 0.45, 1.3); body.add(eye);
    });

    const leftWing = new THREE.Group(), rightWing = new THREE.Group();
    [[2.6, 0.18, 1.3, 0, 0, 0.1], [2.1, 0.16, 0.85, 0.6, 0.25, 0.45], [1.8, 0.15, 0.75, -0.5, -0.2, -0.35]].forEach(([sx, sy, sz, oz, oy, rz], idx) => {
      const wm = idx === 0 ? mainMat : goldMat;
      const lw = new THREE.Mesh(new THREE.ConeGeometry(sz, sx * 2.1, 4), wm);
      lw.rotation.z = Math.PI / 2 + rz; lw.position.set(-sx * 0.95, oy, oz); leftWing.add(lw);
      const rw = new THREE.Mesh(new THREE.ConeGeometry(sz, sx * 2.1, 4), wm);
      rw.rotation.z = -Math.PI / 2 - rz; rw.position.set(sx * 0.95, oy, oz); rightWing.add(rw);
    });
    body.add(leftWing, rightWing);

    const talons = [];
    [-0.75, 0, 0.75].forEach((tx, idx) => {
      const leg = new THREE.Group();
      leg.position.set(tx, -0.8, -0.4 + idx * 0.25);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 2.3, 6), talonMat);
      shaft.position.y = -1.15; leg.add(shaft);
      for (let c = -1; c <= 1; c++) {
        const claw = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.65, 4), goldMat);
        claw.position.set(c * 0.22, -2.35, 0.22); claw.rotation.x = 0.65; leg.add(claw);
      }
      body.add(leg); talons.push(leg);
    });
    root.add(body);

    return {
      group: root,
      animate(dt, t) {
        body.position.y = 4.2 + Math.sin(t * 3.8) * 0.65;
        const flap = Math.sin(t * 6.5) * 0.55;
        leftWing.rotation.z = flap; rightWing.rotation.z = -flap;
        talons.forEach((leg, i) => { leg.rotation.x = Math.sin(t * 4.5 + i) * 0.25; });
      }
    };
  }

  function buildGrenwell(def) {
    const root = new THREE.Group();
    const bodyMat = mat(def.color, { roughness: 0.35, metalness: 0.15 });
    const bellyMat = mat(0xc9f2ff, { roughness: 0.5 });
    const glowMat = mat(def.accent, { emissive: 0x1bb8d9, emissiveIntensity: 0.55, roughness: 0.2 });
    const goldMat = mat(0xffd645, { emissive: 0x805500, metalness: 0.65, roughness: 0.22 });

    const body = new THREE.Group();
    body.position.y = 2.6;
    const torso = new THREE.Mesh(new THREE.SphereGeometry(2.1, 16, 12), bodyMat);
    torso.scale.set(1.05, 0.92, 1.95); torso.castShadow = true; body.add(torso);
    const head = new THREE.Mesh(new THREE.SphereGeometry(1.85, 14, 12), bodyMat);
    head.scale.set(1.02, 0.88, 1.25); head.position.set(0, 0.15, 2.7); head.castShadow = true; body.add(head);
    const belly = new THREE.Mesh(new THREE.SphereGeometry(1.75, 12, 10), bellyMat);
    belly.scale.set(0.95, 0.58, 1.85); belly.position.set(0, -0.82, 0.4); body.add(belly);
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.55, 2.6), bellyMat);
    jaw.position.set(0, -0.95, 2.75); body.add(jaw);
    const crown = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 0), goldMat);
    crown.scale.set(1.2, 0.85, 1.5); crown.position.set(0, 1.75, 2.65); body.add(crown);

    [-1.65, 1.65].forEach(ex => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), goldMat);
      eye.position.set(ex, 0.12, 3.0); body.add(eye);
      for (let i = 0; i < 4; i++) {
        const spot = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 6), glowMat);
        spot.position.set(ex * 1.15, 0.25 + (i % 2) * 0.3, 1.4 - i * 1.15); body.add(spot);
      }
    });

    const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.9, 4), bodyMat);
    dorsal.position.set(0, 2.0, -0.8); dorsal.rotation.x = -0.5; body.add(dorsal);

    const leftFin = new THREE.Group(); leftFin.position.set(-1.95, -0.45, 1.0);
    const lfMesh = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.28, 1.55), bodyMat); lfMesh.position.set(-1.45, 0, -0.2); lfMesh.rotation.y = 0.28;
    const lfGlow = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.32, 0.3), glowMat); lfGlow.position.set(-1.35, 0.02, 0.35); lfGlow.rotation.y = 0.28;
    leftFin.add(lfMesh, lfGlow);

    const rightFin = new THREE.Group(); rightFin.position.set(1.95, -0.45, 1.0);
    const rfMesh = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.28, 1.55), bodyMat); rfMesh.position.set(1.45, 0, -0.2); rfMesh.rotation.y = -0.28;
    const rfGlow = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.32, 0.3), glowMat); rfGlow.position.set(1.35, 0.02, 0.35); rfGlow.rotation.y = -0.28;
    rightFin.add(rfMesh, rfGlow);
    body.add(leftFin, rightFin);

    const tailGroup = new THREE.Group(); tailGroup.position.set(0, 0.1, -3.5);
    const tailMid = new THREE.Mesh(new THREE.ConeGeometry(1.25, 3.2, 8), bodyMat);
    tailMid.rotation.x = -Math.PI / 2; tailMid.position.z = -1.2; tailGroup.add(tailMid);
    [-1, 1].forEach(side => {
      const fluke = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.26, 1.6), bodyMat);
      fluke.position.set(side * 1.45, 0.05, -2.8); fluke.rotation.y = side * -0.35; tailGroup.add(fluke);
      const flukeEdge = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.3, 0.28), glowMat);
      flukeEdge.position.set(side * 1.35, 0.07, -3.45); flukeEdge.rotation.y = side * -0.35; tailGroup.add(flukeEdge);
    });
    body.add(tailGroup);

    const spout = new THREE.Group(); spout.position.set(0, 1.9, 1.45);
    const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.12, 2.2, 8), mat(0xb8f8ff, { emissive: 0x3ad5ff, transparent: true, opacity: 0.78 }));
    jet.position.y = 1.1;
    const spray = new THREE.Mesh(new THREE.DodecahedronGeometry(0.65, 1), mat(0xe8fdff, { emissive: 0x62e5ff, transparent: true, opacity: 0.85 }));
    spray.position.y = 2.3;
    spout.add(jet, spray);
    body.add(spout);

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
      }
    };
  }

  // ==================== BLUEPRINT BOSS 5: 그렌웰을 탄 조련사 (세계수 내부 전용 보스!) ====================
  function buildGrenwellTrainer(def) {
    const group = new THREE.Group();
    const goldMat = mat(0xffd645, { emissive: 0x805500, metalness: 0.65, roughness: 0.22 });
    const glowMat = mat(0x7df9ff, { emissive: 0x1bb8d9, emissiveIntensity: 0.65, roughness: 0.2 });

    // Mount the Trainer on top of a majestic royal Grenwell whale!
    const mount = buildGrenwell({ color: 0x155fa8, accent: 0x7df9ff });
    group.add(mount.group);

    // Glowing boss aura ring + bright boss light
    const bossAura = new THREE.Mesh(
      new THREE.RingGeometry(2.8, 3.5, 28),
      new THREE.MeshBasicMaterial({ color: 0xffdf4d, side: THREE.DoubleSide, transparent: true, opacity: 0.8 })
    );
    bossAura.rotation.x = -Math.PI / 2;
    bossAura.position.y = 0.14;
    group.add(bossAura);

    const bossLight = new THREE.PointLight(0x7df9ff, 2.6, 48);
    bossLight.position.set(0, 7.2, 1.0);
    group.add(bossLight);

    // Heroic Trainer seated/standing on a Golden Saddle atop Grenwell's back!
    const saddleGroup = new THREE.Group();
    saddleGroup.position.set(0, 4.7, 0.45);

    const saddle = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.25, 0.28, 14), goldMat);
    saddleGroup.add(saddle);

    const npc = new THREE.Group();
    npc.position.y = 0.15;

    const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.92, 0.38), mat(0x1f2f4d));
    leftLeg.position.set(-0.28, 0.46, 0);
    const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.92, 0.38), mat(0x1f2f4d));
    rightLeg.position.set(0.28, 0.46, 0);
    npc.add(leftLeg, rightLeg);

    const tunic = new THREE.Mesh(new THREE.BoxGeometry(1.08, 1.32, 0.7), mat(def.color || 0x2867cc));
    tunic.position.y = 1.52;
    tunic.castShadow = true;
    npc.add(tunic);

    [-0.72, 0.72].forEach(sx => {
      const p = new THREE.Mesh(new THREE.DodecahedronGeometry(0.34, 0), goldMat);
      p.position.set(sx, 2.08, 0);
      npc.add(p);
    });

    const cape = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.65, 0.12), mat(0x38e5ff, { emissive: 0x0a6d85 }));
    cape.position.set(0, 1.32, -0.54);
    cape.rotation.x = 0.38;
    npc.add(cape);

    const rHead = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.86, 0.86), mat(0xffd7b0));
    rHead.position.y = 2.62;
    npc.add(rHead);

    [-0.2, 0.2].forEach(ex => {
      const rEye = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.08), mat(0x7df9ff, { emissive: 0x00c8ff }));
      rEye.position.set(ex, 2.67, 0.44);
      npc.add(rEye);
    });

    const rHatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.88, 0.14, 12), mat(0x17325e));
    rHatBrim.position.y = 3.08;
    const rHatTop = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.6, 0.48, 10), mat(0x17325e));
    rHatTop.position.y = 3.34;
    const rGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), goldMat);
    rGem.position.set(0, 3.32, 0.54);
    npc.add(rHatBrim, rHatTop, rGem);

    const bossHalo = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.09, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0xffe46b })
    );
    bossHalo.rotation.x = Math.PI / 2;
    bossHalo.position.y = 4.05;
    npc.add(bossHalo);

    const rArm = new THREE.Group();
    rArm.position.set(0.7, 2.0, 0.08);
    const armMesh = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.92, 0.3), mat(def.color || 0x2867cc));
    armMesh.position.y = -0.35;
    rArm.add(armMesh);
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.4, 6), goldMat);
    staff.position.set(0.08, 0.35, 0.28);
    rArm.add(staff);
    const tridentTip = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), glowMat);
    tridentTip.position.set(0.08, 2.15, 0.28);
    rArm.add(tridentTip);
    [-0.26, 0.26].forEach(px => {
      const prong = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.62, 4), goldMat);
      prong.position.set(0.08 + px, 1.98, 0.28);
      rArm.add(prong);
    });
    rArm.rotation.x = -0.45;
    npc.add(rArm);

    const lArm = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.92, 0.3), mat(def.color || 0x2867cc));
    lArm.position.set(-0.7, 1.62, 0.12);
    lArm.rotation.z = 0.24;
    npc.add(lArm);

    saddleGroup.add(npc);
    group.add(saddleGroup);

    return {
      group,
      animate(dt, t, speed, working) {
        mount.animate(dt, t, speed);
        // Keep saddle & trainer riding smoothly in sync with Grenwell's body bobbing!
        saddleGroup.position.y = 4.7 + Math.sin(t * 2.2) * 0.55;
        saddleGroup.rotation.x = Math.cos(t * 2.2) * 0.06;
        cape.rotation.x = 0.38 + Math.sin(t * 6.5) * 0.24;
        rArm.rotation.x = working
          ? (-1.2 + Math.sin(t * 14) * 0.85)
          : (-0.45 + Math.sin(t * 3.0) * 0.22);
        tridentTip.rotation.y = t * 2.8;
        bossAura.rotation.z = t * 1.2;
      }
    };
  }

  function buildRegularModel(def) {
    const root = new THREE.Group();
    const mMain = mat(def.color);
    const mAcc = mat(def.accent, { emissive: def.accent, emissiveIntensity: 0.18 });
    const eyeMat = mat(0xffffff), pupilMat = mat(0x111111);
    let animFn = (dt, t) => { root.children[0].position.y = 1.1 + Math.abs(Math.sin(t * 5)) * 0.25; };

    if (def.model === 'golem') {
      const body = new THREE.Group();
      const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(1.35, 0), mMain); torso.position.y = 1.6; torso.castShadow = true; body.add(torso);
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), mAcc); crystal.position.set(0, 2.85, 0); body.add(crystal);
      const lArm = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.5, 0.65), mMain); lArm.position.set(-1.55, 1.4, 0.2);
      const rArm = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.5, 0.65), mMain); rArm.position.set(1.55, 1.4, 0.2);
      body.add(lArm, rArm);
      [-0.4, 0.4].forEach(ex => { const e = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.2, 0.18), mAcc); e.position.set(ex, 1.85, 1.18); body.add(e); });
      root.add(body);
      animFn = (dt, t, spd, working) => {
        const rate = working ? 11 : 6;
        lArm.rotation.x = Math.sin(t * rate) * (working ? 1.1 : 0.45);
        rArm.rotation.x = -Math.sin(t * rate) * (working ? 1.1 : 0.45);
        body.position.y = Math.abs(Math.sin(t * 5)) * 0.18;
      };
    } else if (def.model === 'crab') {
      const body = new THREE.Group();
      const shell = new THREE.Mesh(new THREE.SphereGeometry(1.15, 10, 8), mMain); shell.scale.set(1.25, 0.65, 1.0); shell.position.y = 0.85; shell.castShadow = true; body.add(shell);
      const goldGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.6, 0), mAcc); goldGem.position.set(0, 1.55, -0.1); body.add(goldGem);
      const lClaw = new THREE.Mesh(new THREE.SphereGeometry(0.45, 7, 7), mMain); lClaw.position.set(-1.35, 0.9, 0.85);
      const rClaw = new THREE.Mesh(new THREE.SphereGeometry(0.45, 7, 7), mMain); rClaw.position.set(1.35, 0.9, 0.85);
      body.add(lClaw, rClaw);
      [-0.45, 0.45].forEach(ex => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 6), eyeMat); e.position.set(ex, 1.35, 0.95); body.add(e); });
      root.add(body);
      animFn = (dt, t, spd, working) => {
        lClaw.position.y = 0.9 + Math.sin(t * (working ? 12 : 6)) * 0.25;
        rClaw.position.y = 0.9 - Math.sin(t * (working ? 12 : 6)) * 0.25;
        goldGem.rotation.y = t * 1.5;
      };
    } else if (def.model === 'spirit') {
      const body = new THREE.Group();
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 1), mMain); orb.position.y = 1.9; body.add(orb);
      const halo = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.12, 6, 20), mAcc); halo.rotation.x = Math.PI / 2; halo.position.y = 1.9; body.add(halo);
      [-0.3, 0.3].forEach(ex => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 6), pupilMat); e.position.set(ex, 2.0, 0.82); body.add(e); });
      root.add(body);
      animFn = (dt, t) => { body.position.y = Math.sin(t * 3.5) * 0.45; halo.rotation.z = t * 2.5; };
    } else if (def.model === 'slime') {
      const body = new THREE.Group();
      const blob = new THREE.Mesh(new THREE.SphereGeometry(1.15, 12, 10), mat(def.color, { emissive: 0x267a00, transparent: true, opacity: 0.88, roughness: 0.2 }));
      blob.scale.set(1.1, 0.85, 1.1); blob.position.y = 0.9; body.add(blob);
      [-0.38, 0.38].forEach(ex => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 6), pupilMat); e.position.set(ex, 1.05, 0.98); body.add(e); });
      root.add(body);
      animFn = (dt, t) => { const sq = Math.sin(t * 6); blob.scale.set(1.1 - sq * 0.14, 0.85 + sq * 0.18, 1.1 - sq * 0.14); body.position.y = Math.max(0, sq) * 0.55; };
    } else if (def.model === 'bird') {
      const body = new THREE.Group(); body.position.y = 2.4;
      const torso = new THREE.Mesh(new THREE.SphereGeometry(0.9, 10, 8), mMain); torso.scale.set(0.95, 0.85, 1.45); torso.castShadow = true; body.add(torso);
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.95, 4), mAcc); beak.rotation.x = Math.PI / 2; beak.position.set(0, 0.1, 1.55); body.add(beak);
      const lw = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 0.95), mAcc); lw.position.set(-1.35, 0.15, 0);
      const rw = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 0.95), mAcc); rw.position.set(1.35, 0.15, 0);
      body.add(lw, rw); root.add(body);
      animFn = (dt, t) => { body.position.y = 2.5 + Math.sin(t * 4.5) * 0.45; const fl = Math.sin(t * 10) * 0.55; lw.rotation.z = fl; rw.rotation.z = -fl; };
    } else if (def.model === 'raptor') {
      const body = new THREE.Group();
      const torso = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.05, 2.0), mMain); torso.position.set(0, 1.45, 0); torso.castShadow = true; body.add(torso);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.8, 1.3), mMain); head.position.set(0, 2.15, 1.25); body.add(head);
      const crest = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.45, 1.0), mAcc); crest.position.set(0, 2.65, 1.1); body.add(crest);
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.4, 5), mMain); tail.rotation.x = -Math.PI / 2; tail.position.set(0, 1.4, -2.0); body.add(tail);
      const lLeg = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.1, 0.4), mAcc); lLeg.position.set(-0.45, 0.55, -0.1);
      const rLeg = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.1, 0.4), mAcc); rLeg.position.set(0.45, 0.55, -0.1);
      body.add(lLeg, rLeg); root.add(body);
      animFn = (dt, t, spd) => { const a = Math.min(1, spd / 6) * 0.7; lLeg.rotation.x = Math.sin(t * 11) * a; rLeg.rotation.x = -Math.sin(t * 11) * a; tail.rotation.y = Math.sin(t * 6) * 0.25; };
    } else if (def.model === 'whale') {
      const body = new THREE.Group();
      const torso = new THREE.Mesh(new THREE.SphereGeometry(1.25, 12, 10), mMain); torso.scale.set(1.0, 0.85, 1.55); torso.position.y = 1.45; torso.castShadow = true; body.add(torso);
      const belly = new THREE.Mesh(new THREE.SphereGeometry(1.05, 10, 8), mAcc); belly.scale.set(0.92, 0.55, 1.35); belly.position.set(0, 1.05, 0.15); body.add(belly);
      const fluke = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.22, 0.9), mMain); fluke.position.set(0, 1.5, -2.2); body.add(fluke);
      const spout = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.1, 6), mAcc); spout.position.set(0, 2.75, 0.25); body.add(spout);
      root.add(body);
      animFn = (dt, t) => { body.position.y = Math.sin(t * 3.5) * 0.3; fluke.rotation.x = Math.sin(t * 6.5) * 0.35; spout.scale.y = 0.8 + Math.sin(t * 7) * 0.35; };
    }
    return { group: root, animate: animFn };
  }

  function createCreatureMesh(def, isBuddy) {
    let built;
    if (def.model === 'leviathan') built = buildLeviathan(def);
    else if (def.model === 'gwaejangeo') built = buildGwaejangeo(def);
    else if (def.model === 'sky_boss') built = buildSkyBoss(def);
    else if (def.model === 'grenwell') built = buildGrenwell(def);
    else if (def.model === 'grenwell_trainer') built = buildGrenwellTrainer(def);
    else built = buildRegularModel(def);

    built.group.scale.setScalar(def.scale || 1.0);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.15, 1.48, 22),
      new THREE.MeshBasicMaterial({ color: def.isBoss ? 0xffd23b : 0x52ff9e, side: THREE.DoubleSide, transparent: true, opacity: 0.78 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.14;
    ring.visible = !!isBuddy;
    built.group.add(ring);
    built.buddyRing = ring;
    return built;
  }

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

  return { createPlayerMesh, createFirstPersonWeapon, createCreatureMesh, createSphereMesh };
})();
