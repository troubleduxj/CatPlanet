import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  CameraPresetId,
  CatProfile,
  LightingMoodId,
  PlanetDesign,
  TimeOfDayId,
} from '../types/catPlanet';
import { buildCatPlanet, PlanetBuildHandle } from './planetBuilder';
import {
  BUILDING_DIR,
  CAT_DIR,
  createGlowSpriteTexture,
  createStudioEnvironment,
  detectSoftwareGl,
  disposeObject3D,
  HERO_CLEARING_DIR,
  mulberry32,
  PLANET_BASE_RADIUS,
  POND_DIR,
} from './webglUtils';

export interface SceneOptions {
  initialAutoRotate?: boolean;
  cameraDistance?: number;
  enableZoom?: boolean;
  heroOffsetRight?: boolean;
  onCatClick?: () => void;
}

const DEFAULT_CAM_DIR = new THREE.Vector3(0.24, 0.56, 0.79).normalize();

export class CatPlanetSceneController {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private clock: THREE.Clock;
  private isSoftwareGl: boolean;
  private envMap: THREE.Texture;

  private keyLight: THREE.DirectionalLight;
  private fillLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;

  private starField: THREE.Points;
  private planetRoot: THREE.Group;
  private planetHandle: PlanetBuildHandle | null = null;

  private frameId = 0;
  private disposed = false;
  private autoRotate = true;
  private baseDistance: number;
  private heroOffsetRight: boolean;

  private resettingCamera = false;
  private targetCamPos = new THREE.Vector3();
  private targetLookAt = new THREE.Vector3(0, 0, 0);
  private onCatClick?: () => void;
  private pointerDownPos = new THREE.Vector2();
  private raycaster = new THREE.Raycaster();
  private ndcPointer = new THREE.Vector2();
  private catHitSphere = new THREE.Sphere(
    CAT_DIR.clone().multiplyScalar(PLANET_BASE_RADIUS + 0.34),
    0.58
  );

  private resizeObserver: ResizeObserver;

  constructor(container: HTMLElement, options: SceneOptions = {}) {
    this.container = container;
    this.isSoftwareGl = detectSoftwareGl();
    this.autoRotate = options.initialAutoRotate ?? true;
    this.baseDistance = options.cameraDistance ?? 7.1;
    this.heroOffsetRight = options.heroOffsetRight ?? false;
    this.onCatClick = options.onCatClick;

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';

    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#07090F');
    this.scene.fog = new THREE.FogExp2('#07090F', 0.018);

    // Mandatory studio environment map for physically rich specular & brass/water reflections
    this.envMap = createStudioEnvironment(this.renderer);
    this.scene.environment = this.envMap;

    this.camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 140);
    this.computeDefaultCameraPosition(this.camera.position);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enablePan = false;
    this.controls.enableZoom = options.enableZoom ?? true;
    this.controls.minDistance = 1.5;
    this.controls.maxDistance = 12.5;
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.055;
    this.controls.rotateSpeed = 0.72;
    this.controls.zoomSpeed = 0.85;
    this.controls.autoRotate = this.autoRotate;
    this.controls.autoRotateSpeed = 0.45;
    this.controls.target.set(0, 0, 0);

    // Cancel scripted camera transition smoothly if user interacts manually
    this.controls.addEventListener('start', () => {
      this.resettingCamera = false;
    });

    // Lightweight cat click detection (ignores orbit drags)
    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDown);
    this.renderer.domElement.addEventListener('pointerup', this.onPointerUp);

    // Balanced 3-point lighting rig (1 shadow caster with tight frustum)
    this.keyLight = new THREE.DirectionalLight('#FFE4BE', 2.4);
    this.keyLight.position.set(6, 7.5, 5.5);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.width = 1024;
    this.keyLight.shadow.mapSize.height = 1024;
    this.keyLight.shadow.camera.near = 1;
    this.keyLight.shadow.camera.far = 22;
    const d = 4.2;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.025;
    this.scene.add(this.keyLight);

    this.fillLight = new THREE.HemisphereLight('#8CA4D4', '#2A2233', 0.88);
    this.scene.add(this.fillLight);

    this.rimLight = new THREE.DirectionalLight('#9CC3FF', 1.15);
    this.rimLight.position.set(-6.5, 3.2, -5.5);
    this.scene.add(this.rimLight);

    // Deep starry cosmic background
    this.starField = this.buildStarField();
    this.scene.add(this.starField);

    // Planet container
    this.planetRoot = new THREE.Group();
    this.scene.add(this.planetRoot);

    this.clock = new THREE.Clock();

    // Handle WebGL context loss gracefully
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost);

    // Responsive container resize
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);
    this.handleResize();

    this.startLoop();
  }

  private onContextLost = (event: Event) => {
    event.preventDefault();
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
  };

  private computeDefaultCameraPosition(out: THREE.Vector3) {
    out.copy(DEFAULT_CAM_DIR).multiplyScalar(this.baseDistance);
  }

  private buildStarField(): THREE.Points {
    const rng = mulberry32(9911);
    const count = 1100;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const palette = [
      new THREE.Color('#FFF8EC'),
      new THREE.Color('#D5E3FF'),
      new THREE.Color('#FFE4C4'),
      new THREE.Color('#C4D6FF'),
    ];

    for (let i = 0; i < count; i++) {
      const r = 24 + rng() * 48;
      const theta = rng() * Math.PI * 2;
      const phi = Math.acos(2 * rng() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi);
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      const c = palette[Math.floor(rng() * palette.length)];
      const brightness = 0.5 + rng() * 0.5;
      colors[i * 3] = c.r * brightness;
      colors[i * 3 + 1] = c.g * brightness;
      colors[i * 3 + 2] = c.b * brightness;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const tex = createGlowSpriteTexture();
    const mat = new THREE.PointsMaterial({
      size: 0.42,
      map: tex,
      vertexColors: true,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    return new THREE.Points(geo, mat);
  }

  public setPlanet(cat: CatProfile, design: PlanetDesign): void {
    // Dispose previous planet cleanly
    if (this.planetHandle) {
      this.planetRoot.remove(this.planetHandle.group);
      disposeObject3D(this.planetHandle.group);
      this.planetHandle = null;
    }

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.planetHandle = buildCatPlanet(cat, design, maxAniso);
    this.planetRoot.add(this.planetHandle.group);
    this.applyLighting(design.lightingMood, design.timeOfDay);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  public applyLighting(mood: LightingMoodId, timeOfDay: TimeOfDayId): void {
    // Base key position & intensity from time of day
    let keyIntensity = 2.4;
    let fillIntensity = 0.88;
    let rimIntensity = 1.15;
    let bgHex = '#07090F';

    if (timeOfDay === 'dawn') {
      this.keyLight.position.set(7.5, 4.2, 5.2);
      keyIntensity = 2.25;
      fillIntensity = 0.95;
      bgHex = '#0A0D18';
    } else if (timeOfDay === 'day') {
      this.keyLight.position.set(5.5, 8.8, 5.5);
      keyIntensity = 2.75;
      fillIntensity = 1.12;
      bgHex = '#080C17';
    } else if (timeOfDay === 'sunset') {
      this.keyLight.position.set(7.2, 3.5, 5.8);
      keyIntensity = 2.45;
      fillIntensity = 0.86;
      bgHex = '#090913';
    } else {
      // night
      this.keyLight.position.set(-4.5, 6.5, 6.2);
      keyIntensity = 1.65;
      fillIntensity = 0.72;
      rimIntensity = 1.45;
      bgHex = '#05070D';
    }

    // Color temperatures from lighting mood
    if (mood === 'warm-golden') {
      this.keyLight.color.set('#FFD8A6');
      this.fillLight.color.set('#8FAAD9');
      this.fillLight.groundColor.set('#3A2923');
      this.rimLight.color.set('#B4D1FF');
    } else if (mood === 'soft-moonlight') {
      this.keyLight.color.set('#D2E2FF');
      this.fillLight.color.set('#6E88BF');
      this.fillLight.groundColor.set('#1F2638');
      this.rimLight.color.set('#96C2FF');
    } else if (mood === 'rose-twilight') {
      this.keyLight.color.set('#FFC9D4');
      this.fillLight.color.set('#A696CE');
      this.fillLight.groundColor.set('#382436');
      this.rimLight.color.set('#FFD5B8');
    } else {
      // crisp-aurora
      this.keyLight.color.set('#CBE8F5');
      this.fillLight.color.set('#7DA7D9');
      this.fillLight.groundColor.set('#222842');
      this.rimLight.color.set('#B4A4F0');
    }

    this.keyLight.intensity = keyIntensity;
    this.fillLight.intensity = fillIntensity;
    this.rimLight.intensity = rimIntensity;
    (this.scene.background as THREE.Color).set(bgHex);
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.set(bgHex);
    }
  }

  private onPointerDown = (e: PointerEvent) => {
    this.pointerDownPos.set(e.clientX, e.clientY);
  };

  private onPointerUp = (e: PointerEvent) => {
    if (!this.onCatClick) return;
    const dx = e.clientX - this.pointerDownPos.x;
    const dy = e.clientY - this.pointerDownPos.y;
    if (dx * dx + dy * dy > 36) return; // drag, not tap

    const rect = this.renderer.domElement.getBoundingClientRect();
    this.ndcPointer.set(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );
    this.raycaster.setFromCamera(this.ndcPointer, this.camera);
    this.catHitSphere.center
      .copy(CAT_DIR)
      .multiplyScalar(PLANET_BASE_RADIUS + 0.34);
    this.catHitSphere.center.y += this.planetRoot.position.y;
    if (this.raycaster.ray.intersectsSphere(this.catHitSphere)) {
      this.onCatClick();
    }
  };

  public setOnCatClick(cb?: () => void): void {
    this.onCatClick = cb;
  }

  public setAutoRotate(enabled: boolean): void {
    this.autoRotate = enabled;
    this.controls.autoRotate = enabled;
  }

  public setCameraPreset(preset: CameraPresetId): void {
    if (preset === 'overview') {
      this.computeDefaultCameraPosition(this.targetCamPos);
      this.targetLookAt.set(0, 0, 0);
    } else if (preset === 'cat') {
      const catPos = CAT_DIR.clone().multiplyScalar(PLANET_BASE_RADIUS + 0.34);
      this.targetLookAt.copy(catPos);
      this.targetCamPos.copy(catPos).add(new THREE.Vector3(0.42, 0.38, 1.48));
    } else if (preset === 'building') {
      const bPos = BUILDING_DIR.clone().multiplyScalar(PLANET_BASE_RADIUS + 0.32);
      this.targetLookAt.copy(bPos);
      this.targetCamPos.copy(bPos).add(new THREE.Vector3(-0.34, 0.48, 1.92));
    } else {
      // pond / lakeside looking toward summit clearing
      const pondPos = POND_DIR.clone().multiplyScalar(PLANET_BASE_RADIUS + 0.08);
      const summitPos = HERO_CLEARING_DIR.clone().multiplyScalar(PLANET_BASE_RADIUS + 0.16);
      this.targetLookAt.copy(pondPos).lerp(summitPos, 0.45);
      this.targetCamPos.copy(pondPos).add(new THREE.Vector3(0.46, 0.44, 1.95));
    }
    this.resettingCamera = true;
  }

  public resetCamera(): void {
    this.setCameraPreset('overview');
  }

  public zoomBy(factor: number): void {
    this.resettingCamera = false;
    const offset = this.camera.position.clone().sub(this.controls.target);
    const nextDist = THREE.MathUtils.clamp(
      offset.length() * factor,
      this.controls.minDistance,
      this.controls.maxDistance
    );
    offset.setLength(nextDist);
    this.camera.position.copy(this.controls.target).add(offset);
    this.controls.update();
  }

  public captureRawDataUrl(): string | null {
    try {
      this.renderer.render(this.scene, this.camera);
      return this.renderer.domElement.toDataURL('image/png');
    } catch {
      return null;
    }
  }

  public captureScreenshot(filename = 'cat-planet.png'): string | null {
    try {
      const dataUrl = this.captureRawDataUrl();
      if (!dataUrl) return null;
      const link = document.createElement('a');
      link.download = filename;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return dataUrl;
    } catch {
      return null;
    }
  }

  public captureThumbnailDataUrl(): string | null {
    try {
      this.renderer.render(this.scene, this.camera);
      const src = this.renderer.domElement;
      const thumb = document.createElement('canvas');
      thumb.width = 480;
      thumb.height = 360;
      const ctx = thumb.getContext('2d');
      if (!ctx) return null;
      // Center-crop to 4:3
      const srcAspect = src.width / src.height;
      const dstAspect = 4 / 3;
      let sx = 0,
        sy = 0,
        sw = src.width,
        sh = src.height;
      if (srcAspect > dstAspect) {
        sw = src.height * dstAspect;
        sx = (src.width - sw) / 2;
      } else {
        sh = src.width / dstAspect;
        sy = (src.height - sh) / 2;
      }
      ctx.drawImage(src, sx, sy, sw, sh, 0, 0, 480, 360);
      return thumb.toDataURL('image/jpeg', 0.82);
    } catch {
      return null;
    }
  }

  private handleResize(): void {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 1);
    const height = Math.max(this.container.clientHeight, 1);
    this.camera.aspect = width / height;

    // On wide desktop hero, gently shift view offset so the planet frames cleanly right-of-center
    if (this.heroOffsetRight && width >= 1024) {
      this.camera.setViewOffset(width, height, -width * 0.17, 0, width, height);
    } else {
      this.camera.clearViewOffset();
    }

    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (gl && typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 90);
    }
  }

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;
      const delta = Math.min(this.clock.getDelta(), 0.1);
      const elapsed = this.clock.getElapsedTime();

      // Gentle floating hover of the whole planet sphere
      this.planetRoot.position.y = Math.sin(elapsed * 0.72) * 0.065;

      // Very slow cosmic starfield drift
      this.starField.rotation.y = elapsed * 0.006;

      if (this.planetHandle) {
        this.planetHandle.animate(elapsed, delta);
      }

      if (this.resettingCamera) {
        const lambda = 5.5;
        this.camera.position.x = THREE.MathUtils.damp(
          this.camera.position.x,
          this.targetCamPos.x,
          lambda,
          delta
        );
        this.camera.position.y = THREE.MathUtils.damp(
          this.camera.position.y,
          this.targetCamPos.y,
          lambda,
          delta
        );
        this.camera.position.z = THREE.MathUtils.damp(
          this.camera.position.z,
          this.targetCamPos.z,
          lambda,
          delta
        );
        this.controls.target.x = THREE.MathUtils.damp(
          this.controls.target.x,
          this.targetLookAt.x,
          lambda,
          delta
        );
        this.controls.target.y = THREE.MathUtils.damp(
          this.controls.target.y,
          this.targetLookAt.y,
          lambda,
          delta
        );
        this.controls.target.z = THREE.MathUtils.damp(
          this.controls.target.z,
          this.targetLookAt.z,
          lambda,
          delta
        );
        if (
          this.camera.position.distanceTo(this.targetCamPos) < 0.02 &&
          this.controls.target.distanceTo(this.targetLookAt) < 0.02
        ) {
          this.camera.position.copy(this.targetCamPos);
          this.controls.target.copy(this.targetLookAt);
          this.resettingCamera = false;
        }
      }

      this.controls.update();
      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    tick();
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost);
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
    this.renderer.domElement.removeEventListener('pointerup', this.onPointerUp);
    this.controls.dispose();
    if (this.planetHandle) {
      disposeObject3D(this.planetHandle.group);
    }
    disposeObject3D(this.starField);
    this.envMap.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
