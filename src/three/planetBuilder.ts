import * as THREE from 'three';
import {
  CatProfile,
  PlanetDesign,
  PlanetThemeId,
} from '../types/catPlanet';
import { buildCatModel } from './catBuilder';
import { buildSanctuaryBuilding } from './buildingsBuilder';
import {
  BENCH_DIR,
  BUILDING_DIR,
  CAT_DIR,
  createGlowSpriteTexture,
  createOrganicBumpTexture,
  createPlanetaryRingTexture,
  HERO_CLEARING_DIR,
  mulberry32,
  placeOnSphere,
  PLANET_BASE_RADIUS,
  POND_DIR,
  terrainRadiusAt,
  waterLevelRadius,
} from './webglUtils';

export interface PlanetBuildHandle {
  group: THREE.Group;
  animate: (elapsed: number, delta: number) => void;
}

interface TreePalette {
  trunk: string;
  foliage: string[];
  style: 'forest' | 'sakura' | 'ocean' | 'snow' | 'galaxy' | 'dream';
}

function getTreePalette(theme: PlanetThemeId): TreePalette {
  switch (theme) {
    case 'sakura':
      return {
        trunk: '#4E3936',
        foliage: ['#F4B8C8', '#F8CED9', '#E699B0', '#FCE0E7'],
        style: 'sakura',
      };
    case 'ocean':
      return {
        trunk: '#6C543E',
        foliage: ['#4E8050', '#5E9158', '#3F6F47', '#719E62'],
        style: 'ocean',
      };
    case 'snow':
      return {
        trunk: '#4D3B32',
        foliage: ['#466664', '#5A7B79', '#DCE7F3', '#C9DAEB'],
        style: 'snow',
      };
    case 'galaxy':
      return {
        trunk: '#3B3D52',
        foliage: ['#7F8FB8', '#9BA9D4', '#6978A4', '#C3CCE8'],
        style: 'galaxy',
      };
    case 'dream':
      return {
        trunk: '#6E5540',
        foliage: ['#D9B664', '#C9A455', '#E4C87D', '#9B89B8'],
        style: 'dream',
      };
    default:
      return {
        trunk: '#5B402D',
        foliage: ['#3F6D3C', '#528246', '#2F5933', '#669451'],
        style: 'forest',
      };
  }
}

function getWaterColor(theme: PlanetThemeId): { color: string; deep: string } {
  switch (theme) {
    case 'ocean':
      return { color: '#2FA6B8', deep: '#176E85' };
    case 'sakura':
      return { color: '#4B788E', deep: '#2D4F63' };
    case 'snow':
      return { color: '#8CB6D4', deep: '#5582A3' };
    case 'galaxy':
      return { color: '#405694', deep: '#24315C' };
    case 'dream':
      return { color: '#5898A8', deep: '#356778' };
    default:
      return { color: '#3E8DA6', deep: '#215B70' };
  }
}

function getAtmosphereColor(theme: PlanetThemeId, timeOfDay: PlanetDesign['timeOfDay']): string {
  if (timeOfDay === 'sunset') {
    return theme === 'sakura' ? '#F2A3B8' : '#E8A86E';
  }
  if (timeOfDay === 'dawn') {
    return '#E6B98C';
  }
  switch (theme) {
    case 'sakura':
      return '#E59CB4';
    case 'ocean':
      return '#6EC7D9';
    case 'snow':
      return '#9CC2EB';
    case 'galaxy':
      return '#8B9DE0';
    case 'dream':
      return '#DEC287';
    default:
      return '#85BA8E';
  }
}

/**
 * Builds a multi-part stylized tree (trunk + branches/tiers + foliage clusters)
 * anchored at bottom-center (y = 0) with canopy pivot for gentle wind sway.
 */
function buildTree(
  palette: TreePalette,
  rng: () => number,
  sharedTrunkMat: THREE.MeshStandardMaterial
): { group: THREE.Group; canopy: THREE.Group; phase: number } {
  const tree = new THREE.Group();
  const canopy = new THREE.Group();
  const phase = rng() * Math.PI * 2;
  const pickFoliage = () =>
    palette.foliage[Math.floor(rng() * palette.foliage.length)];

  if (palette.style === 'snow' || (palette.style === 'forest' && rng() > 0.48)) {
    // Layered evergreen pine / frosted fir
    const trunkH = 0.22 + rng() * 0.1;
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.045, trunkH, 7),
      sharedTrunkMat
    );
    trunk.position.y = trunkH / 2;
    trunk.castShadow = true;
    tree.add(trunk);

    canopy.position.y = trunkH * 0.8;
    const tiers = 3;
    for (let i = 0; i < tiers; i++) {
      const r = (0.21 - i * 0.048) * (0.9 + rng() * 0.2);
      const h = 0.22 - i * 0.02;
      const coneColor =
        palette.style === 'snow' && i === tiers - 1
          ? '#E5EFF8'
          : pickFoliage();
      const mat = new THREE.MeshStandardMaterial({
        color: coneColor,
        roughness: 0.88,
        flatShading: true,
      });
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), mat);
      cone.position.y = i * 0.13 + h * 0.45;
      cone.rotation.y = rng() * Math.PI;
      cone.castShadow = true;
      cone.receiveShadow = true;
      canopy.add(cone);

      if (palette.style === 'snow' && i < tiers - 1) {
        // Frosted snow cap accent on each pine tier
        const cap = new THREE.Mesh(
          new THREE.ConeGeometry(r * 0.72, h * 0.42, 7),
          new THREE.MeshStandardMaterial({ color: '#E8F1FA', roughness: 0.85, flatShading: true })
        );
        cap.position.y = cone.position.y + h * 0.28;
        canopy.add(cap);
      }
    }
    tree.add(canopy);
  } else if (palette.style === 'ocean') {
    // Coastal cypress or graceful curved palm
    const isPalm = rng() > 0.52;
    if (isPalm) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.05, 0.18, 0.02),
        new THREE.Vector3(0.11, 0.36, 0.04),
      ]);
      const trunk = new THREE.Mesh(new THREE.TubeGeometry(curve, 8, 0.026, 6, false), sharedTrunkMat);
      trunk.castShadow = true;
      tree.add(trunk);

      canopy.position.set(0.11, 0.36, 0.04);
      const frondMat = new THREE.MeshStandardMaterial({
        color: pickFoliage(),
        roughness: 0.82,
        side: THREE.DoubleSide,
      });
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const frond = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.24, 5), frondMat);
        frond.rotation.z = Math.PI / 2.2;
        frond.rotation.y = ang;
        frond.position.set(Math.cos(ang) * 0.1, 0.01, -Math.sin(ang) * 0.1);
        frond.castShadow = true;
        canopy.add(frond);
      }
      tree.add(canopy);
    } else {
      // Mediterranean slender cypress
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.032, 0.14, 7), sharedTrunkMat);
      trunk.position.y = 0.07;
      tree.add(trunk);
      canopy.position.y = 0.14;
      const cyMat = new THREE.MeshStandardMaterial({
        color: pickFoliage(),
        roughness: 0.86,
      });
      const foliage = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.28, 6, 10), cyMat);
      foliage.position.y = 0.2;
      foliage.scale.set(0.88, 1.12, 0.88);
      foliage.castShadow = true;
      canopy.add(foliage);
      tree.add(canopy);
    }
  } else {
    // Organic cloud-canopy tree (Oak, Sakura, Galaxy Silver Tree, Golden Dream Willow)
    const trunkH = 0.24 + rng() * 0.12;
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026, 0.052, trunkH, 8),
      sharedTrunkMat
    );
    trunk.position.y = trunkH / 2;
    trunk.rotation.z = (rng() - 0.5) * 0.12;
    trunk.castShadow = true;
    tree.add(trunk);

    // Subtle secondary fork branch
    const branch = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.024, 0.16, 6),
      sharedTrunkMat
    );
    branch.position.set(0.05, trunkH * 0.82, 0.02);
    branch.rotation.z = -0.52;
    tree.add(branch);

    canopy.position.y = trunkH;
    const clusterCount = palette.style === 'sakura' || palette.style === 'dream' ? 5 : 4;
    for (let i = 0; i < clusterCount; i++) {
      const ang = (i / clusterCount) * Math.PI * 2 + rng() * 0.5;
      const dist = i === 0 ? 0 : 0.085 + rng() * 0.055;
      const rad = i === 0 ? 0.165 + rng() * 0.04 : 0.115 + rng() * 0.04;
      const mat = new THREE.MeshStandardMaterial({
        color: pickFoliage(),
        roughness: palette.style === 'galaxy' ? 0.55 : 0.84,
        metalness: palette.style === 'galaxy' ? 0.22 : 0.0,
        flatShading: true,
      });
      const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(rad, 1), mat);
      puff.position.set(
        Math.cos(ang) * dist,
        i === 0 ? 0.11 : 0.06 + rng() * 0.07,
        Math.sin(ang) * dist
      );
      puff.scale.set(
        1.05,
        palette.style === 'dream' ? 1.25 : 0.85 + rng() * 0.2,
        1.05
      );
      puff.castShadow = true;
      puff.receiveShadow = true;
      canopy.add(puff);
    }
    tree.add(canopy);
  }

  return { group: tree, canopy, phase };
}

/**
 * Builds the complete spherical 3D miniature Cat Planet diorama.
 */
export function buildCatPlanet(
  cat: CatProfile,
  design: PlanetDesign,
  maxAnisotropy = 4
): PlanetBuildHandle {
  const root = new THREE.Group();
  const rng = mulberry32(design.seed * 17 + 31);
  const { theme, terrainColor, timeOfDay, building, decorations } = design;
  const isNightOrSunset = timeOfDay === 'night' || timeOfDay === 'sunset';
  const waterR = waterLevelRadius(theme);

  // =========================================================================
  // 1. SCULPTED SPHERICAL TERRAIN WITH VERTEX COLOR ELEVATION BLENDING
  // =========================================================================
  const terrainGeo = new THREE.IcosahedronGeometry(PLANET_BASE_RADIUS, 6);
  const posAttr = terrainGeo.attributes.position;
  const colors = new Float32Array(posAttr.count * 3);

  const primaryTerrain = new THREE.Color(terrainColor);
  const shadeTerrain = primaryTerrain.clone().multiplyScalar(0.68);
  const highlightTerrain = primaryTerrain.clone().lerp(new THREE.Color('#E8E1C8'), 0.24);
  const shoreColor = new THREE.Color(
    theme === 'snow'
      ? '#B4C7DC'
      : theme === 'galaxy'
        ? '#2B3550'
        : '#D2BC93'
  );
  const pathColor = new THREE.Color(
    theme === 'snow' ? '#B9CBE0' : theme === 'galaxy' ? '#576285' : '#B59B78'
  );

  const tmpDir = new THREE.Vector3();
  const tmpColor = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    tmpDir.set(posAttr.getX(i), posAttr.getY(i), posAttr.getZ(i)).normalize();
    const r = terrainRadiusAt(tmpDir, theme, design.seed);
    posAttr.setXYZ(i, tmpDir.x * r, tmpDir.y * r, tmpDir.z * r);

    // Elevation & shoreline vertex coloring
    const elev = r - PLANET_BASE_RADIUS;
    if (r < waterR + 0.045) {
      const shoreT = THREE.MathUtils.clamp((r - (waterR - 0.04)) / 0.085, 0, 1);
      tmpColor.copy(shoreColor).lerp(primaryTerrain, shoreT * 0.65);
    } else if (elev > 0.08) {
      const hiT = THREE.MathUtils.clamp((elev - 0.08) / 0.14, 0, 1);
      tmpColor.copy(primaryTerrain).lerp(highlightTerrain, hiT);
    } else {
      const loT = THREE.MathUtils.clamp((elev + 0.06) / 0.14, 0, 1);
      tmpColor.copy(shadeTerrain).lerp(primaryTerrain, loT);
    }

    // Subtle cobblestone-warm footpath connecting cottage -> cat -> pond
    const midPath = tmpDir.distanceTo(HERO_CLEARING_DIR);
    if (midPath < 0.24 && r > waterR + 0.04) {
      const pathT = 1 - THREE.MathUtils.smoothstep(midPath, 0.08, 0.24);
      tmpColor.lerp(pathColor, pathT * 0.28);
    }

    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }

  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const bumpTex = createOrganicBumpTexture(maxAnisotropy);
  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: theme === 'snow' ? 0.78 : 0.9,
    metalness: 0.02,
    bumpMap: bumpTex,
    bumpScale: 0.025,
  });

  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  terrainMesh.castShadow = true;
  root.add(terrainMesh);

  // =========================================================================
  // 2. SHIMMERING SPHERICAL WATER POND / OCEAN LAGOON
  // =========================================================================
  const waterPalette = getWaterColor(theme);
  const waterGeo = new THREE.SphereGeometry(waterR, 40, 32);
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(waterPalette.color),
    roughness: theme === 'snow' ? 0.18 : 0.09,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    transparent: true,
    opacity: theme === 'snow' ? 0.86 : 0.84,
  });

  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.receiveShadow = true;
  root.add(waterMesh);

  // =========================================================================
  // 3. HERO CAT & COZY SANCTUARY BUILDING ON SUMMIT CLEARING
  // =========================================================================
  const buildingRadius = terrainRadiusAt(BUILDING_DIR, theme, design.seed) - 0.035;
  const buildingHandle = buildSanctuaryBuilding(building, theme, isNightOrSunset);
  placeOnSphere(buildingHandle.group, BUILDING_DIR, buildingRadius, 0.42);
  root.add(buildingHandle.group);

  const catRadius = terrainRadiusAt(CAT_DIR, theme, design.seed) - 0.015;
  const catHandle = buildCatModel(cat.presetId, cat.furColor, 0.78, cat.model);
  placeOnSphere(catHandle.group, CAT_DIR, catRadius, -0.35);
  root.add(catHandle.group);

  // =========================================================================
  // 4. LUSH THEME VEGETATION (TREES + SWAYING CANOPIES)
  // =========================================================================
  const treePalette = getTreePalette(theme);
  const sharedTrunkMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(treePalette.trunk),
    roughness: 0.9,
    metalness: 0.02,
  });

  const animatedTrees: Array<{ canopy: THREE.Group; phase: number }> = [];
  const treeTargetCount = theme === 'ocean' ? 20 : 28;
  let attempts = 0;

  while (animatedTrees.length < treeTargetCount && attempts < 240) {
    attempts++;
    // Uniform point on unit sphere
    const u = rng();
    const v = rng();
    const theta = u * Math.PI * 2;
    const phi = Math.acos(2 * v - 1);
    const dir = new THREE.Vector3(
      Math.sin(phi) * Math.cos(theta),
      Math.cos(phi),
      Math.sin(phi) * Math.sin(theta)
    ).normalize();

    // Keep summit clearing around cat, building & pond open and legible
    if (dir.distanceTo(CAT_DIR) < 0.44) continue;
    if (dir.distanceTo(BUILDING_DIR) < 0.56) continue;
    if (dir.distanceTo(POND_DIR) < (theme === 'ocean' ? 0.65 : 0.46)) continue;
    if (dir.distanceTo(BENCH_DIR) < 0.34) continue;

    const r = terrainRadiusAt(dir, theme, design.seed);
    if (r < waterR + 0.045) continue;

    const built = buildTree(treePalette, rng, sharedTrunkMat);
    const s = 0.8 + rng() * 0.42;
    built.group.scale.setScalar(s);
    placeOnSphere(built.group, dir, r - 0.02, rng() * Math.PI * 2);
    root.add(built.group);
    animatedTrees.push({ canopy: built.canopy, phase: built.phase });
  }

  // =========================================================================
  // 5. INSTANCED GRASS TUFTS & MOSSY ROCKS ACROSS THE GLOBE
  // =========================================================================
  const dummy = new THREE.Object3D();
  const upVec = new THREE.Vector3(0, 1, 0);
  const qAlign = new THREE.Quaternion();
  const qSpin = new THREE.Quaternion();

  const grassCount = 240;
  const grassGeo = new THREE.ConeGeometry(0.026, 0.11, 4);
  grassGeo.translate(0, 0.055, 0);
  const grassMat = new THREE.MeshStandardMaterial({
    color: '#FFFFFF',
    roughness: 0.9,
    flatShading: true,
  });
  const grassInst = new THREE.InstancedMesh(grassGeo, grassMat, grassCount);
  const grassBase = new THREE.Color(terrainColor);
  const grassTint = new THREE.Color();

  let grassPlaced = 0;
  for (let i = 0; i < 650 && grassPlaced < grassCount; i++) {
    const theta = rng() * Math.PI * 2;
    const phi = Math.acos(2 * rng() - 1);
    const dir = new THREE.Vector3(
      Math.sin(phi) * Math.cos(theta),
      Math.cos(phi),
      Math.sin(phi) * Math.sin(theta)
    ).normalize();
    if (dir.distanceTo(BUILDING_DIR) < 0.42) continue;
    const r = terrainRadiusAt(dir, theme, design.seed);
    if (r < waterR + 0.03) continue;

    dummy.position.copy(dir).multiplyScalar(r - 0.01);
    qAlign.setFromUnitVectors(upVec, dir);
    qSpin.setFromAxisAngle(upVec, rng() * Math.PI * 2);
    dummy.quaternion.copy(qAlign).multiply(qSpin);
    const sc = 0.72 + rng() * 0.65;
    dummy.scale.set(sc, sc * (0.85 + rng() * 0.45), sc);
    dummy.updateMatrix();
    grassInst.setMatrixAt(grassPlaced, dummy.matrix);

    grassTint.copy(grassBase).offsetHSL((rng() - 0.5) * 0.04, 0.06, (rng() - 0.4) * 0.14);
    grassInst.setColorAt(grassPlaced, grassTint);
    grassPlaced++;
  }
  grassInst.count = grassPlaced;
  grassInst.instanceMatrix.needsUpdate = true;
  if (grassInst.instanceColor) grassInst.instanceColor.needsUpdate = true;
  grassInst.computeBoundingSphere();
  root.add(grassInst);

  // Smooth river boulders & pebbles (or luminous crystals for Galaxy theme!)
  const rockCount = 46;
  const rockGeo =
    theme === 'galaxy'
      ? new THREE.OctahedronGeometry(0.085, 0)
      : new THREE.DodecahedronGeometry(0.075, 0);
  const rockMat =
    theme === 'galaxy'
      ? new THREE.MeshPhysicalMaterial({
          color: '#A5B8F0',
          emissive: '#6D85D8',
          emissiveIntensity: 0.7,
          roughness: 0.18,
          metalness: 0.15,
          clearcoat: 1.0,
        })
      : new THREE.MeshStandardMaterial({
          color: theme === 'snow' ? '#95A5B8' : '#7E7C76',
          roughness: 0.92,
          flatShading: true,
        });

  const rockInst = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
  let rocksPlaced = 0;
  for (let i = 0; i < 260 && rocksPlaced < rockCount; i++) {
    const theta = rng() * Math.PI * 2;
    const phi = Math.acos(2 * rng() - 1);
    const dir = new THREE.Vector3(
      Math.sin(phi) * Math.cos(theta),
      Math.cos(phi),
      Math.sin(phi) * Math.sin(theta)
    ).normalize();
    if (dir.distanceTo(BUILDING_DIR) < 0.45 || dir.distanceTo(CAT_DIR) < 0.3) continue;
    const r = terrainRadiusAt(dir, theme, design.seed);
    if (r < waterR - 0.01) continue;

    dummy.position.copy(dir).multiplyScalar(r - 0.02);
    qAlign.setFromUnitVectors(upVec, dir);
    qSpin.setFromAxisAngle(upVec, rng() * Math.PI * 2);
    dummy.quaternion.copy(qAlign).multiply(qSpin);
    const sx = 0.65 + rng() * 0.9;
    const sy = theme === 'galaxy' ? 1.4 + rng() * 1.1 : 0.45 + rng() * 0.55;
    dummy.scale.set(sx, sy, sx * (0.8 + rng() * 0.4));
    dummy.updateMatrix();
    rockInst.setMatrixAt(rocksPlaced, dummy.matrix);
    rocksPlaced++;
  }
  rockInst.count = rocksPlaced;
  rockInst.instanceMatrix.needsUpdate = true;
  rockInst.computeBoundingSphere();
  root.add(rockInst);

  // =========================================================================
  // 6. SELECTABLE DECORATIONS
  // =========================================================================

  // A. Wildflowers / Lavender / Blossoms
  if (decorations.includes('flowers')) {
    const flowerCount = 115;
    const flowerGeo = new THREE.DodecahedronGeometry(0.036, 0);
    flowerGeo.translate(0, 0.045, 0);
    const flowerMat = new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      roughness: 0.72,
      flatShading: true,
    });
    const flowerInst = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerCount);
    const palette =
      theme === 'sakura'
        ? ['#F8C5D4', '#F29EB8', '#FFF2F6', '#E88AA7']
        : theme === 'dream'
          ? ['#B49CE0', '#E8C97D', '#D98E9E', '#F4EBDF']
          : theme === 'galaxy'
            ? ['#B0C4F8', '#E8D2A6', '#C9B3E8', '#9CE0D8']
            : ['#F4DC82', '#F2A38C', '#FFF7E6', '#D4A5E6'];

    const c = new THREE.Color();
    let fPlaced = 0;
    for (let i = 0; i < 420 && fPlaced < flowerCount; i++) {
      const theta = rng() * Math.PI * 2;
      const phi = Math.acos(2 * rng() - 1);
      const dir = new THREE.Vector3(
        Math.sin(phi) * Math.cos(theta),
        Math.cos(phi),
        Math.sin(phi) * Math.sin(theta)
      ).normalize();
      if (dir.distanceTo(BUILDING_DIR) < 0.44) continue;
      const r = terrainRadiusAt(dir, theme, design.seed);
      if (r < waterR + 0.035) continue;

      dummy.position.copy(dir).multiplyScalar(r - 0.005);
      qAlign.setFromUnitVectors(upVec, dir);
      dummy.quaternion.copy(qAlign);
      const s = 0.7 + rng() * 0.7;
      dummy.scale.set(s, s * 0.75, s);
      dummy.updateMatrix();
      flowerInst.setMatrixAt(fPlaced, dummy.matrix);
      c.set(palette[Math.floor(rng() * palette.length)]);
      flowerInst.setColorAt(fPlaced, c);
      fPlaced++;
    }
    flowerInst.count = fPlaced;
    flowerInst.instanceMatrix.needsUpdate = true;
    if (flowerInst.instanceColor) flowerInst.instanceColor.needsUpdate = true;
    flowerInst.computeBoundingSphere();
    root.add(flowerInst);
  }

  // B. Warm Glowing Garden Lanterns
  const lanternBulbs: THREE.Mesh[] = [];
  if (decorations.includes('lanterns')) {
    const lanternDirs = [
      new THREE.Vector3(0.03, 0.94, 0.34).normalize(),
      new THREE.Vector3(0.37, 0.84, 0.39).normalize(),
      new THREE.Vector3(-0.34, 0.78, 0.52).normalize(),
      new THREE.Vector3(-0.08, 0.92, -0.38).normalize(),
      new THREE.Vector3(0.55, 0.65, -0.52).normalize(),
    ];
    const postMat = new THREE.MeshStandardMaterial({ color: '#4A382B', roughness: 0.85 });
    const bulbMat = new THREE.MeshStandardMaterial({
      color: '#FFF1C7',
      emissive: '#FFAF45',
      emissiveIntensity: isNightOrSunset ? 2.6 : 1.15,
      roughness: 0.25,
    });

    for (const lDir of lanternDirs) {
      const r = terrainRadiusAt(lDir, theme, design.seed);
      if (r < waterR + 0.025) continue;
      const lantern = new THREE.Group();
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.2, 8), postMat);
      post.position.y = 0.1;
      lantern.add(post);

      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.04, 6), postMat);
      cap.position.y = 0.23;
      lantern.add(cap);

      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 10), bulbMat);
      bulb.position.y = 0.19;
      lantern.add(bulb);
      lanternBulbs.push(bulb);

      placeOnSphere(lantern, lDir, r - 0.01, 0);
      root.add(lantern);
    }
  }

  // C. Arched Pond Footbridge & Lily Pads
  if (decorations.includes('bridge')) {
    const bridgeGroup = new THREE.Group();
    const bridgeMat = new THREE.MeshStandardMaterial({
      color: theme === 'sakura' ? '#914B42' : '#7D5C42',
      roughness: 0.82,
    });
    const archCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.24, 0, 0),
      new THREE.Vector3(-0.1, 0.075, 0),
      new THREE.Vector3(0.1, 0.075, 0),
      new THREE.Vector3(0.24, 0, 0),
    ]);
    const deck = new THREE.Mesh(
      new THREE.TubeGeometry(archCurve, 14, 0.045, 6, false),
      bridgeMat
    );
    deck.scale.set(1, 0.45, 2.2);
    deck.castShadow = true;
    bridgeGroup.add(deck);

    for (const sz of [-0.085, 0.085]) {
      const rail = new THREE.Mesh(
        new THREE.TubeGeometry(archCurve, 14, 0.012, 6, false),
        bridgeMat
      );
      rail.position.set(0, 0.055, sz);
      bridgeGroup.add(rail);
    }

    const bridgeDir = POND_DIR.clone().lerp(HERO_CLEARING_DIR, 0.22).normalize();
    placeOnSphere(bridgeGroup, bridgeDir, waterR + 0.01, 0.55);
    root.add(bridgeGroup);
  }

  // D. Cozy Garden Bench & Hearth Stone
  if (decorations.includes('bench')) {
    const r = terrainRadiusAt(BENCH_DIR, theme, design.seed);
    if (r > waterR + 0.03) {
      const bench = new THREE.Group();
      const woodMat = new THREE.MeshStandardMaterial({ color: '#7D5538', roughness: 0.8 });
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.025, 0.1), woodMat);
      seat.position.y = 0.075;
      seat.castShadow = true;
      bench.add(seat);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.08, 0.02), woodMat);
      back.position.set(0, 0.125, -0.042);
      back.rotation.x = -0.15;
      bench.add(back);
      for (const sx of [-0.1, 0.1]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.08, 0.08), woodMat);
        leg.position.set(sx, 0.04, 0);
        bench.add(leg);
      }
      placeOnSphere(bench, BENCH_DIR, r - 0.01, -0.8);
      root.add(bench);
    }
  }

  // E. Delicate Translucent Planetary Ring (default on Galaxy, toggleable on any theme!)
  let ringMesh: THREE.Mesh | null = null;
  if (decorations.includes('ring')) {
    const ringGeo = new THREE.RingGeometry(PLANET_BASE_RADIUS * 1.36, PLANET_BASE_RADIUS * 1.88, 72);
    // Remap UV radially so gradient texture paints concentric rings
    const uv = ringGeo.attributes.uv;
    const pos = ringGeo.attributes.position;
    const innerR = PLANET_BASE_RADIUS * 1.36;
    const outerR = PLANET_BASE_RADIUS * 1.88;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const dist = Math.sqrt(vx * vx + vy * vy);
      const u = THREE.MathUtils.clamp((dist - innerR) / (outerR - innerR), 0, 1);
      uv.setXY(i, u, 0.5);
    }

    const ringTex = createPlanetaryRingTexture();
    const ringMat = new THREE.MeshBasicMaterial({
      map: ringTex,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = Math.PI / 2 - 0.34;
    ringMesh.rotation.y = 0.22;
    root.add(ringMesh);
  }

  // F. Floating Atmospheric Particles (Fireflies / Sakura Petals / Snowflakes / Star Motes)
  let particlePoints: THREE.Points | null = null;
  let particleBasePositions: Float32Array | null = null;
  let particlePhases: Float32Array | null = null;

  if (decorations.includes('fireflies')) {
    const pCount = 85;
    const pPositions = new Float32Array(pCount * 3);
    particleBasePositions = new Float32Array(pCount * 3);
    particlePhases = new Float32Array(pCount);

    for (let i = 0; i < pCount; i++) {
      const theta = rng() * Math.PI * 2;
      const phi = Math.acos(2 * rng() - 1);
      const rad = PLANET_BASE_RADIUS + 0.32 + rng() * 0.78;
      const x = rad * Math.sin(phi) * Math.cos(theta);
      const y = rad * Math.cos(phi);
      const z = rad * Math.sin(phi) * Math.sin(theta);
      pPositions[i * 3] = x;
      pPositions[i * 3 + 1] = y;
      pPositions[i * 3 + 2] = z;
      particleBasePositions[i * 3] = x;
      particleBasePositions[i * 3 + 1] = y;
      particleBasePositions[i * 3 + 2] = z;
      particlePhases[i] = rng() * Math.PI * 2;
    }

    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    const spriteTex = createGlowSpriteTexture();
    const pColor =
      theme === 'sakura'
        ? '#FFC6D8'
        : theme === 'snow'
          ? '#EAF4FF'
          : theme === 'galaxy'
            ? '#B5C8FF'
            : theme === 'ocean'
              ? '#BCEEF7'
              : '#FFE39E';

    const pMat = new THREE.PointsMaterial({
      color: pColor,
      map: spriteTex,
      size: theme === 'sakura' ? 0.13 : 0.12,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    particlePoints = new THREE.Points(pGeo, pMat);
    root.add(particlePoints);
  }

  // =========================================================================
  // 7. CINEMATIC FRESNEL ATMOSPHERE HALO
  // =========================================================================
  const atmoColor = new THREE.Color(getAtmosphereColor(theme, timeOfDay));
  const atmoGeo = new THREE.SphereGeometry(PLANET_BASE_RADIUS * 1.19, 40, 32);
  const atmoMat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: atmoColor },
      uIntensity: { value: isNightOrSunset ? 0.58 : 0.44 },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPosition.xyz);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uIntensity;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        float rim = clamp(1.0 - abs(dot(vNormal, vViewDir)), 0.0, 1.0);
        float glow = pow(rim, 3.0) * uIntensity;
        gl_FragColor = vec4(uColor, glow);
      }
    `,
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const atmosphere = new THREE.Mesh(atmoGeo, atmoMat);
  root.add(atmosphere);

  // =========================================================================
  // 8. SUBTLE LIVING ANIMATION LOOP
  // =========================================================================
  const animate = (elapsed: number, _delta: number) => {
    catHandle.animate(elapsed);
    buildingHandle.animate(elapsed);

    // Gentle breeze swaying across tree canopies
    for (let i = 0; i < animatedTrees.length; i++) {
      const t = animatedTrees[i];
      t.canopy.rotation.z = Math.sin(elapsed * 1.15 + t.phase) * 0.045;
      t.canopy.rotation.x = Math.cos(elapsed * 0.9 + t.phase) * 0.03;
    }

    // Subtle water surface breath / shimmer
    const wPulse = 1 + Math.sin(elapsed * 1.6) * 0.0022;
    waterMesh.scale.setScalar(wPulse);
    waterMesh.rotation.y = elapsed * 0.015;

    // Gentle ring rotation
    if (ringMesh) {
      ringMesh.rotation.z = elapsed * 0.045;
    }

    // Drifting fireflies / petals / snowflakes
    if (particlePoints && particleBasePositions && particlePhases) {
      const attr = particlePoints.geometry.attributes.position as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      for (let i = 0; i < particlePhases.length; i++) {
        const ph = particlePhases[i];
        const bx = particleBasePositions[i * 3];
        const by = particleBasePositions[i * 3 + 1];
        const bz = particleBasePositions[i * 3 + 2];
        const drift = Math.sin(elapsed * 0.85 + ph) * 0.08;
        const bob = Math.cos(elapsed * 0.65 + ph * 1.3) * 0.08;
        arr[i * 3] = bx + drift;
        arr[i * 3 + 1] = by + bob;
        arr[i * 3 + 2] = bz + Math.sin(elapsed * 0.72 + ph * 0.7) * 0.08;
      }
      attr.needsUpdate = true;
      particlePoints.rotation.y = elapsed * 0.04;
    }
  };

  return { group: root, animate };
}
