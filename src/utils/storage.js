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

export const DEFAULT_ANCHORS = Object.freeze([
  {
    id: 'default-01',
    text: 'È solo chimica in circolo: ogni picco ha una discesa obbligatoria.',
    active: true,
    isCustom: false,
  },
  {
    id: 'default-02',
    text: "Piedi piantati nei 22: assorbi l'impatto, ordina la linea e riparti.",
    active: true,
    isCustom: false,
  },
  {
    id: 'default-03',
    text: "Non decido mai mentre comanda l'adrenalina. Aspetto 5 minuti.",
    active: true,
    isCustom: false,
  },
  {
    id: 'default-04',
    text: 'Sensore ad alto volume non significa guasto reale.',
    active: true,
    isCustom: false,
  },
  {
    id: 'default-05',
    text: 'Stomaco chiuso = sistema in assetto difensivo, non pericolo.',
    active: true,
    isCustom: false,
  },
  {
    id: 'default-06',
    text: 'Questo falso segnale lo conosco già: è sempre sceso al 100%.',
    active: true,
    isCustom: false,
  },
  {
    id: 'default-07',
    text: 'Mascella morbida, spalle basse, sguardo lontano fuori dal corpo.',
    active: true,
    isCustom: false,
  },
  {
    id: 'default-08',
    text: 'Meno controlli il sensore interno, più basso torna il volume.',
    active: true,
    isCustom: false,
  },
  {
    id: 'default-09',
    text: "L'onda fa rumore ma non ha forza reale. Lasciala sfilare.",
    active: true,
    isCustom: false,
  },
  {
    id: 'default-10',
    text: "Come prima del calcio tra i pali: butta fuori l'aria e fissa un punto esterno.",
    active: true,
    isCustom: false,
  },
  {
    id: 'default-11',
    text: 'Disagio alto non significa rischio reale. Il corpo regge.',
    active: true,
    isCustom: false,
  },
  {
    id: 'default-12',
    text: 'Sposta il focus fuori per 60 secondi: togli banda al falso allarme.',
    active: true,
    isCustom: false,
  },
  {
    id: 'default-13',
    text: 'La stessa adrenalina che senti ora è quella che in campo ti fa scattare.',
    active: true,
    isCustom: false,
  },
  {
    id: 'default-14',
    text: 'Non serve avere zero fastidi per restare dentro la situazione.',
    active: true,
    isCustom: false,
  },
  {
    id: 'default-15',
    text: 'Un blocco di 3 minuti alla volta. Niente proiezioni in avanti.',
    active: true,
    isCustom: false,
  },
  {
    id: 'default-16',
    text: 'Schiena dritta, petto aperto: dai spazio al freno vagale.',
    active: true,
    isCustom: false,
  },
  {
    id: 'default-17',
    text: "Un pensiero catastrofico è solo un'ipotesi elettrica, non un fatto.",
    active: true,
    isCustom: false,
  },
  {
    id: 'default-18',
    text: 'Non scappare sul picco: resta fermo e guarda la curva scendere.',
    active: true,
    isCustom: false,
  },
  {
    id: 'default-19',
    text: 'Il controllo vero non è bloccare tutto, è lasciar girare il corpo in automatico.',
    active: true,
    isCustom: false,
  },
  {
    id: 'default-20',
    text: 'Testa fredda: hai già tutti gli strumenti a portata di pollice.',
    active: true,
    isCustom: false,
  },
]);

function cloneDefaultAnchors() {
  return DEFAULT_ANCHORS.map((item) => ({ ...item }));
}

function normalizeAnchors(rawAnchors, legacyCustomText = '') {
  if (!Array.isArray(rawAnchors) || rawAnchors.length === 0) {
    const base = cloneDefaultAnchors();
    const trimmedLegacy =
      typeof legacyCustomText === 'string' ? legacyCustomText.trim() : '';
    if (trimmedLegacy) {
      base.unshift({
        id: 'custom-legacy',
        text: trimmedLegacy,
        active: true,
        isCustom: true,
      });
    }
    return base;
  }

  const sanitizedCustom = [];
  const defaultStateById = new Map();

  for (const item of rawAnchors) {
    if (!item || typeof item !== 'object') continue;
    const text = typeof item.text === 'string' ? item.text.trim() : '';
    if (!text) continue;
    const id = typeof item.id === 'string' ? item.id : '';
    const active = typeof item.active === 'boolean' ? item.active : true;
    const isCustom = Boolean(item.isCustom);

    if (isCustom) {
      sanitizedCustom.push({
        id: id || `custom-${sanitizedCustom.length + 1}`,
        text: text.slice(0, 140),
        active,
        isCustom: true,
      });
    } else if (id) {
      defaultStateById.set(id, active);
    }
  }

  // Garantisce che tutte le 20 frasi predefinite siano presenti preservando lo stato active
  const defaults = DEFAULT_ANCHORS.map((def) => ({
    ...def,
    active: defaultStateById.has(def.id) ? defaultStateById.get(def.id) : true,
  }));

  return [...sanitizedCustom, ...defaults];
}

function normalizeWaveLogs(rawLogs) {
  if (!Array.isArray(rawLogs)) return [];
  return rawLogs
    .filter(
      (entry) =>
        entry &&
        typeof entry === 'object' &&
        typeof entry.context === 'string' &&
        typeof entry.timestamp === 'string'
    )
    .slice(0, 30);
}

export const DEFAULT_PREFS = Object.freeze({
  hapticEnabled: true,
  breathAudioEnabled: false,
  haptics: true,
  breathHaptics: true,
  defaultResetTab: 'breath',
  showAnchorOnHome: true,
  anchors: DEFAULT_ANCHORS,
  wavesSurvived: 0,
  waveLogs: [],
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

  merged.showAnchorOnHome =
    typeof rawPrefs.showAnchorOnHome === 'boolean'
      ? rawPrefs.showAnchorOnHome
      : DEFAULT_PREFS.showAnchorOnHome;

  merged.anchors = normalizeAnchors(rawPrefs.anchors, rawPrefs.customAnchorText);

  const waves = Number(merged.wavesSurvived);
  merged.wavesSurvived =
    Number.isFinite(waves) && waves >= 0 ? Math.floor(waves) : 0;
  merged.waveLogs = normalizeWaveLogs(rawPrefs.waveLogs);

  return merged;
}

/**
 * Legge le preferenze utente da localStorage senza account o backend.
 * Restituisce sempre un oggetto valido unito ai valori predefiniti.
 */
export function loadPrefs() {
  if (typeof window === 'undefined' || !window.localStorage) {
    return normalizePrefs({});
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return normalizePrefs({});
    }
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return normalizePrefs({});
    }
    return normalizePrefs(parsed);
  } catch {
    return normalizePrefs({});
  }
}

/**
 * Aggiorna e salva le preferenze utente in localStorage sotto `jonnifer_v3_prefs`.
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
 * Ripristina le preferenze.
 * Se keepCustomAnchors è true, mantiene le frasi personalizzate dell'utente.
 */
export function resetPrefs({ keepCustomAnchors = false } = {}) {
  if (keepCustomAnchors) {
    const current = loadPrefs();
    const customOnly = (current.anchors || []).filter((a) => a.isCustom);
    const preserved = normalizePrefs({
      anchors: [...customOnly, ...cloneDefaultAnchors()],
      wavesSurvived: current.wavesSurvived,
      waveLogs: current.waveLogs,
    });
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(preserved));
      } catch {
        // Ignora errori di storage
      }
    }
    return preserved;
  }

  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignora errori di storage
    }
  }
  return normalizePrefs({});
}

/**
 * Pesca una frase ancora casuale tra quelle attive, evitando (se possibile)
 * di ripetere quella appena mostrata.
 */
export function pickRandomActiveAnchor(anchors = [], excludeId = null) {
  const activeList = (anchors || []).filter((a) => a && a.active && a.text);
  if (activeList.length === 0) return null;
  if (activeList.length === 1) return activeList[0];

  const pool = excludeId
    ? activeList.filter((a) => a.id !== excludeId)
    : activeList;
  const candidates = pool.length > 0 ? pool : activeList;
  return candidates[Math.floor(Math.random() * candidates.length)];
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
