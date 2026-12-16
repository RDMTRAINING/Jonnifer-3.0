import { useState, useEffect, useRef } from 'react';
import {
  ChevronDown,
  Mic,
  Shield,
  Cpu,
  Compass,
  Check,
  Vibrate,
  Headphones,
  Bookmark,
  Lock,
  RotateCcw,
  RefreshCw,
  Sliders,
} from 'lucide-react';
import {
  ANCHOR_PRESETS,
  STORAGE_KEY,
  loadPrefs,
  savePrefs,
  resetPrefs,
  triggerHaptic,
} from '../utils/storage';
import {
  supportsTimerVibration,
  triggerTapHaptic,
  unlockAudioContext,
  triggerBreathAudioCue,
} from '../utils/haptics';

const LAB_TABS = [
  { id: 'sistema', label: 'Sistema' },
  { id: 'sfide', label: 'Sfide' },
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

const HARDWARE_CARDS = [
  {
    id: 'mic-effect',
    title: "L'Effetto Microfono (Perché senti tutto)",
    icon: Mic,
    body: "Lo stomaco produce movimenti, acidi e micro-rumori tutto il giorno in chiunque. Se però punti l'attenzione lì sopra per controllare se va tutto bene, il cervello alza il guadagno del sensore fino a 10 volte, trasformando un normale movimento digestivo in un segnale fortissimo.",
    rule: 'Meno controlli il sensore, più basso torna il volume.',
  },
  {
    id: 'shields-paradox',
    title: 'Il paradosso degli Scudi Difensivi',
    icon: Shield,
    body: "Saltare pasti, controllare cinque volte le scadenze, sedersi sempre vicino all'uscita o chiedere rassicurazioni sembrano mosse utili. In realtà insegnano alla centrale d'allarme che 'sei salvo solo grazie allo scudo', impedendole di capire che non c'era alcun pericolo reale.",
    rule: "Togliere un piccolo scudo alla volta spegne l'allarme alla radice.",
  },
  {
    id: 'hyper-protected',
    title: 'Sistema iper-protetto, non fragile',
    icon: Cpu,
    body: "Chi vive in allerta costante pensa di avere un corpo fragile che può cedere da un secondo all'altro. Biologicamente è il contrario: i tuoi riflessi di controllo sono iper-allenati. Quello che senti è eccesso di freno muscolare e adrenalina, non perdita di controllo.",
    rule: 'Disagio alto non significa pericolo reale.',
  },
  {
    id: 'certainty-trap',
    title: 'La trappola della Certezza al 100%',
    icon: Compass,
    body: "Cercare la garanzia matematica che 'oggi non succederà nulla' obbliga il cervello a fare scansioni infinite, perché lo 0% di imprevisti non esiste in natura. Accettare anche un piccolo margine di incertezza toglie carburante al loop mentale.",
    rule: "Non ti serve la certezza assoluta: ti basta sapere che sai gestire l'onda.",
  },
];

const CHALLENGE_LEVELS = [
  { id: 'base', label: 'Base' },
  { id: 'medio', label: 'Medio' },
  { id: 'pro', label: 'Pro' },
];

const CHALLENGES_BY_LEVEL = {
  base: [
    {
      id: 'base-1',
      text: "Dopo aver mangiato, passa i primi 15 minuti facendo qualcosa di attivo all'esterno con zero check sull'addome.",
    },
    {
      id: 'base-2',
      text: "Bevi un bicchiere d'acqua a sorsi normali e continui invece di micro-sorsi difensivi.",
    },
    {
      id: 'base-3',
      text: 'Prendi un cibo fresco che conosci senza rileggere etichetta o scadenza più di una singola volta.',
    },
  ],
  medio: [
    {
      id: 'medio-1',
      text: "Fai un'uscita breve vicino casa lasciando volontariamente a casa un 'oggetto scudo' extra che porti sempre per precauzione.",
    },
    {
      id: 'medio-2',
      text: "Quando senti lo stomaco 'chiuso' solo per tensione o orario, mangia comunque una piccola porzione semplice senza rimandare.",
    },
    {
      id: 'medio-3',
      text: 'In una stanza, in classe o in un locale, scegli un posto normale anziché quello più vicino alla porta.',
    },
  ],
  pro: [
    {
      id: 'pro-1',
      text: "Quando sale un dubbio fisico, attraversa l'onda per 15 minuti senza chiedere conferme o rassicurazioni a nessuno.",
    },
    {
      id: 'pro-2',
      text: 'Resta dentro una situazione sociale o un mezzo fino a quando la curva chimica scende da sola di almeno metà.',
    },
    {
      id: 'pro-3',
      text: 'Mangia fuori o in compagnia portando il 100% del focus sulla conversazione, lasciando al corpo il lavoro automatico.',
    },
  ],
};

function SistemaTab() {
  const [openId, setOpenId] = useState(null);

  const handleToggle = (id) => {
    triggerHaptic(8);
    setOpenId((prev) => (prev === id ? null : id));
  };

  return (
    <div className="flex flex-col gap-2.5 pt-1">
      <p className="px-0.5 text-[11px] font-mono uppercase tracking-[0.14em] text-slate-400">
        Schede hardware · Come funziona il bug
      </p>

      {HARDWARE_CARDS.map((card) => {
        const Icon = card.icon;
        const isOpen = openId === card.id;

        return (
          <div
            key={card.id}
            className={`rounded-2xl border overflow-hidden transition-colors duration-200 ${
              isOpen
                ? 'border-[#6366f1]/45 bg-slate-900/90'
                : 'border-slate-800 bg-slate-900/80'
            }`}
          >
            <button
              type="button"
              onClick={() => handleToggle(card.id)}
              aria-expanded={isOpen}
              className="select-none w-full min-h-[58px] px-4 py-3 flex items-center justify-between gap-3 text-left active:bg-slate-800/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#6366f1]"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`flex items-center justify-center w-9 h-9 rounded-xl border shrink-0 transition-colors ${
                    isOpen
                      ? 'bg-[#6366f1]/20 border-[#6366f1]/45 text-[#818cf8]'
                      : 'bg-slate-950/70 border-slate-800 text-slate-400'
                  }`}
                >
                  <Icon className="w-4 h-4" strokeWidth={1.9} />
                </span>
                <span
                  className={`text-sm font-semibold leading-snug ${
                    isOpen ? 'text-slate-50' : 'text-slate-200'
                  }`}
                >
                  {card.title}
                </span>
              </div>

              <ChevronDown
                className={`w-5 h-5 shrink-0 transition-transform duration-200 ${
                  isOpen ? 'rotate-180 text-[#818cf8]' : 'text-slate-500'
                }`}
              />
            </button>

            {isOpen && (
              <div className="px-4 pb-4 pt-2 flex flex-col gap-3 border-t border-slate-800/80">
                <p className="text-xs sm:text-[13px] text-slate-200 leading-relaxed">
                  {card.body}
                </p>

                <div className="rounded-xl p-3 border border-[#6366f1]/35 bg-[#6366f1]/10">
                  <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#a5b4fc] mb-1">
                    Regola d&apos;oro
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
  );
}

function SfideTab({ count, onIncrement }) {
  const [level, setLevel] = useState('base');
  const [justLoggedId, setJustLoggedId] = useState(null);
  const [counterFlash, setCounterFlash] = useState(false);

  const timeoutRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        window.clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const handleCompleteChallenge = (challengeId) => {
    triggerHaptic(10);
    onIncrement();
    setJustLoggedId(challengeId);
    setCounterFlash(true);

    if (timeoutRef.current) {
      window.clearTimeout(timeoutRef.current);
    }
    timeoutRef.current = window.setTimeout(() => {
      setJustLoggedId(null);
      setCounterFlash(false);
    }, 1600);
  };

  const currentChallenges = CHALLENGES_BY_LEVEL[level] || CHALLENGES_BY_LEVEL.base;

  return (
    <div className="flex flex-col gap-3.5 pt-1">
      <p className="text-xs text-slate-400 leading-relaxed px-0.5">
        Allenamenti rapidi da fare quando te la senti per insegnare al sistema
        nervoso a non far scattare falsi allarmi. Nessun obbligo, nessuna
        scadenza.
      </p>

      {/* Contatore compatto salvato in localStorage */}
      <div
        role="status"
        className={`rounded-2xl px-4 py-3 border flex items-center justify-between gap-2 transition-colors duration-200 ${
          counterFlash
            ? 'border-[#14b8a6]/45 bg-[#14b8a6]/10'
            : 'border-slate-800 bg-slate-900/80'
        }`}
      >
        <span className="text-xs font-mono tracking-wide text-slate-300">
          Ricalibrazioni completate:{' '}
          <strong className="text-sm text-slate-50 tabular-nums">{count}</strong>
        </span>
        {counterFlash && (
          <span className="text-[11px] font-mono uppercase tracking-wider text-[#14b8a6]">
            +1 registrata
          </span>
        )}
      </div>

      {/* Filtro rapido per livello di carico */}
      <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-slate-900/90 border border-slate-800/90">
        {CHALLENGE_LEVELS.map((item) => {
          const isActive = level === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                triggerHaptic(6);
                setLevel(item.id);
              }}
              aria-pressed={isActive}
              className={`select-none min-h-[48px] rounded-xl text-xs font-semibold tracking-wider uppercase transition-all duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366f1] ${
                isActive
                  ? 'bg-[#6366f1]/20 text-[#a5b4fc] border border-[#6366f1]/45'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Lista 3 sfide del livello selezionato */}
      <div className="flex flex-col gap-2.5">
        {currentChallenges.map((challenge, idx) => {
          const isJustLogged = justLoggedId === challenge.id;

          return (
            <div
              key={challenge.id}
              className="rounded-2xl p-3.5 border border-slate-800 bg-slate-900/80 flex flex-col gap-3"
            >
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 px-2 py-0.5 rounded-md bg-slate-950/90 border border-slate-800 text-[10px] font-mono text-[#818cf8] shrink-0">
                  0{idx + 1}
                </span>
                <p className="text-xs sm:text-[13px] text-slate-200 leading-relaxed">
                  {challenge.text}
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleCompleteChallenge(challenge.id)}
                className={`select-none w-full min-h-[48px] px-4 rounded-xl border text-xs font-semibold tracking-wider uppercase flex items-center justify-center gap-2 transition-all duration-150 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366f1] ${
                  isJustLogged
                    ? 'border-[#14b8a6]/45 bg-[#14b8a6]/15 text-[#14b8a6]'
                    : 'border-[#6366f1]/35 bg-[#6366f1]/12 hover:bg-[#6366f1]/20 text-[#a5b4fc]'
                }`}
              >
                {isJustLogged ? (
                  <>
                    <Check className="w-4 h-4" />
                    Registrata
                  </>
                ) : (
                  '+1 Completata'
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function SetupTab({
  prefs,
  onSelectDefaultResetTab,
  onToggleHaptics,
  onToggleBreathAudio,
  onSelectAnchorPreset,
  onSaveCustomAnchor,
  onConfirmResetAll,
  onRefresh,
  isRefreshing,
}) {
  const [customDraft, setCustomDraft] = useState(
    () => prefs.customAnchorText || ''
  );
  const [confirmResetStep, setConfirmResetStep] = useState(false);
  const [resetNotice, setResetNotice] = useState(false);

  const confirmTimerRef = useRef(null);
  const noticeTimerRef = useRef(null);

  useEffect(() => {
    setCustomDraft(prefs.customAnchorText || '');
  }, [prefs.customAnchorText]);

  useEffect(() => {
    return () => {
      if (confirmTimerRef.current) window.clearTimeout(confirmTimerRef.current);
      if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    };
  }, []);

  const handleResetTap = () => {
    if (!confirmResetStep) {
      triggerHaptic(8);
      setConfirmResetStep(true);
      if (confirmTimerRef.current) window.clearTimeout(confirmTimerRef.current);
      confirmTimerRef.current = window.setTimeout(() => {
        setConfirmResetStep(false);
      }, 4000);
      return;
    }

    if (confirmTimerRef.current) window.clearTimeout(confirmTimerRef.current);
    setConfirmResetStep(false);
    onConfirmResetAll();
    setResetNotice(true);
    if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => {
      setResetNotice(false);
    }, 2400);
  };

  const handleSaveCustom = (e) => {
    e.preventDefault();
    const trimmed = customDraft.trim();
    if (!trimmed) {
      onSelectAnchorPreset('none');
      return;
    }
    onSaveCustomAnchor(trimmed);
  };

  const hapticEnabled = Boolean(prefs.hapticEnabled);
  const breathAudioEnabled = Boolean(prefs.breathAudioEnabled);

  return (
    <div className="flex flex-col gap-3.5 pt-1">
      {/* Sezione A — Avvio Rapido in Reset */}
      <div className="rounded-2xl p-4 border border-slate-800 bg-slate-900/80 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-[#818cf8]" />
            <h2 className="text-xs font-mono uppercase tracking-[0.14em] text-slate-200">
              Avvio Rapido in Reset
            </h2>
          </div>
          <span className="text-[10px] font-mono uppercase tracking-wider text-[#818cf8]">
            {
              RESET_TAB_OPTIONS.find((t) => t.id === prefs.defaultResetTab)
                ?.label
            }
          </span>
        </div>

        <p className="text-xs text-slate-400 leading-relaxed">
          Scegli quale strumento aprire in automatico quando entri in Reset
          Rapido.
        </p>

        <div className="grid grid-cols-4 gap-1.5">
          {RESET_TAB_OPTIONS.map((tab) => {
            const isSelected = prefs.defaultResetTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectDefaultResetTab(tab.id)}
                aria-pressed={isSelected}
                className={`select-none min-h-[44px] py-1.5 px-1 rounded-xl border text-[11px] font-semibold flex items-center justify-center transition-all duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366f1] ${
                  isSelected
                    ? 'border-[#6366f1] bg-[#6366f1]/22 text-indigo-200'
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

      {/* Sezione B — Feedback Aptico e Audio Soft */}
      <div className="rounded-2xl p-4 border border-slate-800 bg-slate-900/80 flex flex-col gap-2.5">
        <div className="flex items-center gap-2">
          <Vibrate className="w-4 h-4 text-[#818cf8]" />
          <h2 className="text-xs font-mono uppercase tracking-[0.14em] text-slate-200">
            Feedback Aptico (Vibrazione)
          </h2>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={hapticEnabled}
          onClick={onToggleHaptics}
          className={`select-none w-full min-h-[54px] px-4 rounded-xl border transition-all duration-150 active:scale-[0.985] flex items-center justify-between gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366f1] ${
            hapticEnabled
              ? 'border-[#6366f1]/45 bg-[#6366f1]/14'
              : 'border-slate-800 bg-slate-950/80'
          }`}
        >
          <span className="text-xs sm:text-sm font-medium text-slate-200 text-left">
            Vibrazione tattile e guida in Respiro
          </span>
          <span
            className={`shrink-0 px-3 py-1 rounded-lg text-[11px] font-mono font-semibold uppercase tracking-wider border ${
              hapticEnabled
                ? 'bg-[#6366f1] border-[#818cf8] text-slate-50'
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
          className={`select-none w-full min-h-[54px] px-4 rounded-xl border transition-all duration-150 active:scale-[0.985] flex items-center justify-between gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366f1] ${
            breathAudioEnabled
              ? 'border-[#14b8a6]/45 bg-[#14b8a6]/12'
              : 'border-slate-800 bg-slate-950/80'
          }`}
        >
          <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-200 text-left">
            <Headphones className="w-4 h-4 text-[#14b8a6] shrink-0" />
            Audio Soft in Respiro (occhi chiusi)
          </span>
          <span
            className={`shrink-0 px-3 py-1 rounded-lg text-[11px] font-mono font-semibold uppercase tracking-wider border ${
              breathAudioEnabled
                ? 'bg-[#14b8a6] border-[#2dd4bf] text-slate-950'
                : 'bg-slate-900 border-slate-700 text-slate-400'
            }`}
          >
            {breathAudioEnabled ? 'ON' : 'OFF'}
          </span>
        </button>
      </div>

      {/* Sezione C — Messaggio a Mente Fredda */}
      <div className="rounded-2xl p-4 border border-slate-800 bg-slate-900/80 flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Bookmark className="w-4 h-4 text-[#818cf8]" />
            <h2 className="text-xs font-mono uppercase tracking-[0.14em] text-slate-200">
              Messaggio a Mente Fredda
            </h2>
          </div>
          <span className="text-[10px] font-mono text-slate-500 uppercase">
            Da te a te
          </span>
        </div>

        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => onSelectAnchorPreset('none')}
            aria-pressed={prefs.anchorPresetId === 'none'}
            className={`select-none w-full min-h-[48px] px-3.5 py-2.5 rounded-xl border text-left text-xs font-semibold transition-all active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366f1] ${
              prefs.anchorPresetId === 'none'
                ? 'border-[#6366f1]/50 bg-[#6366f1]/18 text-slate-100'
                : 'border-slate-800 bg-slate-950/75 text-slate-400 hover:border-slate-700'
            }`}
          >
            Nessuna frase-ancora attiva
          </button>

          {ANCHOR_PRESETS.map((preset) => {
            const isSelected = prefs.anchorPresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectAnchorPreset(preset.id)}
                aria-pressed={isSelected}
                className={`select-none w-full min-h-[52px] px-3.5 py-2.5 rounded-xl border text-left text-xs leading-relaxed transition-all active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366f1] ${
                  isSelected
                    ? 'border-[#6366f1]/55 bg-[#6366f1]/18 text-slate-50'
                    : 'border-slate-800 bg-slate-950/75 text-slate-300 hover:border-slate-700'
                }`}
              >
                {preset.text}
              </button>
            );
          })}
        </div>

        {/* Unico campo opzionale per frase personale salvata solo sul telefono */}
        <form
          onSubmit={handleSaveCustom}
          className="mt-1 pt-2.5 border-t border-slate-800/80 flex flex-col gap-2"
        >
          <label
            htmlFor="custom-anchor-input"
            className="text-[11px] font-mono uppercase tracking-wider text-slate-400"
          >
            Oppure scrivi una tua frase breve (solo su questo telefono)
          </label>
          <input
            id="custom-anchor-input"
            type="text"
            maxLength={140}
            value={customDraft}
            onChange={(e) => setCustomDraft(e.target.value)}
            placeholder="Es. Segnale noto: respiro e lascio scorrere."
            className="w-full min-h-[48px] px-3.5 rounded-xl border border-slate-800 bg-slate-950 text-xs text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-[#6366f1]/60 focus:ring-1 focus:ring-[#6366f1]/60"
          />
          <button
            type="submit"
            className={`select-none w-full min-h-[48px] px-4 rounded-xl border text-xs font-semibold tracking-wider uppercase transition-all active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366f1] ${
              prefs.anchorPresetId === 'custom' &&
              customDraft.trim() === prefs.anchorText
                ? 'border-[#14b8a6]/45 bg-[#14b8a6]/15 text-[#14b8a6]'
                : 'border-[#6366f1]/35 bg-[#6366f1]/12 hover:bg-[#6366f1]/20 text-[#a5b4fc]'
            }`}
          >
            {prefs.anchorPresetId === 'custom' &&
            customDraft.trim() === prefs.anchorText
              ? 'Frase personale attiva'
              : 'Salva frase personale'}
          </button>
        </form>
      </div>

      {/* Sezione D — Dati & Privacy */}
      <div className="rounded-2xl p-4 border border-slate-800 bg-slate-900/80 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-[#818cf8]" />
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
          preferenze restano solo nella memoria di questo telefono.
        </p>

        {typeof onRefresh === 'function' && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="select-none w-full min-h-[52px] px-4 rounded-xl border border-[#6366f1]/35 bg-[#6366f1]/10 hover:bg-[#6366f1]/18 active:scale-[0.985] disabled:opacity-60 transition-all flex items-center justify-center gap-2 text-xs font-semibold tracking-wider uppercase text-[#a5b4fc] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366f1]"
          >
            <RefreshCw className="w-4 h-4" />
            {isRefreshing ? 'Aggiornamento...' : 'Ricarica aggiornamenti'}
          </button>
        )}

        <button
          type="button"
          onClick={handleResetTap}
          className={`select-none w-full min-h-[54px] px-4 rounded-xl border text-xs font-semibold tracking-wider uppercase flex items-center justify-center gap-2 transition-all active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 ${
            confirmResetStep
              ? 'border-[#f59e0b]/60 bg-[#f59e0b]/18 text-[#fbbf24] focus-visible:ring-[#f59e0b]'
              : 'border-slate-800 bg-slate-950/70 hover:border-slate-700 text-slate-300 focus-visible:ring-slate-500'
          }`}
        >
          <RotateCcw className="w-4 h-4" />
          {confirmResetStep
            ? 'Tocca di nuovo per confermare'
            : 'Azzera preferenze locali'}
        </button>

        {resetNotice && (
          <p
            role="status"
            className="text-center text-[11px] font-mono uppercase tracking-wider text-[#14b8a6]"
          >
            Preferenze locali ripristinate
          </p>
        )}
      </div>
    </div>
  );
}

export default function Level3Base({
  onResetPrefs,
  onRefresh,
  isRefreshing = false,
}) {
  const [activeTab, setActiveTab] = useState('sistema');
  const [localPrefs, setLocalPrefs] = useState(() => loadPrefs());

  const handleSelectDefaultResetTab = (tabId) => {
    triggerHaptic(8);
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
      unlockAudioContext();
      triggerBreathAudioCue('inhale1', true);
    }
    triggerTapHaptic(updated.hapticEnabled, 25);
  };

  const handleIncrementRecalibrations = () => {
    setLocalPrefs((current) =>
      savePrefs({
        recalibrationsCount: (current.recalibrationsCount || 0) + 1,
      })
    );
  };

  const handleSelectAnchorPreset = (presetId) => {
    triggerHaptic(8);
    if (presetId === 'none') {
      setLocalPrefs(
        savePrefs({
          anchorPresetId: 'none',
          anchorText: '',
        })
      );
      return;
    }

    const found = ANCHOR_PRESETS.find((p) => p.id === presetId);
    if (!found) return;

    setLocalPrefs(
      savePrefs({
        anchorPresetId: found.id,
        anchorText: found.text,
      })
    );
  };

  const handleSaveCustomAnchor = (text) => {
    triggerHaptic(10);
    setLocalPrefs(
      savePrefs({
        anchorPresetId: 'custom',
        anchorText: text,
        customAnchorText: text,
      })
    );
  };

  const handleConfirmResetAll = () => {
    if (typeof onResetPrefs === 'function') {
      onResetPrefs();
      setLocalPrefs(loadPrefs());
    } else {
      setLocalPrefs(resetPrefs());
    }
  };

  const activeAnchorText = (localPrefs.anchorText || '').trim();

  return (
    <section
      aria-label="Modalità 03 — Base Lab"
      className="flex flex-col gap-3.5 pt-1 pb-2"
    >
      {/* Banner discreto Frase-Ancora (solo se impostata in Setup) */}
      {activeAnchorText.length > 0 && (
        <div
          aria-label="Messaggio a mente fredda"
          className="rounded-2xl px-3.5 py-2.5 border border-[#6366f1]/35 bg-[#6366f1]/10 flex items-start gap-2.5"
        >
          <Bookmark className="w-4 h-4 text-[#818cf8] shrink-0 mt-0.5" />
          <div className="min-w-0">
            <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#a5b4fc]">
              A mente fredda
            </p>
            <p className="text-xs text-slate-100 leading-relaxed mt-0.5">
              {activeAnchorText}
            </p>
          </div>
        </div>
      )}

      {/* Barra compatta a 3 tab: Sistema, Sfide, Setup */}
      <div
        role="tablist"
        aria-label="Strumenti Base Lab"
        className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-slate-900/90 border border-slate-800/90"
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
                triggerHaptic(6);
                setActiveTab(tab.id);
              }}
              className={`select-none min-h-[52px] px-2 rounded-xl text-xs font-semibold tracking-wide transition-all duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366f1] ${
                isActive
                  ? 'bg-[#6366f1]/20 text-[#a5b4fc] border border-[#6366f1]/45'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Contenuto del tab attivo */}
      <div role="tabpanel">
        {activeTab === 'sistema' && <SistemaTab />}
        {activeTab === 'sfide' && (
          <SfideTab
            count={localPrefs.recalibrationsCount}
            onIncrement={handleIncrementRecalibrations}
          />
        )}
        {activeTab === 'setup' && (
          <SetupTab
            prefs={localPrefs}
            onSelectDefaultResetTab={handleSelectDefaultResetTab}
            onToggleHaptics={handleToggleHaptics}
            onToggleBreathAudio={handleToggleBreathAudio}
            onSelectAnchorPreset={handleSelectAnchorPreset}
            onSaveCustomAnchor={handleSaveCustomAnchor}
            onConfirmResetAll={handleConfirmResetAll}
            onRefresh={onRefresh}
            isRefreshing={isRefreshing}
          />
        )}
      </div>
    </section>
  );
}
