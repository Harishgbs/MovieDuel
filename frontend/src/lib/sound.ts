const MUTE_KEY = 'movieduel_muted';

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function isSoundMuted(): boolean {
  if (typeof localStorage === 'undefined') return false;
  return localStorage.getItem(MUTE_KEY) === '1';
}

export function setSoundMuted(muted: boolean): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  delay = 0,
  volume = 0.08
) {
  if (isSoundMuted()) return;
  const ctx = getCtx();
  if (!ctx) return;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime + delay);

  gain.gain.setValueAtTime(0.001, ctx.currentTime + delay);
  gain.gain.exponentialRampToValueAtTime(volume, ctx.currentTime + delay + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime + delay);
  osc.stop(ctx.currentTime + delay + duration + 0.02);
}

export const sounds = {
  correct: () => {
    playTone(523.25, 0.12, 'triangle', 0);
    playTone(659.25, 0.16, 'triangle', 0.08);
  },
  wrong: () => {
    playTone(190, 0.14, 'sawtooth', 0, 0.06);
    playTone(150, 0.18, 'sawtooth', 0.1, 0.06);
  },
  buzzer: () => {
    playTone(880, 0.18, 'square', 0, 0.07);
    playTone(1174.66, 0.22, 'square', 0.09, 0.07);
  },
  tick: () => {
    playTone(740, 0.05, 'sine', 0, 0.03);
  },
  win: () => {
    playTone(523.25, 0.12, 'triangle', 0);
    playTone(659.25, 0.12, 'triangle', 0.1);
    playTone(783.99, 0.14, 'triangle', 0.2);
    playTone(1046.5, 0.3, 'triangle', 0.32);
  },
};
