import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { CatProfile, PlanetDesign } from '../types/catPlanet';
import { CatPlanetSceneController } from '../three/CatPlanetScene';
import { THEME_THUMBNAILS } from '../data/presets';

export interface PlanetViewportHandle {
  resetCamera: () => void;
  zoomBy: (factor: number) => void;
  setAutoRotate: (enabled: boolean) => void;
  captureScreenshot: (filename?: string) => string | null;
  captureThumbnailDataUrl: () => string | null;
}

interface PlanetViewportProps {
  cat: CatProfile;
  design: PlanetDesign;
  autoRotate?: boolean;
  cameraDistance?: number;
  enableZoom?: boolean;
  heroOffsetRight?: boolean;
  className?: string;
}

export const PlanetViewport = forwardRef<PlanetViewportHandle, PlanetViewportProps>(
  function PlanetViewport(
    {
      cat,
      design,
      autoRotate = true,
      cameraDistance = 7.1,
      enableZoom = true,
      heroOffsetRight = false,
      className = 'w-full h-full',
    },
    ref
  ) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const controllerRef = useRef<CatPlanetSceneController | null>(null);
    const [webglFailed, setWebglFailed] = useState(false);

    // Mount WebGL renderer once in an isolated ref container
    useEffect(() => {
      const el = mountRef.current;
      if (!el) return;

      try {
        const ctrl = new CatPlanetSceneController(el, {
          initialAutoRotate: autoRotate,
          cameraDistance,
          enableZoom,
          heroOffsetRight,
        });
        controllerRef.current = ctrl;
        ctrl.setPlanet(cat, design);
        return () => {
          ctrl.dispose();
          controllerRef.current = null;
        };
      } catch {
        setWebglFailed(true);
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Rebuild planet meshes whenever design or cat appearance changes
    const planetSignature = JSON.stringify({
      presetId: cat.presetId,
      furColor: cat.furColor,
      theme: design.theme,
      terrainColor: design.terrainColor,
      building: design.building,
      decorations: [...design.decorations].sort(),
      timeOfDay: design.timeOfDay,
      seed: design.seed,
    });

    useEffect(() => {
      const ctrl = controllerRef.current;
      if (!ctrl) return;
      ctrl.setPlanet(cat, design);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [planetSignature]);

    // Update lighting instantaneously without rebuilding geometry
    useEffect(() => {
      const ctrl = controllerRef.current;
      if (!ctrl) return;
      ctrl.applyLighting(design.lightingMood, design.timeOfDay);
    }, [design.lightingMood, design.timeOfDay]);

    useEffect(() => {
      controllerRef.current?.setAutoRotate(autoRotate);
    }, [autoRotate]);

    useImperativeHandle(
      ref,
      () => ({
        resetCamera: () => controllerRef.current?.resetCamera(),
        zoomBy: (factor: number) => controllerRef.current?.zoomBy(factor),
        setAutoRotate: (enabled: boolean) => controllerRef.current?.setAutoRotate(enabled),
        captureScreenshot: (filename?: string) =>
          controllerRef.current?.captureScreenshot(filename) ?? null,
        captureThumbnailDataUrl: () =>
          controllerRef.current?.captureThumbnailDataUrl() ?? null,
      }),
      []
    );

    if (webglFailed) {
      return (
        <div className={`relative overflow-hidden bg-[#07090F] ${className}`}>
          <img
            src={THEME_THUMBNAILS[design.theme]}
            alt={cat.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover opacity-90"
          />
        </div>
      );
    }

    return (
      <div className={`relative overflow-hidden bg-[#07090F] ${className}`}>
        <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
      </div>
    );
  }
);
