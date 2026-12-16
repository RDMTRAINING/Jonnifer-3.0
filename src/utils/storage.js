const STORAGE_KEY = 'jonnifer_v3_prefs';

export const RESET_TABS = Object.freeze(['respiro', 'focus', 'switch', 'curva']);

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
  haptics: true,
  defaultResetTab: 'respiro',
  breathHaptics: true,
  recalibrationsCount: 0,
  anchorPresetId: 'none',
  anchorText: '',
  customAnchorText: '',
  lastModule: 'home',
  updatedAt: null,
});

function normalizePrefs(rawPrefs = {}) {
  const merged = { ...DEFAULT_PREFS, ...rawPrefs };

  if (!RESET_TABS.includes(merged.defaultResetTab)) {
    merged.defaultResetTab = DEFAULT_PREFS.defaultResetTab;
  }

  // Retrocompatibilità e coerenza tra preferenza aptica globale e Respiro
  const hasHaptics = typeof rawPrefs.haptics === 'boolean';
  const hasBreathHaptics = typeof rawPrefs.breathHaptics === 'boolean';
  if (hasHaptics && !hasBreathHaptics) {
    merged.breathHaptics = rawPrefs.haptics;
  } else if (!hasHaptics && hasBreathHaptics) {
    merged.haptics = rawPrefs.breathHaptics;
  }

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
 * Accetta un oggetto parziale e lo unisce allo stato attuale.
 * Mantiene sincronizzati `haptics` e `breathHaptics` tra Base Lab e Reset Rapido.
 */
export function savePrefs(partialPrefs = {}) {
  const current = loadPrefs();
  const syncedPatch = { ...partialPrefs };

  if (
    typeof partialPrefs.haptics === 'boolean' &&
    typeof partialPrefs.breathHaptics !== 'boolean'
  ) {
    syncedPatch.breathHaptics = partialPrefs.haptics;
  } else if (
    typeof partialPrefs.breathHaptics === 'boolean' &&
    typeof partialPrefs.haptics !== 'boolean'
  ) {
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
export function safeVibrate(pattern = 10) {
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
 * Feedback aptico discreto (se supportato dal dispositivo e attivo nelle preferenze).
 */
export function triggerHaptic(duration = 8) {
  const { haptics } = loadPrefs();
  if (!haptics) return;
  safeVibrate(duration);
}

export { STORAGE_KEY };
