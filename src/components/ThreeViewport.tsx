import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Compass,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX
} from 'lucide-react';
import type { TechniqueSpec } from '../data/curriculum';
import { SoccerSceneManager, type CameraPreset } from '../three/SoccerSceneManager';
import { soccerAudio } from '../utils/soundEffects';

interface ThreeViewportProps {
  technique: TechniqueSpec;
  progress: number;
  isPlaying: boolean;
  onProgressChange: (t: number) => void;
  onPlayingChange: (playing: boolean) => void;
  externalSeekNonce: number;
  isExpanded: boolean;
  onToggleExpand: () => void;
}

const CAMERA_OPTIONS: Array<{ id: CameraPreset; label: string }> = [
  { id: 'side_34', label: '3/4 Samping' },
  { id: 'foot_focus', label: 'Fokus Kaki' },
  { id: 'front', label: 'Depan' },
  { id: 'top', label: 'Atas' }
];

const SPEED_OPTIONS = [0.25, 0.5, 1];

export function ThreeViewport({
  technique,
  progress,
  isPlaying,
  onProgressChange,
  onPlayingChange,
  externalSeekNonce,
  isExpanded,
  onToggleExpand
}: ThreeViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const managerRef = useRef<SoccerSceneManager | null>(null);

  const [webglError, setWebglError] = useState(false);
  const [speed, setSpeed] = useState(0.75);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('side_34');
  const [showGuides, setShowGuides] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [dockCollapsed, setDockCollapsed] = useState(false);

  const callbacksRef = useRef({ onProgressChange, onPlayingChange });
  callbacksRef.current = { onProgressChange, onPlayingChange };

  // Mount Three.js scene once
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    let manager: SoccerSceneManager | null = null;
    try {
      manager = new SoccerSceneManager(el, {
        onProgressChange: (t) => callbacksRef.current.onProgressChange(t),
        onPlayStateChange: (p) => callbacksRef.current.onPlayingChange(p),
        onCameraPresetChange: (preset) => setCameraPreset(preset),
        onWebGLError: () => setWebglError(true)
      });
      managerRef.current = manager;
    } catch {
      setWebglError(true);
    }

    return () => {
      manager?.dispose();
      managerRef.current = null;
    };
  }, []);

  // Sync technique changes
  useEffect(() => {
    managerRef.current?.setTechnique(technique.id);
    setCameraPreset('side_34');
  }, [technique.id]);

  // Sync playing state
  useEffect(() => {
    managerRef.current?.setPlaying(isPlaying);
  }, [isPlaying]);

  // Sync external stage-jump seeks
  useEffect(() => {
    if (externalSeekNonce > 0) {
      managerRef.current?.setProgress(progress);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalSeekNonce]);

  // Sync speed, guides, sound
  useEffect(() => {
    managerRef.current?.setSpeed(speed);
  }, [speed]);

  useEffect(() => {
    managerRef.current?.setShowGuides(showGuides);
  }, [showGuides]);

  useEffect(() => {
    soccerAudio.setEnabled(soundEnabled);
  }, [soundEnabled]);

  const activeStage =
    technique.stages.find((s) => progress >= s.startT && progress <= s.endT) ??
    technique.stages[0];

  const handleScrub = (val: number) => {
    onPlayingChange(false);
    onProgressChange(val);
    managerRef.current?.setPlaying(false);
    managerRef.current?.setProgress(val);
  };

  const handleReset = () => {
    onProgressChange(0);
    onPlayingChange(true);
    managerRef.current?.setProgress(0);
    managerRef.current?.setPlaying(true);
  };

  const handleCameraSelect = (preset: CameraPreset) => {
    setCameraPreset(preset);
    managerRef.current?.setCameraPreset(preset);
  };

  return (
    <div
      className={`relative w-full overflow-hidden rounded-xl border border-slate-200 bg-sky-100 select-none ${
        isExpanded ? 'h-[78vh] min-h-[540px]' : 'h-[480px] lg:h-[580px]'
      }`}
    >
      {/* Isolated WebGL mount container */}
      {!webglError ? (
        <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
      ) : (
        <div className="relative w-full h-full flex items-center justify-center bg-slate-900">
          <img
            src={technique.posterImage}
            alt={technique.title}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover opacity-50"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/40 to-transparent flex flex-col items-center justify-center p-6 text-center text-white">
            <p className="font-display text-lg font-semibold">Tampilan WebGL 3D Tidak Tersedia</p>
            <p className="mt-1 text-sm text-slate-300 max-w-md">
              Perangkat saat ini tidak mendukung akselerasi WebGL. Silakan buka tab Video Tutorial Gerakan untuk melihat animasi instruksional secara penuh.
            </p>
          </div>
        </div>
      )}

      {/* Non-obstructive Top-Left Stage Readout (solid slate surface, NO backdrop-blur over WebGL, NO pills) */}
      <div className="pointer-events-none absolute top-3 left-3 right-3 flex items-start justify-between gap-3">
        <div className="pointer-events-auto rounded-lg bg-slate-900/90 px-3.5 py-2 text-white border border-slate-700/80 shadow-sm max-w-[75%]">
          <div className="flex items-center gap-2 text-xs text-emerald-300 font-medium">
            <span>Tahap {activeStage.number}</span>
            <span aria-hidden="true">·</span>
            <span>{activeStage.title}</span>
          </div>
          <p className="text-xs text-slate-300 truncate mt-0.5">{technique.title}</p>
        </div>

        <button
          type="button"
          onClick={onToggleExpand}
          title={isExpanded ? 'Perkecil tampilan 3D' : 'Perluas tampilan 3D'}
          className="pointer-events-auto inline-flex items-center gap-1.5 rounded-lg bg-slate-900/90 px-3 py-2 text-xs font-medium text-white border border-slate-700/80 hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {isExpanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          <span>{isExpanded ? 'Kecilkan' : 'Layar Penuh'}</span>
        </button>
      </div>

      {/* Collapsible Bottom Control Dock (Zero Viewport Occlusion) */}
      <div
        className={`absolute bottom-3 left-1/2 -translate-x-1/2 w-[min(860px,95%)] transition-transform duration-200 ease-out ${
          dockCollapsed ? 'translate-y-[calc(100%-34px)]' : 'translate-y-0'
        }`}
      >
        {/* Collapse Toggle Tab */}
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => setDockCollapsed((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-t-lg bg-slate-900/95 px-3 py-1 text-[11px] font-medium text-slate-200 border border-b-0 border-slate-700 hover:text-white transition-colors whitespace-nowrap cursor-pointer"
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                <span>Tampilkan Kontrol 3D</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" />
                <span>Sembunyikan Kontrol</span>
              </>
            )}
          </button>
        </div>

        {/* Main Dock Panel (Opaque dark surface — no backdrop-filter over WebGL) */}
        <div className="rounded-xl bg-slate-900/95 border border-slate-700/90 p-3 text-white shadow-lg">
          {/* Row 1: Play/Pause, Scrubber with stage markers, Reset */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onPlayingChange(!isPlaying)}
              aria-label={isPlaying ? 'Jeda simulasi' : 'Putar simulasi'}
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white transition-colors shrink-0 cursor-pointer"
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
            </button>

            <button
              type="button"
              onClick={handleReset}
              title="Ulangi dari awal"
              aria-label="Ulangi simulasi dari awal"
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            {/* Timeline Scrubber */}
            <div className="flex-1 flex flex-col gap-1 min-w-0">
              <div className="flex items-center justify-between text-[11px] text-slate-300">
                <span className="truncate">{activeStage.title}</span>
                <span className="font-mono-tabular text-emerald-300 shrink-0">
                  {Math.round(progress * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.005}
                value={progress}
                onChange={(e) => handleScrub(parseFloat(e.target.value))}
                aria-label="Linimasa gerakan 3D"
                className="mpi-slider w-full bg-slate-700 rounded-full h-1.5"
                style={{
                  background: `linear-gradient(to right, #10b981 ${progress * 100}%, #334155 ${
                    progress * 100
                  }%)`
                }}
              />
            </div>
          </div>

          {/* Row 2: Speed, Camera Angles, Guides & Audio */}
          <div className="mt-2.5 pt-2.5 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
            {/* Speed segmented control */}
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-slate-400 mr-1">Kecepatan</span>
              <div className="flex items-center bg-slate-800 rounded-lg p-0.5">
                {SPEED_OPTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSpeed(s)}
                    className={`px-2 py-1 text-[11px] font-mono-tabular rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      speed === s
                        ? 'bg-emerald-600 text-white font-medium'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {s}x
                  </button>
                ))}
              </div>
            </div>

            {/* Camera Angle Presets */}
            <div className="flex items-center gap-1.5">
              <Camera className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <div className="flex items-center bg-slate-800 rounded-lg p-0.5 overflow-x-auto">
                {CAMERA_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleCameraSelect(opt.id)}
                    className={`px-2.5 py-1 text-[11px] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      cameraPreset === opt.id
                        ? 'bg-slate-600 text-white font-medium'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Guides & Audio toggles */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowGuides((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  showGuides
                    ? 'bg-sky-600/20 border-sky-500/60 text-sky-300'
                    : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-slate-200'
                }`}
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Panduan Gerak</span>
              </button>

              <button
                type="button"
                onClick={() => setSoundEnabled((v) => !v)}
                title={soundEnabled ? 'Matikan efek suara' : 'Nyalakan efek suara'}
                aria-label={soundEnabled ? 'Matikan efek suara' : 'Nyalakan efek suara'}
                className={`inline-flex items-center justify-center w-8 h-7 rounded-lg border transition-colors shrink-0 cursor-pointer ${
                  soundEnabled
                    ? 'bg-slate-800 border-slate-700 text-slate-200 hover:text-white'
                    : 'bg-slate-800 border-slate-700 text-slate-500'
                }`}
              >
                {soundEnabled ? (
                  <Volume2 className="w-3.5 h-3.5" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
