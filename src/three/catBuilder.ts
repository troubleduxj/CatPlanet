import * as THREE from 'three';
import { CatPresetId } from '../types/catPlanet';
import { CAT_PRESETS } from '../data/presets';

export interface CatModelHandle {
  group: THREE.Group;
  animate: (elapsed: number) => void;
}

function createCatCoatTexture(presetId: CatPresetId, furTintHex?: string): THREE.CanvasTexture {
  const preset = CAT_PRESETS.find((p) => p.id === presetId) ?? CAT_PRESETS[0];
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const baseColor = new THREE.Color(preset.primaryColor);
  if (furTintHex) {
    baseColor.lerp(new THREE.Color(furTintHex), 0.14);
  }
  ctx.fillStyle = `#${baseColor.getHexString()}`;
  ctx.fillRect(0, 0, size, size);

  if (presetId === 'orange-tabby') {
    // Soft warm tabby stripes
    ctx.fillStyle = preset.accentColor;
    ctx.globalAlpha = 0.42;
    for (let y = 14; y < size; y += 26) {
      ctx.beginPath();
      ctx.ellipse(size * 0.5, y, size * 0.48, 5.5, 0.08, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 0.22;
    for (let x = 24; x < size; x += 38) {
      ctx.beginPath();
      ctx.ellipse(x, size * 0.5, 6, size * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (presetId === 'calico') {
    // Organic ginger & charcoal calico patches
    const patches = [
      { x: 56, y: 68, rx: 46, ry: 34, color: preset.secondaryColor },
      { x: 185, y: 92, rx: 44, ry: 38, color: preset.accentColor },
      { x: 112, y: 188, rx: 52, ry: 36, color: preset.secondaryColor },
      { x: 205, y: 196, rx: 38, ry: 30, color: preset.accentColor },
      { x: 42, y: 175, rx: 34, ry: 28, color: preset.accentColor },
    ];
    for (const p of patches) {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.rx, p.ry, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (presetId === 'ragdoll') {
    // Soft saddle shading across back
    const grad = ctx.createRadialGradient(size / 2, size * 0.55, 16, size / 2, size * 0.55, 118);
    grad.addColorStop(0, 'rgba(120, 98, 84, 0.34)');
    grad.addColorStop(0.65, 'rgba(145, 125, 110, 0.14)');
    grad.addColorStop(1, 'rgba(239, 232, 220, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  } else if (presetId === 'gray-white' || presetId === 'black-white') {
    // Subtle plush fur depth shading
    const grad = ctx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0, 'rgba(255,255,255,0.08)');
    grad.addColorStop(0.6, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(0,0,0,0.16)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  // Subtle plush micro-fur strokes across all coats
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 420; i++) {
    const x = ((i * 73) % size);
    const y = ((i * 41) % size);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 2, y + 6);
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
 * Builds a stylized-realistic sitting cat model (`THREE.Group`, 16+ sculpted parts)
 * anchored cleanly at bottom-center (y = 0) with gentle idle animation hooks.
 */
export function buildCatModel(
  presetId: CatPresetId,
  furTintHex?: string,
  scale = 1
): CatModelHandle {
  const preset = CAT_PRESETS.find((p) => p.id === presetId) ?? CAT_PRESETS[0];
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const coatTex = createCatCoatTexture(presetId, furTintHex);

  const primaryMat = new THREE.MeshPhysicalMaterial({
    map: coatTex,
    roughness: 0.84,
    metalness: 0.0,
    sheen: 0.55,
    sheenRoughness: 0.65,
    sheenColor: new THREE.Color(preset.secondaryColor),
  });

  const secondaryMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(preset.secondaryColor),
    roughness: 0.86,
    metalness: 0.0,
    sheen: 0.5,
    sheenRoughness: 0.7,
    sheenColor: new THREE.Color('#FFFFFF'),
  });

  // Ragdoll & tuxedo use darker points for ears/tail/mask
  const pointColor =
    presetId === 'ragdoll'
      ? preset.secondaryColor
      : presetId === 'calico'
        ? preset.accentColor
        : preset.primaryColor;

  const pointMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(pointColor),
    roughness: 0.82,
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
    color: new THREE.Color(preset.noseColor),
    roughness: 0.45,
    metalness: 0.05,
  });

  const eyeIrisMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(preset.eyeColor),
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

  const collarMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#9C3E36'),
    roughness: 0.68,
    metalness: 0.05,
  });

  const bellMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#E3B867'),
    roughness: 0.24,
    metalness: 0.86,
  });

  // 1. Body container (breathes gently)
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Sculpted sitting body via LatheGeometry
  const bodyProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.28, 0.08),
    new THREE.Vector2(0.27, 0.22),
    new THREE.Vector2(0.22, 0.38),
    new THREE.Vector2(0.16, 0.5),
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
    presetId === 'white-fluffy' || presetId === 'ragdoll'
      ? primaryMat
      : presetId === 'calico'
        ? primaryMat
        : secondaryMat;
  const bibGeo = new THREE.SphereGeometry(0.17, 18, 16);
  const bibMesh = new THREE.Mesh(bibGeo, bibMat);
  bibMesh.position.set(0, 0.34, 0.14);
  bibMesh.scale.set(0.92, 1.18, 0.72);
  bibMesh.castShadow = true;
  bodyGroup.add(bibMesh);

  // Tucked hind haunches (left & right)
  const haunchGeo = new THREE.SphereGeometry(0.15, 16, 14);
  for (const side of [-1, 1]) {
    const haunch = new THREE.Mesh(haunchGeo, primaryMat);
    haunch.position.set(side * 0.17, 0.13, -0.05);
    haunch.scale.set(0.75, 0.88, 1.25);
    haunch.castShadow = true;
    haunch.receiveShadow = true;
    bodyGroup.add(haunch);
  }

  // Front legs & neat sitting paws
  const legGeo = new THREE.CylinderGeometry(0.058, 0.048, 0.34, 14);
  const pawGeo = new THREE.SphereGeometry(0.06, 14, 12);
  const pawMat =
    presetId === 'ragdoll'
      ? pointMat
      : presetId === 'orange-tabby' || presetId === 'gray-white' || presetId === 'black-white'
        ? secondaryMat
        : primaryMat;

  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(legGeo, primaryMat);
    leg.position.set(side * 0.088, 0.17, 0.18);
    leg.rotation.x = 0.06;
    leg.castShadow = true;
    bodyGroup.add(leg);

    const paw = new THREE.Mesh(pawGeo, pawMat);
    paw.position.set(side * 0.088, 0.042, 0.22);
    paw.scale.set(1.0, 0.68, 1.32);
    paw.castShadow = true;
    paw.receiveShadow = true;
    bodyGroup.add(paw);
  }

  // Delicate collar & brass bell
  const collarGeo = new THREE.TorusGeometry(0.145, 0.018, 10, 24);
  const collar = new THREE.Mesh(collarGeo, collarMat);
  collar.position.set(0, 0.51, 0.03);
  collar.rotation.x = Math.PI / 2 + 0.22;
  bodyGroup.add(collar);

  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 12), bellMat);
  bell.position.set(0, 0.46, 0.17);
  bodyGroup.add(bell);

  // 2. Head group (tilts and looks curiously)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.62, 0.06);
  bodyGroup.add(headGroup);

  const headRadius = presetId === 'white-fluffy' ? 0.24 : 0.225;
  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(headRadius, 24, 20), primaryMat);
  headMesh.scale.set(1.12, 0.96, 1.02);
  headMesh.position.y = 0.06;
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  headGroup.add(headMesh);

  // Ragdoll facial mask patch
  if (presetId === 'ragdoll') {
    const maskMesh = new THREE.Mesh(new THREE.SphereGeometry(0.15, 18, 14), pointMat);
    maskMesh.position.set(0, 0.04, 0.14);
    maskMesh.scale.set(1.05, 0.85, 0.65);
    headGroup.add(maskMesh);
  }

  // Soft puffy cheeks & muzzle cushions
  const cheekMat =
    presetId === 'black-white' || presetId === 'gray-white' || presetId === 'orange-tabby'
      ? secondaryMat
      : presetId === 'ragdoll'
        ? pointMat
        : primaryMat;
  const cheekGeo = new THREE.SphereGeometry(0.072, 14, 12);
  for (const side of [-1, 1]) {
    const cheek = new THREE.Mesh(cheekGeo, cheekMat);
    cheek.position.set(side * 0.062, -0.012, 0.19);
    cheek.scale.set(1.15, 0.86, 0.82);
    headGroup.add(cheek);
  }

  // Little nose
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 10), noseMat);
  nose.position.set(0, 0.015, 0.235);
  nose.scale.set(1.25, 0.82, 0.8);
  headGroup.add(nose);

  // Expressive layered eyes + eyelids
  const eyelidMat = primaryMat;
  const eyelids: THREE.Mesh[] = [];
  for (const side of [-1, 1]) {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * 0.095, 0.078, 0.188);
    eyeGroup.rotation.y = side * 0.24;
    headGroup.add(eyeGroup);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.044, 16, 14), eyeIrisMat);
    iris.scale.set(1, 1.06, 0.62);
    eyeGroup.add(iris);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.027, 14, 12), pupilMat);
    pupil.position.set(0, 0, 0.018);
    pupil.scale.set(0.82, 1.15, 0.55);
    eyeGroup.add(pupil);

    const catchlight = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), catchlightMat);
    catchlight.position.set(side * 0.012, 0.016, 0.032);
    eyeGroup.add(catchlight);

    const lid = new THREE.Mesh(
      new THREE.SphereGeometry(0.047, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
      eyelidMat
    );
    lid.scale.set(1.04, 1.08, 0.68);
    lid.rotation.x = -1.15; // open by default
    eyeGroup.add(lid);
    eyelids.push(lid);
  }

  // Sculpted ears with pivots for gentle ear twitching
  const earGeo = new THREE.ConeGeometry(0.088, 0.19, 14);
  const innerEarGeo = new THREE.ConeGeometry(0.052, 0.13, 12);
  const earPivots: THREE.Group[] = [];

  for (const side of [-1, 1]) {
    const earPivot = new THREE.Group();
    earPivot.position.set(side * 0.135, 0.21, 0.01);
    earPivot.rotation.z = -side * 0.26;
    earPivot.rotation.x = 0.08;
    headGroup.add(earPivot);

    const outerEar = new THREE.Mesh(
      earGeo,
      presetId === 'ragdoll' || presetId === 'calico' ? pointMat : primaryMat
    );
    outerEar.position.y = 0.07;
    outerEar.scale.set(1.0, 1.0, 0.68);
    outerEar.castShadow = true;
    earPivot.add(outerEar);

    const innerEar = new THREE.Mesh(innerEarGeo, innerEarMat);
    innerEar.position.set(0, 0.062, 0.025);
    innerEar.scale.set(0.95, 0.92, 0.45);
    earPivot.add(innerEar);

    earPivots.push(earPivot);
  }

  // Delicate whiskers (3 per cheek)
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

  // 3. Curved Expressive Tail Pivot
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.09, -0.22);
  bodyGroup.add(tailPivot);

  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.06, 0.05, -0.18),
    new THREE.Vector3(0.18, 0.18, -0.24),
    new THREE.Vector3(0.24, 0.34, -0.14),
    new THREE.Vector3(0.18, 0.44, -0.04),
  ]);
  const tailGeo = new THREE.TubeGeometry(tailCurve, 20, 0.042, 10, false);
  const tailMat = presetId === 'ragdoll' ? pointMat : primaryMat;
  const tailMesh = new THREE.Mesh(tailGeo, tailMat);
  tailMesh.castShadow = true;
  tailPivot.add(tailMesh);

  const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.043, 10, 10), tailMat);
  tailTip.position.set(0.18, 0.44, -0.04);
  tailPivot.add(tailTip);

  // Subtle procedural idle animation
  const animate = (elapsed: number) => {
    // Calm breathing expansion
    const breath = Math.sin(elapsed * 2.0);
    bodyGroup.scale.set(1 + breath * 0.012, 1 + breath * 0.016, 1 + breath * 0.012);

    // Curious, serene head tilt & gentle glance
    headGroup.rotation.y = Math.sin(elapsed * 0.55) * 0.16 + Math.sin(elapsed * 0.23) * 0.08;
    headGroup.rotation.z = Math.sin(elapsed * 0.42 + 1.1) * 0.075;
    headGroup.rotation.x = Math.sin(elapsed * 0.7) * 0.04;

    // Graceful tail wave
    tailPivot.rotation.y = Math.sin(elapsed * 1.45) * 0.22;
    tailPivot.rotation.z = Math.cos(elapsed * 1.1) * 0.08;

    // Occasional delicate right-ear twitch every ~5.2s
    const twitchCycle = elapsed % 5.2;
    const twitch =
      twitchCycle > 4.85
        ? Math.sin(((twitchCycle - 4.85) / 0.35) * Math.PI * 2) * 0.18
        : 0;
    earPivots[1].rotation.z = -0.26 - twitch;
    earPivots[0].rotation.z = 0.26 + Math.sin(elapsed * 0.6) * 0.025;

    // Soft natural blink every ~4.1s
    const blinkCycle = elapsed % 4.1;
    let lidAngle = -1.15;
    if (blinkCycle > 3.92) {
      const p = Math.sin(((blinkCycle - 3.92) / 0.18) * Math.PI);
      lidAngle = THREE.MathUtils.lerp(-1.15, 0.05, p);
    }
    eyelids[0].rotation.x = lidAngle;
    eyelids[1].rotation.x = lidAngle;
  };

  return { group: root, animate };
}
