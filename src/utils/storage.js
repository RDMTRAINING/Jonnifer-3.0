import { triggerTapHaptic } from './haptics.js';

const STORAGE_KEY = 'jonnifer_v3_prefs';
const SCORE_STORAGE_KEY = 'jonnifer_v3_score_entries';
const BACKUP_META_KEY = 'jonnifer_v3_backup_meta';

export const SCORE_ACTION_BONUSES = Object.freeze({
  stayed: 40,
  five_min: 25,
  used_reset: 20,
  no_check: 20,
});

export const WIN_LEVEL_POINTS = Object.freeze({
  1: 40,
  2: 60,
  3: 85,
});

export const SCORE_RANKS = Object.freeze([
  { level: 1, label: 'Lv.1 • Punto Fermo', shortName: 'Punto Fermo', minPoints: 0 },
  { level: 2, label: 'Lv.2 • Piedi Piantati', shortName: 'Piedi Piantati', minPoints: 150 },
  { level: 3, label: 'Lv.3 • Impatto Assorbito', shortName: 'Impatto Assorbito', minPoints: 400 },
  { level: 4, label: 'Lv.4 • Linea Solida', shortName: 'Linea Solida', minPoints: 800 },
  { level: 5, label: 'Lv.5 • Dominio Campo', shortName: 'Dominio Campo', minPoints: 1400 },
  { level: 6, label: 'Lv.6 • Inamovibile', shortName: 'Inamovibile', minPoints: 2200 },
]);

/**
 * Formatta una data in YYYY-MM-DD nel fuso orario LOCALE (mai UTC).
 */
export function toLocalDateKey(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseLocalDateKey(dateKey) {
  if (typeof dateKey !== 'string') return new Date();
  const parts = dateKey.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return new Date();
  }
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

export function getYesterdayDateKey() {
  const now = new Date();
  return toLocalDateKey(
    new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)
  );
}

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
  oledMode: false,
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

  merged.oledMode =
    typeof rawPrefs.oledMode === 'boolean'
      ? rawPrefs.oledMode
      : DEFAULT_PREFS.oledMode;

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

/**
 * Calcola dinamicamente i punti di un singolo evento registrato.
 */
export function calculateEntryPoints(entry) {
  if (!entry || typeof entry !== 'object') return 0;

  if (entry.type === 'wave') {
    const intensity = Math.max(
      1,
      Math.min(5, Math.round(Number(entry.intensity) || 1))
    );
    const actions = Array.isArray(entry.actions) ? entry.actions : [];
    const uniqueActions = Array.from(new Set(actions));
    const bonus = uniqueActions.reduce(
      (acc, act) => acc + (SCORE_ACTION_BONUSES[act] || 0),
      0
    );
    return 50 + intensity * 10 + bonus;
  }

  if (entry.type === 'win') {
    const level = Math.max(
      1,
      Math.min(3, Math.round(Number(entry.winLevel) || 1))
    );
    return WIN_LEVEL_POINTS[level] || 40;
  }

  return 0;
}

function normalizeScoreEntry(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const type = raw.type === 'win' ? 'win' : raw.type === 'wave' ? 'wave' : null;
  if (!type) return null;

  const dateKey =
    typeof raw.dateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.dateKey)
      ? raw.dateKey
      : toLocalDateKey(new Date());

  const validActionKeys = Object.keys(SCORE_ACTION_BONUSES);
  const actions = Array.isArray(raw.actions)
    ? Array.from(
        new Set(raw.actions.filter((a) => validActionKeys.includes(a)))
      )
    : [];

  return {
    id:
      typeof raw.id === 'string' && raw.id.trim()
        ? raw.id
        : `entry-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    dateKey,
    createdAt:
      typeof raw.createdAt === 'string'
        ? raw.createdAt
        : new Date().toISOString(),
    type,
    context: typeof raw.context === 'string' && raw.context.trim()
      ? raw.context.trim()
      : 'Scuola',
    intensity:
      type === 'wave'
        ? Math.max(1, Math.min(5, Math.round(Number(raw.intensity) || 3)))
        : null,
    actions: type === 'wave' ? actions : [],
    bestTool:
      type === 'wave' && typeof raw.bestTool === 'string' && raw.bestTool.trim()
        ? raw.bestTool.trim()
        : type === 'wave'
          ? 'Sospiro'
          : null,
    winLevel:
      type === 'win'
        ? Math.max(1, Math.min(3, Math.round(Number(raw.winLevel) || 1)))
        : null,
    note: typeof raw.note === 'string' ? raw.note.trim().slice(0, 100) : '',
  };
}

export function loadScoreEntries() {
  if (typeof window === 'undefined' || !window.localStorage) {
    return [];
  }

  try {
    const raw = window.localStorage.getItem(SCORE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(normalizeScoreEntry)
      .filter(Boolean)
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  } catch {
    return [];
  }
}

export function saveScoreEntries(entries = []) {
  const sanitized = (Array.isArray(entries) ? entries : [])
    .map(normalizeScoreEntry)
    .filter(Boolean)
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(SCORE_STORAGE_KEY, JSON.stringify(sanitized));
    } catch {
      // Ignora errori di quota o modalità privata restrittiva
    }
  }

  return sanitized;
}

export function addScoreEntry(entryInput) {
  const normalized = normalizeScoreEntry({
    ...entryInput,
    id: `score-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    createdAt: new Date().toISOString(),
  });
  if (!normalized) return loadScoreEntries();
  const next = [normalized, ...loadScoreEntries()];
  return saveScoreEntries(next);
}

export function deleteScoreEntry(entryId) {
  const next = loadScoreEntries().filter((e) => e.id !== entryId);
  return saveScoreEntries(next);
}

/**
 * Restituisce { totalPoints, currentRank, nextRank, progressPercent }
 * calcolato dinamicamente sugli eventi registrati.
 */
export function getScoreSummary(entries = null) {
  const list = Array.isArray(entries) ? entries : loadScoreEntries();
  const totalPoints = list.reduce(
    (sum, entry) => sum + calculateEntryPoints(entry),
    0
  );

  let currentIdx = 0;
  for (let i = SCORE_RANKS.length - 1; i >= 0; i -= 1) {
    if (totalPoints >= SCORE_RANKS[i].minPoints) {
      currentIdx = i;
      break;
    }
  }

  const currentRank = SCORE_RANKS[currentIdx];
  const nextRank =
    currentIdx < SCORE_RANKS.length - 1 ? SCORE_RANKS[currentIdx + 1] : null;

  let progressPercent = 100;
  if (nextRank) {
    const span = nextRank.minPoints - currentRank.minPoints;
    const gained = totalPoints - currentRank.minPoints;
    progressPercent =
      span > 0 ? Math.max(0, Math.min(100, Math.round((gained / span) * 100))) : 100;
  }

  return {
    totalPoints,
    currentRank,
    nextRank,
    progressPercent,
  };
}

/**
 * Gestione metadati backup locale (`jonnifer_v3_backup_meta`)
 * per il promemoria intelligente ogni 5 nuovi progressi.
 */
const DEFAULT_BACKUP_META = Object.freeze({
  lastBackupAt: null,
  lastBackedUpTotal: 0,
  snoozedUntilTotal: 0,
});

export function loadBackupMeta() {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { ...DEFAULT_BACKUP_META };
  }
  try {
    const raw = window.localStorage.getItem(BACKUP_META_KEY);
    if (!raw) return { ...DEFAULT_BACKUP_META };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ...DEFAULT_BACKUP_META };
    }
    return {
      lastBackupAt:
        typeof parsed.lastBackupAt === 'string' ? parsed.lastBackupAt : null,
      lastBackedUpTotal:
        Number.isFinite(Number(parsed.lastBackedUpTotal)) &&
        Number(parsed.lastBackedUpTotal) >= 0
          ? Math.floor(Number(parsed.lastBackedUpTotal))
          : 0,
      snoozedUntilTotal:
        Number.isFinite(Number(parsed.snoozedUntilTotal)) &&
        Number(parsed.snoozedUntilTotal) >= 0
          ? Math.floor(Number(parsed.snoozedUntilTotal))
          : 0,
    };
  } catch {
    return { ...DEFAULT_BACKUP_META };
  }
}

function saveBackupMeta(meta) {
  const clean = {
    lastBackupAt:
      typeof meta.lastBackupAt === 'string' ? meta.lastBackupAt : null,
    lastBackedUpTotal: Math.max(0, Math.floor(Number(meta.lastBackedUpTotal) || 0)),
    snoozedUntilTotal: Math.max(0, Math.floor(Number(meta.snoozedUntilTotal) || 0)),
  };
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(BACKUP_META_KEY, JSON.stringify(clean));
    } catch {
      // No-op
    }
  }
  return clean;
}

function getCurrentActionTotal() {
  const scoreEntries = loadScoreEntries();
  const prefs = loadPrefs();
  const customAnchorsCount = (prefs.anchors || []).filter(
    (a) => a && a.isCustom
  ).length;
  return scoreEntries.length + customAnchorsCount;
}

export function getBackupStatus() {
  const meta = loadBackupMeta();
  const currentActionTotal = getCurrentActionTotal();
  const unsavedCount = Math.max(0, currentActionTotal - meta.lastBackedUpTotal);
  const shouldShowReminder =
    unsavedCount >= 5 && currentActionTotal >= meta.snoozedUntilTotal;

  return {
    unsavedCount,
    shouldShowReminder,
    lastBackupAt: meta.lastBackupAt,
    currentActionTotal,
  };
}

export function markBackupCompleted() {
  const currentActionTotal = getCurrentActionTotal();
  saveBackupMeta({
    lastBackupAt: new Date().toISOString(),
    lastBackedUpTotal: currentActionTotal,
    snoozedUntilTotal: currentActionTotal + 5,
  });
  return getBackupStatus();
}

export function snoozeBackupReminder() {
  const meta = loadBackupMeta();
  const currentActionTotal = getCurrentActionTotal();
  saveBackupMeta({
    ...meta,
    snoozedUntilTotal: currentActionTotal + 5,
  });
  return getBackupStatus();
}

/**
 * Esporta il 100% dei dati di Jonnifer 3.0 (preferenze, frasi e score) in un pacchetto unificato.
 */
export function buildFullBackupPayload() {
  const prefs = loadPrefs();
  const scoreEntries = loadScoreEntries();
  return {
    app: 'jonnifer-3.0',
    version: 3,
    exportedAt: new Date().toISOString(),
    prefs,
    anchors: prefs.anchors,
    scoreEntries,
  };
}

export const buildBackupPayload = buildFullBackupPayload;

export function encodeBackupCode(payload = buildFullBackupPayload()) {
  const json = JSON.stringify(payload);
  if (typeof TextEncoder !== 'undefined' && typeof btoa === 'function') {
    const bytes = new TextEncoder().encode(json);
    let binary = '';
    for (let i = 0; i < bytes.length; i += 1) {
      binary += String.fromCharCode(bytes[i]);
    }
    return `JNF3:${btoa(binary)}`;
  }
  if (typeof Buffer !== 'undefined') {
    return `JNF3:${Buffer.from(json, 'utf8').toString('base64')}`;
  }
  return json;
}

export function parseBackupInput(rawText) {
  if (typeof rawText !== 'string' || !rawText.trim()) {
    return {
      ok: false,
      error: 'Inserisci un codice backup o seleziona un file JSON.',
    };
  }

  const trimmed = rawText.trim();
  let jsonStr = trimmed;

  if (trimmed.startsWith('JNF3:') || !trimmed.startsWith('{')) {
    const b64 = trimmed.startsWith('JNF3:') ? trimmed.slice(5).trim() : trimmed;
    try {
      if (typeof atob === 'function' && typeof TextDecoder !== 'undefined') {
        const binary = atob(b64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i += 1) {
          bytes[i] = binary.charCodeAt(i);
        }
        jsonStr = new TextDecoder().decode(bytes);
      } else if (typeof Buffer !== 'undefined') {
        jsonStr = Buffer.from(b64, 'base64').toString('utf8');
      }
    } catch {
      return { ok: false, error: 'Codice backup non valido o incompleto.' };
    }
  }

  try {
    const parsed = JSON.parse(jsonStr);
    const validApp =
      parsed &&
      typeof parsed === 'object' &&
      (parsed.app === 'jonnifer-3.0' || parsed.app === 'jonnifer-3');

    if (!validApp) {
      return {
        ok: false,
        error: 'Formato backup non riconosciuto per Jonnifer 3.0.',
      };
    }

    const scoreEntries = Array.isArray(parsed.scoreEntries)
      ? parsed.scoreEntries.map(normalizeScoreEntry).filter(Boolean)
      : [];

    const rawPrefs =
      parsed.prefs && typeof parsed.prefs === 'object' ? { ...parsed.prefs } : {};
    if (Array.isArray(parsed.anchors) && parsed.anchors.length > 0) {
      rawPrefs.anchors = parsed.anchors;
    }
    const prefs = normalizePrefs(rawPrefs);

    const summary = getScoreSummary(scoreEntries);
    const customAnchorsCount = (prefs.anchors || []).filter(
      (a) => a && a.isCustom
    ).length;

    return {
      ok: true,
      payload: { prefs, anchors: prefs.anchors, scoreEntries },
      preview: {
        entriesCount: scoreEntries.length,
        totalPoints: summary.totalPoints,
        rankLabel: summary.currentRank.label,
        customAnchorsCount,
      },
    };
  } catch {
    return { ok: false, error: 'Impossibile leggere il JSON del backup.' };
  }
}

export function applyBackupPayload(payload) {
  if (!payload || typeof payload !== 'object') return null;

  const rawPrefs =
    payload.prefs && typeof payload.prefs === 'object' ? { ...payload.prefs } : {};
  if (Array.isArray(payload.anchors) && payload.anchors.length > 0) {
    rawPrefs.anchors = payload.anchors;
  }
  const nextPrefs = normalizePrefs(rawPrefs);

  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextPrefs));
    } catch {
      // No-op
    }
  }
  const nextEntries = saveScoreEntries(payload.scoreEntries || []);
  const backupStatus = markBackupCompleted();
  return { prefs: nextPrefs, scoreEntries: nextEntries, backupStatus };
}

export function restoreFullBackupPayload(rawText) {
  const parsed = parseBackupInput(rawText);
  if (!parsed.ok) return parsed;
  applyBackupPayload(parsed.payload);
  return {
    ok: true,
    entriesCount: parsed.preview.entriesCount,
    customAnchorsCount: parsed.preview.customAnchorsCount,
    totalPoints: parsed.preview.totalPoints,
    rankLabel: parsed.preview.rankLabel,
  };
}

export { STORAGE_KEY, SCORE_STORAGE_KEY, BACKUP_META_KEY };
