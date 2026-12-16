export const supportsTimerVibration =
  typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';

const IOS_SWITCH_LABEL_ID = 'jonnifer-ios-haptic-label';
const IOS_SWITCH_INPUT_ID = 'jonnifer-ios-haptic-input';

// Micro-WAV PCM silenzioso (1 sample, 16-bit mono, 8kHz) per sbloccare WebKit/iOS
const SILENT_WAV_DATA_URI =
  'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQIAAAAAAA==';

let iosSwitchLabel = null;
let sharedAudioContext = null;
let iosSilentAudioEl = null;
let iosSilentKeepAliveEl = null;

/**
 * Monta una sola volta nel DOM uno switch WebKit nascosto (<input type="checkbox" switch />)
 * collegato a un <label> fisso 1x1px per attivare il feedback Taptic su iPhone (iOS 18+)
 * senza provocare alcuno scroll della pagina.
 */
function ensureIosSwitchLabel() {
  if (typeof document === 'undefined' || !document.body) return null;

  if (iosSwitchLabel && document.body.contains(iosSwitchLabel)) {
    return iosSwitchLabel;
  }

  const existing = document.getElementById(IOS_SWITCH_LABEL_ID);
  if (existing) {
    iosSwitchLabel = existing;
    return iosSwitchLabel;
  }

  const label = document.createElement('label');
  label.id = IOS_SWITCH_LABEL_ID;
  label.htmlFor = IOS_SWITCH_INPUT_ID;
  label.setAttribute('aria-hidden', 'true');
  label.tabIndex = -1;
  Object.assign(label.style, {
    position: 'fixed',
    top: '0',
    left: '0',
    width: '1px',
    height: '1px',
    opacity: '0',
    pointerEvents: 'none',
    overflow: 'hidden',
    margin: '0',
    padding: '0',
  });

  const input = document.createElement('input');
  input.id = IOS_SWITCH_INPUT_ID;
  input.type = 'checkbox';
  input.setAttribute('switch', '');
  input.setAttribute('aria-hidden', 'true');
  input.tabIndex = -1;
  Object.assign(input.style, {
    position: 'fixed',
    top: '0',
    left: '0',
    width: '1px',
    height: '1px',
    opacity: '0',
    pointerEvents: 'none',
  });

  label.appendChild(input);
  document.body.appendChild(label);
  iosSwitchLabel = label;
  return iosSwitchLabel;
}

/**
 * Feedback aptico su tocco diretto dell'utente.
 * Usa navigator.vibrate su Android/dispositivi supportati,
 * altrimenti attiva lo switch WebKit nascosto per il Taptic Engine iOS 18+.
 */
export function triggerTapHaptic(enabled, pattern = 25) {
  if (!enabled) return false;

  if (supportsTimerVibration) {
    try {
      return Boolean(navigator.vibrate(pattern));
    } catch {
      return false;
    }
  }

  try {
    const label = ensureIosSwitchLabel();
    if (label) {
      label.click();
      return true;
    }
  } catch {
    // No-op su browser non supportati
  }

  return false;
}

/**
 * Vibrazione automatica al cambio di fase nel Sospiro Fisiologico 2+1.
 * Funziona sui dispositivi con supporto nativo a navigator.vibrate.
 */
export function triggerBreathPhaseHaptic(phase, enabled) {
  if (!enabled || !supportsTimerVibration) return false;

  let pattern = null;
  if (phase === 'inhale1') {
    pattern = 45;
  } else if (phase === 'inhale2') {
    pattern = [30, 55, 35];
  } else if (phase === 'exhale') {
    pattern = 95;
  }

  if (!pattern) return false;

  try {
    return Boolean(navigator.vibrate(pattern));
  } catch {
    return false;
  }
}

export function getSharedAudioContext() {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;

  if (!sharedAudioContext || sharedAudioContext.state === 'closed') {
    try {
      sharedAudioContext = new AudioCtx();
    } catch {
      return null;
    }
  }

  return sharedAudioContext;
}

/**
 * Sblocca definitivamente l'audio su iOS Safari/PWA (anche con Silenzioso attivo).
 * Va chiamata SINCRONAMENTE dentro un evento onClick dell'utente.
 */
export function unlockIOSAudio() {
  if (typeof navigator !== 'undefined' && 'audioSession' in navigator) {
    try {
      navigator.audioSession.type = 'playback';
    } catch {
      // Ignora se non modificabile su questo browser
    }
  }

  // Elemento <audio> inline con micro-WAV silenzioso per sbloccare WebKit meno recenti
  if (typeof document !== 'undefined') {
    try {
      if (!iosSilentAudioEl) {
        const audio = document.createElement('audio');
        audio.src = SILENT_WAV_DATA_URI;
        audio.setAttribute('playsinline', '');
        audio.playsInline = true;
        audio.preload = 'auto';
        iosSilentAudioEl = audio;
      }
      const playPromise = iosSilentAudioEl.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {});
      }
    } catch {
      // No-op
    }
  }

  const ctx = getSharedAudioContext();
  if (!ctx) return null;

  try {
    if (ctx.state !== 'running') {
      ctx.resume().catch(() => {});
    }
    const buffer = ctx.createBuffer(1, 1, 22050);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.start(0);
  } catch {
    // No-op
  }

  return ctx;
}

// Alias retrocompatibile
export const unlockAudioContext = unlockIOSAudio;

/**
 * Mantiene attiva una micro-traccia silenziosa su <audio loop playsInline>
 * durante il ciclo di Respiro con Audio Soft attivo, così iOS mantiene la
 * sessione hardware "playback" e riproduce i toni anche con Silenzioso attivo.
 */
export function startSilentPlaybackKeepAlive() {
  if (typeof navigator !== 'undefined' && 'audioSession' in navigator) {
    try {
      navigator.audioSession.type = 'playback';
    } catch {
      // No-op
    }
  }

  if (typeof document === 'undefined') return;
  try {
    if (!iosSilentKeepAliveEl) {
      const audio = document.createElement('audio');
      audio.src = SILENT_WAV_DATA_URI;
      audio.loop = true;
      audio.setAttribute('playsinline', '');
      audio.playsInline = true;
      audio.preload = 'auto';
      iosSilentKeepAliveEl = audio;
    }
    const p = iosSilentKeepAliveEl.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {});
    }
  } catch {
    // No-op
  }
}

export function stopSilentPlaybackKeepAlive() {
  if (!iosSilentKeepAliveEl) return;
  try {
    iosSilentKeepAliveEl.pause();
    iosSilentKeepAliveEl.currentTime = 0;
  } catch {
    // No-op
  }
}

/**
 * Riproduce un tono triangolare filtrato lowpass a 1100 Hz con inviluppo morbido anti-click.
 */
function scheduleSoftTriangleTone(ctx, frequency, startTime, duration, peakGain = 0.28) {
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(frequency, startTime);

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1100, startTime);
  filter.Q.setValueAtTime(0.7, startTime);

  const attackEnd = startTime + Math.min(0.03, duration * 0.35);
  const releaseEnd = startTime + duration;

  gain.gain.setValueAtTime(0.001, startTime);
  gain.gain.linearRampToValueAtTime(peakGain, attackEnd);
  gain.gain.exponentialRampToValueAtTime(0.001, releaseEnd);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  osc.start(startTime);
  osc.stop(releaseEnd + 0.02);
  osc.onended = () => {
    try {
      osc.disconnect();
      filter.disconnect();
      gain.disconnect();
    } catch {
      // No-op
    }
  };
}

/**
 * Nota morbida di conferma (440 Hz, 0.25s) quando l'utente attiva Audio Soft su ON.
 */
export function playAudioTestCue() {
  const ctx = unlockIOSAudio();
  if (!ctx) return false;

  try {
    if (ctx.state !== 'running') {
      ctx.resume().catch(() => {});
    }
    scheduleSoftTriangleTone(ctx, 440, ctx.currentTime, 0.25, 0.28);
    return true;
  } catch {
    return false;
  }
}

/**
 * Generatore Web Audio morbido e udibile anche dagli speaker iPhone:
 * - inhale1 (0.0s): 392 Hz (0.35s)
 * - inhale2 (2.0s): doppio tocco 523.25 Hz (0.14s + 0.14s distanziati di 0.16s)
 * - exhale  (3.0s): 293.66 Hz caldo e disteso (0.60s)
 */
export function triggerBreathAudioCue(phase, audioEnabled) {
  if (!audioEnabled) return false;

  const ctx = getSharedAudioContext();
  if (!ctx) return false;

  try {
    if (ctx.state !== 'running') {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;

    if (phase === 'inhale1') {
      scheduleSoftTriangleTone(ctx, 392, now, 0.35, 0.28);
      return true;
    }

    if (phase === 'inhale2') {
      scheduleSoftTriangleTone(ctx, 523.25, now, 0.14, 0.26);
      scheduleSoftTriangleTone(ctx, 523.25, now + 0.16, 0.14, 0.26);
      return true;
    }

    if (phase === 'exhale') {
      scheduleSoftTriangleTone(ctx, 293.66, now, 0.6, 0.28);
      return true;
    }

    return false;
  } catch {
    return false;
  }
}
