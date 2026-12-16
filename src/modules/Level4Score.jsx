import { useState, useMemo, useRef, useEffect } from 'react';
import {
  Trophy,
  Plus,
  ChevronLeft,
  ChevronRight,
  X,
  Check,
  Trash2,
  Star,
  Shield,
  BarChart3,
  Download,
  Copy,
  Upload,
  Sparkles,
  Calendar,
  CloudUpload,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import {
  loadPrefs,
  loadScoreEntries,
  addScoreEntry,
  deleteScoreEntry,
  calculateEntryPoints,
  getScoreSummary,
  toLocalDateKey,
  parseLocalDateKey,
  getYesterdayDateKey,
  buildFullBackupPayload,
  encodeBackupCode,
  parseBackupInput,
  restoreFullBackupPayload,
  getBackupStatus,
  markBackupCompleted,
  snoozeBackupReminder,
} from '../utils/storage';
import { triggerTapHaptic } from '../utils/haptics';
import Linea22Watermark from '../components/Linea22Watermark';

const SCORE_TABS = [
  { id: 'calendar', label: 'Calendario' },
  { id: 'analysis', label: 'Analisi' },
  { id: 'backup', label: 'Backup' },
];

const WEEKDAYS_IT = ['L', 'M', 'M', 'G', 'V', 'S', 'D'];

const MONTHS_IT = [
  'Gennaio',
  'Febbraio',
  'Marzo',
  'Aprile',
  'Maggio',
  'Giugno',
  'Luglio',
  'Agosto',
  'Settembre',
  'Ottobre',
  'Novembre',
  'Dicembre',
];

const CONTEXT_OPTIONS = [
  'Scuola',
  'Tavola / Cibo',
  'Campo / Sport',
  'Mezzi / Fuori',
  'Amici / Sera',
  'Casa',
];

const INTENSITY_LABELS = {
  1: '1 • Basso',
  2: '2 • Leggero',
  3: '3 • Medio',
  4: '4 • Alto',
  5: '5 • Massimo',
};

const WAVE_ACTION_OPTIONS = [
  { id: 'stayed', label: 'Restato sul posto (+40)' },
  { id: 'five_min', label: 'Finestra 5 Min (+25)' },
  { id: 'used_reset', label: 'Usato Reset (+20)' },
  { id: 'no_check', label: 'Zero richieste conferme (+20)' },
];

const BEST_TOOL_OPTIONS = [
  'Sospiro',
  'Focus / Occhi',
  '5-4-3-2-1',
  'Ritmo / Audio',
  'Switch',
  'Guida / Filtro',
  'Solo testa',
];

const WIN_LEVEL_OPTIONS = [
  { level: 1, label: 'Routine / Uscita (+40)' },
  { level: 2, label: 'Prova Tosta (+60)' },
  { level: 3, label: 'Grande Prova (+85)' },
];

function tapHaptic(pattern = 25) {
  const { hapticEnabled } = loadPrefs();
  triggerTapHaptic(hapticEnabled, pattern);
}

function formatReadableDate(dateKey, todayKey, yesterdayKey) {
  const d = parseLocalDateKey(dateKey);
  const day = d.getDate();
  const monthName = MONTHS_IT[d.getMonth()] || '';
  if (dateKey === todayKey) return `Oggi, ${day} ${monthName}`;
  if (dateKey === yesterdayKey) return `Ieri, ${day} ${monthName}`;
  return `${day} ${monthName} ${d.getFullYear()}`;
}

function formatShortDate(dateKey, todayKey, yesterdayKey) {
  if (dateKey === todayKey) return 'Oggi';
  if (dateKey === yesterdayKey) return 'Ieri';
  const d = parseLocalDateKey(dateKey);
  const monthShort = (MONTHS_IT[d.getMonth()] || '').slice(0, 3);
  return `${d.getDate()} ${monthShort}`;
}

// ============================================================================
// SCHEDA DI REGISTRAZIONE FLASH (8 SECONDI A TAP)
// ============================================================================

function FlashLoggerSheet({
  initialDateKey,
  todayKey,
  yesterdayKey,
  quickClaim = null,
  onClose,
  onSave,
}) {
  const [dateKey, setDateKey] = useState(
    quickClaim
      ? todayKey
      : initialDateKey <= todayKey
        ? initialDateKey
        : todayKey
  );
  const [type, setType] = useState(
    quickClaim?.type === 'win' ? 'win' : 'wave'
  );
  const [context, setContext] = useState(
    quickClaim?.context && CONTEXT_OPTIONS.includes(quickClaim.context)
      ? quickClaim.context
      : 'Campo / Sport'
  );
  const [intensity, setIntensity] = useState(3);
  const [actions, setActions] = useState(
    Array.isArray(quickClaim?.actions) ? quickClaim.actions : ['stayed']
  );
  const [bestTool, setBestTool] = useState(
    quickClaim?.bestTool && BEST_TOOL_OPTIONS.includes(quickClaim.bestTool)
      ? quickClaim.bestTool
      : 'Sospiro'
  );
  const [winLevel, setWinLevel] = useState(
    [1, 2, 3].includes(quickClaim?.winLevel) ? quickClaim.winLevel : 2
  );
  const [note, setNote] = useState('');

  const previewPoints = calculateEntryPoints({
    type,
    intensity,
    actions,
    winLevel,
  });

  const dateChoices = useMemo(() => {
    const base = [
      { key: todayKey, label: 'Oggi' },
      { key: yesterdayKey, label: 'Ieri' },
    ];
    if (
      initialDateKey &&
      initialDateKey !== todayKey &&
      initialDateKey !== yesterdayKey &&
      initialDateKey <= todayKey
    ) {
      base.push({
        key: initialDateKey,
        label: formatShortDate(initialDateKey, todayKey, yesterdayKey),
      });
    }
    return base;
  }, [initialDateKey, todayKey, yesterdayKey]);

  const toggleAction = (actId) => {
    tapHaptic();
    setActions((prev) =>
      prev.includes(actId)
        ? prev.filter((a) => a !== actId)
        : [...prev, actId]
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    tapHaptic([25, 45, 25]);
    onSave({
      dateKey,
      type,
      context,
      intensity: type === 'wave' ? intensity : null,
      actions: type === 'wave' ? actions : [],
      bestTool: type === 'wave' ? bestTool : null,
      winLevel: type === 'win' ? winLevel : null,
      note: note.trim(),
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Registrazione rapida Score"
      className="fixed inset-0 z-50 bg-slate-950/88 backdrop-blur-sm flex items-end sm:items-center justify-center p-2 sm:p-4"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md max-h-[88dvh] overflow-y-auto rounded-3xl border border-slate-800 bg-slate-950 p-4 flex flex-col gap-3.5 shadow-2xl"
      >
        {/* Intestazione modale */}
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[10px] font-mono uppercase tracking-[0.18em] text-emerald-400">
              Registrazione Flash
            </p>
            <h2 className="text-base font-semibold text-slate-50">
              Aggiungi allo Score
            </h2>
            {quickClaim && (
              <p className="mt-0.5 text-[11px] text-teal-300">
                Pre-compilato dallo strumento · tocca il contesto e salva
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              tapHaptic();
              onClose();
            }}
            aria-label="Chiudi scheda registrazione"
            className="select-none min-h-[44px] min-w-[44px] rounded-xl border border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-100 active:scale-95 transition-all flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 1. Selettore Data Rapido */}
        <div className="space-y-1.5">
          <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
            Data
          </p>
          <div
            className={`grid gap-1.5 ${
              dateChoices.length === 3 ? 'grid-cols-3' : 'grid-cols-2'
            }`}
          >
            {dateChoices.map((dc) => {
              const active = dateKey === dc.key;
              return (
                <button
                  key={dc.key}
                  type="button"
                  onClick={() => {
                    tapHaptic();
                    setDateKey(dc.key);
                  }}
                  aria-pressed={active}
                  className={`select-none min-h-[44px] px-2 rounded-xl border text-xs font-semibold transition-all active:scale-95 ${
                    active
                      ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                      : 'border-slate-800 bg-slate-900/80 text-slate-400'
                  }`}
                >
                  {dc.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Scelta Tipo: Onda Superata vs Prova Vinta */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              tapHaptic();
              setType('wave');
            }}
            aria-pressed={type === 'wave'}
            className={`select-none min-h-[76px] p-3 rounded-2xl border text-left flex flex-col justify-between gap-1 transition-all active:scale-[0.98] ${
              type === 'wave'
                ? 'border-amber-400 bg-amber-500/18 text-amber-200'
                : 'border-slate-800 bg-slate-900/80 text-slate-400'
            }`}
          >
            <span className="text-xs font-bold uppercase tracking-wide flex items-center gap-1.5">
              <Shield className="w-4 h-4 shrink-0" />
              Onda Superata
            </span>
            <span className="text-[11px] leading-snug opacity-85">
              Momento critico attraversato — falso allarme
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              tapHaptic();
              setType('win');
            }}
            aria-pressed={type === 'win'}
            className={`select-none min-h-[76px] p-3 rounded-2xl border text-left flex flex-col justify-between gap-1 transition-all active:scale-[0.98] ${
              type === 'win'
                ? 'border-yellow-400 bg-yellow-400/15 text-yellow-200'
                : 'border-slate-800 bg-slate-900/80 text-slate-400'
            }`}
          >
            <span className="text-xs font-bold uppercase tracking-wide flex items-center gap-1.5">
              <Star className="w-4 h-4 shrink-0" />
              Prova Vinta
            </span>
            <span className="text-[11px] leading-snug opacity-85">
              Situazione sfidante filata tutta liscia
            </span>
          </button>
        </div>

        {/* 3. Dove eravate (6 chip tattili) */}
        <div className="space-y-1.5">
          <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
            Contesto
          </p>
          <div className="grid grid-cols-3 gap-1.5">
            {CONTEXT_OPTIONS.map((ctx) => {
              const active = context === ctx;
              return (
                <button
                  key={ctx}
                  type="button"
                  onClick={() => {
                    tapHaptic();
                    setContext(ctx);
                  }}
                  aria-pressed={active}
                  className={`select-none min-h-[44px] px-2 rounded-xl border text-[11px] font-semibold transition-all active:scale-95 ${
                    active
                      ? 'border-emerald-400/70 bg-emerald-500/18 text-emerald-200'
                      : 'border-slate-800 bg-slate-900/80 text-slate-400'
                  }`}
                >
                  {ctx}
                </button>
              );
            })}
          </div>
        </div>

        {/* 4. Campi dinamici in base al tipo */}
        {type === 'wave' ? (
          <>
            {/* Impatto del picco 1-5 */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                  Impatto del picco
                </p>
                <span className="text-[11px] font-mono font-semibold text-amber-300">
                  {INTENSITY_LABELS[intensity]} (+{intensity * 10} PTS)
                </span>
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {[1, 2, 3, 4, 5].map((lvl) => {
                  const active = intensity === lvl;
                  return (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => {
                        tapHaptic();
                        setIntensity(lvl);
                      }}
                      aria-pressed={active}
                      className={`select-none min-h-[46px] rounded-xl border text-sm font-mono font-bold transition-all active:scale-95 ${
                        active
                          ? 'border-amber-400 bg-amber-500 text-slate-950'
                          : 'border-slate-800 bg-slate-900/80 text-slate-300'
                      }`}
                    >
                      {lvl}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Come l'hai giocata (scelta multipla con bonus) */}
            <div className="space-y-1.5">
              <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                Come l&apos;hai giocata (bonus cumulabili)
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {WAVE_ACTION_OPTIONS.map((act) => {
                  const active = actions.includes(act.id);
                  return (
                    <button
                      key={act.id}
                      type="button"
                      onClick={() => toggleAction(act.id)}
                      aria-pressed={active}
                      className={`select-none min-h-[48px] px-2.5 py-2 rounded-xl border text-left text-[11px] font-semibold flex items-center gap-2 transition-all active:scale-[0.98] ${
                        active
                          ? 'border-emerald-400/70 bg-emerald-500/18 text-emerald-200'
                          : 'border-slate-800 bg-slate-900/80 text-slate-400'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border ${
                          active
                            ? 'bg-emerald-500 border-emerald-400 text-slate-950'
                            : 'bg-slate-950 border-slate-700 text-transparent'
                        }`}
                      >
                        <Check className="w-3 h-3" strokeWidth={2.6} />
                      </span>
                      <span className="leading-tight">{act.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Arma più utile (1 tap) */}
            <div className="space-y-1.5">
              <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                Arma più utile
              </p>
              <div className="flex flex-wrap gap-1.5">
                {BEST_TOOL_OPTIONS.map((tool) => {
                  const active = bestTool === tool;
                  return (
                    <button
                      key={tool}
                      type="button"
                      onClick={() => {
                        tapHaptic();
                        setBestTool(tool);
                      }}
                      aria-pressed={active}
                      className={`select-none min-h-[40px] px-3 rounded-xl border text-xs font-medium transition-all active:scale-95 ${
                        active
                          ? 'border-teal-400 bg-teal-500/20 text-teal-200'
                          : 'border-slate-800 bg-slate-900/80 text-slate-400'
                      }`}
                    >
                      {tool}
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        ) : (
          /* Livello Prova Vinta */
          <div className="space-y-1.5">
            <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
              Livello prova
            </p>
            <div className="flex flex-col gap-1.5">
              {WIN_LEVEL_OPTIONS.map((opt) => {
                const active = winLevel === opt.level;
                return (
                  <button
                    key={opt.level}
                    type="button"
                    onClick={() => {
                      tapHaptic();
                      setWinLevel(opt.level);
                    }}
                    aria-pressed={active}
                    className={`select-none min-h-[48px] px-3.5 rounded-xl border text-left text-xs font-semibold flex items-center justify-between transition-all active:scale-[0.985] ${
                      active
                        ? 'border-yellow-400/70 bg-yellow-400/15 text-yellow-200'
                        : 'border-slate-800 bg-slate-900/80 text-slate-300'
                    }`}
                  >
                    <span>{opt.label}</span>
                    {active && <Star className="w-4 h-4 text-yellow-400" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 5. Nota lampo facoltativa */}
        <input
          type="text"
          maxLength={100}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Dettaglio rapido (opzionale)..."
          className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-800 bg-slate-900 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500/60"
        />

        {/* 6. Pulsante Salva con anteprima punti live */}
        <button
          type="submit"
          className="select-none w-full min-h-[56px] px-4 rounded-2xl border border-emerald-400/60 bg-emerald-500 text-slate-950 font-bold text-sm tracking-wider uppercase active:scale-[0.985] transition-all shadow-[0_8px_24px_-10px_rgba(16,185,129,0.6)]"
        >
          Salva (+{previewPoints} PTS)
        </button>
      </form>
    </div>
  );
}

// ============================================================================
// A) TAB CALENDARIO — VISTA MENSILE "SMASCHERA-BLUFF"
// ============================================================================

function CalendarioTab({
  entries,
  todayKey,
  yesterdayKey,
  onOpenLoggerForDate,
  onDeleteEntry,
}) {
  const todayDate = useMemo(() => parseLocalDateKey(todayKey), [todayKey]);
  const [viewYear, setViewYear] = useState(todayDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(todayDate.getMonth()); // 0..11
  const [selectedDateKey, setSelectedDateKey] = useState(todayKey);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const deleteTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (deleteTimerRef.current) window.clearTimeout(deleteTimerRef.current);
    };
  }, []);

  const entriesByDate = useMemo(() => {
    const map = new Map();
    for (const entry of entries) {
      if (!map.has(entry.dateKey)) {
        map.set(entry.dateKey, []);
      }
      map.get(entry.dateKey).push(entry);
    }
    return map;
  }, [entries]);

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  // Lunedì = 0 ... Domenica = 6
  const firstDayOffset = (new Date(viewYear, viewMonth, 1).getDay() + 6) % 7;

  const isCurrentMonth =
    viewYear === todayDate.getFullYear() && viewMonth === todayDate.getMonth();
  const isFutureMonth =
    viewYear > todayDate.getFullYear() ||
    (viewYear === todayDate.getFullYear() && viewMonth > todayDate.getMonth());

  const elapsedDays = isFutureMonth
    ? 0
    : isCurrentMonth
      ? todayDate.getDate()
      : daysInMonth;

  const monthPrefix = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-`;

  const { waveDaysCount, totalWavesInMonth } = useMemo(() => {
    const waveDaySet = new Set();
    let waveCount = 0;
    for (const entry of entries) {
      if (
        entry.type === 'wave' &&
        entry.dateKey.startsWith(monthPrefix) &&
        entry.dateKey <= todayKey
      ) {
        waveDaySet.add(entry.dateKey);
        waveCount += 1;
      }
    }
    return { waveDaysCount: waveDaySet.size, totalWavesInMonth: waveCount };
  }, [entries, monthPrefix, todayKey]);

  const cleanDays = Math.max(0, elapsedDays - waveDaysCount);
  const cleanPercent =
    elapsedDays > 0 ? Math.round((cleanDays / elapsedDays) * 100) : 0;

  const handlePrevMonth = () => {
    tapHaptic();
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    tapHaptic();
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleDeleteTap = (id) => {
    if (confirmDeleteId !== id) {
      tapHaptic();
      setConfirmDeleteId(id);
      if (deleteTimerRef.current) window.clearTimeout(deleteTimerRef.current);
      deleteTimerRef.current = window.setTimeout(() => {
        setConfirmDeleteId(null);
      }, 3500);
      return;
    }
    if (deleteTimerRef.current) window.clearTimeout(deleteTimerRef.current);
    setConfirmDeleteId(null);
    tapHaptic();
    onDeleteEntry(id);
  };

  const selectedEntries = entriesByDate.get(selectedDateKey) || [];

  return (
    <div className="flex flex-col gap-3 pt-0.5">
      {/* Box Realtà del Mese ("Smaschera-Bluff") */}
      <div className="rounded-2xl p-3.5 border border-emerald-500/30 bg-slate-900/85 flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold text-slate-100">
            {elapsedDays > 0
              ? `Giorni Liberi da Onde: ${cleanPercent}% (${cleanDays} su ${elapsedDays})`
              : 'Mese futuro — nessun giorno trascorso'}
          </p>
          {totalWavesInMonth > 0 && (
            <span className="shrink-0 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-[10px] font-mono font-semibold text-emerald-300">
              Falsi allarmi: 100%
            </span>
          )}
        </div>

        {/* Barra bicolore Smeraldo / Ambra */}
        <div
          aria-hidden="true"
          className="w-full h-2.5 rounded-full bg-slate-950 border border-slate-800 overflow-hidden flex"
        >
          {elapsedDays > 0 && (
            <>
              <div
                style={{ width: `${(cleanDays / elapsedDays) * 100}%` }}
                className="h-full bg-emerald-500 transition-all duration-300"
              />
              <div
                style={{ width: `${(waveDaysCount / elapsedDays) * 100}%` }}
                className="h-full bg-amber-500 transition-all duration-300"
              />
            </>
          )}
        </div>

        <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            Giorni liberi: {cleanDays}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-amber-500" />
            Giorni con onda: {waveDaysCount}
          </span>
        </div>
      </div>

      {/* Griglia Mensile */}
      <div className="rounded-3xl p-3.5 border border-slate-800 bg-slate-900/80 flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handlePrevMonth}
            aria-label="Mese precedente"
            className="select-none min-h-[42px] min-w-[42px] rounded-xl border border-slate-800 bg-slate-950/80 text-slate-300 hover:text-slate-50 active:scale-95 transition-all flex items-center justify-center"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <span className="text-xs font-mono font-semibold uppercase tracking-[0.16em] text-slate-100">
            {MONTHS_IT[viewMonth]} {viewYear}
          </span>

          <button
            type="button"
            onClick={handleNextMonth}
            aria-label="Mese successivo"
            className="select-none min-h-[42px] min-w-[42px] rounded-xl border border-slate-800 bg-slate-950/80 text-slate-300 hover:text-slate-50 active:scale-95 transition-all flex items-center justify-center"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Intestazione giorni L M M G V S D */}
        <div className="grid grid-cols-7 gap-1 text-center">
          {WEEKDAYS_IT.map((wd, i) => (
            <span
              key={`${wd}-${i}`}
              className="text-[10px] font-mono font-semibold text-slate-500 py-1"
            >
              {wd}
            </span>
          ))}
        </div>

        {/* Celle calendario */}
        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: firstDayOffset }, (_, idx) => (
            <div key={`empty-${idx}`} aria-hidden="true" className="h-11" />
          ))}

          {Array.from({ length: daysInMonth }, (_, idx) => {
            const dayNum = idx + 1;
            const dKey = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
            const isFuture = dKey > todayKey;
            const isToday = dKey === todayKey;
            const isSelected = dKey === selectedDateKey;
            const dayEntries = entriesByDate.get(dKey) || [];
            const hasWave = dayEntries.some((e) => e.type === 'wave');
            const hasWin = dayEntries.some((e) => e.type === 'win');
            const isCleanPastOrToday = !isFuture && !hasWave;

            return (
              <button
                key={dKey}
                type="button"
                disabled={isFuture}
                onClick={() => {
                  tapHaptic();
                  setSelectedDateKey(dKey);
                }}
                aria-label={`${dayNum} ${MONTHS_IT[viewMonth]} ${viewYear}`}
                aria-pressed={isSelected}
                className={`select-none relative h-11 rounded-xl border flex flex-col items-center justify-center gap-0.5 transition-all ${
                  isFuture
                    ? 'opacity-30 border-transparent bg-slate-950/40 text-slate-600 cursor-default'
                    : isSelected
                      ? 'border-emerald-400 bg-emerald-500/20 text-slate-50'
                      : hasWave
                        ? 'border-amber-500/45 bg-amber-500/10 text-slate-100'
                        : 'border-slate-800/80 bg-slate-950/65 text-slate-200 hover:border-slate-700'
                } ${isToday && !isSelected ? 'ring-1 ring-slate-200/80' : ''}`}
              >
                <span className="text-xs font-mono font-semibold leading-none tabular-nums">
                  {dayNum}
                </span>

                <span className="flex items-center justify-center gap-0.5 h-2">
                  {hasWave && (
                    <span
                      aria-hidden="true"
                      className="w-1.5 h-1.5 rounded-full bg-amber-400"
                    />
                  )}
                  {hasWin && (
                    <span
                      aria-hidden="true"
                      className="w-1.5 h-1.5 rounded-full bg-yellow-400"
                    />
                  )}
                  {isCleanPastOrToday && !hasWin && (
                    <span
                      aria-hidden="true"
                      className="w-1.5 h-1.5 rounded-full bg-emerald-400/70"
                    />
                  )}
                </span>
              </button>
            );
          })}
        </div>

        {/* Legenda compatta */}
        <div className="flex items-center justify-center gap-4 pt-1 text-[10px] font-mono text-slate-400">
          <span className="inline-flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            Libero
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
            Onda
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-yellow-400" />
            Prova Vinta
          </span>
        </div>
      </div>

      {/* Dettaglio Giorno Selezionato */}
      <div className="rounded-2xl p-3.5 border border-slate-800 bg-slate-900/80 flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-emerald-400 shrink-0" />
            <h3 className="text-xs font-semibold text-slate-100">
              {formatReadableDate(selectedDateKey, todayKey, yesterdayKey)}
            </h3>
          </div>
          <span className="text-[10px] font-mono text-slate-400 uppercase">
            {selectedEntries.length === 0
              ? 'Giorno libero'
              : `${selectedEntries.length} ${selectedEntries.length === 1 ? 'evento' : 'eventi'}`}
          </span>
        </div>

        {selectedEntries.length > 0 ? (
          <div className="flex flex-col gap-2">
            {selectedEntries.map((entry) => {
              const pts = calculateEntryPoints(entry);
              const isWave = entry.type === 'wave';
              const isConfirming = confirmDeleteId === entry.id;

              return (
                <div
                  key={entry.id}
                  className={`rounded-xl p-3 border flex flex-col gap-1.5 ${
                    isWave
                      ? 'border-amber-500/35 bg-amber-500/8'
                      : 'border-yellow-400/35 bg-yellow-400/8'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`text-xs font-semibold ${
                          isWave ? 'text-amber-300' : 'text-yellow-300'
                        }`}
                      >
                        {isWave ? 'Onda Superata' : 'Prova Vinta'}
                      </span>
                      <span className="text-[11px] text-slate-400 truncate">
                        • {entry.context}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-400/35 text-[10px] font-mono font-bold text-emerald-300">
                        +{pts} PTS
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteTap(entry.id)}
                        aria-label="Elimina evento"
                        className={`select-none min-h-[34px] px-2 rounded-lg border text-[10px] font-mono uppercase transition-all ${
                          isConfirming
                            ? 'border-amber-400 bg-amber-500/25 text-amber-200'
                            : 'border-slate-800 bg-slate-950/75 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {isConfirming ? (
                          'Conferma'
                        ) : (
                          <Trash2 className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-300">
                    {isWave ? (
                      <>
                        <span className="px-2 py-0.5 rounded bg-slate-950/70 border border-slate-800">
                          Impatto {entry.intensity}/5
                        </span>
                        {entry.bestTool && (
                          <span className="px-2 py-0.5 rounded bg-slate-950/70 border border-slate-800 text-teal-300">
                            {entry.bestTool}
                          </span>
                        )}
                      </>
                    ) : (
                      <span className="px-2 py-0.5 rounded bg-slate-950/70 border border-slate-800 text-indigo-300">
                        {WIN_LEVEL_OPTIONS.find(
                          (o) => o.level === entry.winLevel
                        )?.label || 'Prova Vinta'}
                      </span>
                    )}
                  </div>

                  {entry.note && (
                    <p className="text-xs text-slate-300/90 italic pt-0.5">
                      “{entry.note}”
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-xs text-slate-400">
            Nessun evento registrato in questa data — giornata pulita.
          </p>
        )}

        <button
          type="button"
          onClick={() => {
            tapHaptic();
            onOpenLoggerForDate(selectedDateKey);
          }}
          className="select-none w-full min-h-[50px] px-4 rounded-xl border border-emerald-500/45 bg-emerald-500/15 hover:bg-emerald-500/22 active:scale-[0.985] transition-all flex items-center justify-center gap-2 text-xs font-semibold tracking-wider uppercase text-emerald-300"
        >
          <Plus className="w-4 h-4" />
          Registra su {formatShortDate(selectedDateKey, todayKey, yesterdayKey)}
        </button>
      </div>
    </div>
  );
}

// ============================================================================
// C) TAB ANALISI — STATISTICHE PERSONALI & ARMA MIGLIORE
// ============================================================================

function AnalisiTab({ entries, todayKey, yesterdayKey }) {
  const stats = useMemo(() => {
    const waves = entries.filter((e) => e.type === 'wave');
    const wins = entries.filter((e) => e.type === 'win');

    // Media giorni liberi: dal giorno 1 del mese corrente (o dalla prima registrazione) ad oggi
    const todayDate = parseLocalDateKey(todayKey);
    let startDate = new Date(todayDate.getFullYear(), todayDate.getMonth(), 1);
    for (const e of entries) {
      if (e.dateKey <= todayKey) {
        const d = parseLocalDateKey(e.dateKey);
        if (d < startDate) startDate = d;
      }
    }
    const trackedDays = Math.max(
      1,
      Math.round((todayDate - startDate) / (1000 * 60 * 60 * 24)) + 1
    );
    const waveDaySet = new Set(
      waves.filter((w) => w.dateKey <= todayKey).map((w) => w.dateKey)
    );
    const cleanAvgPct = Math.max(
      0,
      Math.round(((trackedDays - waveDaySet.size) / trackedDays) * 100)
    );

    // Top 3 armi più efficaci
    const toolCounts = new Map();
    for (const w of waves) {
      if (w.bestTool) {
        toolCounts.set(w.bestTool, (toolCounts.get(w.bestTool) || 0) + 1);
      }
    }
    const topTools = Array.from(toolCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3);

    // Distribuzione contesti
    const ctxCounts = new Map();
    for (const e of entries) {
      if (e.context) {
        ctxCounts.set(e.context, (ctxCounts.get(e.context) || 0) + 1);
      }
    }
    const topContexts = Array.from(ctxCounts.entries()).sort(
      (a, b) => b[1] - a[1]
    );

    return {
      wavesCount: waves.length,
      winsCount: wins.length,
      cleanAvgPct,
      topTools,
      topContexts,
      recentTen: entries.slice(0, 10),
    };
  }, [entries, todayKey]);

  const maxToolCount = stats.topTools[0]?.[1] || 1;
  const maxCtxCount = stats.topContexts[0]?.[1] || 1;

  return (
    <div className="flex flex-col gap-3.5 pt-0.5">
      {/* 3 card riepilogative */}
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-2xl p-3 border border-amber-500/30 bg-slate-900/85 flex flex-col gap-1">
          <span className="text-[10px] font-mono uppercase tracking-wider text-amber-400">
            Onde Domate
          </span>
          <span className="text-xl font-mono font-bold text-slate-50 tabular-nums">
            {stats.wavesCount}
          </span>
          <span className="text-[10px] text-emerald-400 font-mono">
            100% Falsi
          </span>
        </div>

        <div className="rounded-2xl p-3 border border-yellow-400/30 bg-slate-900/85 flex flex-col gap-1">
          <span className="text-[10px] font-mono uppercase tracking-wider text-yellow-300">
            Prove Vinte
          </span>
          <span className="text-xl font-mono font-bold text-slate-50 tabular-nums">
            {stats.winsCount}
          </span>
          <span className="text-[10px] text-slate-400 font-mono">
            Tutto liscio
          </span>
        </div>

        <div className="rounded-2xl p-3 border border-emerald-500/30 bg-slate-900/85 flex flex-col gap-1">
          <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-400">
            Giorni Liberi
          </span>
          <span className="text-xl font-mono font-bold text-slate-50 tabular-nums">
            {stats.cleanAvgPct}%
          </span>
          <span className="text-[10px] text-slate-400 font-mono">Media</span>
        </div>
      </div>

      {/* Le tue Armi più Efficaci */}
      <div className="rounded-2xl p-4 border border-slate-800 bg-slate-900/80 flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-teal-400" />
          <h3 className="text-xs font-mono uppercase tracking-[0.14em] text-slate-200">
            Le tue Armi più Efficaci
          </h3>
        </div>

        {stats.topTools.length > 0 ? (
          <div className="flex flex-col gap-2.5">
            {stats.topTools.map(([tool, count], idx) => (
              <div key={tool} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-100">
                    #{idx + 1} · {tool}
                  </span>
                  <span className="font-mono text-teal-300 tabular-nums">
                    {count} {count === 1 ? 'volta' : 'volte'}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-950 overflow-hidden">
                  <div
                    style={{ width: `${(count / maxToolCount) * 100}%` }}
                    className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400"
                  />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-400 leading-relaxed">
            Appena registri le prime Onde Superate, qui vedrai la classifica
            automatica degli strumenti che funzionano meglio su di te.
          </p>
        )}
      </div>

      {/* Campi più Allenati */}
      <div className="rounded-2xl p-4 border border-slate-800 bg-slate-900/80 flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-emerald-400" />
          <h3 className="text-xs font-mono uppercase tracking-[0.14em] text-slate-200">
            Campi più Allenati
          </h3>
        </div>

        {stats.topContexts.length > 0 ? (
          <div className="flex flex-col gap-2">
            {stats.topContexts.map(([ctx, count]) => (
              <div key={ctx} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-200">{ctx}</span>
                  <span className="font-mono text-slate-400 tabular-nums">
                    {count}
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-slate-950 overflow-hidden">
                  <div
                    style={{ width: `${(count / maxCtxCount) * 100}%` }}
                    className="h-full rounded-full bg-indigo-400"
                  />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-400">
            Nessun contesto ancora registrato.
          </p>
        )}
      </div>

      {/* Ultimi 10 eventi registrati */}
      {stats.recentTen.length > 0 && (
        <div className="rounded-2xl p-4 border border-slate-800 bg-slate-900/80 flex flex-col gap-2">
          <h3 className="text-xs font-mono uppercase tracking-[0.14em] text-slate-400">
            Ultimi eventi ({stats.recentTen.length})
          </h3>

          <div className="flex flex-col gap-1.5">
            {stats.recentTen.map((e) => (
              <div
                key={e.id}
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-950/75 border border-slate-800/80 text-xs"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      e.type === 'wave' ? 'bg-amber-400' : 'bg-yellow-400'
                    }`}
                  />
                  <span className="text-slate-200 truncate">{e.context}</span>
                  <span className="text-[10px] font-mono text-slate-500 shrink-0">
                    {formatShortDate(e.dateKey, todayKey, yesterdayKey)}
                  </span>
                </div>
                <span className="font-mono text-[11px] font-semibold text-emerald-400 shrink-0">
                  +{calculateEntryPoints(e)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// D) TAB BACKUP — 1-TAP iCLOUD / GOOGLE DRIVE + RIPRISTINO COMPLETO
// ============================================================================

const isIOS =
  typeof navigator !== 'undefined' &&
  (/iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

function formatBackupDateTime(isoString) {
  if (!isoString) return null;
  try {
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return null;
    const day = String(d.getDate()).padStart(2, '0');
    const month = (MONTHS_IT[d.getMonth()] || '').slice(0, 3);
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${day} ${month} ${d.getFullYear()}, ${hh}:${mm}`;
  } catch {
    return null;
  }
}

function triggerJsonDownload(jsonString, fileName) {
  const blob = new Blob([jsonString], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

async function runNativeCloudShare() {
  const payload = buildFullBackupPayload();
  const jsonString = JSON.stringify(payload, null, 2);
  const fileName = `jonnifer3-backup-${toLocalDateKey(new Date())}.json`;

  if (typeof File !== 'undefined' && typeof navigator !== 'undefined') {
    try {
      const file = new File([jsonString], fileName, {
        type: 'application/json',
      });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'Backup Jonnifer 3.0',
        });
        const status = markBackupCompleted();
        return {
          completed: true,
          status,
          message: isIOS
            ? "Salvato! Scegliendo File o Note su iPhone il backup resta al sicuro sul tuo iCloud."
            : "Salvato! Scegliendo Drive o File il backup resta al sicuro sul tuo account Google.",
        };
      }
    } catch (err) {
      if (err && err.name === 'AbortError') {
        return { completed: false, aborted: true };
      }
      // Se Web Share fallisce per motivi tecnici diversi da annullamento, esegui fallback download
    }
  }

  triggerJsonDownload(jsonString, fileName);
  const status = markBackupCompleted();
  return {
    completed: true,
    status,
    message: isIOS
      ? 'File backup scaricato! Puoi conservarlo in File / iCloud Drive.'
      : 'File backup scaricato! Caricalo su Google Drive o conservalo al sicuro.',
  };
}

function BackupTab({
  backupStatus,
  onShareBackup,
  onBackupMarked,
  onRestored,
  cloudFeedback,
}) {
  const [localFeedback, setLocalFeedback] = useState('');
  const [importText, setImportText] = useState('');
  const [parsedResult, setParsedResult] = useState(null);
  const [restoreFeedback, setRestoreFeedback] = useState('');

  const fileInputRef = useRef(null);

  const handleDownloadJson = () => {
    tapHaptic();
    const payload = buildFullBackupPayload();
    const jsonString = JSON.stringify(payload, null, 2);
    const fileName = `jonnifer3-backup-${toLocalDateKey(new Date())}.json`;
    triggerJsonDownload(jsonString, fileName);
    const nextStatus = markBackupCompleted();
    onBackupMarked(nextStatus);
    setLocalFeedback('File .json scaricato e backup aggiornato');
  };

  const handleCopyCode = async () => {
    tapHaptic();
    const code = encodeBackupCode();
    let copied = false;

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(code);
        copied = true;
      }
    } catch {
      // Fallback textarea
    }

    if (!copied) {
      try {
        const ta = document.createElement('textarea');
        ta.value = code;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        copied = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        copied = false;
      }
    }

    if (copied) {
      const nextStatus = markBackupCompleted();
      onBackupMarked(nextStatus);
      setLocalFeedback(
        isIOS
          ? 'Codice copiato! Incollalo in una Nota su iCloud.'
          : 'Codice copiato! Incollalo su Google Keep o Drive.'
      );
    } else {
      setLocalFeedback('Impossibile copiare automaticamente: usa Scarica .json');
    }
  };

  const handleValidateInput = (text) => {
    setImportText(text);
    setRestoreFeedback('');
    if (!text.trim()) {
      setParsedResult(null);
      return;
    }
    setParsedResult(parseBackupInput(text));
  };

  const handleFileSelected = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      handleValidateInput(content);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleConfirmImport = () => {
    if (!parsedResult?.ok || !importText.trim()) return;
    tapHaptic([25, 45, 25]);
    const res = restoreFullBackupPayload(importText);
    if (!res.ok) {
      setRestoreFeedback(res.error || 'Errore durante il ripristino.');
      return;
    }
    setImportText('');
    setParsedResult(null);
    setRestoreFeedback(
      `Ripristinati ${res.entriesCount} eventi e ${res.customAnchorsCount} frasi personali!`
    );
    onRestored();
  };

  const formattedLast = formatBackupDateTime(backupStatus.lastBackupAt);
  const isAligned = backupStatus.unsavedCount === 0;
  const feedbackToShow = localFeedback || cloudFeedback;

  return (
    <div className="flex flex-col gap-3.5 pt-0.5">
      {/* Box Stato Backup */}
      <div className="rounded-2xl p-3.5 border border-slate-800 bg-slate-900/85 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-slate-400 flex items-center gap-1.5">
            <Clock className="w-3 h-3 text-slate-400 shrink-0" />
            Stato copia locale
          </p>
          <p className="text-xs font-medium text-slate-100 mt-0.5 truncate">
            {formattedLast
              ? `Ultimo backup: ${formattedLast}`
              : 'Nessun backup ancora eseguito'}
          </p>
        </div>

        <span
          className={`shrink-0 px-2.5 py-1 rounded-full border text-[10px] font-mono font-semibold ${
            isAligned
              ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
              : 'border-amber-400/45 bg-amber-500/15 text-amber-300'
          }`}
        >
          {isAligned
            ? 'Tutto allineato'
            : `${backupStatus.unsavedCount} nuovi dati da salvare`}
        </span>
      </div>

      {/* Card Esporta — Pulsante primario 1-Tap Cloud + opzioni secondarie */}
      <div className="rounded-2xl p-4 border border-slate-800 bg-slate-900/80 flex flex-col gap-3">
        <button
          type="button"
          onClick={() => {
            setLocalFeedback('');
            onShareBackup();
          }}
          className="select-none w-full min-h-[58px] px-4 rounded-2xl border border-emerald-400/60 bg-emerald-500 text-slate-950 font-bold text-xs sm:text-sm tracking-wide uppercase flex items-center justify-center gap-2.5 active:scale-[0.985] transition-all shadow-[0_8px_24px_-10px_rgba(16,185,129,0.65)]"
        >
          <CloudUpload className="w-5 h-5 shrink-0" />
          {isIOS
            ? 'Salva su iCloud (File / Note)'
            : 'Salva Backup (Google Drive / File)'}
        </button>

        <p className="text-xs text-slate-400 leading-relaxed text-center px-1">
          {isIOS
            ? "Su iPhone tocca 'Salva su File' (iCloud Drive) per averlo sempre sul tuo ID Apple."
            : "Tocca 'Drive' nel menu per salvarlo sul tuo account Google."}
        </p>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={handleCopyCode}
            className="select-none min-h-[48px] px-3 rounded-xl border border-indigo-500/40 bg-indigo-500/12 hover:bg-indigo-500/20 active:scale-[0.98] transition-all flex items-center justify-center gap-1.5 text-[11px] font-semibold tracking-wide uppercase text-indigo-200"
          >
            <Copy className="w-3.5 h-3.5 shrink-0" />
            Copia Codice Testo
          </button>

          <button
            type="button"
            onClick={handleDownloadJson}
            className="select-none min-h-[48px] px-3 rounded-xl border border-slate-700 bg-slate-950/75 hover:border-slate-600 active:scale-[0.98] transition-all flex items-center justify-center gap-1.5 text-[11px] font-semibold tracking-wide uppercase text-slate-200"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            Scarica .json
          </button>
        </div>

        {feedbackToShow && (
          <p
            role="status"
            className="rounded-xl px-3 py-2 border border-emerald-500/35 bg-emerald-500/10 text-center text-xs text-emerald-300 leading-relaxed"
          >
            {feedbackToShow}
          </p>
        )}
      </div>

      {/* Card Ripristina */}
      <div className="rounded-2xl p-4 border border-slate-800 bg-slate-900/80 flex flex-col gap-3">
        <h3 className="text-xs font-mono uppercase tracking-[0.14em] text-slate-200">
          Ripristina Backup
        </h3>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json,text/plain"
          onChange={handleFileSelected}
          className="hidden"
        />

        <button
          type="button"
          onClick={() => {
            tapHaptic();
            fileInputRef.current?.click();
          }}
          className="select-none w-full min-h-[54px] px-4 rounded-xl border border-emerald-500/45 bg-emerald-500/14 hover:bg-emerald-500/22 active:scale-[0.985] transition-all flex items-center justify-center gap-2 text-xs font-semibold tracking-wider uppercase text-emerald-300"
        >
          <Upload className="w-4 h-4 shrink-0" />
          {isIOS
            ? 'Carica File da iCloud (.json)'
            : 'Carica File di Backup (.json)'}
        </button>

        <textarea
          rows={3}
          value={importText}
          onChange={(e) => handleValidateInput(e.target.value)}
          placeholder="Oppure incolla qui il Codice Testo (JNF3:...) o il JSON del backup"
          className="w-full p-3 rounded-xl border border-slate-800 bg-slate-950 text-xs font-mono text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-emerald-500/60"
        />

        {parsedResult && !parsedResult.ok && (
          <p className="text-xs text-amber-300">{parsedResult.error}</p>
        )}

        {parsedResult?.ok && (
          <div className="rounded-xl p-3 border border-emerald-500/40 bg-emerald-500/10 flex flex-col gap-2">
            <p className="text-xs font-semibold text-emerald-200">
              Backup valido pronto al ripristino:
            </p>
            <p className="text-[11px] font-mono text-slate-200">
              {parsedResult.preview.entriesCount} eventi •{' '}
              {parsedResult.preview.totalPoints} PTS (
              {parsedResult.preview.rankLabel}) •{' '}
              {parsedResult.preview.customAnchorsCount} frasi personali
            </p>
            <button
              type="button"
              onClick={handleConfirmImport}
              className="select-none w-full min-h-[48px] px-4 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs uppercase tracking-wider active:scale-[0.985] transition-all"
            >
              Conferma Ripristino
            </button>
          </div>
        )}

        {restoreFeedback && (
          <p
            role="status"
            className="text-center text-xs font-mono text-emerald-400 flex items-center justify-center gap-1.5"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {restoreFeedback}
          </p>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// CONTENITORE PRINCIPALE — LEVEL 4 SCORE & TENUTA
// ============================================================================

export default function Level4Score({
  onScoreChange,
  intent = null,
  onConsumeIntent,
}) {
  const [activeTab, setActiveTab] = useState('calendar');
  const [entries, setEntries] = useState(() => loadScoreEntries());
  const [backupStatus, setBackupStatus] = useState(() => getBackupStatus());
  const [loggerOpen, setLoggerOpen] = useState(false);
  const [activeQuickClaim, setActiveQuickClaim] = useState(null);
  const [loggerDateKey, setLoggerDateKey] = useState(() =>
    toLocalDateKey(new Date())
  );
  const [savedBanner, setSavedBanner] = useState('');
  const [cloudFeedback, setCloudFeedback] = useState('');

  const bannerTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
    };
  }, []);

  const showTransientBanner = (msg, ms = 2800) => {
    setSavedBanner(msg);
    if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
    bannerTimerRef.current = window.setTimeout(() => {
      setSavedBanner('');
    }, ms);
  };

  const todayKey = toLocalDateKey(new Date());
  const yesterdayKey = getYesterdayDateKey();
  const summary = useMemo(() => getScoreSummary(entries), [entries]);

  useEffect(() => {
    if (!intent?.payload?.quickClaim) return;
    setActiveQuickClaim(intent.payload.quickClaim);
    setLoggerDateKey(toLocalDateKey(new Date()));
    setLoggerOpen(true);
    onConsumeIntent?.();
  }, [intent, onConsumeIntent]);

  const pointsToNext = summary.nextRank
    ? Math.max(0, summary.nextRank.minPoints - summary.totalPoints)
    : 0;

  const openLogger = (dateKey = todayKey) => {
    tapHaptic();
    setActiveQuickClaim(null);
    setLoggerDateKey(dateKey <= todayKey ? dateKey : todayKey);
    setLoggerOpen(true);
  };

  const handleSaveEntry = (entryData) => {
    const pts = calculateEntryPoints(entryData);
    const updated = addScoreEntry(entryData);
    setEntries(updated);
    setBackupStatus(getBackupStatus());
    setLoggerOpen(false);
    setActiveQuickClaim(null);
    if (typeof onScoreChange === 'function') onScoreChange();
    showTransientBanner(`Registrato! +${pts} PTS`, 2400);
  };

  const handleDeleteEntry = (entryId) => {
    const updated = deleteScoreEntry(entryId);
    setEntries(updated);
    setBackupStatus(getBackupStatus());
    if (typeof onScoreChange === 'function') onScoreChange();
  };

  const handleRestored = () => {
    setEntries(loadScoreEntries());
    setBackupStatus(getBackupStatus());
    if (typeof onScoreChange === 'function') onScoreChange();
  };

  const shareBackupToICloud = async () => {
    tapHaptic();
    const res = await runNativeCloudShare();
    if (res.completed) {
      setBackupStatus(res.status);
      setCloudFeedback(res.message);
      showTransientBanner(res.message, 4200);
    }
  };

  const handleSnoozeReminder = () => {
    tapHaptic();
    setBackupStatus(snoozeBackupReminder());
  };

  return (
    <section
      aria-label="Modalità 04 — Score & Tenuta"
      className="flex flex-col gap-3 pt-0.5 pb-2"
    >
      {/* Hero Card compatta "Stagione & Grado" */}
      <div className="relative overflow-hidden rounded-3xl p-4 border border-emerald-500/35 border-t-white/15 bg-gradient-to-br from-slate-900 via-slate-900/95 to-emerald-950/35 shadow-lg shadow-black/40 flex flex-col gap-3">
        <Linea22Watermark className="opacity-[0.06]" />
        <div className="relative z-10 flex items-start justify-between gap-2">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-mono font-semibold uppercase tracking-[0.16em] text-emerald-400">
              <Trophy className="w-3.5 h-3.5" />
              Stagione &amp; Grado
            </span>
            <h1 className="mt-0.5 text-sm font-semibold text-slate-100 truncate">
              {summary.currentRank.label}
            </h1>
            <p className="mt-0.5 text-2xl font-mono font-bold tracking-tight text-slate-50 tabular-nums">
              {summary.totalPoints}{' '}
              <span className="text-xs font-semibold text-emerald-400">
                PTS
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={() => openLogger(todayKey)}
            className="select-none shrink-0 min-h-[48px] px-3.5 rounded-2xl bg-emerald-500 text-slate-950 font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 active:scale-95 transition-all shadow-[0_6px_20px_-8px_rgba(16,185,129,0.65)]"
          >
            <Plus className="w-4 h-4" strokeWidth={2.5} />
            Registra
          </button>
        </div>

        {/* Barra di avanzamento grado */}
        <div className="relative z-10 space-y-1">
          <div
            aria-hidden="true"
            className="w-full h-2 rounded-full bg-slate-950 border border-slate-800 overflow-hidden"
          >
            <div
              style={{ width: `${summary.progressPercent}%` }}
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-300"
            />
          </div>
          <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 tabular-nums">
            <span>{summary.progressPercent}%</span>
            <span>
              {summary.nextRank
                ? `-${pointsToNext} PTS a ${summary.nextRank.shortName}`
                : 'Grado massimo raggiunto'}
            </span>
          </div>
        </div>
      </div>

      {/* Banner Promemoria Intelligente (appare ogni 5 nuovi progressi non salvati) */}
      {backupStatus.shouldShowReminder && (
        <div
          role="region"
          aria-label="Promemoria backup"
          className="border border-emerald-500/40 bg-emerald-950/30 rounded-2xl p-3 flex flex-col gap-2.5"
        >
          <div className="space-y-0.5">
            <p className="text-xs font-semibold text-emerald-200 leading-snug">
              {isIOS
                ? `Hai ${backupStatus.unsavedCount} nuovi progressi non ancora salvati su iCloud.`
                : `Hai ${backupStatus.unsavedCount} nuovi progressi non ancora salvati su Drive / Cloud.`}
            </p>
            <p className="text-[11px] text-slate-300/90 leading-relaxed">
              {isIOS
                ? "1 tocco → 'Salva su File' per non perderli mai nemmeno cambiando telefono."
                : "Tocca 'Drive' nel menu per salvarlo sul tuo account Google."}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={shareBackupToICloud}
              className="select-none min-h-[46px] px-3 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all"
            >
              <CloudUpload className="w-4 h-4 shrink-0" />
              {isIOS ? 'Salva su iCloud' : 'Salva su Drive / Cloud'}
            </button>

            <button
              type="button"
              onClick={handleSnoozeReminder}
              className="select-none min-h-[46px] px-3 rounded-xl border border-slate-700 bg-slate-900/80 text-slate-300 font-semibold text-xs uppercase tracking-wider active:scale-[0.98] transition-all"
            >
              Più tardi
            </button>
          </div>
        </div>
      )}

      {/* Micro-banner conferma salvataggio */}
      {savedBanner && (
        <div
          role="status"
          className="rounded-xl px-3.5 py-2 border border-emerald-400/45 bg-emerald-500/15 text-center text-xs font-mono font-semibold text-emerald-300"
        >
          {savedBanner}
        </div>
      )}

      {/* Barra a 3 Tab: Calendario | Analisi | Backup */}
      <div
        role="tablist"
        aria-label="Sezioni Score & Tenuta"
        className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-slate-900/90 border border-slate-800/90"
      >
        {SCORE_TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => {
                tapHaptic();
                setActiveTab(tab.id);
              }}
              className={`select-none min-h-[44px] px-2 rounded-xl text-xs font-semibold tracking-wide transition-all active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                isActive
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/50'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Contenuto Tab Attivo */}
      <div role="tabpanel">
        {activeTab === 'calendar' && (
          <CalendarioTab
            entries={entries}
            todayKey={todayKey}
            yesterdayKey={yesterdayKey}
            onOpenLoggerForDate={openLogger}
            onDeleteEntry={handleDeleteEntry}
          />
        )}
        {activeTab === 'analysis' && (
          <AnalisiTab
            entries={entries}
            todayKey={todayKey}
            yesterdayKey={yesterdayKey}
          />
        )}
        {activeTab === 'backup' && (
          <BackupTab
            backupStatus={backupStatus}
            onShareBackup={shareBackupToICloud}
            onBackupMarked={setBackupStatus}
            onRestored={handleRestored}
            cloudFeedback={cloudFeedback}
          />
        )}
      </div>

      {/* Modale Registrazione Flash */}
      {loggerOpen && (
        <FlashLoggerSheet
          key={activeQuickClaim ? `claim-${JSON.stringify(activeQuickClaim)}` : `date-${loggerDateKey}`}
          initialDateKey={loggerDateKey}
          todayKey={todayKey}
          yesterdayKey={yesterdayKey}
          quickClaim={activeQuickClaim}
          onClose={() => {
            setLoggerOpen(false);
            setActiveQuickClaim(null);
          }}
          onSave={handleSaveEntry}
        />
      )}
    </section>
  );
}
