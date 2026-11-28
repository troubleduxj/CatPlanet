import { useEffect, useRef } from 'react';
import { CatPresetId } from '../types/catPlanet';
import { CatTurntableController } from '../three/CatTurntableScene';

interface CatTurntableViewportProps {
  presetId: CatPresetId;
  furColor: string;
  className?: string;
}

export function CatTurntableViewport({
  presetId,
  furColor,
  className = 'w-full h-full',
}: CatTurntableViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const ctrlRef = useRef<CatTurntableController | null>(null);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    try {
      const ctrl = new CatTurntableController(el);
      ctrlRef.current = ctrl;
      ctrl.setCat(presetId, furColor);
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
    ctrlRef.current?.setCat(presetId, furColor);
  }, [presetId, furColor]);

  return (
    <div className={`relative overflow-hidden bg-[#0B101C] ${className}`}>
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
    </div>
  );
}
