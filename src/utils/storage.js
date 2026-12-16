import { triggerTapHaptic } from './haptics.js';

const STORAGE_KEY = 'jonnifer_v3_prefs';

export const RESET_TABS = Object.freeze([
  'breath',
  'focus',
  'eyes',
  'grounding',
  'tapping',
  'noise',
  'switch',
  'curve',
]);

const LEGACY_RESET_TAB_MAP = Object.freeze({
  respiro: 'breath',
  curva: 'curve',
});

export function resolveResetTab(tabId) {
  if (typeof tabId !== 'string') return 'breath';
  const mapped = LEGACY_RESET_TAB_MAP[tabId] || tabId;
  return RESET_TABS.includes(mapped) ? mapped : 'breath';
}

export const ANCHOR_PRESETS = Object.freeze([
  {
    id: 'preset-1',
    text: 'È solo una scarica di adrenalina: ha un picco e poi scende sempre per legge chimica.',
  },
  {
    id: 'preset-2',
    text: 'Stomaco contratto = sistema in difesa, non pericolo reale. Lascia scorrere.',
  },
  {
    id: 'preset-3',
    text: "Non decido mai mentre l'onda è al massimo. Aspetto 5 minuti.",
  },
  {
    id: 'preset-4',
    text: "Questo falso allarme lo conosco già: l'ho attraversato decine di volte.",
  },
]);

export const DEFAULT_PREFS = Object.freeze({
  hapticEnabled: true,
  breathAudioEnabled: false,
  haptics: true,
  breathHaptics: true,
  defaultResetTab: 'breath',
  recalibrationsCount: 0,
  anchorPresetId: 'none',
  anchorText: '',
  customAnchorText: '',
  lastModule: 'home',
  updatedAt: null,
});

function normalizePrefs(rawPrefs = {}) {
  const merged = { ...DEFAULT_PREFS, ...rawPrefs };

  merged.defaultResetTab = resolveResetTab(merged.defaultResetTab);

  // Unifica hapticEnabled con eventuali chiavi legacy (haptics / breathHaptics)
  let resolvedHaptic = DEFAULT_PREFS.hapticEnabled;
  if (typeof rawPrefs.hapticEnabled === 'boolean') {
    resolvedHaptic = rawPrefs.hapticEnabled;
  } else if (typeof rawPrefs.breathHaptics === 'boolean') {
    resolvedHaptic = rawPrefs.breathHaptics;
  } else if (typeof rawPrefs.haptics === 'boolean') {
    resolvedHaptic = rawPrefs.haptics;
  }

  merged.hapticEnabled = resolvedHaptic;
  merged.haptics = resolvedHaptic;
  merged.breathHaptics = resolvedHaptic;
  merged.breathAudioEnabled =
    typeof rawPrefs.breathAudioEnabled === 'boolean'
      ? rawPrefs.breathAudioEnabled
      : DEFAULT_PREFS.breathAudioEnabled;

  const count = Number(merged.recalibrationsCount);
  merged.recalibrationsCount =
    Number.isFinite(count) && count >= 0 ? Math.floor(count) : 0;

  if (typeof merged.anchorPresetId !== 'string') {
    merged.anchorPresetId = 'none';
  }
  if (typeof merged.anchorText !== 'string') {
    merged.anchorText = '';
  }
  if (typeof merged.customAnchorText !== 'string') {
    merged.customAnchorText = '';
  }

  return merged;
}

/**
 * Legge le preferenze utente da localStorage senza account o backend.
 * Restituisce sempre un oggetto valido unito ai valori predefiniti.
 */
export function loadPrefs() {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { ...DEFAULT_PREFS };
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { ...DEFAULT_PREFS };
    }
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ...DEFAULT_PREFS };
    }
    return normalizePrefs(parsed);
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

/**
 * Aggiorna e salva le preferenze utente in localStorage sotto `jonnifer_v3_prefs`.
 * Mantiene `hapticEnabled` sincronizzato con eventuali chiavi legacy.
 */
export function savePrefs(partialPrefs = {}) {
  const current = loadPrefs();
  const syncedPatch = { ...partialPrefs };

  if (typeof partialPrefs.hapticEnabled === 'boolean') {
    syncedPatch.haptics = partialPrefs.hapticEnabled;
    syncedPatch.breathHaptics = partialPrefs.hapticEnabled;
  } else if (typeof partialPrefs.haptics === 'boolean') {
    syncedPatch.hapticEnabled = partialPrefs.haptics;
    syncedPatch.breathHaptics = partialPrefs.haptics;
  } else if (typeof partialPrefs.breathHaptics === 'boolean') {
    syncedPatch.hapticEnabled = partialPrefs.breathHaptics;
    syncedPatch.haptics = partialPrefs.breathHaptics;
  }

  const nextPrefs = normalizePrefs({
    ...current,
    ...syncedPatch,
    updatedAt: new Date().toISOString(),
  });

  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextPrefs));
    } catch {
      // Ignora errori di quota o modalità privata restrittiva
    }
  }

  return nextPrefs;
}

/**
 * Ripristina le preferenze ai valori predefiniti.
 */
export function resetPrefs() {
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignora errori di storage
    }
  }
  return { ...DEFAULT_PREFS };
}

/**
 * Esegue navigator.vibrate in modo sicuro (nessun errore su iOS/desktop).
 */
export function safeVibrate(pattern = 25) {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
    return false;
  }
  try {
    return Boolean(navigator.vibrate(pattern));
  } catch {
    return false;
  }
}

/**
 * Feedback aptico discreto (usa Android vibrate o fallback Taptic iOS 18+).
 */
export function triggerHaptic(duration = 25) {
  const { hapticEnabled } = loadPrefs();
  if (!hapticEnabled) return;
  triggerTapHaptic(true, duration);
}

export { STORAGE_KEY };
