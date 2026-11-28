import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Box,
  Check,
  Download,
  FileJson,
  Loader2,
  Upload,
  X,
} from 'lucide-react';
import { CatPlanetRecord, CatProfile, Language } from '../types/catPlanet';
import { getTranslations } from '../i18n/translations';
import {
  buildPlanetModelDocument,
  downloadCatModelJson,
  downloadPlanetModelJson,
  parseStructuredModelFile,
  resolveCatMorph,
} from '../utils/modelSerializer';
import { exportCatToGlb, exportPlanetToGlb } from '../three/glbExporter';

interface ModelTransferModalProps {
  mode: 'full' | 'import';
  planet?: CatPlanetRecord;
  language: Language;
  creatorName: string;
  onImportPlanet: (planet: CatPlanetRecord) => void;
  onImportCat: (cat: CatProfile) => void;
  onClose: () => void;
}

export function ModelTransferModal({
  mode,
  planet,
  language,
  creatorName,
  onImportPlanet,
  onImportCat,
  onClose,
}: ModelTransferModalProps) {
  const t = getTranslations(language);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [doneKey, setDoneKey] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const blueprintMeta = useMemo(() => {
    if (!planet) return null;
    const doc = buildPlanetModelDocument(planet);
    const morph = resolveCatMorph(planet.cat.presetId, planet.cat.model);
    return {
      schema: `${doc.schema} · v${doc.version}`,
      seed: planet.design.seed,
      landmarkCount: doc.planet.sceneGraph.landmarks.length,
      morphSummary: `${t.catMorph[
        morph.earStyle === 'pointed'
          ? 'earPointed'
          : morph.earStyle === 'rounded'
            ? 'earRounded'
            : 'earFolded'
      ]} · ${t.catMorph[
        morph.tailStyle === 'curved'
          ? 'tailCurved'
          : morph.tailStyle === 'fluffy'
            ? 'tailFluffy'
            : 'tailBobtail'
      ]}`,
    };
  }, [planet, t.catMorph]);

  const markDone = (key: string) => {
    setDoneKey(key);
    window.setTimeout(() => {
      setDoneKey((curr) => (curr === key ? null : curr));
    }, 2000);
  };

  const handleDownloadPlanetJson = () => {
    if (!planet) return;
    downloadPlanetModelJson(planet);
    markDone('planet-json');
  };

  const handleDownloadCatJson = () => {
    if (!planet) return;
    downloadCatModelJson(planet.cat);
    markDone('cat-json');
  };

  const handleDownloadPlanetGlb = async () => {
    if (!planet || busyKey) return;
    setBusyKey('planet-glb');
    setErrorMsg(null);
    try {
      await exportPlanetToGlb(planet.cat, planet.design, planet.planetName);
      markDone('planet-glb');
    } catch {
      setErrorMsg(
        language === 'zh'
          ? '导出星球 3D 模型失败，请稍后重试。'
          : 'Could not export 3D planet mesh. Please try again.'
      );
    } finally {
      setBusyKey(null);
    }
  };

  const handleDownloadCatGlb = async () => {
    if (!planet || busyKey) return;
    setBusyKey('cat-glb');
    setErrorMsg(null);
    try {
      await exportCatToGlb(planet.cat);
      markDone('cat-glb');
    } catch {
      setErrorMsg(
        language === 'zh'
          ? '导出猫咪 3D 模型失败，请稍后重试。'
          : 'Could not export 3D cat mesh. Please try again.'
      );
    } finally {
      setBusyKey(null);
    }
  };

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setErrorMsg(null);
    if (file.size > 2 * 1024 * 1024) {
      setErrorMsg(
        language === 'zh'
          ? '文件超过 2 MB 上限，请选择结构化 JSON 模型文件。'
          : 'File exceeds 2 MB limit. Please upload a structured JSON blueprint.'
      );
      return;
    }

    try {
      const text = await file.text();
      const result = parseStructuredModelFile(text, creatorName);
      if (result.kind === 'error') {
        setErrorMsg(
          result.reason === 'invalid-json'
            ? t.models.invalidJson
            : t.models.unsupportedSchema
        );
        return;
      }
      if (result.kind === 'planet') {
        onImportPlanet(result.planet);
        onClose();
      } else {
        onImportCat(result.cat);
        onClose();
      }
    } catch {
      setErrorMsg(t.models.invalidJson);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'full' ? t.models.title : t.models.importTitle}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-[#0D1322] border border-white/[0.11] rounded-xl overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-white/[0.08] flex items-start justify-between gap-4">
          <div>
            <h2 className="font-editorial text-2xl md:text-3xl font-semibold text-[#F8F3EA]">
              {mode === 'full' ? t.models.title : t.models.importTitle}
            </h2>
            <p className="mt-1 text-xs md:text-sm text-[#9BA3B4]">
              {mode === 'full' ? t.models.subtitle : t.models.importSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.shareDialog.close}
            className="p-1.5 rounded-lg text-[#8D96A8] hover:text-[#F5F0E6] hover:bg-white/[0.06] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[78vh] overflow-y-auto">
          {mode === 'full' && planet && blueprintMeta && (
            <>
              {/* Compact Structured Schema Summary */}
              <div className="rounded-lg bg-[#080C16] border border-white/[0.07] p-4">
                <div className="text-xs font-medium text-[#E2B46D] mb-3">
                  {t.models.schemaSummaryTitle}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div>
                    <div className="text-[#7E8799]">{t.models.schemaLabel}</div>
                    <div className="mt-0.5 text-[#E5DFD3] font-mono text-[11px] truncate">
                      v1.0 JSON
                    </div>
                  </div>
                  <div>
                    <div className="text-[#7E8799]">{t.models.seedLabel}</div>
                    <div className="mt-0.5 text-[#E5DFD3] tabular-nums">
                      #{blueprintMeta.seed}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#7E8799]">{t.models.landmarksLabel}</div>
                    <div className="mt-0.5 text-[#E5DFD3] tabular-nums">
                      {blueprintMeta.landmarkCount}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#7E8799]">{t.models.catModelLabel}</div>
                    <div className="mt-0.5 text-[#E5DFD3] truncate">
                      {blueprintMeta.morphSummary}
                    </div>
                  </div>
                </div>
              </div>

              {/* Complete Planet Exports */}
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#9BA3B4] mb-3">
                  {t.models.planetSectionTitle}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={handleDownloadPlanetJson}
                    className="p-4 rounded-lg bg-[#11182A] hover:bg-[#162038] border border-white/[0.09] hover:border-[#E2B46D]/55 text-left transition-colors cursor-pointer group"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <FileJson className="w-4 h-4 text-[#E2B46D]" />
                      {doneKey === 'planet-json' ? (
                        <span className="inline-flex items-center gap-1 text-[11px] text-[#E2B46D]">
                          <Check className="w-3.5 h-3.5" />
                          {t.models.downloaded}
                        </span>
                      ) : (
                        <Download className="w-3.5 h-3.5 text-[#8C95A6] group-hover:text-[#E2B46D]" />
                      )}
                    </div>
                    <div className="mt-2.5 text-sm font-medium text-[#F5F0E6]">
                      {t.models.planetJsonTitle}
                    </div>
                    <div className="mt-1 text-xs leading-relaxed text-[#9BA3B4]">
                      {t.models.planetJsonDesc}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadPlanetGlb}
                    disabled={busyKey !== null}
                    className="p-4 rounded-lg bg-[#11182A] hover:bg-[#162038] disabled:opacity-60 border border-white/[0.09] hover:border-[#E2B46D]/55 text-left transition-colors cursor-pointer group"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Box className="w-4 h-4 text-[#E2B46D]" />
                      {busyKey === 'planet-glb' ? (
                        <span className="inline-flex items-center gap-1 text-[11px] text-[#E2B46D]">
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          {t.models.exporting}
                        </span>
                      ) : doneKey === 'planet-glb' ? (
                        <span className="inline-flex items-center gap-1 text-[11px] text-[#E2B46D]">
                          <Check className="w-3.5 h-3.5" />
                          {t.models.downloaded}
                        </span>
                      ) : (
                        <Download className="w-3.5 h-3.5 text-[#8C95A6] group-hover:text-[#E2B46D]" />
                      )}
                    </div>
                    <div className="mt-2.5 text-sm font-medium text-[#F5F0E6]">
                      {t.models.planetGlbTitle}
                    </div>
                    <div className="mt-1 text-xs leading-relaxed text-[#9BA3B4]">
                      {t.models.planetGlbDesc}
                    </div>
                  </button>
                </div>
              </div>

              {/* Standalone Cat Exports */}
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#9BA3B4] mb-3">
                  {t.models.catSectionTitle}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={handleDownloadCatJson}
                    className="p-4 rounded-lg bg-[#11182A] hover:bg-[#162038] border border-white/[0.09] hover:border-[#E2B46D]/55 text-left transition-colors cursor-pointer group"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <FileJson className="w-4 h-4 text-[#E2B46D]" />
                      {doneKey === 'cat-json' ? (
                        <span className="inline-flex items-center gap-1 text-[11px] text-[#E2B46D]">
                          <Check className="w-3.5 h-3.5" />
                          {t.models.downloaded}
                        </span>
                      ) : (
                        <Download className="w-3.5 h-3.5 text-[#8C95A6] group-hover:text-[#E2B46D]" />
                      )}
                    </div>
                    <div className="mt-2.5 text-sm font-medium text-[#F5F0E6]">
                      {t.models.catJsonTitle}
                    </div>
                    <div className="mt-1 text-xs leading-relaxed text-[#9BA3B4]">
                      {t.models.catJsonDesc}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadCatGlb}
                    disabled={busyKey !== null}
                    className="p-4 rounded-lg bg-[#11182A] hover:bg-[#162038] disabled:opacity-60 border border-white/[0.09] hover:border-[#E2B46D]/55 text-left transition-colors cursor-pointer group"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Box className="w-4 h-4 text-[#E2B46D]" />
                      {busyKey === 'cat-glb' ? (
                        <span className="inline-flex items-center gap-1 text-[11px] text-[#E2B46D]">
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          {t.models.exporting}
                        </span>
                      ) : doneKey === 'cat-glb' ? (
                        <span className="inline-flex items-center gap-1 text-[11px] text-[#E2B46D]">
                          <Check className="w-3.5 h-3.5" />
                          {t.models.downloaded}
                        </span>
                      ) : (
                        <Download className="w-3.5 h-3.5 text-[#8C95A6] group-hover:text-[#E2B46D]" />
                      )}
                    </div>
                    <div className="mt-2.5 text-sm font-medium text-[#F5F0E6]">
                      {t.models.catGlbTitle}
                    </div>
                    <div className="mt-1 text-xs leading-relaxed text-[#9BA3B4]">
                      {t.models.catGlbDesc}
                    </div>
                  </button>
                </div>
              </div>
            </>
          )}

          {/* Upload / Import Structured Blueprint */}
          <div className={mode === 'full' ? 'pt-5 border-t border-white/[0.08]' : ''}>
            {mode === 'full' && (
              <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#9BA3B4] mb-3">
                {t.models.uploadSectionTitle}
              </h3>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => {
                handleFile(e.target.files?.[0]);
                e.target.value = '';
              }}
            />

            <div
              role="button"
              tabIndex={0}
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                handleFile(e.dataTransfer.files?.[0]);
              }}
              className={`border border-dashed rounded-xl py-9 px-6 flex flex-col items-center justify-center text-center transition-colors cursor-pointer ${
                isDragging
                  ? 'border-[#E2B46D] bg-[#E2B46D]/10'
                  : 'border-white/[0.18] bg-[#080C15] hover:border-[#E2B46D]/55'
              }`}
            >
              <div className="w-11 h-11 rounded-lg bg-[#141C2E] flex items-center justify-center text-[#E2B46D] mb-3">
                <Upload className="w-5 h-5" />
              </div>
              <div className="text-sm font-medium text-[#F5F0E6]">
                {t.models.dropPrompt}
              </div>
              <div className="mt-1 text-xs text-[#7E8799]">{t.models.dropHint}</div>
            </div>

            {errorMsg && (
              <div className="mt-3 p-3 rounded-lg bg-[#2B1519] border border-[#E87A7A]/40 flex items-start gap-2 text-xs text-[#F2B8B8]">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#E87A7A]" />
                <span>{errorMsg}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
