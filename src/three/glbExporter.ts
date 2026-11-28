import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { CatProfile, PlanetDesign } from '../types/catPlanet';
import { buildCatModel } from './catBuilder';
import { buildCatPlanet } from './planetBuilder';
import { disposeObject3D } from './webglUtils';

function safeFileSlug(name: string, fallback: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fff]+/g, '-')
    .replace(/(^-|-$)/g, '');
  return slug || fallback;
}

function triggerBinaryDownload(buffer: ArrayBuffer, filename: string): void {
  const blob = new Blob([buffer], { type: 'model/gltf-binary' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1200);
}

/**
 * Converts InstancedMesh nodes to standard glTF-compatible Mesh groups and strips
 * non-glTF objects (Points, Lights, custom ShaderMaterial) before GLB export so
 * the resulting binary file opens cleanly in Blender, macOS QuickLook, and 3D viewers.
 */
function prepareForGltfExport(root: THREE.Group): THREE.Group {
  const exportRoot = new THREE.Group();
  exportRoot.name = root.name || 'CatPlanetExport';
  root.updateMatrixWorld(true);

  const instancedNodes: THREE.InstancedMesh[] = [];
  const toRemove: THREE.Object3D[] = [];

  root.traverse((obj) => {
    if ((obj as THREE.Light).isLight || (obj as THREE.Points).isPoints) {
      toRemove.push(obj);
      return;
    }
    if ((obj as THREE.InstancedMesh).isInstancedMesh) {
      instancedNodes.push(obj as THREE.InstancedMesh);
      return;
    }
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh && mesh.material) {
      const mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
      if ((mat as THREE.ShaderMaterial).isShaderMaterial) {
        toRemove.push(obj);
      }
    }
  });

  // Remove non-glTF nodes
  for (const rem of toRemove) {
    rem.parent?.remove(rem);
  }

  // Expand InstancedMesh into a compact group of meshes with baked color/transform
  const mat4 = new THREE.Matrix4();
  const color = new THREE.Color();

  for (const inst of instancedNodes) {
    const parent = inst.parent;
    if (!parent) continue;

    const expandedGroup = new THREE.Group();
    expandedGroup.name = inst.name || 'InstancedDecor';
    const baseMat = (
      Array.isArray(inst.material) ? inst.material[0] : inst.material
    ) as THREE.MeshStandardMaterial;

    // Limit count gently for crisp file sizes while keeping rich foliage density
    const count = Math.min(inst.count, 180);
    const colorCache = new Map<string, THREE.MeshStandardMaterial>();

    for (let i = 0; i < count; i++) {
      inst.getMatrixAt(i, mat4);
      let matToUse = baseMat;
      if (inst.instanceColor) {
        inst.getColorAt(i, color);
        const key = color.getHexString();
        let cached = colorCache.get(key);
        if (!cached) {
          cached = baseMat.clone();
          cached.color.copy(color);
          colorCache.set(key, cached);
        }
        matToUse = cached;
      }
      const m = new THREE.Mesh(inst.geometry, matToUse);
      m.applyMatrix4(mat4);
      expandedGroup.add(m);
    }

    parent.remove(inst);
    parent.add(expandedGroup);
  }

  exportRoot.add(root);
  return exportRoot;
}

/**
 * Exports a standalone structured 3D Cat model to standard binary `.glb` format.
 */
export async function exportCatToGlb(cat: CatProfile): Promise<void> {
  const handle = buildCatModel(cat.presetId, cat.furColor, 1, cat.model);
  handle.group.name = `Cat_${safeFileSlug(cat.name, 'companion')}`;
  const exporter = new GLTFExporter();

  try {
    const buffer = (await exporter.parseAsync(handle.group, {
      binary: true,
    })) as ArrayBuffer;
    triggerBinaryDownload(buffer, `${safeFileSlug(cat.name, 'cat')}.glb`);
  } finally {
    disposeObject3D(handle.group);
  }
}

/**
 * Exports the complete 3D spherical Cat Planet diorama to standard binary `.glb` format.
 */
export async function exportPlanetToGlb(
  cat: CatProfile,
  design: PlanetDesign,
  planetName: string
): Promise<void> {
  const handle = buildCatPlanet(cat, design, 4);
  handle.group.name = `Planet_${safeFileSlug(planetName, 'cat-planet')}`;
  const cleanRoot = prepareForGltfExport(handle.group);
  const exporter = new GLTFExporter();

  try {
    const buffer = (await exporter.parseAsync(cleanRoot, {
      binary: true,
    })) as ArrayBuffer;
    triggerBinaryDownload(buffer, `${safeFileSlug(planetName, 'cat-planet')}.glb`);
  } finally {
    disposeObject3D(cleanRoot);
  }
}
