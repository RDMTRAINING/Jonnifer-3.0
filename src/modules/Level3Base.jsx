import { useState, useEffect, useRef } from 'react';
import {
  ChevronDown,
  Mic,
  Zap,
  Shield,
  Cpu,
  TrendingDown,
  BatteryLow,
  Utensils,
  BarChart3,
  Compass,
  Check,
  Vibrate,
  Headphones,
  Lock,
  RotateCcw,
  RefreshCw,
  Sliders,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  STORAGE_KEY,
  loadPrefs,
  savePrefs,
  resetPrefs,
} from '../utils/storage';
import {
  supportsTimerVibration,
  triggerTapHaptic,
  unlockIOSAudio,
  playAudioTestCue,
} from '../utils/haptics';

const LAB_TABS = [
  { id: 'sistema', label: 'Sistema' },
  { id: 'ancore', label: 'Ancore' },
  { id: 'setup', label: 'Setup' },
];

const RESET_TAB_OPTIONS = [
  { id: 'breath', label: 'Respiro' },
  { id: 'focus', label: 'Focus' },
  { id: 'eyes', label: 'Occhi' },
  { id: 'grounding', label: '5-4-3-2-1' },
  { id: 'tapping', label: 'Ritmo' },
  { id: 'noise', label: 'Audio' },
  { id: 'switch', label: 'Switch' },
  { id: 'curve', label: 'Curva' },
];

// ============================================================================
// 1. TAB SISTEMA — Sub-switch: Meccanica (9) | Regole da Campo (6)
// ============================================================================

const HARDWARE_CARDS = [
  {
    id: 'mic-effect',
    title: "L'Effetto Microfono (Perché senti tutto x10)",
    icon: Mic,
    body: "Lo stomaco produce movimenti, acidi e micro-rumori tutto il giorno in chiunque. Puntare l'attenzione lì sopra per controllare se va tutto bene amplifica per 10 i normali movimenti digestivi, trasformando rumore di fondo innocuo in un segnale fortissimo.",
    rule: 'Smetti di ascoltare il sensore e il volume scende.',
  },
  {
    id: 'match-adrenaline',
    title: 'Adrenalina da Partita vs Falso Allarme',
    icon: Zap,
    body: "La scarica chimica che senti in un momento critico è identica all'attivazione pre-gara: cuore alto e stomaco in standby per dare sangue alle gambe. Cambia solo il contesto in cui scatta.",
    rule: 'È energia atletica fuori orario, non malattia.',
  },
  {
    id: 'dry-heave-mech',
    title: "Perché scatta il 'conato a vuoto'",
    icon: Shield,
    body: 'Non parte dallo stomaco: è solo iper-tensione dei muscoli della gola e respirazione alta toracica. È uno spasmo muscolare alto a secco mentre lo stomaco sotto è completamente chiuso.',
    rule: 'Sgancia mascella e lingua e il riflesso alto si spegne.',
  },
  {
    id: 'hyper-control',
    title: 'Sistema iper-allenato al controllo, non fragile',
    icon: Cpu,
    body: 'Chi teme di perdere il controllo in realtà ha freni muscolari iper-attivi: senti troppa contrazione e troppa guardia, non cedimento del corpo.',
    rule: 'Tensione forte non equivale a perdita di controllo.',
  },
  {
    id: 'escape-trap',
    title: "L'inganno della fuga sul picco",
    icon: TrendingDown,
    body: "Se esci di scatto mentre l'onda è al massimo, il cervello registra per errore 'sono salvo solo perché sono scappato', riattivando l'allarme con ancora più forza la volta dopo.",
    rule: 'Aspetta sempre che la curva inizi a scendere prima di muoverti.',
  },
  {
    id: 'low-battery',
    title: "Batteria bassa e Sonno (Soglia d'allarme)",
    icon: BatteryLow,
    body: 'Dopo notti corte o giornate pesanti la centralina è più reattiva del 50%: non stai peggiorando, hai semplicemente la soglia dei sensori più sensibile.',
    rule: 'Nei giorni di stanchezza tratta i segnali come semplice rumore di batteria scarica.',
  },
  {
    id: 'empty-stomach',
    title: 'La trappola dello stomaco vuoto',
    icon: Utensils,
    body: 'Restare a digiuno per difesa alza i succhi gastrici e fa contrarre le pareti a vuoto, imitando esattamente la nausea e alimentando il falso allarme.',
    rule: 'Poco carburante semplice e regolare tiene calmo lo stomaco.',
  },
  {
    id: 'selective-memory',
    title: 'Memoria selettiva (Il bluff del 100%)',
    icon: BarChart3,
    body: "L'allarme ti dice ogni volta 'questa è la volta vera', cancellando le decine di volte identiche in cui poi non è successo nulla.",
    rule: "Guarda la statistica reale in Score & Tenuta, non la previsione dell'allarme.",
  },
  {
    id: 'five-percent',
    title: 'Accettare il 5% di incertezza',
    icon: Compass,
    body: 'Pretendere la garanzia matematica al 100% prima di uscire o mangiare costringe il cervello a scansioni infinite, perché lo zero assoluto di imprevisti non esiste.',
    rule: 'Non ti serve garanzia zero: ti basta sapere che sai gestire qualsiasi onda.',
  },
];

const FIELD_RULES = [
  {
    id: 'fuel',
    title: 'Finestra Carburante',
    text: 'Evita digiuni oltre le 5 ore: tieni sempre uno spezza-fame secco semplice per evitare cali di zuccheri e contrazioni a vuoto.',
  },
  {
    id: 'hydration',
    title: 'Idratazione in Campo',
    text: 'Sotto sforzo intenso bevi a sorsi piccoli e regolari; evita mezza borraccia gelata tutta insieme durante il fiato corto.',
  },
  {
    id: 'post-meal',
    title: '15 Minuti Post-Pasto',
    text: "Dopo mangiato evita di sdraiarti subito piatto a controllare la pancia: busto dritto e mente impegnata all'esterno.",
  },
  {
    id: 'tired-days',
    title: 'Lettura Giorni Stanchi',
    text: 'Se hai dormito poco, metti in conto qualche falso segnale elettrico in più senza dargli importanza.',
  },
  {
    id: 'return-field',
    title: 'Ritorno in Campo',
    text: "Dopo un'onda forte non chiuderti il giorno dopo: riprendere subito il ritmo normale impedisce all'allarme di guadagnare terreno.",
  },
  {
    id: 'no-autopsy',
    title: 'Zero Autopsia Mentale',
    text: "Quando l'onda passa, non passare un'ora a chiederti 'perché mi è venuta': archiviala in Score & Tenuta e passa oltre.",
  },
];

function SistemaTab({ hapticEnabled }) {
  const [subMode, setSubMode] = useState('mechanics');
  const [openId, setOpenId] = useState(null);

  const handleToggle = (id) => {
    triggerTapHaptic(hapticEnabled);
    setOpenId((prev) => (prev === id ? null : id));
  };

  return (
    <div className="flex flex-col gap-3 pt-0.5">
      {/* Selettore a 2 pillole: Meccanica (9) | Regole da Campo (6) */}
      <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-slate-900/90 border border-slate-800/90">
        <button
          type="button"
          onClick={() => {
            triggerTapHaptic(hapticEnabled);
            setSubMode('mechanics');
          }}
          aria-pressed={subMode === 'mechanics'}
          className={`select-none min-h-[44px] px-2 rounded-xl text-xs font-semibold transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
            subMode === 'mechanics'
              ? 'bg-indigo-500/22 text-indigo-200 border border-indigo-400/50'
              : 'text-slate-400 hover:text-slate-200 border border-transparent'
          }`}
        >
          Meccanica (9)
        </button>

        <button
          type="button"
          onClick={() => {
            triggerTapHaptic(hapticEnabled);
            setSubMode('rules');
          }}
          aria-pressed={subMode === 'rules'}
          className={`select-none min-h-[44px] px-2 rounded-xl text-xs font-semibold transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
            subMode === 'rules'
              ? 'bg-indigo-500/22 text-indigo-200 border border-indigo-400/50'
              : 'text-slate-400 hover:text-slate-200 border border-transparent'
          }`}
        >
          Regole da Campo (6)
        </button>
      </div>

      {subMode === 'mechanics' ? (
        <div className="flex flex-col gap-2">
          {HARDWARE_CARDS.map((card, idx) => {
            const Icon = card.icon;
            const isOpen = openId === card.id;

            return (
              <div
                key={card.id}
                className={`rounded-2xl border overflow-hidden transition-colors duration-200 ${
                  isOpen
                    ? 'border-indigo-500/50 bg-slate-900/90'
                    : 'border-slate-800 bg-slate-900/80'
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleToggle(card.id)}
                  aria-expanded={isOpen}
                  className="select-none w-full min-h-[56px] px-3.5 py-3 flex items-center justify-between gap-3 text-left active:bg-slate-800/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`flex items-center justify-center w-9 h-9 rounded-xl border shrink-0 transition-colors ${
                        isOpen
                          ? 'bg-indigo-500/20 border-indigo-400/45 text-indigo-300'
                          : 'bg-slate-950/75 border-slate-800 text-slate-400'
                      }`}
                    >
                      <Icon className="w-4 h-4" strokeWidth={1.9} />
                    </span>
                    <div className="min-w-0">
                      <span className="text-[10px] font-mono text-slate-500 mr-1.5">
                        0{idx + 1}
                      </span>
                      <span
                        className={`text-xs sm:text-sm font-semibold leading-snug ${
                          isOpen ? 'text-slate-50' : 'text-slate-200'
                        }`}
                      >
                        {card.title}
                      </span>
                    </div>
                  </div>

                  <ChevronDown
                    className={`w-5 h-5 shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-indigo-400' : 'text-slate-500'
                    }`}
                  />
                </button>

                {isOpen && (
                  <div className="px-3.5 pb-3.5 pt-2 flex flex-col gap-2.5 border-t border-slate-800/80">
                    <p className="text-xs sm:text-[13px] text-slate-200 leading-relaxed">
                      {card.body}
                    </p>

                    <div className="rounded-xl p-3 border border-indigo-500/35 bg-indigo-500/10">
                      <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-indigo-300 mb-1">
                        Regola da campo
                      </p>
                      <p className="text-xs font-medium text-slate-100 leading-relaxed">
                        {card.rule}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {FIELD_RULES.map((item, idx) => (
            <div
              key={item.id}
              className="rounded-2xl p-3.5 border border-slate-800 bg-slate-900/80 flex flex-col gap-1"
            >
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono text-indigo-400">
                  0{idx + 1}
                </span>
                <h3 className="text-xs sm:text-sm font-semibold text-slate-100">
                  {item.title}
                </h3>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                {item.text}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 2. TAB ANCORE — Libreria 20 Frasi Stealth + Creazione Personale
// ============================================================================

function AncoreTab({
  anchors,
  showAnchorOnHome,
  hapticEnabled,
  onToggleShowOnHome,
  onAddCustomAnchor,
  onToggleAnchorActive,
  onDeleteCustomAnchor,
}) {
  const [draft, setDraft] = useState('');

  const activeCount = (anchors || []).filter((a) => a.active).length;

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    triggerTapHaptic(hapticEnabled, 30);
    onAddCustomAnchor(trimmed);
    setDraft('');
  };

  return (
    <div className="flex flex-col gap-3.5 pt-0.5">
      <button
        type="button"
        role="switch"
        aria-checked={showAnchorOnHome}
        onClick={() => {
          triggerTapHaptic(hapticEnabled);
          onToggleShowOnHome();
        }}
        className={`select-none w-full min-h-[54px] px-4 rounded-2xl border transition-all active:scale-[0.985] flex items-center justify-between gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
          showAnchorOnHome
            ? 'border-indigo-500/45 bg-indigo-500/14'
            : 'border-slate-800 bg-slate-900/80'
        }`}
      >
        <span className="text-xs sm:text-sm font-medium text-slate-100 text-left">
          Mostra frase random sulla Home
        </span>
        <span
          className={`shrink-0 px-3 py-1 rounded-lg text-[11px] font-mono font-semibold uppercase tracking-wider border ${
            showAnchorOnHome
              ? 'bg-indigo-500 border-indigo-400 text-slate-50'
              : 'bg-slate-900 border-slate-700 text-slate-400'
          }`}
        >
          {showAnchorOnHome ? 'ON' : 'OFF'}
        </span>
      </button>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl p-3.5 border border-slate-800 bg-slate-900/80 flex flex-col gap-2.5"
      >
        <label
          htmlFor="new-anchor-input"
          className="text-[11px] font-mono uppercase tracking-[0.14em] text-indigo-300 flex items-center gap-1.5"
        >
          <Plus className="w-3.5 h-3.5" />
          Aggiungi una tua frase
        </label>

        <input
          id="new-anchor-input"
          type="text"
          maxLength={140}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Scrivi una frase breve a mente fredda..."
          className="w-full min-h-[48px] px-3.5 rounded-xl border border-slate-800 bg-slate-950 text-xs text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-indigo-500/60 focus:ring-1 focus:ring-indigo-500/60"
        />

        <button
          type="submit"
          disabled={!draft.trim()}
          className="select-none w-full min-h-[48px] px-4 rounded-xl border border-indigo-500/45 bg-indigo-500/18 hover:bg-indigo-500/26 disabled:opacity-45 active:scale-[0.985] transition-all text-xs font-semibold tracking-wider uppercase text-indigo-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
        >
          Salva Frase
        </button>
      </form>

      <div className="flex items-center justify-between px-1">
        <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
          Libreria frasi
        </span>
        <span className="text-[11px] font-mono font-semibold text-teal-400">
          {activeCount} frasi attive in rotazione
        </span>
      </div>

      <div className="flex flex-col gap-2">
        {(anchors || []).map((item) => (
          <div
            key={item.id}
            className={`rounded-2xl p-3 border transition-colors flex items-center gap-2.5 ${
              item.active
                ? 'border-indigo-500/35 bg-slate-900/85'
                : 'border-slate-800/80 bg-slate-950/60 opacity-60'
            }`}
          >
            <button
              type="button"
              onClick={() => {
                triggerTapHaptic(hapticEnabled);
                onToggleAnchorActive(item.id);
              }}
              aria-pressed={item.active}
              className="select-none flex-1 min-h-[48px] text-left flex items-start gap-2.5 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 rounded-xl"
            >
              <span
                aria-hidden="true"
                className={`mt-0.5 flex items-center justify-center w-5 h-5 rounded-md border shrink-0 transition-colors ${
                  item.active
                    ? 'bg-indigo-500 border-indigo-400 text-slate-50'
                    : 'bg-slate-950 border-slate-700 text-transparent'
                }`}
              >
                <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
              </span>

              <div className="min-w-0">
                {item.isCustom && (
                  <span className="inline-block mb-1 px-1.5 py-0.5 rounded bg-teal-500/15 border border-teal-400/30 text-[9px] font-mono uppercase tracking-wider text-teal-300">
                    Personale
                  </span>
                )}
                <p className="text-xs text-slate-100 leading-relaxed">
                  {item.text}
                </p>
              </div>
            </button>

            {item.isCustom && (
              <button
                type="button"
                onClick={() => {
                  triggerTapHaptic(hapticEnabled);
                  onDeleteCustomAnchor(item.id);
                }}
                aria-label="Elimina frase personale"
                className="select-none shrink-0 min-h-[44px] min-w-[44px] rounded-xl border border-slate-800 bg-slate-950/75 text-slate-400 hover:text-amber-300 hover:border-amber-500/40 active:scale-95 transition-all flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// 3. TAB SETUP — Avvio Rapido 2x4, Aptica + Audio Soft Test, Privacy & Reset
// ============================================================================

function SetupTab({
  prefs,
  onSelectDefaultResetTab,
  onToggleHaptics,
  onToggleBreathAudio,
  onResetSettingsOnly,
  onResetTotal,
  onRefresh,
  isRefreshing,
}) {
  const [confirmMode, setConfirmMode] = useState(null);
  const [resetNotice, setResetNotice] = useState('');

  const confirmTimerRef = useRef(null);
  const noticeTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (confirmTimerRef.current) window.clearTimeout(confirmTimerRef.current);
      if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    };
  }, []);

  const triggerConfirmAction = (mode) => {
    if (confirmMode !== mode) {
      triggerTapHaptic(prefs.hapticEnabled);
      setConfirmMode(mode);
      if (confirmTimerRef.current) window.clearTimeout(confirmTimerRef.current);
      confirmTimerRef.current = window.setTimeout(() => {
        setConfirmMode(null);
      }, 4000);
      return;
    }

    if (confirmTimerRef.current) window.clearTimeout(confirmTimerRef.current);
    setConfirmMode(null);

    if (mode === 'settings') {
      onResetSettingsOnly();
      setResetNotice('Impostazioni ripristinate (frasi personali salvate)');
    } else {
      onResetTotal();
      setResetNotice('Reset totale completato');
    }

    if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => {
      setResetNotice('');
    }, 2800);
  };

  const hapticEnabled = Boolean(prefs.hapticEnabled);
  const breathAudioEnabled = Boolean(prefs.breathAudioEnabled);

  return (
    <div className="flex flex-col gap-3.5 pt-0.5">
      <div className="rounded-2xl p-4 border border-slate-800 bg-slate-900/80 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-indigo-400" />
            <h2 className="text-xs font-mono uppercase tracking-[0.14em] text-slate-200">
              Avvio Rapido in Reset
            </h2>
          </div>
          <span className="text-[10px] font-mono uppercase tracking-wider text-indigo-300">
            {
              RESET_TAB_OPTIONS.find((t) => t.id === prefs.defaultResetTab)
                ?.label
            }
          </span>
        </div>

        <div className="grid grid-cols-4 gap-1.5">
          {RESET_TAB_OPTIONS.map((tab) => {
            const isSelected = prefs.defaultResetTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectDefaultResetTab(tab.id)}
                aria-pressed={isSelected}
                className={`select-none min-h-[44px] py-1.5 px-1 rounded-xl border text-[11px] font-semibold flex items-center justify-center transition-all duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                  isSelected
                    ? 'border-indigo-400 bg-indigo-500/22 text-indigo-200'
                    : 'border-slate-800 bg-slate-950/75 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                }`}
              >
                <span className="leading-none truncate max-w-full">
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="rounded-2xl p-4 border border-slate-800 bg-slate-900/80 flex flex-col gap-2.5">
        <div className="flex items-center gap-2">
          <Vibrate className="w-4 h-4 text-indigo-400" />
          <h2 className="text-xs font-mono uppercase tracking-[0.14em] text-slate-200">
            Feedback Aptico &amp; Audio Soft
          </h2>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={hapticEnabled}
          onClick={onToggleHaptics}
          className={`select-none w-full min-h-[54px] px-4 rounded-xl border transition-all active:scale-[0.985] flex items-center justify-between gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
            hapticEnabled
              ? 'border-indigo-500/45 bg-indigo-500/14'
              : 'border-slate-800 bg-slate-950/80'
          }`}
        >
          <span className="text-xs sm:text-sm font-medium text-slate-200 text-left">
            Feedback Aptico
          </span>
          <span
            className={`shrink-0 px-3 py-1 rounded-lg text-[11px] font-mono font-semibold uppercase tracking-wider border ${
              hapticEnabled
                ? 'bg-indigo-500 border-indigo-400 text-slate-50'
                : 'bg-slate-900 border-slate-700 text-slate-400'
            }`}
          >
            {hapticEnabled ? 'ON' : 'OFF'}
          </span>
        </button>

        {!supportsTimerVibration && (
          <p className="text-xs text-slate-400 leading-relaxed px-0.5">
            Su iPhone/PC il sistema consente il feedback tattile sui tocchi, ma
            blocca la vibrazione automatica nei timer (usa Audio Soft per la
            guida ad occhi chiusi).
          </p>
        )}

        <button
          type="button"
          role="switch"
          aria-checked={breathAudioEnabled}
          onClick={onToggleBreathAudio}
          className={`select-none w-full min-h-[54px] px-4 rounded-xl border transition-all active:scale-[0.985] flex items-center justify-between gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 ${
            breathAudioEnabled
              ? 'border-teal-500/45 bg-teal-500/14'
              : 'border-slate-800 bg-slate-950/80'
          }`}
        >
          <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-200 text-left">
            <Headphones className="w-4 h-4 text-teal-400 shrink-0" />
            Audio Soft Respiro
          </span>
          <span
            className={`shrink-0 px-3 py-1 rounded-lg text-[11px] font-mono font-semibold uppercase tracking-wider border ${
              breathAudioEnabled
                ? 'bg-teal-500 border-teal-400 text-slate-950'
                : 'bg-slate-900 border-slate-700 text-slate-400'
            }`}
          >
            {breathAudioEnabled ? 'ON' : 'OFF'}
          </span>
        </button>
      </div>

      <div className="rounded-2xl p-4 border border-slate-800 bg-slate-900/80 flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-indigo-400" />
            <h2 className="text-xs font-mono uppercase tracking-[0.14em] text-slate-200">
              Dati &amp; Privacy
            </h2>
          </div>
          <span className="text-[10px] font-mono text-slate-500">
            {STORAGE_KEY}
          </span>
        </div>

        <p className="text-xs text-slate-400 leading-relaxed">
          Jonnifer 3.0 non usa account, cloud o tracciamenti esterni. Le
          preferenze, lo score e le tue frasi restano solo su questo telefono.
        </p>

        {typeof onRefresh === 'function' && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="select-none w-full min-h-[50px] px-4 rounded-xl border border-indigo-500/35 bg-indigo-500/12 hover:bg-indigo-500/20 active:scale-[0.985] disabled:opacity-60 transition-all flex items-center justify-center gap-2 text-xs font-semibold tracking-wider uppercase text-indigo-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <RefreshCw className="w-4 h-4" />
            {isRefreshing ? 'Aggiornamento...' : 'Ricarica aggiornamenti'}
          </button>
        )}

        <button
          type="button"
          onClick={() => triggerConfirmAction('settings')}
          className={`select-none w-full min-h-[52px] px-4 rounded-xl border text-xs font-semibold tracking-wider uppercase flex items-center justify-center gap-2 transition-all active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 ${
            confirmMode === 'settings'
              ? 'border-amber-500/60 bg-amber-500/18 text-amber-300 focus-visible:ring-amber-500'
              : 'border-slate-800 bg-slate-950/75 hover:border-slate-700 text-slate-300 focus-visible:ring-slate-500'
          }`}
        >
          <RotateCcw className="w-4 h-4 shrink-0" />
          {confirmMode === 'settings'
            ? 'Tocca di nuovo per confermare'
            : 'Azzera impostazioni (mantieni frasi)'}
        </button>

        <button
          type="button"
          onClick={() => triggerConfirmAction('total')}
          className={`select-none w-full min-h-[48px] px-4 rounded-xl border text-[11px] font-mono tracking-wider uppercase flex items-center justify-center gap-2 transition-all active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 ${
            confirmMode === 'total'
              ? 'border-amber-500/70 bg-amber-500/22 text-amber-200 focus-visible:ring-amber-500'
              : 'border-slate-800/80 bg-slate-950/40 hover:border-slate-700 text-slate-400 focus-visible:ring-slate-500'
          }`}
        >
          <Trash2 className="w-3.5 h-3.5 shrink-0" />
          {confirmMode === 'total'
            ? 'Conferma reset totale preferenze'
            : 'Reset totale preferenze e frasi'}
        </button>

        {resetNotice && (
          <p
            role="status"
            className="text-center text-[11px] font-mono uppercase tracking-wider text-teal-400 pt-0.5"
          >
            {resetNotice}
          </p>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// CONTENITORE PRINCIPALE — LEVEL 3 BASE LAB (3 TAB PULITI)
// ============================================================================

export default function Level3Base({
  initialTab = 'sistema',
  onResetPrefs,
  onRefresh,
  isRefreshing = false,
}) {
  const [activeTab, setActiveTab] = useState(
    LAB_TABS.some((t) => t.id === initialTab) ? initialTab : 'sistema'
  );
  const [localPrefs, setLocalPrefs] = useState(() => loadPrefs());

  useEffect(() => {
    if (LAB_TABS.some((t) => t.id === initialTab)) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  const handleSelectDefaultResetTab = (tabId) => {
    triggerTapHaptic(localPrefs.hapticEnabled);
    setLocalPrefs(savePrefs({ defaultResetTab: tabId }));
  };

  const handleToggleHaptics = () => {
    const nextValue = !localPrefs.hapticEnabled;
    const updated = savePrefs({ hapticEnabled: nextValue });
    setLocalPrefs(updated);
    if (nextValue) {
      triggerTapHaptic(true, [35, 50, 35]);
    }
  };

  const handleToggleBreathAudio = () => {
    const nextValue = !localPrefs.breathAudioEnabled;
    const updated = savePrefs({ breathAudioEnabled: nextValue });
    setLocalPrefs(updated);
    if (nextValue) {
      unlockIOSAudio();
      playAudioTestCue();
    }
    triggerTapHaptic(updated.hapticEnabled, 25);
  };

  const handleToggleShowOnHome = () => {
    setLocalPrefs((current) =>
      savePrefs({ showAnchorOnHome: !current.showAnchorOnHome })
    );
  };

  const handleAddCustomAnchor = (text) => {
    setLocalPrefs((current) => {
      const newAnchor = {
        id: `custom-${Date.now()}`,
        text: text.slice(0, 140),
        active: true,
        isCustom: true,
      };
      const nextAnchors = [newAnchor, ...(current.anchors || [])];
      return savePrefs({ anchors: nextAnchors });
    });
  };

  const handleToggleAnchorActive = (id) => {
    setLocalPrefs((current) => {
      const nextAnchors = (current.anchors || []).map((a) =>
        a.id === id ? { ...a, active: !a.active } : a
      );
      return savePrefs({ anchors: nextAnchors });
    });
  };

  const handleDeleteCustomAnchor = (id) => {
    setLocalPrefs((current) => {
      const nextAnchors = (current.anchors || []).filter(
        (a) => !(a.id === id && a.isCustom)
      );
      return savePrefs({ anchors: nextAnchors });
    });
  };

  const handleResetSettingsOnly = () => {
    if (typeof onResetPrefs === 'function') {
      const next = onResetPrefs({ keepCustomAnchors: true });
      setLocalPrefs(next || loadPrefs());
    } else {
      setLocalPrefs(resetPrefs({ keepCustomAnchors: true }));
    }
  };

  const handleResetTotal = () => {
    if (typeof onResetPrefs === 'function') {
      const next = onResetPrefs({ keepCustomAnchors: false });
      setLocalPrefs(next || loadPrefs());
    } else {
      setLocalPrefs(resetPrefs({ keepCustomAnchors: false }));
    }
  };

  return (
    <section
      aria-label="Modalità 03 — Base Lab"
      className="flex flex-col gap-3 pt-0.5 pb-2"
    >
      <div className="flex items-center justify-between px-0.5">
        <span className="text-[11px] font-mono font-semibold uppercase tracking-[0.18em] text-indigo-400">
          Base Lab
        </span>
      </div>

      {/* Barra superiore a 3 tab puliti: Sistema | Ancore | Setup */}
      <div
        role="tablist"
        aria-label="Strumenti Base Lab"
        className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-slate-900/90 border border-slate-800/90"
      >
        {LAB_TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => {
                triggerTapHaptic(localPrefs.hapticEnabled);
                setActiveTab(tab.id);
              }}
              className={`select-none min-h-[44px] px-2 rounded-xl text-xs font-semibold tracking-wide transition-all duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                isActive
                  ? 'bg-indigo-500/22 text-indigo-200 border border-indigo-400/50'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div role="tabpanel">
        {activeTab === 'sistema' && (
          <SistemaTab hapticEnabled={localPrefs.hapticEnabled} />
        )}
        {activeTab === 'ancore' && (
          <AncoreTab
            anchors={localPrefs.anchors}
            showAnchorOnHome={localPrefs.showAnchorOnHome}
            hapticEnabled={localPrefs.hapticEnabled}
            onToggleShowOnHome={handleToggleShowOnHome}
            onAddCustomAnchor={handleAddCustomAnchor}
            onToggleAnchorActive={handleToggleAnchorActive}
            onDeleteCustomAnchor={handleDeleteCustomAnchor}
          />
        )}
        {activeTab === 'setup' && (
          <SetupTab
            prefs={localPrefs}
            onSelectDefaultResetTab={handleSelectDefaultResetTab}
            onToggleHaptics={handleToggleHaptics}
            onToggleBreathAudio={handleToggleBreathAudio}
            onResetSettingsOnly={handleResetSettingsOnly}
            onResetTotal={handleResetTotal}
            onRefresh={onRefresh}
            isRefreshing={isRefreshing}
          />
        )}
      </div>
    </section>
  );
}
