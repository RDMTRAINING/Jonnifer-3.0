export const supportsTimerVibration =
  typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';

const IOS_SWITCH_LABEL_ID = 'jonnifer-ios-haptic-label';
const IOS_SWITCH_INPUT_ID = 'jonnifer-ios-haptic-input';

let iosSwitchLabel = null;
let sharedAudioContext = null;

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

function getAudioContextInstance() {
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
 * Sblocca AudioContext direttamente dentro un gesto utente (onClick)
 * per garantire compatibilità con Safari iOS.
 */
export function unlockAudioContext() {
  const ctx = getAudioContextInstance();
  if (!ctx) return null;

  try {
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    // Micro-impulso silenzioso per sbloccare il canale audio su WebKit/Safari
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

/**
 * Generatore Web Audio puro (zero file esterni) per la guida ad occhi chiusi:
 * - inhale1: 220 Hz, 0.14s
 * - inhale2: 277 Hz, 0.12s (breve)
 * - exhale: 165 Hz, 0.28s (caldo e più lungo)
 */
export function triggerBreathAudioCue(phase, audioEnabled) {
  if (!audioEnabled) return false;

  const ctx = getAudioContextInstance();
  if (!ctx) return false;

  let frequency = 220;
  let duration = 0.14;

  if (phase === 'inhale1') {
    frequency = 220;
    duration = 0.14;
  } else if (phase === 'inhale2') {
    frequency = 277;
    duration = 0.12;
  } else if (phase === 'exhale') {
    frequency = 165;
    duration = 0.28;
  } else {
    return false;
  }

  try {
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();

    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(frequency, now);

    // Inviluppo esponenziale morbido anti-click (volume basso 0.08)
    const attackEnd = now + 0.02;
    const releaseEnd = now + duration;
    gainNode.gain.setValueAtTime(0.0001, now);
    gainNode.gain.exponentialRampToValueAtTime(0.08, attackEnd);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, releaseEnd);

    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);

    oscillator.start(now);
    oscillator.stop(releaseEnd + 0.01);
    oscillator.onended = () => {
      try {
        oscillator.disconnect();
        gainNode.disconnect();
      } catch {
        // No-op
      }
    };

    return true;
  } catch {
    return false;
  }
}
