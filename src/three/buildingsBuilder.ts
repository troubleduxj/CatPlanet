import * as THREE from 'three';
import { BuildingId, PlanetThemeId } from '../types/catPlanet';

export interface BuildingHandle {
  group: THREE.Group;
  animate: (elapsed: number) => void;
}

/**
 * Builds 5 rich multi-part procedural 3D architectural sanctuaries (8-15 parts each)
 * anchored cleanly at bottom-center (y = 0) with warm glowing windows.
 */
export function buildSanctuaryBuilding(
  buildingId: BuildingId,
  theme: PlanetThemeId,
  isNightOrSunset: boolean
): BuildingHandle {
  const root = new THREE.Group();
  const glowIntensity = isNightOrSunset ? 2.4 : 1.05;

  const warmWindowMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#FFDF9E'),
    emissive: new THREE.Color('#FFAE45'),
    emissiveIntensity: glowIntensity,
    roughness: 0.2,
    metalness: 0.0,
  });

  const darkTimberMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#4B3527'),
    roughness: 0.86,
    metalness: 0.04,
  });

  const warmTimberMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#8A5E3C'),
    roughness: 0.78,
    metalness: 0.04,
  });

  const plasterMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(theme === 'ocean' ? '#F3EFE6' : '#E5DAC7'),
    roughness: 0.88,
    metalness: 0.0,
  });

  const stoneMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#7C7B7A'),
    roughness: 0.92,
    metalness: 0.04,
  });

  const roofColor =
    theme === 'snow'
      ? '#DCE6F2'
      : theme === 'sakura'
        ? '#453F4B'
        : theme === 'ocean'
          ? '#B85A43'
          : '#5C3C2E';

  const roofMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(roofColor),
    roughness: 0.76,
    metalness: 0.08,
  });

  const brassMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#C99C54'),
    roughness: 0.26,
    metalness: 0.84,
  });

  const smokePuffs: THREE.Mesh[] = [];
  let beaconPivot: THREE.Object3D | null = null;
  let lanternPivots: THREE.Object3D[] = [];

  // Local warm hearth point light to gently illuminate nearby grass & cat
  const warmLight = new THREE.PointLight('#FFB763', isNightOrSunset ? 2.2 : 0.85, 2.2, 1.8);
  warmLight.position.set(0, 0.34, 0.35);
  root.add(warmLight);

  if (buildingId === 'cottage') {
    // Stone foundation plinth
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.1, 0.56), stoneMat);
    base.position.y = 0.03;
    base.castShadow = true;
    base.receiveShadow = true;
    root.add(base);

    // Main plaster cabin body
    const walls = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.38, 0.48), plasterMat);
    walls.position.y = 0.26;
    walls.castShadow = true;
    walls.receiveShadow = true;
    root.add(walls);

    // Corner timber beams
    const beamGeo = new THREE.BoxGeometry(0.055, 0.4, 0.055);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const beam = new THREE.Mesh(beamGeo, darkTimberMat);
        beam.position.set(sx * 0.29, 0.26, sz * 0.23);
        root.add(beam);
      }
    }

    // Pitched gabled roof (extruded triangle with gentle bevel)
    const roofShape = new THREE.Shape();
    roofShape.moveTo(-0.4, 0);
    roofShape.lineTo(0, 0.33);
    roofShape.lineTo(0.4, 0);
    roofShape.closePath();
    const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
      depth: 0.58,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.015,
      bevelSegments: 2,
    });
    roofGeo.center();
    const roof = new THREE.Mesh(roofGeo, roofMat);
    roof.position.set(0, 0.58, 0);
    roof.castShadow = true;
    roof.receiveShadow = true;
    root.add(roof);

    // Roof ridge beam
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.64), darkTimberMat);
    ridge.position.set(0, 0.74, 0);
    root.add(ridge);

    // Stone chimney + drifting smoke puffs
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.36, 0.12), stoneMat);
    chimney.position.set(0.2, 0.68, -0.08);
    chimney.castShadow = true;
    root.add(chimney);

    const smokeMat = new THREE.MeshStandardMaterial({
      color: '#EDE7DC',
      transparent: true,
      opacity: 0.42,
      roughness: 1,
      depthWrite: false,
    });
    for (let i = 0; i < 3; i++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.045 + i * 0.012, 10, 10), smokeMat);
      puff.position.set(0.2, 0.92 + i * 0.11, -0.08);
      root.add(puff);
      smokePuffs.push(puff);
    }

    // Arched plank front door
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 0.03), warmTimberMat);
    door.position.set(-0.08, 0.2, 0.245);
    root.add(door);

    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 8), brassMat);
    knob.position.set(-0.035, 0.2, 0.268);
    root.add(knob);

    // Warm glowing front & side windows with timber frames
    const frontWin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.13, 0.03), warmWindowMat);
    frontWin.position.set(0.13, 0.28, 0.245);
    root.add(frontWin);

    const winSill = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.025, 0.06), darkTimberMat);
    winSill.position.set(0.13, 0.205, 0.26);
    root.add(winSill);

    const sideWin = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.13, 0.14), warmWindowMat);
    sideWin.position.set(0.305, 0.28, 0.02);
    root.add(sideWin);

    // Front porch steps
    const step = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.12), stoneMat);
    step.position.set(-0.08, 0.04, 0.31);
    root.add(step);
  } else if (buildingId === 'pavilion') {
    // Serene Japanese tea pavilion
    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.08, 0.68), darkTimberMat);
    deck.position.y = 0.09;
    deck.castShadow = true;
    deck.receiveShadow = true;
    root.add(deck);

    // Corner wooden stilts
    const stiltGeo = new THREE.CylinderGeometry(0.026, 0.026, 0.12, 8);
    for (const sx of [-0.32, 0.32]) {
      for (const sz of [-0.28, 0.28]) {
        const stilt = new THREE.Mesh(stiltGeo, darkTimberMat);
        stilt.position.set(sx, 0.03, sz);
        root.add(stilt);
      }
    }

    // Glowing Shoji core
    const shoji = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.34, 0.44), warmWindowMat);
    shoji.position.y = 0.3;
    root.add(shoji);

    // Lattice wood pillars
    const pillarGeo = new THREE.BoxGeometry(0.042, 0.39, 0.042);
    for (const sx of [-0.26, 0, 0.26]) {
      for (const sz of [-0.23, 0.23]) {
        if (sx === 0 && sz > 0) continue; // keep front open
        const pillar = new THREE.Mesh(pillarGeo, darkTimberMat);
        pillar.position.set(sx, 0.32, sz);
        pillar.castShadow = true;
        root.add(pillar);
      }
    }

    // Tiered sweeping Japanese hip roof (4-sided curved-feel cone)
    const lowerRoof = new THREE.Mesh(new THREE.ConeGeometry(0.66, 0.24, 4), roofMat);
    lowerRoof.position.y = 0.6;
    lowerRoof.rotation.y = Math.PI / 4;
    lowerRoof.castShadow = true;
    lowerRoof.receiveShadow = true;
    root.add(lowerRoof);

    const upperRoof = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.18, 4), roofMat);
    upperRoof.position.y = 0.74;
    upperRoof.rotation.y = Math.PI / 4;
    upperRoof.castShadow = true;
    root.add(upperRoof);

    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 10), brassMat);
    finial.position.y = 0.85;
    root.add(finial);

    // Two hanging glowing paper lanterns under front eaves
    const lanternMat = new THREE.MeshStandardMaterial({
      color: '#FFF0C8',
      emissive: '#FFAA42',
      emissiveIntensity: glowIntensity * 1.15,
      roughness: 0.35,
    });
    for (const sx of [-0.36, 0.36]) {
      const lPivot = new THREE.Group();
      lPivot.position.set(sx, 0.49, 0.34);
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.08, 6), darkTimberMat);
      cord.position.y = -0.04;
      lPivot.add(cord);
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), lanternMat);
      globe.scale.set(0.88, 1.18, 0.88);
      globe.position.y = -0.1;
      lPivot.add(globe);
      root.add(lPivot);
      lanternPivots.push(lPivot);
    }

    // Wooden stairs
    const stairs = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.06, 0.14), warmTimberMat);
    stairs.position.set(0, 0.04, 0.38);
    root.add(stairs);
  } else if (buildingId === 'lighthouse') {
    // Coastal stone base
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.33, 0.1, 20), stoneMat);
    base.position.y = 0.04;
    base.castShadow = true;
    root.add(base);

    // Tapered whitewashed lighthouse tower
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.24, 0.78, 20), plasterMat);
    tower.position.set(-0.1, 0.44, 0);
    tower.castShadow = true;
    tower.receiveShadow = true;
    root.add(tower);

    // Warm terracotta decorative band
    const bandMat = new THREE.MeshStandardMaterial({
      color: '#B85A43',
      roughness: 0.72,
    });
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.205, 0.16, 20), bandMat);
    band.position.set(-0.1, 0.52, 0);
    root.add(band);

    // Gallery deck
    const gallery = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.045, 20), darkTimberMat);
    gallery.position.set(-0.1, 0.84, 0);
    root.add(gallery);

    // Lantern glass enclosure + glowing rotating beacon
    const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.16, 16), warmWindowMat);
    beacon.position.set(-0.1, 0.94, 0);
    root.add(beacon);
    beaconPivot = beacon;

    // Domed lighthouse cap
    const dome = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.16, 16), bandMat);
    dome.position.set(-0.1, 1.09, 0);
    dome.castShadow = true;
    root.add(dome);

    const spire = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), brassMat);
    spire.position.set(-0.1, 1.18, 0);
    root.add(spire);

    // Attached cozy keeper's annex cottage
    const annex = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.28, 0.34), plasterMat);
    annex.position.set(0.2, 0.18, 0.02);
    annex.castShadow = true;
    root.add(annex);

    const annexRoof = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.18, 4), bandMat);
    annexRoof.position.set(0.2, 0.4, 0.02);
    annexRoof.rotation.y = Math.PI / 4;
    annexRoof.castShadow = true;
    root.add(annexRoof);

    const annexWin = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.02), warmWindowMat);
    annexWin.position.set(0.22, 0.2, 0.195);
    root.add(annexWin);

    warmLight.position.set(-0.1, 0.95, 0.15);
  } else if (buildingId === 'observatory') {
    // Dressed stone base drum
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.41, 0.08, 24), stoneMat);
    plinth.position.y = 0.03;
    root.add(plinth);

    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.35, 0.38, 24), stoneMat);
    drum.position.y = 0.25;
    drum.castShadow = true;
    drum.receiveShadow = true;
    root.add(drum);

    // Cornice brass ring
    const cornice = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.024, 10, 28), brassMat);
    cornice.position.y = 0.45;
    cornice.rotation.x = Math.PI / 2;
    root.add(cornice);

    // Brushed brass hemispherical observatory dome
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.33, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2),
      brassMat
    );
    dome.position.y = 0.45;
    dome.castShadow = true;
    root.add(dome);

    // Recessed viewing slot + brass telescope peering skyward
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.24, 0.26), darkTimberMat);
    slot.position.set(0, 0.62, 0.17);
    slot.rotation.x = -0.35;
    root.add(slot);

    const telescope = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.044, 0.34, 14),
      brassMat
    );
    telescope.position.set(0, 0.69, 0.28);
    telescope.rotation.x = Math.PI / 3;
    telescope.castShadow = true;
    root.add(telescope);

    // Glowing arched doorway & side porthole windows
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.04), warmWindowMat);
    door.position.set(0, 0.18, 0.34);
    root.add(door);

    for (const angle of [-0.95, 0.95]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.03), warmWindowMat);
      win.position.set(Math.sin(angle) * 0.34, 0.24, Math.cos(angle) * 0.34);
      win.rotation.y = angle;
      root.add(win);
    }
  } else {
    // Glass Botanical Conservatory (greenhouse)
    const stoneBase = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.14, 0.52), stoneMat);
    stoneBase.position.y = 0.07;
    stoneBase.castShadow = true;
    stoneBase.receiveShadow = true;
    root.add(stoneBase);

    const glassMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#E8F1EC'),
      emissive: new THREE.Color('#FFBE66'),
      emissiveIntensity: isNightOrSunset ? 0.55 : 0.22,
      roughness: 0.14,
      metalness: 0.06,
      transparent: true,
      opacity: 0.68,
      clearcoat: 1.0,
    });

    const glassBox = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.34, 0.46), glassMat);
    glassBox.position.y = 0.31;
    root.add(glassBox);

    // Warm glowing botanical lantern core inside
    const coreGlow = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 12), warmWindowMat);
    coreGlow.position.set(0, 0.34, 0);
    root.add(coreGlow);

    // Tiny potted plants inside visible through glass
    const plantMat = new THREE.MeshStandardMaterial({ color: '#4B8246', roughness: 0.85 });
    for (const sx of [-0.18, 0.18]) {
      const plant = new THREE.Mesh(new THREE.DodecahedronGeometry(0.09, 1), plantMat);
      plant.position.set(sx, 0.22, 0.04);
      root.add(plant);
    }

    // Timber corner & roof mullions
    const postGeo = new THREE.BoxGeometry(0.036, 0.36, 0.036);
    for (const sx of [-0.31, 0, 0.31]) {
      for (const sz of [-0.23, 0.23]) {
        const post = new THREE.Mesh(postGeo, warmTimberMat);
        post.position.set(sx, 0.31, sz);
        root.add(post);
      }
    }

    // Glass pitched roof prism
    const gRoofShape = new THREE.Shape();
    gRoofShape.moveTo(-0.34, 0);
    gRoofShape.lineTo(0, 0.25);
    gRoofShape.lineTo(0.34, 0);
    gRoofShape.closePath();
    const gRoofGeo = new THREE.ExtrudeGeometry(gRoofShape, { depth: 0.48, bevelEnabled: false });
    gRoofGeo.center();
    const gRoof = new THREE.Mesh(gRoofGeo, glassMat);
    gRoof.position.set(0, 0.6, 0);
    root.add(gRoof);

    const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.52), warmTimberMat);
    ridge.position.set(0, 0.73, 0);
    root.add(ridge);
  }

  const animate = (elapsed: number) => {
    // Gentle hearth glow shimmer
    warmLight.intensity =
      (isNightOrSunset ? 2.2 : 0.85) + Math.sin(elapsed * 3.1) * 0.14;

    // Drifting chimney smoke puffs
    smokePuffs.forEach((puff, idx) => {
      const cycle = (elapsed * 0.32 + idx * 0.33) % 1;
      puff.position.y = 0.88 + cycle * 0.42;
      puff.position.x = 0.2 + Math.sin(elapsed * 1.1 + idx) * 0.04 + cycle * 0.08;
      const s = 0.65 + cycle * 0.85;
      puff.scale.setScalar(s);
      (puff.material as THREE.MeshStandardMaterial).opacity =
        Math.sin(cycle * Math.PI) * 0.42;
    });

    // Gentle paper lantern breeze swing
    lanternPivots.forEach((p, idx) => {
      p.rotation.z = Math.sin(elapsed * 1.4 + idx * 1.2) * 0.08;
    });

    // Subtle lighthouse beacon pulse
    if (beaconPivot) {
      const mat = (beaconPivot as THREE.Mesh).material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = glowIntensity + Math.sin(elapsed * 2.2) * 0.6;
    }
  };

  return { group: root, animate };
}
