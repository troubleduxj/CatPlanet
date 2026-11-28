import { useEffect, useRef } from 'react';
import { CatMorphParams, CatPresetId } from '../types/catPlanet';
import { CatTurntableController } from '../three/CatTurntableScene';

interface CatTurntableViewportProps {
  presetId: CatPresetId;
  furColor: string;
  morph?: Partial<CatMorphParams>;
  className?: string;
}

export function CatTurntableViewport({
  presetId,
  furColor,
  morph,
  className = 'w-full h-full',
}: CatTurntableViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const ctrlRef = useRef<CatTurntableController | null>(null);
  const morphKey = JSON.stringify(morph ?? null);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    try {
      const ctrl = new CatTurntableController(el);
      ctrlRef.current = ctrl;
      ctrl.setCat(presetId, furColor, morph);
      return () => {
        ctrl.dispose();
        ctrlRef.current = null;
      };
    } catch {
      // Fallback handled gracefully by container background
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    ctrlRef.current?.setCat(presetId, furColor, morph);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [presetId, furColor, morphKey]);

  return (
    <div className={`relative overflow-hidden bg-[#0B101C] ${className}`}>
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
    </div>
  );
}
