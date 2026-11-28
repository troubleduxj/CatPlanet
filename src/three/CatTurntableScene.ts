import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CatMorphParams, CatPresetId } from '../types/catPlanet';
import { buildCatModel, CatModelHandle } from './catBuilder';
import {
  createStudioEnvironment,
  detectSoftwareGl,
  disposeObject3D,
} from './webglUtils';

/**
 * Dedicated interactive 3D studio turntable for inspecting cat presets up close.
 */
export class CatTurntableController {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private clock: THREE.Clock;
  private isSoftwareGl: boolean;
  private envMap: THREE.Texture;

  private catHandle: CatModelHandle | null = null;
  private catHolder: THREE.Group;
  private resizeObserver: ResizeObserver;
  private frameId = 0;
  private disposed = false;

  constructor(container: HTMLElement) {
    this.container = container;
    this.isSoftwareGl = detectSoftwareGl();

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#0B101C');

    this.envMap = createStudioEnvironment(this.renderer);
    this.scene.environment = this.envMap;

    this.camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 40);
    this.camera.position.set(0.35, 0.95, 2.35);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enablePan = false;
    this.controls.enableZoom = false;
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.autoRotate = true;
    this.controls.autoRotateSpeed = 1.1;
    this.controls.minPolarAngle = Math.PI * 0.28;
    this.controls.maxPolarAngle = Math.PI * 0.56;
    this.controls.target.set(0, 0.44, 0);

    const key = new THREE.DirectionalLight('#FFE4C2', 2.4);
    key.position.set(3, 5, 4);
    this.scene.add(key);

    const hemi = new THREE.HemisphereLight('#9DB6E2', '#262030', 1.0);
    this.scene.add(hemi);

    const rim = new THREE.DirectionalLight('#B0CEFF', 1.2);
    rim.position.set(-3, 2, -3);
    this.scene.add(rim);

    // Subtle mossy stone pedestal disc beneath the cat
    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.68, 0.1, 32),
      new THREE.MeshStandardMaterial({ color: '#39543B', roughness: 0.9 })
    );
    pedestal.position.y = -0.05;
    this.scene.add(pedestal);

    const rimRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.64, 0.014, 10, 48),
      new THREE.MeshStandardMaterial({ color: '#C9A462', roughness: 0.3, metalness: 0.8 })
    );
    rimRing.rotation.x = Math.PI / 2;
    rimRing.position.y = -0.01;
    this.scene.add(rimRing);

    this.catHolder = new THREE.Group();
    this.scene.add(this.catHolder);

    this.clock = new THREE.Clock();
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);
    this.handleResize();
    this.startLoop();
  }

  public setCat(
    presetId: CatPresetId,
    furTintHex?: string,
    morph?: Partial<CatMorphParams>
  ): void {
    if (this.catHandle) {
      this.catHolder.remove(this.catHandle.group);
      disposeObject3D(this.catHandle.group);
      this.catHandle = null;
    }
    this.catHandle = buildCatModel(presetId, furTintHex, 1.12, morph);
    this.catHolder.add(this.catHandle.group);
  }

  private handleResize(): void {
    if (this.disposed) return;
    const w = Math.max(this.container.clientWidth, 1);
    const h = Math.max(this.container.clientHeight, 1);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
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
      const elapsed = this.clock.getElapsedTime();
      if (this.catHandle) {
        this.catHandle.animate(elapsed);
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
    this.controls.dispose();
    if (this.catHandle) {
      disposeObject3D(this.catHandle.group);
    }
    this.envMap.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
