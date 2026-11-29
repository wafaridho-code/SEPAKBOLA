import { useEffect, useRef, useState } from 'react';
import {
  Captions,
  Pause,
  Play,
  RotateCcw,
  Speech,
  Volume2,
  VolumeX
} from 'lucide-react';
import type { TechniqueSpec } from '../data/curriculum';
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

export function VideoTutorialPlayer({
  technique,
  progress,
  isPlaying,
  onProgressChange,
  onPlayingChange,
  externalSeekNonce
}: VideoTutorialPlayerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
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

  const lastStageSpokenRef = useRef<string>('');
  const lastAudioTriggerRef = useRef<number>(-1);
  const callbacksRef = useRef({ onProgressChange, onPlayingChange });
  callbacksRef.current = { onProgressChange, onPlayingChange };

  // Reset voice tracker on technique change
  useEffect(() => {
    lastStageSpokenRef.current = '';
    lastAudioTriggerRef.current = -1;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, [technique.id]);

  // Speak Indonesian coaching cue when stage changes & voiceNarration is active
  const activeStage =
    technique.stages.find((s) => progress >= s.startT && progress <= s.endT) ??
    technique.stages[0];

  useEffect(() => {
    if (!voiceNarration || !isPlaying) {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      return;
    }
    const key = `${technique.id}:${activeStage.id}`;
    if (lastStageSpokenRef.current !== key) {
      lastStageSpokenRef.current = key;
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(activeStage.narrationText);
        utter.lang = 'id-ID';
        utter.rate = speed >= 1 ? 1.0 : 0.9;
        window.speechSynthesis.speak(utter);
      }
    }
  }, [voiceNarration, isPlaying, activeStage, technique.id, speed]);

  useEffect(() => {
    soccerAudio.setEnabled(soundOn);
  }, [soundOn]);

  // Cleanup speech on unmount
  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Render broadcast-style instructional coaching video on 1280x720 Canvas2D
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();

    const drawFrame = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.08);
      lastTime = now;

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
      const W = canvas.width;
      const H = canvas.height;
      const stage =
        technique.stages.find((s) => t >= s.startT && t <= s.endT) ?? technique.stages[0];

      // 1. Stadium Daylight Sky & Turf Backdrop
      const skyGrad = ctx.createLinearGradient(0, 0, 0, H * 0.68);
      skyGrad.addColorStop(0, '#bae6fd');
      skyGrad.addColorStop(1, '#e0f2fe');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, W, H * 0.68);

      // Distant stadium silhouette
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.moveTo(0, H * 0.68);
      ctx.lineTo(0, H * 0.52);
      ctx.lineTo(W * 0.3, H * 0.49);
      ctx.lineTo(W * 0.65, H * 0.53);
      ctx.lineTo(W, H * 0.48);
      ctx.lineTo(W, H * 0.68);
      ctx.closePath();
      ctx.fill();

      // Turf stripes
      const groundY = H * 0.72;
      const turfGrad = ctx.createLinearGradient(0, groundY - 40, 0, H);
      turfGrad.addColorStop(0, '#2f7a3e');
      turfGrad.addColorStop(1, '#1e5a2b');
      ctx.fillStyle = turfGrad;
      ctx.fillRect(0, groundY - 35, W, H - (groundY - 35));

      // Chalk pitch line
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.fillRect(0, groundY + 4, W, 4);

      // Distance markers along ground (1m increments)
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.font = '500 16px "IBM Plex Mono", monospace';
      for (let m = 0; m <= 6; m++) {
        const mx = 220 + m * 145;
        ctx.fillRect(mx, groundY + 4, 2, 12);
        ctx.fillText(`${m}m`, mx - 10, groundY + 34);
      }

      // 2. Compute 2D Side-View Kinematics
      const id = technique.id;
      const isDribble = id.startsWith('dribble');
      const isTrap = id.startsWith('trap');
      const isKick = id.startsWith('kick');

      let px = 380;
      let py = groundY;
      let torsoTilt = 0.14;
      let plantHip = -0.15;
      let plantKnee = 0.2;
      let kickHip = 0.2;
      let kickKnee = 0.3;
      let kickAnkle = 0.1;

      let bx = 450;
      let by = groundY - 22;
      let impactPulse = 0;

      if (isKick) {
        px = evalKeys(t, [[0, 260], [0.34, 390], [1, 415]]);
        plantHip = evalKeys(t, [[0, 0.2], [0.34, -0.22], [1, 0.05]]);
        plantKnee = evalKeys(t, [[0, 0.15], [0.34, 0.25], [1, 0.1]]);

        kickHip = evalKeys(t, [
          [0, -0.1],
          [0.36, id === 'kick_instep' ? 0.92 : 0.65],
          [0.54, -0.4],
          [0.82, id === 'kick_instep' ? -0.95 : -0.68],
          [1, -0.22]
        ]);
        kickKnee = evalKeys(t, [
          [0, 0.2],
          [0.38, id === 'kick_instep' ? 1.25 : 0.85],
          [0.54, 0.22],
          [0.82, 0.14],
          [1, 0.15]
        ]);
        kickAnkle = id === 'kick_instep' ? 0.6 : 0.1;
        torsoTilt = evalKeys(t, [[0, 0.12], [0.54, id === 'kick_instep' ? 0.26 : 0.16], [1, 0.08]]);

        if (t < 0.54) {
          bx = 455;
          by = groundY - 22;
        } else {
          const u = (t - 0.54) / 0.46;
          bx = 455 + u * (id === 'kick_instep' ? 680 : 560);
          by =
            groundY -
            22 -
            (id === 'kick_instep'
              ? Math.sin(u * Math.PI * 0.72) * 165
              : id === 'kick_outside'
              ? Math.sin(u * Math.PI) * 45
              : 0);
          impactPulse = Math.max(0, 1 - u * 4.5);
        }

        if (isPlayingRef.current && t >= 0.53 && t <= 0.6 && lastAudioTriggerRef.current !== 1) {
          lastAudioTriggerRef.current = 1;
          soccerAudio.playKick(id === 'kick_instep' ? 1.15 : 0.9);
        } else if (t < 0.45) {
          lastAudioTriggerRef.current = -1;
        }
      } else if (isDribble) {
        // Draw cones along path
        const coneXs = [430, 595, 760, 925];
        coneXs.forEach((cx) => {
          ctx.fillStyle = '#f97316';
          ctx.beginPath();
          ctx.moveTo(cx - 18, groundY + 4);
          ctx.lineTo(cx, groundY - 48);
          ctx.lineTo(cx + 18, groundY + 4);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#ea580c';
          ctx.fillRect(cx - 22, groundY, 44, 6);
        });

        const phase = clamp01((t - 0.1) / 0.82);
        px = evalKeys(t, [[0, 220], [0.15, 270], [0.88, 920], [1, 975]]);
        const stride = Math.sin(phase * Math.PI * 9);
        const amp = t < 0.1 || t > 0.9 ? 0.15 : 0.58;
        py = groundY - Math.abs(Math.cos(phase * Math.PI * 9)) * 8;
        torsoTilt = 0.24;
        plantHip = stride * amp;
        plantKnee = Math.max(0.15, -stride * 0.55 + 0.32);
        kickHip = -stride * amp;
        kickKnee = Math.max(0.15, stride * 0.55 + 0.32);

        bx = px + 65 + Math.abs(stride) * 14;
        by = groundY - 22;

        const bucket = Math.floor(phase * 5);
        if (isPlayingRef.current && t > 0.15 && t < 0.88 && bucket !== lastAudioTriggerRef.current) {
          lastAudioTriggerRef.current = bucket;
          soccerAudio.playDribbleTap();
          impactPulse = 0.7;
        }
      } else if (isTrap) {
        px = 380;
        torsoTilt = 0.12;
        plantHip = -0.1;
        plantKnee = 0.18;

        if (id === 'trap_inside') {
          kickHip = evalKeys(t, [[0, -0.15], [0.35, -0.45], [0.5, -0.45], [0.68, -0.06], [1, -0.05]]);
          kickKnee = evalKeys(t, [[0, 0.2], [0.45, 0.4], [0.68, 0.24], [1, 0.14]]);
          if (t < 0.5) {
            bx = lerp(1040, 442, t / 0.5);
            by = groundY - 22;
          } else {
            const u = clamp01((t - 0.5) / 0.22);
            bx = lerp(442, 415, u);
            by = groundY - 22;
            impactPulse = Math.max(0, 1 - u * 3);
          }
        } else if (id === 'trap_sole') {
          kickHip = evalKeys(t, [[0, -0.15], [0.35, -0.5], [0.5, -0.46], [0.7, -0.35], [1, -0.28]]);
          kickKnee = evalKeys(t, [[0, 0.2], [0.35, 0.42], [0.5, 0.35], [1, 0.22]]);
          kickAnkle = evalKeys(t, [[0, 0], [0.35, -0.45], [0.65, -0.15], [1, -0.08]]);
          if (t < 0.5) {
            bx = lerp(1040, 435, t / 0.5);
            by = groundY - 22;
          } else {
            bx = 435;
            by = groundY - 22;
            impactPulse = Math.max(0, 1 - (t - 0.5) * 6);
          }
        } else {
          // trap_thigh
          kickHip = evalKeys(t, [[0, -0.25], [0.35, -1.42], [0.5, -1.38], [0.75, -0.4], [1, -0.05]]);
          kickKnee = evalKeys(t, [[0, 0.3], [0.35, 1.42], [0.55, 1.15], [1, 0.15]]);
          if (t < 0.5) {
            const u = t / 0.5;
            bx = lerp(1040, 435, u);
            by = groundY - 140 - Math.sin(u * Math.PI) * 185;
          } else if (t < 0.78) {
            const u = (t - 0.5) / 0.28;
            bx = lerp(435, 445, u);
            by = lerp(groundY - 132, groundY - 22, u * u);
            impactPulse = Math.max(0, 1 - u * 3);
          } else {
            bx = 445;
            by = groundY - 22;
          }
        }

        if (isPlayingRef.current && t >= 0.49 && t <= 0.56 && lastAudioTriggerRef.current !== 2) {
          lastAudioTriggerRef.current = 2;
          soccerAudio.playTrapCushion();
        } else if (t < 0.4) {
          lastAudioTriggerRef.current = -1;
        }
      }

      // 3. Draw Trajectory Guide Line
      ctx.save();
      ctx.setLineDash([8, 8]);
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(2, 132, 199, 0.7)';
      ctx.beginPath();
      if (isKick) {
        ctx.moveTo(455, groundY - 22);
        if (id === 'kick_instep') {
          ctx.quadraticCurveTo(750, groundY - 230, 1135, groundY - 140);
        } else {
          ctx.lineTo(1050, groundY - 22);
        }
      } else if (isTrap) {
        if (id === 'trap_thigh') {
          ctx.moveTo(1040, groundY - 140);
          ctx.quadraticCurveTo(740, groundY - 330, 435, groundY - 132);
          ctx.lineTo(445, groundY - 22);
        } else {
          ctx.moveTo(1040, groundY - 22);
          ctx.lineTo(425, groundY - 22);
        }
      } else {
        ctx.moveTo(270, groundY - 22);
        ctx.lineTo(985, groundY - 22);
      }
      ctx.stroke();
      ctx.restore();

      // 4. Draw Articulated 2D Coaching Athlete (Vector Silhouette + Joint Markers)
      const hipX = px;
      const hipY = py - 128;

      const drawLimb = (
        x0: number,
        y0: number,
        angle: number,
        len: number,
        width: number,
        color: string
      ) => {
        const x1 = x0 + Math.sin(angle) * len;
        const y1 = y0 + Math.cos(angle) * len;
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
        return { x: x1, y: y1 };
      };

      // Back (plant) leg
      const pKneePos = drawLimb(hipX - 6, hipY, -plantHip, 64, 22, '#0f172a');
      const pAnklePos = drawLimb(pKneePos.x, pKneePos.y, -plantHip - plantKnee, 62, 16, '#f8fafc');
      // Plant cleat
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.roundRect(pAnklePos.x - 10, pAnklePos.y - 6, 36, 15, 6);
      ctx.fill();

      // Torso & Head
      const shX = hipX + Math.sin(torsoTilt) * 86;
      const shY = hipY - Math.cos(torsoTilt) * 86;
      ctx.strokeStyle = '#059669';
      ctx.lineWidth = 38;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(hipX, hipY);
      ctx.lineTo(shX, shY);
      ctx.stroke();

      // Jersey number 8
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 18px "Outfit", sans-serif';
      ctx.fillText('8', shX - 6, shY + 34);

      // Head
      const headX = shX + Math.sin(torsoTilt) * 28;
      const headY = shY - Math.cos(torsoTilt) * 28;
      ctx.fillStyle = '#d99b72';
      ctx.beginPath();
      ctx.arc(headX, headY, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(headX - 3, headY - 4, 20, Math.PI * 0.9, Math.PI * 1.95);
      ctx.fill();

      // Front (active) leg
      const kKneePos = drawLimb(hipX + 6, hipY, -kickHip, 64, 23, '#1e293b');
      const kAnklePos = drawLimb(kKneePos.x, kKneePos.y, -kickHip - kickKnee, 62, 17, '#ffffff');

      // Active cleat
      ctx.save();
      ctx.translate(kAnklePos.x, kAnklePos.y);
      ctx.rotate(kickHip + kickKnee + kickAnkle);
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(-10, -7, 40, 16, 6);
      ctx.fill();
      // Amber contact highlight on cleat or thigh
      ctx.fillStyle = '#f59e0b';
      if (technique.contactZone === 'instep') {
        ctx.fillRect(6, -9, 20, 6);
      } else if (technique.contactZone === 'sole') {
        ctx.fillRect(4, 6, 22, 5);
      } else if (technique.contactZone !== 'thigh') {
        ctx.fillRect(4, -5, 18, 10);
      }
      ctx.restore();

      if (technique.contactZone === 'thigh') {
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo((hipX + kKneePos.x) * 0.5 - 6, (hipY + kKneePos.y) * 0.5 - 8);
        ctx.lineTo(kKneePos.x - 4, kKneePos.y - 8);
        ctx.stroke();
      }

      // Front arm counterbalance
      const elPos = drawLimb(shX, shY + 6, torsoTilt - 0.35, 42, 15, '#d99b72');
      drawLimb(elPos.x, elPos.y, torsoTilt + 0.45, 38, 12, '#d99b72');

      // Joint indicator dots (biomechanical markers)
      [
        { x: hipX, y: hipY },
        { x: kKneePos.x, y: kKneePos.y },
        { x: kAnklePos.x, y: kAnklePos.y }
      ].forEach((pt) => {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#0284c7';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      });

      // 5. Draw Soccer Ball
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate((bx - 450) / 22);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      // Pentagon patches
      ctx.fillStyle = '#1e293b';
      for (let k = 0; k < 4; k++) {
        const ang = (k * Math.PI) / 2;
        ctx.beginPath();
        ctx.arc(Math.cos(ang) * 11, Math.sin(ang) * 11, 5.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Contact flash ring
      if (impactPulse > 0.05) {
        ctx.strokeStyle = `rgba(245, 158, 11, ${impactPulse})`;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(bx, by, 26 + (1 - impactPulse) * 28, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 6. Top-Right Picture-in-Picture (PiP): Overhead Foot-Ball Alignment View
      const pipW = 290;
      const pipH = 175;
      const pipX = W - pipW - 24;
      const pipY = 74;

      ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.beginPath();
      ctx.roundRect(pipX, pipY, pipW, pipH, 12);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#e2e8f0';
      ctx.font = '600 13px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('Sudut Atas · Posisi Kaki & Bola', pipX + 14, pipY + 24);

      const cx = pipX + pipW / 2 + 12;
      const cy = pipY + pipH / 2 + 14;

      // Support foot outline
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.roundRect(cx - 56, cy - 20, 22, 46, 8);
      ctx.fill();
      ctx.fillStyle = '#bae6fd';
      ctx.font = '500 11px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('Tumpu', cx - 64, cy + 40);

      // Ball in PiP
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx + 8, cy, 18, 0, Math.PI * 2);
      ctx.fill();

      // Active kicking/trapping foot angle diagram
      ctx.save();
      ctx.translate(cx + 26, cy + 30);
      const footRot =
        technique.contactZone === 'inside'
          ? -1.25
          : technique.contactZone === 'outside'
          ? 0.65
          : 0;
      ctx.rotate(footRot);
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.roundRect(-11, -24, 22, 46, 8);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = '#fde68a';
      ctx.fillText(technique.footAngleLabel, pipX + 14, pipY + pipH - 12);

      // 7. Broadcast Top Banner inside video frame
      ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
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

      // 8. Subtitles / Coaching Narration Overlay (Measured contrast scrim)
      if (showCaptionsRef.current) {
        const subGrad = ctx.createLinearGradient(0, H - 140, 0, H);
        subGrad.addColorStop(0, 'rgba(15, 23, 42, 0)');
        subGrad.addColorStop(0.35, 'rgba(15, 23, 42, 0.78)');
        subGrad.addColorStop(1, 'rgba(15, 23, 42, 0.94)');
        ctx.fillStyle = subGrad;
        ctx.fillRect(0, H - 140, W, 140);

        ctx.fillStyle = '#ffffff';
        ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';

        // Word-wrap narration text cleanly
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
          ctx.fillText(ln, W / 2, H - 56 + idx * 30);
        });
        ctx.textAlign = 'left';
      }

      rafId = requestAnimationFrame(drawFrame);
    };

    rafId = requestAnimationFrame(drawFrame);
    return () => cancelAnimationFrame(rafId);
  }, [technique, externalSeekNonce]);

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
      {/* 16:9 HD Instructional Video Canvas */}
      <div className="relative aspect-video w-full bg-slate-900">
        <canvas
          ref={canvasRef}
          width={1280}
          height={720}
          onClick={() => onPlayingChange(!isPlaying)}
          className="w-full h-full object-contain cursor-pointer"
        />

        {/* Center Play Overlay when Paused */}
        {!isPlaying && (
          <button
            type="button"
            onClick={() => onPlayingChange(true)}
            aria-label="Putar video tutorial"
            className="absolute inset-0 flex items-center justify-center bg-slate-950/35 hover:bg-slate-950/25 transition-colors cursor-pointer"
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
              onClick={() => setVoiceNarration((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                voiceNarration
                  ? 'bg-emerald-600/20 border-emerald-500/60 text-emerald-300'
                  : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
              }`}
            >
              <Speech className="w-3.5 h-3.5" />
              <span>Narasi Suara</span>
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
      </div>
    </div>
  );
}
