import { useEffect, useRef, useState } from 'react';
import {
  Captions,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Speech,
  Volume2,
  VolumeX
} from 'lucide-react';
import type { TechniqueSpec } from '../data/curriculum';
import { BroadcastVideoScene } from '../three/BroadcastVideoScene';
import { coachVoice } from '../utils/coachVoice';
import { soccerAudio } from '../utils/soundEffects';

interface VideoTutorialPlayerProps {
  technique: TechniqueSpec;
  progress: number;
  isPlaying: boolean;
  onProgressChange: (t: number) => void;
  onPlayingChange: (playing: boolean) => void;
  externalSeekNonce: number;
}

function clamp01(v: number) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function smoothstep(e0: number, e1: number, x: number) {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
}

function evalKeys(t: number, keys: Array<[number, number]>): number {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, v0] = keys[i];
    const [t1, v1] = keys[i + 1];
    if (t <= t1) {
      return lerp(v0, v1, smoothstep(t0, t1, t));
    }
  }
  return keys[keys.length - 1][1];
}

function formatSec(sec: number): string {
  const s = Math.floor(sec);
  return `00:${s < 10 ? '0' : ''}${s}`;
}

function drawTopDownCleat(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rot: number,
  fill: string,
  accent: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);

  // Sculpted anatomical top-down boot silhouette
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(0, -25); // toe tip
  ctx.bezierCurveTo(10, -24, 12, -12, 10, 4);
  ctx.bezierCurveTo(9, 15, 8, 22, 0, 23); // heel
  ctx.bezierCurveTo(-8, 22, -9, 15, -10, 4);
  ctx.bezierCurveTo(-12, -12, -10, -24, 0, -25);
  ctx.closePath();
  ctx.fill();

  // Collar opening
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.ellipse(0, 12, 6, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Shoelace bridge
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 3; i++) {
    const ly = -12 + i * 5;
    ctx.beginPath();
    ctx.moveTo(-4, ly);
    ctx.lineTo(4, ly + 2);
    ctx.stroke();
  }
  ctx.restore();
}

export function VideoTutorialPlayer({
  technique,
  progress,
  isPlaying,
  onProgressChange,
  onPlayingChange,
  externalSeekNonce
}: VideoTutorialPlayerProps) {
  const webglHostRef = useRef<HTMLDivElement | null>(null);
  const hudCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sceneRef = useRef<BroadcastVideoScene | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  const progressRef = useRef(progress);
  progressRef.current = progress;

  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;

  const [speed, setSpeed] = useState(1);
  const speedRef = useRef(1);
  speedRef.current = speed;

  const [showCaptions, setShowCaptions] = useState(true);
  const showCaptionsRef = useRef(true);
  showCaptionsRef.current = showCaptions;

  const [soundOn, setSoundOn] = useState(true);
  const [voiceNarration, setVoiceNarration] = useState(false);
  const [voiceLoading, setVoiceLoading] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const lastStageSpokenRef = useRef<string>('');
  const lastAudioTriggerRef = useRef<number>(-1);
  const callbacksRef = useRef({ onProgressChange, onPlayingChange });
  callbacksRef.current = { onProgressChange, onPlayingChange };

  // Reset voice tracker on technique change
  useEffect(() => {
    lastStageSpokenRef.current = '';
    lastAudioTriggerRef.current = -1;
    setVoiceError(null);
    coachVoice.stop();
    sceneRef.current?.setTechnique(technique.id);
  }, [technique.id]);

  // Speak Indonesian 40yo male coach voice when stage changes & voiceNarration is active
  const activeStage =
    technique.stages.find((s) => progress >= s.startT && progress <= s.endT) ??
    technique.stages[0];

  useEffect(() => {
    if (!voiceNarration) {
      coachVoice.stop();
      setVoiceLoading(false);
      return;
    }
    coachVoice.prefetch(technique.stages.map((s) => s.narrationText));
  }, [voiceNarration, technique]);

  useEffect(() => {
    if (!voiceNarration || !isPlaying) {
      if (!voiceNarration) {
        coachVoice.stop();
        setVoiceLoading(false);
      }
      return;
    }
    const key = `${technique.id}:${activeStage.id}`;
    if (lastStageSpokenRef.current !== key) {
      lastStageSpokenRef.current = key;
      void coachVoice.speak(activeStage.narrationText, {
        rate: speed >= 1 ? 1.0 : 0.9,
        onLoading: () => {
          setVoiceError(null);
          setVoiceLoading(true);
        },
        onStart: () => setVoiceLoading(false),
        onEnd: () => setVoiceLoading(false),
        onError: (msg) => {
          setVoiceLoading(false);
          setVoiceError(msg);
          setVoiceNarration(false);
        }
      });
    }
  }, [voiceNarration, isPlaying, activeStage, technique.id, speed]);

  useEffect(() => {
    soccerAudio.setEnabled(soundOn);
  }, [soundOn]);

  // Cleanup speech on unmount
  useEffect(() => {
    return () => {
      coachVoice.stop();
    };
  }, []);

  // Initialize 3D Broadcast Athlete Scene once
  useEffect(() => {
    const host = webglHostRef.current;
    if (!host) return;
    try {
      const scene = new BroadcastVideoScene(host, () => setWebglFailed(true));
      scene.setTechnique(technique.id);
      sceneRef.current = scene;
      return () => {
        sceneRef.current = null;
        scene.dispose();
      };
    } catch {
      setWebglFailed(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Frame-locked loop driving 3D Realistic Human Demonstrator + Broadcast HUD Canvas
  useEffect(() => {
    const hudCanvas = hudCanvasRef.current;
    if (!hudCanvas) return;
    const ctx = hudCanvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let timerId = 0;
    let disposed = false;
    let lastTime = performance.now();

    const drawFallback2DScene = (t: number, W: number, H: number) => {
      const skyGrad = ctx.createLinearGradient(0, 0, 0, H * 0.68);
      skyGrad.addColorStop(0, '#bae6fd');
      skyGrad.addColorStop(1, '#e0f2fe');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, W, H * 0.68);

      const groundY = H * 0.72;
      const turfGrad = ctx.createLinearGradient(0, groundY - 35, 0, H);
      turfGrad.addColorStop(0, '#2f7a3e');
      turfGrad.addColorStop(1, '#1e5a2b');
      ctx.fillStyle = turfGrad;
      ctx.fillRect(0, groundY - 35, W, H - (groundY - 35));

      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.fillRect(0, groundY + 4, W, 4);

      const id = technique.id;
      const isDribble = id.startsWith('dribble');
      const isTrap = id.startsWith('trap');
      const isKick = id.startsWith('kick');

      let px = 380;
      const py = groundY;
      let torsoTilt = 0.14;
      let plantHip = -0.15;
      let plantKnee = 0.2;
      let kickHip = 0.2;
      let kickKnee = 0.3;
      let bx = 455;
      let by = groundY - 22;

      if (isKick) {
        px = evalKeys(t, [[0, 260], [0.34, 390], [1, 415]]);
        plantHip = evalKeys(t, [[0, 0.2], [0.34, -0.22], [1, 0.05]]);
        plantKnee = evalKeys(t, [[0, 0.15], [0.34, 0.25], [1, 0.1]]);
        kickHip = evalKeys(t, [[0, -0.1], [0.36, 0.75], [0.54, -0.36], [0.82, -0.78], [1, -0.22]]);
        kickKnee = evalKeys(t, [[0, 0.2], [0.38, 1.05], [0.54, 0.22], [1, 0.15]]);
        torsoTilt = evalKeys(t, [[0, 0.12], [0.54, 0.2], [1, 0.08]]);
        if (t >= 0.54) {
          const u = (t - 0.54) / 0.46;
          bx = 455 + u * 600;
          by = groundY - 22 - (id === 'kick_instep' ? Math.sin(u * Math.PI * 0.72) * 165 : 0);
        }
      } else if (isDribble) {
        const phase = clamp01((t - 0.1) / 0.82);
        px = evalKeys(t, [[0, 220], [0.15, 270], [0.88, 920], [1, 975]]);
        const stride = Math.sin(phase * Math.PI * 9);
        torsoTilt = 0.24;
        plantHip = stride * 0.52;
        plantKnee = Math.max(0.15, -stride * 0.5 + 0.3);
        kickHip = -stride * 0.52;
        kickKnee = Math.max(0.15, stride * 0.5 + 0.3);
        bx = px + 65 + Math.abs(stride) * 14;
      } else if (isTrap) {
        kickHip = evalKeys(t, [[0, -0.15], [0.35, -0.45], [0.68, -0.1], [1, -0.05]]);
        kickKnee = evalKeys(t, [[0, 0.2], [0.45, 0.4], [1, 0.14]]);
        bx = t < 0.5 ? lerp(1040, 440, t / 0.5) : 430;
      }

      // Ground shadow
      ctx.fillStyle = 'rgba(10, 25, 14, 0.32)';
      ctx.beginPath();
      ctx.ellipse(px, groundY + 6, 48, 11, 0, 0, Math.PI * 2);
      ctx.fill();

      // Anatomical tapered segment drawer (smooth muscle contour instead of raw sticks)
      const drawTapered = (
        x0: number,
        y0: number,
        angle: number,
        len: number,
        wTop: number,
        wBot: number,
        color: string
      ) => {
        const x1 = x0 + Math.sin(angle) * len;
        const y1 = y0 + Math.cos(angle) * len;
        const nx = Math.cos(angle);
        const ny = -Math.sin(angle);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(x0 - nx * wTop, y0 - ny * wTop);
        ctx.quadraticCurveTo(
          (x0 + x1) * 0.5 - nx * ((wTop + wBot) * 0.56),
          (y0 + y1) * 0.5 - ny * ((wTop + wBot) * 0.56),
          x1 - nx * wBot,
          y1 - ny * wBot
        );
        ctx.arc(x1, y1, wBot, angle + Math.PI, angle, false);
        ctx.quadraticCurveTo(
          (x0 + x1) * 0.5 + nx * ((wTop + wBot) * 0.56),
          (y0 + y1) * 0.5 + ny * ((wTop + wBot) * 0.56),
          x0 + nx * wTop,
          y0 + ny * wTop
        );
        ctx.closePath();
        ctx.fill();
        return { x: x1, y: y1 };
      };

      const hipX = px;
      const hipY = py - 128;

      const pKnee = drawTapered(hipX - 4, hipY, -plantHip, 64, 15, 10, '#0f172a');
      const pAnk = drawTapered(pKnee.x, pKnee.y, -plantHip - plantKnee, 62, 10, 6.5, '#f8fafc');
      drawTopDownCleat(ctx, pAnk.x + 8, pAnk.y + 4, -Math.PI / 2, '#111827', '#10b981');

      const shX = hipX + Math.sin(torsoTilt) * 86;
      const shY = hipY - Math.cos(torsoTilt) * 86;
      drawTapered(shX, shY, Math.PI - torsoTilt, 86, 22, 15, '#059669');

      // Neck & sculpted head profile
      const headX = shX + Math.sin(torsoTilt) * 28;
      const headY = shY - Math.cos(torsoTilt) * 28;
      drawTapered(shX, shY, Math.PI - torsoTilt, 20, 8, 7, '#cb8a62');
      ctx.fillStyle = '#cb8a62';
      ctx.beginPath();
      ctx.ellipse(headX, headY, 17, 21, torsoTilt, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#181c24';
      ctx.beginPath();
      ctx.arc(headX - 3, headY - 5, 18, Math.PI * 0.85, Math.PI * 1.98);
      ctx.fill();

      const kKnee = drawTapered(hipX + 4, hipY, -kickHip, 64, 15.5, 10.5, '#1e293b');
      const kAnk = drawTapered(kKnee.x, kKnee.y, -kickHip - kickKnee, 62, 10.5, 6.5, '#ffffff');
      drawTopDownCleat(
        ctx,
        kAnk.x + 10,
        kAnk.y + 4,
        kickHip + kickKnee - Math.PI / 2,
        '#0f172a',
        '#10b981'
      );

      const el = drawTapered(shX, shY + 6, torsoTilt - 0.35, 42, 8, 6, '#cb8a62');
      drawTapered(el.x, el.y, torsoTilt + 0.45, 38, 6, 4.5, '#cb8a62');

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(bx, by, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    };

    const drawHudFrame = (t: number) => {
      const W = hudCanvas.width;
      const H = hudCanvas.height;
      const stage =
        technique.stages.find((s) => t >= s.startT && t <= s.endT) ?? technique.stages[0];

      ctx.clearRect(0, 0, W, H);

      // If WebGL unavailable, render clean anatomical 2D pitch + demonstrator behind HUD
      if (!sceneRef.current) {
        drawFallback2DScene(t, W, H);
      }

      // Broadcast Top Banner
      ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
      ctx.fillRect(0, 0, W, 56);
      ctx.fillStyle = '#34d399';
      ctx.font = '600 15px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(`Tahap ${stage.number} · ${stage.title}`, 24, 34);

      ctx.fillStyle = '#f8fafc';
      ctx.font = '500 16px "Outfit", sans-serif';
      ctx.fillText(technique.title, 260, 34);

      const curSec = t * technique.videoDurationSec;
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '500 15px "IBM Plex Mono", monospace';
      ctx.fillText(
        `${formatSec(curSec)} / ${formatSec(technique.videoDurationSec)}`,
        W - 150,
        34
      );

      // Top-Right Picture-in-Picture (PiP): Sculpted Top-Down Cleats & Ball Alignment
      const pipW = 290;
      const pipH = 178;
      const pipX = W - pipW - 24;
      const pipY = 74;

      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.beginPath();
      ctx.roundRect(pipX, pipY, pipW, pipH, 12);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.2)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#e2e8f0';
      ctx.font = '600 13px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('Sudut Atas · Posisi Kaki & Bola', pipX + 14, pipY + 24);

      const cx = pipX + pipW / 2 + 12;
      const cy = pipY + pipH / 2 + 10;

      // Support foot (sculpted cleat silhouette)
      drawTopDownCleat(ctx, cx - 46, cy + 2, 0, '#0284c7', '#38bdf8');
      ctx.fillStyle = '#bae6fd';
      ctx.font = '500 11px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('Tumpu', cx - 64, cy + 44);

      // Textured ball in PiP
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx + 8, cy, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(cx + 8, cy, 5, 0, Math.PI * 2);
      ctx.fill();

      // Active kicking/trapping cleat
      const footRot =
        technique.contactZone === 'inside'
          ? -1.25
          : technique.contactZone === 'outside'
          ? 0.65
          : 0;
      drawTopDownCleat(ctx, cx + 26, cy + 29, footRot, '#d97706', '#fbbf24');

      ctx.fillStyle = '#fde68a';
      ctx.fillText(technique.footAngleLabel, pipX + 14, pipY + pipH - 12);

      // Contact callout pill in bottom-left during impact window
      const inContactWindow =
        (technique.id.startsWith('kick') && t >= 0.44 && t <= 0.68) ||
        (technique.id.startsWith('trap') && t >= 0.42 && t <= 0.68) ||
        (technique.id.startsWith('dribble') && t >= 0.2 && t <= 0.85);

      if (inContactWindow) {
        const badgeY = showCaptionsRef.current ? H - 154 : H - 56;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.beginPath();
        ctx.roundRect(24, badgeY, 340, 34, 8);
        ctx.fill();
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.7)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = '#fcd34d';
        ctx.font = '600 13px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(`Perkenaan: ${technique.contactLabel}`, 38, badgeY + 22);
      }

      // Contrast-scrimmed Subtitles
      if (showCaptionsRef.current) {
        const subGrad = ctx.createLinearGradient(0, H - 135, 0, H);
        subGrad.addColorStop(0, 'rgba(15, 23, 42, 0)');
        subGrad.addColorStop(0.35, 'rgba(15, 23, 42, 0.78)');
        subGrad.addColorStop(1, 'rgba(15, 23, 42, 0.94)');
        ctx.fillStyle = subGrad;
        ctx.fillRect(0, H - 135, W, 135);

        ctx.fillStyle = '#ffffff';
        ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';

        const words = stage.narrationText.split(' ');
        const lines: string[] = [];
        let line = '';
        for (const w of words) {
          const test = line ? `${line} ${w}` : w;
          if (ctx.measureText(test).width > W - 180) {
            lines.push(line);
            line = w;
          } else {
            line = test;
          }
        }
        if (line) lines.push(line);

        lines.slice(0, 2).forEach((ln, idx) => {
          ctx.fillText(ln, W / 2, H - 54 + idx * 30);
        });
        ctx.textAlign = 'left';
      }
    };

    const triggerAudio = (t: number) => {
      if (!isPlayingRef.current) return;
      const id = technique.id;
      if (id.startsWith('kick')) {
        if (t >= 0.53 && t <= 0.6 && lastAudioTriggerRef.current !== 1) {
          lastAudioTriggerRef.current = 1;
          soccerAudio.playKick(id === 'kick_instep' ? 1.15 : 0.9);
        } else if (t < 0.45) {
          lastAudioTriggerRef.current = -1;
        }
      } else if (id.startsWith('dribble')) {
        const phase = clamp01((t - 0.1) / 0.82);
        const bucket = Math.floor(phase * 5);
        if (t > 0.15 && t < 0.88 && bucket !== lastAudioTriggerRef.current) {
          lastAudioTriggerRef.current = bucket;
          soccerAudio.playDribbleTap();
        }
      } else if (id.startsWith('trap')) {
        if (t >= 0.49 && t <= 0.56 && lastAudioTriggerRef.current !== 2) {
          lastAudioTriggerRef.current = 2;
          soccerAudio.playTrapCushion();
        } else if (t < 0.4) {
          lastAudioTriggerRef.current = -1;
        }
      }
    };

    const tick = (now?: number) => {
      if (disposed) return;
      const current = now ?? performance.now();
      const dt = Math.min((current - lastTime) / 1000, 0.08);
      lastTime = current;

      if (isPlayingRef.current) {
        let nextT = progressRef.current + (dt * speedRef.current) / technique.videoDurationSec;
        if (nextT >= 1) {
          nextT = 0;
          lastStageSpokenRef.current = '';
          lastAudioTriggerRef.current = -1;
        }
        progressRef.current = nextT;
        callbacksRef.current.onProgressChange(nextT);
      }

      const t = progressRef.current;
      triggerAudio(t);
      sceneRef.current?.updateAndRender(t);
      drawHudFrame(t);

      if (sceneRef.current?.isSoftwareGl) {
        sceneRef.current.afterSoftwareDraw(() => tick());
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    if (sceneRef.current?.isSoftwareGl) {
      timerId = window.setTimeout(() => tick(), 16);
    } else {
      rafId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
    };
  }, [technique, externalSeekNonce, webglFailed]);

  const handleScrub = (val: number) => {
    onPlayingChange(false);
    onProgressChange(val);
    progressRef.current = val;
  };

  const jumpToStage = (focusT: number) => {
    onProgressChange(focusT);
    progressRef.current = focusT;
    onPlayingChange(true);
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-950 overflow-hidden shadow-sm">
      {/* 16:9 HD Instructional Video Stage: Lifelike 3D Athlete + Frame-Locked Broadcast HUD */}
      <div
        onClick={() => onPlayingChange(!isPlaying)}
        className="relative aspect-video w-full bg-slate-900 cursor-pointer select-none"
      >
        <div
          ref={webglHostRef}
          className="absolute inset-0 w-full h-full"
          aria-hidden="true"
        />
        <canvas
          ref={hudCanvasRef}
          width={1280}
          height={720}
          className="relative z-10 w-full h-full object-contain pointer-events-none"
        />

        {/* Center Play Overlay when Paused */}
        {!isPlaying && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onPlayingChange(true);
            }}
            aria-label="Putar video tutorial"
            className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/30 hover:bg-slate-950/20 transition-colors cursor-pointer"
          >
            <span className="flex items-center justify-center w-16 h-16 rounded-full bg-emerald-600 text-white shadow-lg">
              <Play className="w-7 h-7 ml-1" />
            </span>
          </button>
        )}
      </div>

      {/* Video Player Transport & Chapter Controls */}
      <div className="bg-slate-900 px-4 py-3 text-white border-t border-slate-800">
        {/* Progress bar */}
        <div className="flex items-center gap-3">
          <span className="font-mono-tabular text-xs text-slate-300 w-11 shrink-0">
            {formatSec(progress * technique.videoDurationSec)}
          </span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.005}
            value={progress}
            onChange={(e) => handleScrub(parseFloat(e.target.value))}
            aria-label="Linimasa video tutorial"
            className="mpi-slider flex-1 h-1.5 rounded-full bg-slate-700"
            style={{
              background: `linear-gradient(to right, #10b981 ${progress * 100}%, #334155 ${
                progress * 100
              }%)`
            }}
          />
          <span className="font-mono-tabular text-xs text-slate-400 w-11 text-right shrink-0">
            {formatSec(technique.videoDurationSec)}
          </span>
        </div>

        {/* Bottom Buttons Row */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onPlayingChange(!isPlaying)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isPlaying ? 'Jeda' : 'Putar'}</span>
            </button>

            <button
              type="button"
              onClick={() => jumpToStage(0)}
              aria-label="Ulangi video"
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>

            {/* Chapter Markers */}
            <div className="hidden sm:flex items-center gap-1 bg-slate-800 rounded-lg p-0.5 ml-1">
              {technique.stages.map((st) => {
                const isCurrent = activeStage.id === st.id;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => jumpToStage(st.startT + 0.02)}
                    className={`px-2.5 py-1 text-[11px] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isCurrent
                        ? 'bg-slate-600 text-white font-medium'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {st.number}. {st.title.split(' ')[0]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Speed */}
            <div className="flex items-center bg-slate-800 rounded-lg p-0.5">
              {[0.5, 0.75, 1].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSpeed(s)}
                  className={`px-2 py-1 text-[11px] font-mono-tabular rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    speed === s ? 'bg-emerald-600 text-white font-medium' : 'text-slate-300'
                  }`}
                >
                  {s}x
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setVoiceError(null);
                if (!voiceNarration) {
                  lastStageSpokenRef.current = '';
                } else {
                  coachVoice.stop();
                }
                setVoiceNarration((v) => !v);
              }}
              title="Putar narasi suara pelatih laki-laki dewasa"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                voiceNarration
                  ? 'bg-emerald-600/20 border-emerald-500/60 text-emerald-300'
                  : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
              }`}
            >
              {voiceLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Speech className="w-3.5 h-3.5" />
              )}
              <span>Suara Pelatih</span>
            </button>

            <button
              type="button"
              onClick={() => setShowCaptions((v) => !v)}
              title="Tampilkan / sembunyikan teks subtitle"
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showCaptions
                  ? 'bg-slate-700 border-slate-600 text-white'
                  : 'bg-slate-800 border-slate-700 text-slate-400'
              }`}
            >
              <Captions className="w-3.5 h-3.5" />
              <span>Teks</span>
            </button>

            <button
              type="button"
              onClick={() => setSoundOn((v) => !v)}
              aria-label={soundOn ? 'Matikan suara' : 'Nyalakan suara'}
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 hover:text-white transition-colors shrink-0 cursor-pointer"
            >
              {soundOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {voiceError && (
          <p className="mt-2 text-[11px] text-amber-300 bg-amber-950/50 border border-amber-700/40 rounded-md px-2.5 py-1.5">
            {voiceError}
          </p>
        )}
      </div>
    </div>
  );
}
