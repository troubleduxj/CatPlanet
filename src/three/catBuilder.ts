import * as THREE from 'three';
import {
  CatCoatPattern,
  CatMorphParams,
  CatPresetId,
} from '../types/catPlanet';
import { CAT_PRESETS } from '../data/presets';
import { resolveCatMorph } from '../utils/modelSerializer';

export interface CatModelHandle {
  group: THREE.Group;
  animate: (elapsed: number) => void;
}

function resolveEffectivePattern(
  presetId: CatPresetId,
  coatPattern: CatCoatPattern
): Exclude<CatCoatPattern, 'preset'> {
  if (coatPattern !== 'preset') return coatPattern;
  if (presetId === 'orange-tabby') return 'tabby';
  if (presetId === 'calico') return 'calico';
  if (presetId === 'ragdoll') return 'pointed';
  if (presetId === 'gray-white' || presetId === 'black-white') return 'bicolor';
  return 'solid';
}

function createCatCoatTexture(
  presetId: CatPresetId,
  furTintHex: string | undefined,
  effectivePattern: Exclude<CatCoatPattern, 'preset'>,
  fluff: CatMorphParams['furFluff']
): THREE.CanvasTexture {
  const preset = CAT_PRESETS.find((p) => p.id === presetId) ?? CAT_PRESETS[0];
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Blend strongly toward user's chosen fur color so custom coat tones shine cleanly
  const baseColor = new THREE.Color(preset.primaryColor);
  if (furTintHex) {
    baseColor.lerp(new THREE.Color(furTintHex), 0.72);
  }
  ctx.fillStyle = `#${baseColor.getHexString()}`;
  ctx.fillRect(0, 0, size, size);

  const darkerStripe = baseColor.clone().multiplyScalar(0.56);
  const lighterHighlight = baseColor.clone().lerp(new THREE.Color('#F7F1E6'), 0.45);

  if (effectivePattern === 'tabby') {
    ctx.fillStyle = `#${darkerStripe.getHexString()}`;
    ctx.globalAlpha = 0.48;
    for (let y = 14; y < size; y += 24) {
      ctx.beginPath();
      ctx.ellipse(size * 0.5, y, size * 0.48, 5.2, 0.08, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 0.24;
    for (let x = 22; x < size; x += 36) {
      ctx.beginPath();
      ctx.ellipse(x, size * 0.5, 5.5, size * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (effectivePattern === 'calico') {
    const patchWarm = '#D47E3E';
    const patchDark = '#37353C';
    const patches = [
      { x: 56, y: 68, rx: 46, ry: 34, color: patchWarm },
      { x: 185, y: 92, rx: 44, ry: 38, color: patchDark },
      { x: 112, y: 188, rx: 52, ry: 36, color: patchWarm },
      { x: 205, y: 196, rx: 38, ry: 30, color: patchDark },
      { x: 42, y: 175, rx: 34, ry: 28, color: patchDark },
    ];
    for (const p of patches) {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.rx, p.ry, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (effectivePattern === 'pointed') {
    const grad = ctx.createRadialGradient(
      size / 2,
      size * 0.55,
      16,
      size / 2,
      size * 0.55,
      118
    );
    grad.addColorStop(0, 'rgba(105, 86, 74, 0.36)');
    grad.addColorStop(0.65, 'rgba(135, 114, 99, 0.14)');
    grad.addColorStop(1, 'rgba(239, 232, 220, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  } else if (effectivePattern === 'bicolor') {
    const grad = ctx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0, 'rgba(255,255,255,0.12)');
    grad.addColorStop(0.58, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(0,0,0,0.15)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  } else {
    // Pure solid velvet subtle warmth gradient
    const grad = ctx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0, `#${lighterHighlight.getHexString()}22`);
    grad.addColorStop(1, 'rgba(0,0,0,0.1)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  // Fine fur micro-strokes scaled by fluffiness
  const strokeCount = fluff === 'long' ? 620 : fluff === 'plush' ? 480 : 340;
  const strokeLen = fluff === 'long' ? 9 : fluff === 'plush' ? 6.5 : 4.5;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.lineWidth = 1;
  for (let i = 0; i < strokeCount; i++) {
    const x = (i * 73) % size;
    const y = (i * 41) % size;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 2, y + strokeLen);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds a richly customizable, structured 3D sitting cat model (`THREE.Group`)
 * anchored at bottom-center (y = 0) with coat patterns, fluffiness/neck ruff,
 * face markings, white socks, eye styles & heterochromia, ear/tail morphology,
 * and tasteful diorama headwear & neck accessories.
 */
export function buildCatModel(
  presetId: CatPresetId,
  furTintHex?: string,
  scale = 1,
  morphInput?: Partial<CatMorphParams>
): CatModelHandle {
  const preset = CAT_PRESETS.find((p) => p.id === presetId) ?? CAT_PRESETS[0];
  const morph = resolveCatMorph(presetId, morphInput);
  const effectivePattern = resolveEffectivePattern(presetId, morph.coatPattern);

  const root = new THREE.Group();
  root.name = 'CatModelRoot';
  root.scale.setScalar(scale);

  const baseColor = new THREE.Color(preset.primaryColor);
  if (furTintHex) {
    baseColor.lerp(new THREE.Color(furTintHex), 0.72);
  }

  const coatTex = createCatCoatTexture(
    presetId,
    furTintHex,
    effectivePattern,
    morph.furFluff
  );

  const fluffRoughness =
    morph.furFluff === 'long' ? 0.92 : morph.furFluff === 'plush' ? 0.87 : 0.8;
  const fluffSheen =
    morph.furFluff === 'long' ? 0.78 : morph.furFluff === 'plush' ? 0.62 : 0.45;

  const primaryMat = new THREE.MeshPhysicalMaterial({
    map: coatTex,
    roughness: fluffRoughness,
    metalness: 0.0,
    sheen: fluffSheen,
    sheenRoughness: 0.65,
    sheenColor: new THREE.Color('#FAF4EA'),
  });

  const creamMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#F5EFE4'),
    roughness: fluffRoughness,
    metalness: 0.0,
    sheen: fluffSheen,
    sheenRoughness: 0.7,
    sheenColor: new THREE.Color('#FFFFFF'),
  });

  const pointShadeColor =
    effectivePattern === 'pointed'
      ? new THREE.Color('#6F5C4E')
      : effectivePattern === 'calico'
        ? new THREE.Color('#3A373F')
        : baseColor.clone().multiplyScalar(0.75);

  const pointMat = new THREE.MeshPhysicalMaterial({
    color: pointShadeColor,
    roughness: fluffRoughness,
    metalness: 0.0,
    sheen: 0.45,
    sheenRoughness: 0.65,
    sheenColor: new THREE.Color('#F5EFE6'),
  });

  const innerEarMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#D99B9A'),
    roughness: 0.88,
    metalness: 0.0,
  });

  const noseMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(morph.noseColor),
    roughness: 0.45,
    metalness: 0.05,
  });

  // Independent Left & Right eye iris materials (supports heterochromia!)
  const leftEyeIrisMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(morph.leftEyeColor),
    roughness: 0.12,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });

  const rightEyeIrisMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(morph.rightEyeColor),
    roughness: 0.12,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });

  const pupilMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#101218'),
    roughness: 0.08,
    metalness: 0.05,
    clearcoat: 1.0,
  });

  const catchlightMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF' });

  const whiskerMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#F4EFE8'),
    roughness: 0.6,
    metalness: 0.0,
  });

  const bellMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#E3B867'),
    roughness: 0.24,
    metalness: 0.86,
  });

  const accentFabricColor =
    morph.collarColor && morph.collarColor !== 'none' ? morph.collarColor : '#9C3E36';
  const accentFabricMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentFabricColor),
    roughness: 0.72,
    metalness: 0.04,
  });

  const chub = morph.chubbiness;
  const fluffBoost = morph.furFluff === 'long' ? 1.07 : morph.furFluff === 'plush' ? 1.03 : 1.0;
  const bodyW = chub * fluffBoost;

  // 1. Body container (breathes gently)
  const bodyGroup = new THREE.Group();
  bodyGroup.name = 'CatBody';
  root.add(bodyGroup);

  const bodyProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.24 * bodyW, 0.0),
    new THREE.Vector2(0.28 * bodyW, 0.08),
    new THREE.Vector2(0.27 * bodyW, 0.22),
    new THREE.Vector2(0.22 * bodyW, 0.38),
    new THREE.Vector2(0.16 * (0.9 + bodyW * 0.1), 0.5),
    new THREE.Vector2(0.13, 0.55),
    new THREE.Vector2(0.0, 0.57),
  ];
  const bodyGeo = new THREE.LatheGeometry(bodyProfile, 24);
  const bodyMesh = new THREE.Mesh(bodyGeo, primaryMat);
  bodyMesh.scale.set(0.95, 1.0, 1.12);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  bodyGroup.add(bodyMesh);

  // Soft chest bib / fluff
  const bibMat =
    effectivePattern === 'bicolor' || effectivePattern === 'tabby'
      ? creamMat
      : primaryMat;
  const bibGeo = new THREE.SphereGeometry(0.17, 18, 16);
  const bibMesh = new THREE.Mesh(bibGeo, bibMat);
  bibMesh.position.set(0, 0.34, 0.14 * bodyW);
  bibMesh.scale.set(0.92 * bodyW, 1.18, 0.72 * bodyW);
  bibMesh.castShadow = true;
  bodyGroup.add(bibMesh);

  // Plush Longhair Neck Ruff (extra sculpted tufts around chest & shoulders)
  if (morph.furFluff === 'long') {
    const ruffMat = effectivePattern === 'bicolor' ? creamMat : primaryMat;
    const tuftGeo = new THREE.SphereGeometry(0.082, 12, 10);
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const tuft = new THREE.Mesh(tuftGeo, ruffMat);
      tuft.position.set(
        Math.sin(ang) * 0.155 * bodyW,
        0.47 + Math.cos(ang) * 0.02,
        Math.cos(ang) * 0.145 * bodyW + 0.02
      );
      tuft.scale.set(1.1, 0.85, 0.95);
      tuft.castShadow = true;
      bodyGroup.add(tuft);
    }
  }

  // Tucked hind haunches
  const haunchGeo = new THREE.SphereGeometry(0.15, 16, 14);
  for (const side of [-1, 1]) {
    const haunch = new THREE.Mesh(haunchGeo, primaryMat);
    haunch.position.set(side * 0.17 * bodyW, 0.13, -0.05);
    haunch.scale.set(0.75 * bodyW, 0.88, 1.25);
    haunch.castShadow = true;
    haunch.receiveShadow = true;
    bodyGroup.add(haunch);
  }

  // Front legs & neat sitting paws (with optional white socks!)
  const legGeo = new THREE.CylinderGeometry(0.058, 0.048, 0.34, 14);
  const pawGeo = new THREE.SphereGeometry(0.06, 14, 12);
  const pawMat = morph.pawSocks
    ? creamMat
    : effectivePattern === 'pointed'
      ? pointMat
      : primaryMat;

  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(legGeo, primaryMat);
    leg.position.set(side * 0.088, 0.17, 0.175 * (0.85 + bodyW * 0.15));
    leg.rotation.x = 0.06;
    leg.castShadow = true;
    bodyGroup.add(leg);

    if (morph.pawSocks) {
      const sockCuff = new THREE.Mesh(
        new THREE.CylinderGeometry(0.054, 0.05, 0.08, 12),
        creamMat
      );
      sockCuff.position.set(side * 0.088, 0.065, 0.184 * (0.85 + bodyW * 0.15));
      bodyGroup.add(sockCuff);
    }

    const paw = new THREE.Mesh(pawGeo, pawMat);
    paw.position.set(side * 0.088, 0.042, 0.215 * (0.85 + bodyW * 0.15));
    paw.scale.set(1.0, 0.68, 1.32);
    paw.castShadow = true;
    paw.receiveShadow = true;
    bodyGroup.add(paw);
  }

  // Neck Accessories: Collar / Cozy Knit Scarf / Velvet Bowtie
  const neckRadius = 0.148 * (0.92 + bodyW * 0.08);
  if (morph.neckAccessory === 'collar') {
    const collarGeo = new THREE.TorusGeometry(neckRadius, 0.019, 10, 24);
    const collar = new THREE.Mesh(collarGeo, accentFabricMat);
    collar.position.set(0, 0.51, 0.03);
    collar.rotation.x = Math.PI / 2 + 0.22;
    bodyGroup.add(collar);

    if (morph.hasBell) {
      const bell = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 12), bellMat);
      bell.position.set(0, 0.46, 0.175 * (0.92 + bodyW * 0.08));
      bodyGroup.add(bell);
    }
  } else if (morph.neckAccessory === 'scarf') {
    const scarfMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(accentFabricColor),
      roughness: 0.92,
      metalness: 0.0,
    });
    const scarfRing = new THREE.Mesh(
      new THREE.TorusGeometry(neckRadius * 1.06, 0.042, 12, 26),
      scarfMat
    );
    scarfRing.position.set(0, 0.515, 0.03);
    scarfRing.rotation.x = Math.PI / 2 + 0.18;
    scarfRing.castShadow = true;
    bodyGroup.add(scarfRing);

    // Draped scarf tail over chest
    const drape = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.032, 0.16, 6, 10),
      scarfMat
    );
    drape.position.set(0.065, 0.39, 0.178 * (0.92 + bodyW * 0.08));
    drape.rotation.z = 0.16;
    drape.rotation.x = -0.18;
    drape.scale.set(1.25, 1.0, 0.52);
    drape.castShadow = true;
    bodyGroup.add(drape);
  } else if (morph.neckAccessory === 'bowtie') {
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(neckRadius, 0.013, 8, 22),
      accentFabricMat
    );
    band.position.set(0, 0.51, 0.03);
    band.rotation.x = Math.PI / 2 + 0.22;
    bodyGroup.add(band);

    const bowGroup = new THREE.Group();
    bowGroup.position.set(0, 0.475, 0.172 * (0.92 + bodyW * 0.08));
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), accentFabricMat);
    bowGroup.add(knot);
    const wingGeo = new THREE.ConeGeometry(0.038, 0.072, 10);
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(wingGeo, accentFabricMat);
      wing.position.set(side * 0.042, 0, 0);
      wing.rotation.z = side * (Math.PI / 2);
      wing.scale.set(1, 1, 0.45);
      bowGroup.add(wing);
    }
    bodyGroup.add(bowGroup);
  }

  // 2. Head group
  const headGroup = new THREE.Group();
  headGroup.name = 'CatHead';
  headGroup.position.set(0, 0.62, 0.06);
  bodyGroup.add(headGroup);

  const headRadius = (morph.furFluff === 'long' ? 0.238 : 0.225) * (0.94 + chub * 0.06);
  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(headRadius, 24, 20), primaryMat);
  headMesh.scale.set(1.12 * (0.94 + chub * 0.06), 0.96, 1.02);
  headMesh.position.y = 0.06;
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  headGroup.add(headMesh);

  // Pointed face mask (Siamese / Ragdoll)
  if (effectivePattern === 'pointed') {
    const maskMesh = new THREE.Mesh(new THREE.SphereGeometry(0.15, 18, 14), pointMat);
    maskMesh.position.set(0, 0.04, 0.14);
    maskMesh.scale.set(1.05, 0.85, 0.65);
    headGroup.add(maskMesh);
  }

  // Soft puffy cheeks & muzzle cushions
  const cheekMat =
    effectivePattern === 'bicolor' || effectivePattern === 'tabby'
      ? creamMat
      : effectivePattern === 'pointed'
        ? pointMat
        : primaryMat;
  const cheekGeo = new THREE.SphereGeometry(0.072, 14, 12);
  for (const side of [-1, 1]) {
    const cheek = new THREE.Mesh(cheekGeo, cheekMat);
    cheek.position.set(side * 0.062, -0.012, 0.19);
    cheek.scale.set(1.15 * (0.92 + chub * 0.08), 0.86, 0.82);
    headGroup.add(cheek);
  }

  // Optional Face Markings (Blaze, Forehead Tabby M, Beauty Mark, Soft Blush)
  if (morph.faceMarking === 'blaze') {
    const blaze = new THREE.Mesh(new THREE.SphereGeometry(0.064, 14, 12), creamMat);
    blaze.position.set(0, 0.085, 0.205);
    blaze.scale.set(0.62, 1.55, 0.45);
    headGroup.add(blaze);
  } else if (morph.faceMarking === 'forehead-m') {
    const stripeMat = new THREE.MeshStandardMaterial({
      color: baseColor.clone().multiplyScalar(0.45),
      roughness: 0.9,
    });
    for (const offset of [-0.042, 0, 0.042]) {
      const bar = new THREE.Mesh(new THREE.CapsuleGeometry(0.009, 0.05, 4, 8), stripeMat);
      bar.position.set(offset, 0.175, 0.196 - Math.abs(offset) * 0.22);
      bar.rotation.x = -0.35;
      bar.rotation.z = offset * 3.2;
      headGroup.add(bar);
    }
  } else if (morph.faceMarking === 'beauty-mark') {
    const dotMat = new THREE.MeshStandardMaterial({ color: '#3B3230', roughness: 0.85 });
    const mark = new THREE.Mesh(new THREE.SphereGeometry(0.017, 10, 10), dotMat);
    mark.position.set(0.095, -0.01, 0.236);
    mark.scale.set(1.1, 0.9, 0.45);
    headGroup.add(mark);
  } else if (morph.faceMarking === 'cheeks-blush') {
    const blushMat = new THREE.MeshStandardMaterial({
      color: '#E89BA5',
      roughness: 0.88,
      transparent: true,
      opacity: 0.68,
    });
    for (const side of [-1, 1]) {
      const blush = new THREE.Mesh(new THREE.SphereGeometry(0.038, 12, 10), blushMat);
      blush.position.set(side * 0.135, 0.025, 0.185);
      blush.scale.set(1.25, 0.68, 0.35);
      headGroup.add(blush);
    }
  }

  // Little nose
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 10), noseMat);
  nose.position.set(0, 0.015, 0.235);
  nose.scale.set(1.25, 0.82, 0.8);
  headGroup.add(nose);

  // Expressive layered eyes (supports Round / Almond / Sleepy / Starry + Heterochromia)
  const eyelidMat = primaryMat;
  const eyelids: THREE.Mesh[] = [];
  const baseLidOpenAngle = morph.eyeStyle === 'sleepy' ? -0.45 : -1.15;

  for (const side of [-1, 1]) {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * 0.095, 0.078, 0.188);
    eyeGroup.rotation.y = side * 0.24;
    if (morph.eyeStyle === 'almond') {
      eyeGroup.rotation.z = side * 0.14;
    }
    headGroup.add(eyeGroup);

    const irisMat = side === -1 ? leftEyeIrisMat : rightEyeIrisMat;
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.044, 16, 14), irisMat);
    iris.scale.set(
      morph.eyeStyle === 'almond' ? 1.12 : 1.0,
      morph.eyeStyle === 'almond' ? 0.88 : 1.06,
      0.62
    );
    eyeGroup.add(iris);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.027, 14, 12), pupilMat);
    pupil.position.set(0, 0, 0.018);
    pupil.scale.set(
      morph.eyeStyle === 'almond' ? 0.68 : morph.eyeStyle === 'starry' ? 0.98 : 0.82,
      morph.eyeStyle === 'almond' ? 1.05 : 1.15,
      0.55
    );
    eyeGroup.add(pupil);

    const catchlight = new THREE.Mesh(
      new THREE.SphereGeometry(morph.eyeStyle === 'starry' ? 0.013 : 0.011, 8, 8),
      catchlightMat
    );
    catchlight.position.set(side * 0.012, 0.016, 0.032);
    eyeGroup.add(catchlight);

    if (morph.eyeStyle === 'starry') {
      const miniStar = new THREE.Mesh(new THREE.SphereGeometry(0.0065, 8, 8), catchlightMat);
      miniStar.position.set(-side * 0.011, -0.012, 0.031);
      eyeGroup.add(miniStar);
    }

    const lid = new THREE.Mesh(
      new THREE.SphereGeometry(0.047, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
      eyelidMat
    );
    lid.scale.set(1.06, 1.08, 0.68);
    lid.rotation.x = baseLidOpenAngle;
    eyeGroup.add(lid);
    eyelids.push(lid);
  }

  // Sculpted ears supporting Pointed / Rounded / Folded styles + Ear Scale
  const earPivots: THREE.Group[] = [];
  const baseEarZ =
    morph.earStyle === 'folded' ? 0.88 : morph.earStyle === 'rounded' ? 0.32 : 0.26;
  const earMaterial =
    effectivePattern === 'pointed' || effectivePattern === 'calico' ? pointMat : primaryMat;

  const earGeo =
    morph.earStyle === 'rounded'
      ? new THREE.CapsuleGeometry(0.068, 0.07, 6, 12)
      : new THREE.ConeGeometry(0.088, morph.earStyle === 'folded' ? 0.16 : 0.19, 14);
  const innerEarGeo = new THREE.ConeGeometry(0.05, 0.115, 12);

  for (const side of [-1, 1]) {
    const earPivot = new THREE.Group();
    earPivot.position.set(
      side * (morph.earStyle === 'folded' ? 0.165 : 0.135),
      morph.earStyle === 'folded' ? 0.22 : 0.21,
      morph.earStyle === 'folded' ? 0.035 : 0.01
    );
    earPivot.rotation.z = -side * baseEarZ;
    earPivot.rotation.x = morph.earStyle === 'folded' ? 0.52 : 0.08;
    earPivot.scale.setScalar(morph.earScale);
    headGroup.add(earPivot);

    const outerEar = new THREE.Mesh(earGeo, earMaterial);
    outerEar.position.y = morph.earStyle === 'rounded' ? 0.055 : 0.07;
    outerEar.scale.set(1.0, 1.0, 0.66);
    outerEar.castShadow = true;
    earPivot.add(outerEar);

    if (morph.earStyle !== 'folded') {
      const innerEar = new THREE.Mesh(innerEarGeo, innerEarMat);
      innerEar.position.set(0, 0.058, 0.024);
      innerEar.scale.set(0.92, 0.88, 0.45);
      earPivot.add(innerEar);
    }

    earPivots.push(earPivot);
  }

  // Headwear Accessories (Flower / Painter Beret / Mini Star Crown / Dew Leaf / Angel Halo)
  let haloMesh: THREE.Mesh | null = null;
  if (morph.headwear === 'flower') {
    const flowerGroup = new THREE.Group();
    flowerGroup.position.set(-0.11, 0.25, 0.11);
    flowerGroup.rotation.set(0.32, -0.25, 0.35);
    const petalMat = new THREE.MeshStandardMaterial({
      color: '#F6C2D2',
      roughness: 0.72,
    });
    const centerMat = new THREE.MeshStandardMaterial({
      color: '#F0C75E',
      roughness: 0.55,
    });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const petal = new THREE.Mesh(new THREE.SphereGeometry(0.034, 10, 8), petalMat);
      petal.position.set(Math.cos(a) * 0.036, 0, Math.sin(a) * 0.036);
      petal.scale.set(1.0, 0.45, 1.0);
      flowerGroup.add(petal);
    }
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), centerMat);
    core.position.y = 0.01;
    flowerGroup.add(core);
    headGroup.add(flowerGroup);
  } else if (morph.headwear === 'beret') {
    const beretGroup = new THREE.Group();
    beretGroup.position.set(0.03, 0.275, 0.01);
    beretGroup.rotation.set(-0.12, 0.1, -0.22);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.165, 20, 14),
      accentFabricMat
    );
    dome.scale.set(1.12, 0.42, 1.05);
    dome.castShadow = true;
    beretGroup.add(dome);
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.008, 0.011, 0.045, 8),
      accentFabricMat
    );
    stem.position.set(0, 0.072, 0);
    stem.rotation.z = 0.25;
    beretGroup.add(stem);
    headGroup.add(beretGroup);
  } else if (morph.headwear === 'crown') {
    const crownGroup = new THREE.Group();
    crownGroup.position.set(0, 0.275, 0.035);
    crownGroup.rotation.x = 0.08;
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.072, 0.064, 0.045, 16),
      bellMat
    );
    crownGroup.add(band);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.055, 8), bellMat);
      spire.position.set(Math.cos(a) * 0.062, 0.045, Math.sin(a) * 0.062);
      crownGroup.add(spire);
    }
    headGroup.add(crownGroup);
  } else if (morph.headwear === 'leaf') {
    const leafGroup = new THREE.Group();
    leafGroup.position.set(0, 0.27, 0.02);
    const stemMat = new THREE.MeshStandardMaterial({ color: '#4E7D4B', roughness: 0.78 });
    const leafMat = new THREE.MeshStandardMaterial({ color: '#78AD62', roughness: 0.7 });
    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.01, 0.055, 0),
      new THREE.Vector3(0.035, 0.095, 0.01),
    ]);
    const stem = new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 8, 0.009, 6, false), stemMat);
    leafGroup.add(stem);

    for (const side of [-1, 1]) {
      const blade = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 10), leafMat);
      blade.position.set(0.035 + side * 0.038, 0.1, 0.01);
      blade.scale.set(1.25, 0.25, 0.65);
      blade.rotation.z = side * 0.32;
      leafGroup.add(blade);
    }
    headGroup.add(leafGroup);
  } else if (morph.headwear === 'halo') {
    const haloMat = new THREE.MeshStandardMaterial({
      color: '#FCE6A4',
      emissive: '#E5B85C',
      emissiveIntensity: 0.85,
      roughness: 0.22,
      metalness: 0.65,
    });
    haloMesh = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.014, 12, 32), haloMat);
    haloMesh.position.set(0, 0.37, 0.0);
    haloMesh.rotation.x = Math.PI / 2 - 0.12;
    headGroup.add(haloMesh);
  }

  // Delicate whiskers
  for (const side of [-1, 1]) {
    for (let i = -1; i <= 1; i++) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.09, -0.01 + i * 0.018, 0.21),
        new THREE.Vector3(side * 0.19, -0.014 + i * 0.032, 0.2),
        new THREE.Vector3(side * 0.28, -0.026 + i * 0.044, 0.16),
      ]);
      const whisker = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 6, 0.0038, 5, false),
        whiskerMat
      );
      headGroup.add(whisker);
    }
  }

  // 3. Expressive Tail supporting Curved / Fluffy / Bobtail styles
  const tailPivot = new THREE.Group();
  tailPivot.name = 'CatTail';
  tailPivot.position.set(0, 0.09, -0.22 * bodyW);
  bodyGroup.add(tailPivot);

  const tailMat = effectivePattern === 'pointed' ? pointMat : primaryMat;

  if (morph.tailStyle === 'bobtail') {
    const bob = new THREE.Mesh(new THREE.SphereGeometry(0.088, 14, 12), tailMat);
    bob.position.set(0, 0.04, -0.04);
    bob.scale.set(1.0, 1.08, 1.15);
    bob.castShadow = true;
    tailPivot.add(bob);
  } else {
    const isFluffy = morph.tailStyle === 'fluffy' || morph.furFluff === 'long';
    const tailRadius = isFluffy ? 0.062 : 0.042;
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.06, 0.05, -0.18),
      new THREE.Vector3(0.18, 0.18, -0.24),
      new THREE.Vector3(0.24, 0.34, -0.14),
      new THREE.Vector3(0.18, 0.44, -0.04),
    ]);
    const tailGeo = new THREE.TubeGeometry(tailCurve, 20, tailRadius, 10, false);
    const tailMesh = new THREE.Mesh(tailGeo, tailMat);
    tailMesh.castShadow = true;
    tailPivot.add(tailMesh);

    const tailTip = new THREE.Mesh(
      new THREE.SphereGeometry(tailRadius * 1.04, 10, 10),
      morph.pawSocks && effectivePattern === 'bicolor' ? creamMat : tailMat
    );
    tailTip.position.set(0.18, 0.44, -0.04);
    tailPivot.add(tailTip);
  }

  // Subtle procedural idle animation
  const animate = (elapsed: number) => {
    const breath = Math.sin(elapsed * 2.0);
    bodyGroup.scale.set(1 + breath * 0.012, 1 + breath * 0.016, 1 + breath * 0.012);

    headGroup.rotation.y =
      Math.sin(elapsed * 0.55) * 0.16 + Math.sin(elapsed * 0.23) * 0.08;
    headGroup.rotation.z = Math.sin(elapsed * 0.42 + 1.1) * 0.075;
    headGroup.rotation.x = Math.sin(elapsed * 0.7) * 0.04;

    if (haloMesh) {
      haloMesh.position.y = 0.37 + Math.sin(elapsed * 1.8) * 0.014;
      haloMesh.rotation.z = elapsed * 0.35;
    }

    const tailAmp = morph.tailStyle === 'bobtail' ? 0.12 : 0.22;
    tailPivot.rotation.y = Math.sin(elapsed * 1.45) * tailAmp;
    tailPivot.rotation.z = Math.cos(elapsed * 1.1) * 0.08;

    const twitchCycle = elapsed % 5.2;
    const twitch =
      twitchCycle > 4.85
        ? Math.sin(((twitchCycle - 4.85) / 0.35) * Math.PI * 2) *
          (morph.earStyle === 'folded' ? 0.08 : 0.18)
        : 0;
    earPivots[1].rotation.z = -baseEarZ - twitch;
    earPivots[0].rotation.z = baseEarZ + Math.sin(elapsed * 0.6) * 0.025;

    const blinkCycle = elapsed % 4.1;
    let lidAngle = baseLidOpenAngle;
    if (blinkCycle > 3.92) {
      const p = Math.sin(((blinkCycle - 3.92) / 0.18) * Math.PI);
      lidAngle = THREE.MathUtils.lerp(baseLidOpenAngle, 0.06, p);
    }
    eyelids[0].rotation.x = lidAngle;
    eyelids[1].rotation.x = lidAngle;
  };

  return { group: root, animate };
}
