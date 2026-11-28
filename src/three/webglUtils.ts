import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { PlanetThemeId } from '../types/catPlanet';

export const PLANET_BASE_RADIUS = 2.15;

// Direction vectors (normalized) for key hero landmarks on the sphere
export const HERO_CLEARING_DIR = new THREE.Vector3(0.08, 0.94, 0.33).normalize();
export const CAT_DIR = new THREE.Vector3(0.24, 0.9, 0.37).normalize();
export const BUILDING_DIR = new THREE.Vector3(-0.24, 0.91, 0.34).normalize();
export const POND_DIR = new THREE.Vector3(0.04, 0.68, 0.73).normalize();
export const BENCH_DIR = new THREE.Vector3(0.45, 0.82, 0.35).normalize();

const _up = new THREE.Vector3(0, 1, 0);
const _quat = new THREE.Quaternion();
const _yawQuat = new THREE.Quaternion();

let cachedIsSoftwareGl: boolean | null = null;

export function detectSoftwareGl(): boolean {
  if (cachedIsSoftwareGl !== null) return cachedIsSoftwareGl;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) {
      cachedIsSoftwareGl = true;
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedIsSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return cachedIsSoftwareGl;
  } catch {
    cachedIsSoftwareGl = true;
    return true;
  }
}

export function createStudioEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
  pmremGenerator.dispose();
  return envTex;
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Smooth continuous 3D trigonometric pseudo-noise on unit sphere direction.
 */
export function sphereNoise(x: number, y: number, z: number, seedOffset: number): number {
  const s = seedOffset * 0.137;
  const n1 =
    Math.sin(x * 2.6 + s) * Math.cos(y * 2.4 - s * 0.7) * Math.sin(z * 2.5 + s * 1.1);
  const n2 =
    0.5 *
    Math.sin(x * 5.2 - z * 3.1 + s * 1.4) *
    Math.cos(y * 4.8 + x * 2.2);
  const n3 =
    0.25 *
    Math.cos(z * 8.4 + y * 6.1 - s) *
    Math.sin(x * 7.5 - y * 4.3);
  return n1 + n2 + n3;
}

/**
 * Deterministic spherical terrain radius at any normalized direction `dir`.
 * Guarantees props sit flush on the surface with zero floating.
 */
export function terrainRadiusAt(
  dir: THREE.Vector3,
  theme: PlanetThemeId,
  seed: number
): number {
  const nx = dir.x;
  const ny = dir.y;
  const nz = dir.z;

  const hillAmp =
    theme === 'galaxy'
      ? 0.2
      : theme === 'snow'
        ? 0.17
        : theme === 'ocean'
          ? 0.16
          : 0.14;

  let h = sphereNoise(nx, ny, nz, seed) * hillAmp;

  // Gently flatten the summit clearing where cat & building sit
  const clearingDot = nx * HERO_CLEARING_DIR.x + ny * HERO_CLEARING_DIR.y + nz * HERO_CLEARING_DIR.z;
  const clearingMask = THREE.MathUtils.smoothstep(clearingDot, 0.78, 0.96);
  h = THREE.MathUtils.lerp(h, 0.08, clearingMask * 0.82);

  // Carve a calm pond basin (or wider ocean lagoon for ocean theme)
  const pondDot = nx * POND_DIR.x + ny * POND_DIR.y + nz * POND_DIR.z;
  const pondThreshold = theme === 'ocean' ? 0.56 : 0.875;
  const pondDepth = theme === 'ocean' ? 0.24 : 0.19;
  const pondMask = THREE.MathUtils.smoothstep(pondDot, pondThreshold, Math.min(0.99, pondThreshold + 0.11));
  h -= pondMask * pondDepth;

  // For ocean theme, also carve a second serene channel on the back hemisphere
  if (theme === 'ocean') {
    const backSeaDot = -nx * 0.35 - ny * 0.55 - nz * 0.75;
    const backSeaMask = THREE.MathUtils.smoothstep(backSeaDot, 0.35, 0.65);
    h -= backSeaMask * 0.22;
  }

  return PLANET_BASE_RADIUS + h;
}

export function waterLevelRadius(theme: PlanetThemeId): number {
  return theme === 'ocean' ? PLANET_BASE_RADIUS - 0.025 : PLANET_BASE_RADIUS - 0.035;
}

/**
 * Aligns an Object3D's +Y axis along unit vector `dir`, positions it at `dir * radius`,
 * and applies an optional rotation around local Y (surface normal).
 */
export function placeOnSphere(
  obj: THREE.Object3D,
  dir: THREE.Vector3,
  radius: number,
  yaw = 0
): void {
  const n = dir.clone().normalize();
  obj.position.copy(n).multiplyScalar(radius);
  _quat.setFromUnitVectors(_up, n);
  if (yaw !== 0) {
    _yawQuat.setFromAxisAngle(_up, yaw);
    _quat.multiply(_yawQuat);
  }
  obj.quaternion.copy(_quat);
}

/**
 * Soft radial glow sprite texture for floating fireflies, stars, and atmospheric motes.
 */
export function createGlowSpriteTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.28, 'rgba(255, 250, 235, 0.8)');
  grad.addColorStop(0.65, 'rgba(255, 240, 210, 0.2)');
  grad.addColorStop(1, 'rgba(255, 240, 210, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Subtle organic canvas grain bump texture for terrain & foliage tactile warmth.
 */
export function createOrganicBumpTexture(anisotropy = 4): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const rng = mulberry32(4242);
  for (let i = 0; i < size * size; i++) {
    const v = 115 + Math.floor(rng() * 48);
    img.data[i * 4] = v;
    img.data[i * 4 + 1] = v;
    img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  // Soften with subtle grass strokes
  ctx.strokeStyle = 'rgba(180,180,180,0.22)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 650; i++) {
    const x = rng() * size;
    const y = rng() * size;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rng() - 0.5) * 6, y + (rng() - 0.5) * 6);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Subtle planetary ring canvas texture with delicate concentric dust bands.
 */
export function createPlanetaryRingTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 32;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0.0, 'rgba(210, 220, 250, 0)');
  grad.addColorStop(0.16, 'rgba(205, 218, 250, 0.32)');
  grad.addColorStop(0.32, 'rgba(242, 224, 195, 0.58)');
  grad.addColorStop(0.45, 'rgba(190, 206, 245, 0.16)');
  grad.addColorStop(0.62, 'rgba(230, 236, 255, 0.52)');
  grad.addColorStop(0.82, 'rgba(218, 202, 240, 0.25)');
  grad.addColorStop(1.0, 'rgba(210, 220, 250, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function disposeObject3D(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const mat of mats) {
        const std = mat as THREE.MeshStandardMaterial;
        std.map?.dispose();
        std.bumpMap?.dispose();
        std.normalMap?.dispose();
        std.roughnessMap?.dispose();
        std.alphaMap?.dispose();
        mat.dispose();
      }
    }
  });
}
