import { useState, useEffect, useRef } from 'react';
import {
  ChevronDown,
  Play,
  Pause,
  RotateCcw,
  RefreshCw,
  CheckCircle2,
  Radar,
  Clock,
  Utensils,
  Car,
  Users,
  Moon,
  Shield,
} from 'lucide-react';
import { triggerHaptic } from '../utils/storage';

const WAVE_TABS = [
  { id: 'decoder', label: 'Decoder' },
  { id: 'scenari', label: 'Scenari' },
  { id: 'antiloop', label: 'Anti-Loop' },
];

const SIGNALS = [
  {
    id: 'throat',
    label: 'Nodo in gola',
    explanation:
      "È tensione del muscolo cricofaringeo attivata dall'adrenalina. Meccanicamente è una contrazione di chiusura, l'esatto opposto di un riflesso espulsivo. Un piccolo sorso d'acqua a spalle basse lo sblocca.",
  },
  {
    id: 'stomach',
    label: 'Stomaco chiuso',
    explanation:
      'Quando scatta un allarme, il corpo sposta sangue verso i muscoli delle gambe e mette la digestione in standby. Quella pesantezza è solo uno stop vascolare temporaneo, non un guasto.',
  },
  {
    id: 'rumble',
    label: 'Gorgoglii / Vuoto',
    explanation:
      'Spesso è il complesso motorio dello stomaco vuoto che sposta aria e succhi, specie se hai mangiato poco per precauzione. Paradossalmente, qualcosa di piccolo e secco calma le pareti.',
  },
  {
    id: 'mouth',
    label: 'Bocca secca / Saliva',
    explanation:
      "È il passaggio rapido tra sistema simpatico e freno vagale che cambia l'idratazione orale in pochi secondi. Non indica un problema digestivo.",
  },
  {
    id: 'warmth',
    label: 'Caldo / Gambe molli',
    explanation:
      'È vasodilatazione rapida più afflusso di energia ai quadricipiti: il corpo si prepara allo scatto, non sta cedendo e non è febbre.',
  },
  {
    id: 'head',
    label: 'Testa leggera',
    explanation:
      "Deriva da respiri alti e veloci che abbassano leggermente la CO2 più tensione cervicale. Rallenta l'espiro e spingi i piedi a terra.",
  },
];

const REALITY_TOGGLES = [
  {
    id: 'q1',
    question:
      "Se ti distrai del tutto per 30 secondi, l'intensità cambia o oscilla?",
  },
  {
    id: 'q2',
    question:
      'È partito dopo un pensiero, un controllo o entrando in un posto?',
  },
  {
    id: 'q3',
    question:
      'Sei a stomaco vuoto da molte ore o hai mangiato meno del solito?',
  },
];

const SCENARIOS = [
  {
    id: 'table',
    title: 'A tavola / Prima di mangiare',
    icon: Utensils,
    reality:
      'Restare a digiuno per difesa aumenta acidità e contrazioni a vuoto, creando proprio le sensazioni che vuoi evitare.',
    trap: "Scansionare lo stomaco a ogni boccone per capire se 'va giù bene'.",
    move: 'Parti con micro-porzioni secche o semplici, schiena dritta e attenzione portata fuori (conversazione o schermo), zero fretta.',
  },
  {
    id: 'transit',
    title: 'Mezzi / Auto / Spazi chiusi',
    icon: Car,
    reality:
      "Il cervello confonde 'non posso scendere subito' con pericolo fisico, alzando l'adrenalina.",
    trap: 'Guardare in basso sul telefono in movimento o contare ossessivamente i minuti mancanti.',
    move: "Sguardo fisso sull'orizzonte lontano fuori dal finestrino, aria fresca sul viso, mascella sganciata e viaggio diviso in blocchi da 3 minuti.",
  },
  {
    id: 'social',
    title: 'A scuola / In mezzo agli altri',
    icon: Users,
    reality:
      "Da fuori l'attivazione interna non si vede quasi per nulla, anche se dentro sembra enorme.",
    trap: "Uscire di scatto al primo picco: il cervello registrerebbe la fuga come 'pericolo scampato per un pelo', rendendo più difficile rientrare.",
    move: 'Piedi ben piantati sotto il banco, oggetto/bottiglia fresca sui polsi e attivazione della Finestra 5 Minuti prima di qualunque scelta.',
  },
  {
    id: 'night',
    title: 'Sera / A letto al buio',
    icon: Moon,
    reality:
      'Di sera calano gli stimoli esterni e il cervello alza al massimo il volume dei sensori interni.',
    trap: "Restare immobile al buio ad ascoltare ogni minimo movimento dell'addome.",
    move: 'Busto leggermente rialzato con un cuscino in più (ottimo anche per la meccanica gastrica), luce bassa calda e impegno mentale leggero esterno per 15 minuti.',
  },
  {
    id: 'around',
    title: 'Qualcuno intorno non si sente bene',
    icon: Shield,
    reality:
      'Se il tuo segnale fisico è scattato 2 secondi dopo aver visto o sentito qualcosa, è pura adrenalina riflessa: nessun fattore biologico agisce in 2 secondi.',
    trap: 'Ripercorrere mentalmente la scena e iniziare a testare la propria gola o pancia.',
    move: 'Prendi distanza normale con calma, lava le mani se serve una sola volta e fai partire subito 60 secondi di Focus (Griglia o Colori) in Reset.',
  },
];

const EXTERNAL_MISSIONS = [
  'Trova 5 dettagli blu o metallici nello spazio intorno a te',
  "Conta all'indietro da 97 togliendo sempre 7 (97, 90, 83...)",
  'Individua 3 suoni lontani diversi fuori dalla stanza',
  'Scegli una parola scritta che vedi intorno a te e sillabala al contrario',
  'Osserva le linee del palmo della mano per 30 secondi notando 4 intersezioni',
  'Elenca mentalmente 6 città italiane partendo da nord verso sud',
  'Tocca 3 superfici diverse vicino a te e confronta temperatura e ruvidità',
  'Individua 4 forme geometriche (rettangoli, cerchi, angoli) negli oggetti davanti a te',
  'Ricostruisci mentalmente il percorso da casa al tuo posto preferito curva dopo curva',
  'Scegli una lettera a caso e trova 5 oggetti visibili che iniziano con quella lettera',
];

function formatCountdown(seconds) {
  const safe = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function useSmoothCountdown(durationSec) {
  const [remainingSec, setRemainingSec] = useState(durationSec);
  const [isRunning, setIsRunning] = useState(false);

  const remainingRef = useRef(durationSec);
  const lastTickRef = useRef(null);

  useEffect(() => {
    if (!isRunning) {
      lastTickRef.current = null;
      return undefined;
    }

    let rafId = 0;

    const tick = (now) => {
      if (lastTickRef.current === null) {
        lastTickRef.current = now;
      }
      const deltaSec = Math.min(0.15, (now - lastTickRef.current) / 1000);
      lastTickRef.current = now;

      const next = Math.max(0, remainingRef.current - deltaSec);
      remainingRef.current = next;
      setRemainingSec(next);

      if (next <= 0) {
        setIsRunning(false);
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      lastTickRef.current = null;
    };
  }, [isRunning]);

  const toggle = () => {
    triggerHaptic(8);
    if (remainingRef.current <= 0) {
      remainingRef.current = durationSec;
      setRemainingSec(durationSec);
      setIsRunning(true);
      return;
    }
    setIsRunning((prev) => !prev);
  };

  const reset = () => {
    triggerHaptic(8);
    setIsRunning(false);
    remainingRef.current = durationSec;
    setRemainingSec(durationSec);
  };

  const isCompleted = remainingSec <= 0;
  const progress = Math.max(
    0,
    Math.min(1, (durationSec - remainingSec) / durationSec)
  );

  return {
    remainingSec,
    isRunning,
    isCompleted,
    progress,
    toggle,
    reset,
  };
}

function DecoderTab() {
  const [selectedSignalId, setSelectedSignalId] = useState(null);
  const [answers, setAnswers] = useState({ q1: null, q2: null, q3: null });

  const selectedSignal = SIGNALS.find((s) => s.id === selectedSignalId) || null;
  const answerValues = Object.values(answers);
  const yesCount = answerValues.filter((val) => val === 'yes').length;
  const answeredCount = answerValues.filter((val) => val !== null).length;

  const handleSelectSignal = (id) => {
    triggerHaptic(8);
    setSelectedSignalId((prev) => (prev === id ? null : id));
  };

  const handleSetAnswer = (key, value) => {
    triggerHaptic(8);
    setAnswers((prev) => ({
      ...prev,
      [key]: prev[key] === value ? null : value,
    }));
  };

  const handleResetFilter = () => {
    triggerHaptic(8);
    setAnswers({ q1: null, q2: null, q3: null });
  };

  const getTopDownTitle = (count) => {
    if (count === 1) {
      return 'Lettura Sistema (1/3) — Probabile Segnale Top-Down';
    }
    if (count === 2) {
      return 'Lettura Sistema (2/3) — Forte Segnale Elettrico Centrale';
    }
    return 'Lettura Sistema (3/3) — Confermato: Falso Allarme / Digiuno';
  };

  return (
    <div className="flex flex-col gap-4 pt-1">
      {/* Sezione A — Cosa senti adesso? */}
      <div className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="text-xs font-mono uppercase tracking-[0.14em] text-slate-300">
            Cosa senti adesso? (Tocca il segnale)
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {SIGNALS.map((signal) => {
            const isSelected = selectedSignalId === signal.id;
            return (
              <button
                key={signal.id}
                type="button"
                onClick={() => handleSelectSignal(signal.id)}
                aria-pressed={isSelected}
                className={`select-none min-h-[52px] px-3 py-2 rounded-2xl border text-left text-xs font-semibold leading-snug transition-all duration-150 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f59e0b] ${
                  isSelected
                    ? 'border-[#f59e0b]/55 bg-[#f59e0b]/16 text-[#fbbf24]'
                    : 'border-slate-800 bg-slate-900/80 text-slate-200 hover:border-slate-700'
                }`}
              >
                {signal.label}
              </button>
            );
          })}
        </div>

        {selectedSignal ? (
          <div className="rounded-2xl p-3.5 border border-[#f59e0b]/35 bg-slate-900/90 transition-opacity duration-200">
            <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#f59e0b] mb-1">
              Traduzione meccanica · {selectedSignal.label}
            </p>
            <p className="text-xs sm:text-[13px] text-slate-200 leading-relaxed">
              {selectedSignal.explanation}
            </p>
          </div>
        ) : (
          <div className="rounded-2xl px-3.5 py-2.5 border border-slate-800/80 bg-slate-900/50">
            <p className="text-xs text-slate-400">
              Tocca un segnale sopra per leggere cosa sta succedendo a livello meccanico.
            </p>
          </div>
        )}
      </div>

      {/* Sezione B — Filtro Rapido: Allarme Elettrico vs Corpo */}
      <div className="rounded-3xl p-3.5 border border-slate-800 bg-slate-900/80 flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2 px-0.5">
          <h2 className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#f59e0b]">
            Filtro Rapido: Allarme Elettrico vs Corpo
          </h2>
          <button
            type="button"
            onClick={handleResetFilter}
            className="select-none shrink-0 min-h-[36px] px-2.5 rounded-xl border border-slate-800 bg-slate-950/80 hover:border-slate-700 active:scale-[0.97] transition-all text-[11px] font-mono tracking-wider uppercase text-slate-400 hover:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f59e0b]"
          >
            Azzera filtro
          </button>
        </div>

        <div className="flex flex-col gap-2">
          {REALITY_TOGGLES.map((item) => {
            const current = answers[item.id];
            const isYes = current === 'yes';
            const isNo = current === 'no';

            return (
              <div
                key={item.id}
                className={`rounded-2xl px-3.5 py-3 border flex flex-col gap-2.5 transition-colors duration-150 ${
                  isYes
                    ? 'border-amber-500/40 bg-amber-500/10'
                    : isNo
                      ? 'border-slate-700 bg-slate-950/80'
                      : 'border-slate-800 bg-slate-950/65'
                }`}
              >
                <p className="text-xs text-slate-200 leading-snug">
                  {item.question}
                </p>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleSetAnswer(item.id, 'yes')}
                    aria-pressed={isYes}
                    className={`select-none min-h-[44px] rounded-xl text-xs font-mono tracking-wider uppercase border transition-all duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                      isYes
                        ? 'bg-amber-500 border-amber-400 text-slate-950 font-bold'
                        : 'bg-slate-900/90 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    SÌ
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSetAnswer(item.id, 'no')}
                    aria-pressed={isNo}
                    className={`select-none min-h-[44px] rounded-xl text-xs font-mono tracking-wider uppercase border transition-all duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 ${
                      isNo
                        ? 'bg-slate-700 border-slate-400 text-slate-50 font-bold'
                        : 'bg-slate-900/90 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    NO
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Box Risultato Dinamico */}
        {answeredCount === 0 && (
          <div
            role="status"
            className="rounded-2xl p-3.5 border bg-slate-900 border-slate-800 transition-colors duration-200"
          >
            <p className="text-xs text-slate-300 leading-relaxed">
              Tocca SÌ o NO sulle 3 domande qui sopra per analizzare
              l&apos;origine del segnale in tempo reale.
            </p>
          </div>
        )}

        {yesCount >= 1 && (
          <div
            role="status"
            className="rounded-2xl p-3.5 border border-amber-500/45 bg-gradient-to-br from-amber-500/15 via-slate-950/90 to-teal-500/15 flex flex-col gap-2 transition-colors duration-200"
          >
            <p className="text-xs font-semibold text-amber-400 leading-snug">
              {getTopDownTitle(yesCount)}
            </p>
            <div className="flex flex-col gap-1.5 text-xs text-slate-100 leading-relaxed">
              {answers.q1 === 'yes' && (
                <p>
                  • Varia con l&apos;attenzione: un problema reale allo stomaco
                  non cambia in 30 secondi spostando il focus.
                </p>
              )}
              {answers.q2 === 'yes' && (
                <p>
                  • Innesco mentale/ambientale: il segnale è partito dalla
                  centrale d&apos;allarme, quindi è adrenalina in circolo.
                </p>
              )}
              {answers.q3 === 'yes' && (
                <p>
                  • Stomaco vuoto da ore: le pareti si muovono a vuoto. Un
                  piccolo sorso d&apos;acqua o qualcosa di secco spegne la
                  contrazione.
                </p>
              )}
            </div>
          </div>
        )}

        {yesCount === 0 && answeredCount > 0 && answeredCount < 3 && (
          <div
            role="status"
            className="rounded-2xl p-3.5 border border-slate-700 bg-slate-900/90 transition-colors duration-200"
          >
            <p className="text-xs text-slate-200 leading-relaxed">
              Lettura parziale (0 indicatori su {answeredCount}) — Rispondi
              anche alle domande rimanenti per completare il filtro.
            </p>
          </div>
        )}

        {yesCount === 0 && answeredCount === 3 && (
          <div
            role="status"
            className="rounded-2xl p-3.5 border border-teal-500/40 bg-teal-950/20 transition-colors duration-200"
          >
            <p className="text-xs text-teal-100 leading-relaxed">
              Lettura Sistema (0/3) — Nessun innesco rapido rilevato. Abbassa
              comunque il rumore di fondo con 60 secondi di Sospiro in Reset o
              con la Sfida Fuori-Radar nel tab Anti-Loop.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function ScenariTab() {
  const [openId, setOpenId] = useState(null);

  const handleToggleScenario = (id) => {
    triggerHaptic(8);
    setOpenId((prev) => (prev === id ? null : id));
  };

  return (
    <div className="flex flex-col gap-2.5 pt-1">
      <p className="px-0.5 text-[11px] font-mono uppercase tracking-[0.14em] text-slate-400">
        Playbook tattici rapidi · Tocca uno scenario
      </p>

      {SCENARIOS.map((scenario) => {
        const Icon = scenario.icon;
        const isOpen = openId === scenario.id;

        return (
          <div
            key={scenario.id}
            className={`rounded-2xl border overflow-hidden transition-colors duration-200 ${
              isOpen
                ? 'border-[#f59e0b]/45 bg-slate-900/90'
                : 'border-slate-800 bg-slate-900/80'
            }`}
          >
            <button
              type="button"
              onClick={() => handleToggleScenario(scenario.id)}
              aria-expanded={isOpen}
              className="select-none w-full min-h-[58px] px-4 py-3 flex items-center justify-between gap-3 text-left active:bg-slate-800/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#f59e0b]"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`flex items-center justify-center w-9 h-9 rounded-xl border shrink-0 transition-colors ${
                    isOpen
                      ? 'bg-[#f59e0b]/18 border-[#f59e0b]/40 text-[#f59e0b]'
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
                  {scenario.title}
                </span>
              </div>

              <ChevronDown
                className={`w-5 h-5 shrink-0 transition-transform duration-200 ${
                  isOpen ? 'rotate-180 text-[#f59e0b]' : 'text-slate-500'
                }`}
              />
            </button>

            {isOpen && (
              <div className="px-4 pb-4 pt-1 flex flex-col gap-2.5 border-t border-slate-800/80">
                <div className="rounded-xl p-3 bg-slate-950/75 border border-slate-800/80">
                  <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#38bdf8] mb-1">
                    Realtà meccanica
                  </p>
                  <p className="text-xs text-slate-200 leading-relaxed">
                    {scenario.reality}
                  </p>
                </div>

                <div className="rounded-xl p-3 bg-slate-950/75 border border-[#f59e0b]/25">
                  <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#f59e0b] mb-1">
                    Trappola da evitare
                  </p>
                  <p className="text-xs text-slate-200 leading-relaxed">
                    {scenario.trap}
                  </p>
                </div>

                <div className="rounded-xl p-3 bg-slate-950/75 border border-[#14b8a6]/30">
                  <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#14b8a6] mb-1">
                    Mossa operativa
                  </p>
                  <p className="text-xs text-slate-100 leading-relaxed">
                    {scenario.move}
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

function AntiLoopTab() {
  const [missionIdx, setMissionIdx] = useState(0);

  const radarTimer = useSmoothCountdown(60);
  const windowTimer = useSmoothCountdown(300);

  const handleNextMission = () => {
    triggerHaptic(8);
    setMissionIdx((prev) => (prev + 1) % EXTERNAL_MISSIONS.length);
  };

  return (
    <div className="flex flex-col gap-3.5 pt-1">
      {/* Strumento A — Sfida 60s Fuori-Radar */}
      <div className="rounded-3xl p-4 border border-slate-800 bg-slate-900/80 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="flex items-center justify-center w-8 h-8 rounded-xl bg-[#f59e0b]/14 border border-[#f59e0b]/30 text-[#f59e0b] shrink-0">
              <Radar className="w-4 h-4" />
            </span>
            <h2 className="text-sm font-semibold text-slate-100 truncate">
              Sfida 60s Fuori-Radar
            </h2>
          </div>
          <span className="text-sm font-mono font-semibold text-[#f59e0b] tabular-nums shrink-0">
            {formatCountdown(radarTimer.remainingSec)}
          </span>
        </div>

        <p className="text-xs text-slate-400 leading-relaxed">
          Controllare lo stomaco amplifica il segnale come un microfono vicino alla
          cassa. Per 60 secondi porta i sensori solo all&apos;esterno.
        </p>

        {/* Micro-missione esterna */}
        <div className="rounded-2xl p-3 border border-slate-800 bg-slate-950/80 flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#38bdf8]">
              Missione esterna · {missionIdx + 1}/{EXTERNAL_MISSIONS.length}
            </span>
          </div>
          <p className="text-xs sm:text-[13px] font-medium text-slate-100 leading-relaxed">
            {EXTERNAL_MISSIONS[missionIdx]}
          </p>
          <button
            type="button"
            onClick={handleNextMission}
            className="select-none w-full min-h-[52px] px-3 rounded-xl border border-slate-800 bg-slate-900/80 hover:border-slate-700 active:scale-[0.985] transition-all flex items-center justify-center gap-2 text-xs font-medium tracking-wider uppercase text-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f59e0b]"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Cambia missione
          </button>
        </div>

        {/* Barra di avanzamento fluida 60s */}
        <div
          aria-hidden="true"
          className="w-full h-2 rounded-full bg-slate-950 border border-slate-800/80 overflow-hidden"
        >
          <div
            style={{ width: `${(radarTimer.progress * 100).toFixed(2)}%` }}
            className="h-full rounded-full bg-gradient-to-r from-[#f59e0b] to-[#14b8a6]"
          />
        </div>

        {radarTimer.isCompleted && (
          <div className="rounded-xl px-3 py-2 border border-[#14b8a6]/35 bg-[#14b8a6]/10 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#14b8a6] shrink-0" />
            <p className="text-xs text-slate-100">
              60 secondi completati. Sensori riportati sull&apos;esterno.
            </p>
          </div>
        )}

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={radarTimer.toggle}
            className="select-none flex-1 min-h-[54px] px-4 rounded-2xl border border-[#f59e0b]/45 bg-[#f59e0b]/15 hover:bg-[#f59e0b]/22 active:scale-[0.985] transition-all flex items-center justify-center gap-2 text-xs font-semibold tracking-wider uppercase text-[#fbbf24] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f59e0b]"
          >
            {radarTimer.isRunning ? (
              <>
                <Pause className="w-4 h-4" />
                Pausa
              </>
            ) : (
              <>
                <Play className="w-4 h-4" />
                {radarTimer.isCompleted
                  ? 'Ripeti 60s Fuori-Radar'
                  : radarTimer.remainingSec < 60
                    ? 'Riprendi 60s'
                    : 'Avvia 60s Fuori-Radar'}
              </>
            )}
          </button>

          {radarTimer.remainingSec < 60 && (
            <button
              type="button"
              onClick={radarTimer.reset}
              aria-label="Azzera timer 60 secondi"
              className="select-none min-h-[54px] min-w-[54px] rounded-2xl border border-slate-800 bg-slate-950/75 hover:border-slate-700 active:scale-[0.98] transition-all flex items-center justify-center text-slate-400 hover:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Strumento B — Finestra dei 5 Minuti */}
      <div className="rounded-3xl p-4 border border-slate-800 bg-slate-900/80 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="flex items-center justify-center w-8 h-8 rounded-xl bg-[#14b8a6]/14 border border-[#14b8a6]/30 text-[#14b8a6] shrink-0">
              <Clock className="w-4 h-4" />
            </span>
            <h2 className="text-sm font-semibold text-slate-100 truncate">
              Finestra dei 5 Minuti
            </h2>
          </div>
          <span className="text-sm font-mono font-semibold text-slate-100 tabular-nums shrink-0">
            {formatCountdown(windowTimer.remainingSec)}
          </span>
        </div>

        <p className="text-xs text-slate-400 leading-relaxed">
          Sei libero di spostarti o fermarti, ma non far decidere la scarica
          chimica. Aspetta 5 minuti qui: quando l&apos;onda scende, scegli tu da
          lucido.
        </p>

        {/* Barra lineare morbida 5 minuti */}
        <div
          aria-hidden="true"
          className="w-full h-2 rounded-full bg-slate-950 border border-slate-800/80 overflow-hidden"
        >
          <div
            style={{ width: `${(windowTimer.progress * 100).toFixed(2)}%` }}
            className="h-full rounded-full bg-gradient-to-r from-[#f59e0b] via-[#38bdf8] to-[#14b8a6]"
          />
        </div>

        {windowTimer.isCompleted && (
          <div
            role="status"
            className="rounded-2xl p-3 border border-[#14b8a6]/45 bg-[#14b8a6]/12 flex items-center gap-2.5"
          >
            <CheckCircle2 className="w-4 h-4 text-[#14b8a6] shrink-0" />
            <p className="text-xs font-medium text-slate-100 leading-relaxed">
              Picco superato. Ora il comando è tuo, non dell&apos;allarme.
            </p>
          </div>
        )}

        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={windowTimer.toggle}
            className="select-none col-span-2 min-h-[54px] px-4 rounded-2xl border border-[#f59e0b]/45 bg-[#f59e0b]/15 hover:bg-[#f59e0b]/22 active:scale-[0.985] transition-all flex items-center justify-center gap-2 text-xs font-semibold tracking-wider uppercase text-[#fbbf24] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f59e0b]"
          >
            {windowTimer.isRunning ? (
              <>
                <Pause className="w-4 h-4" />
                Pausa
              </>
            ) : (
              <>
                <Play className="w-4 h-4" />
                {windowTimer.remainingSec < 300 && !windowTimer.isCompleted
                  ? 'Riprendi'
                  : 'Attiva 5 Minuti'}
              </>
            )}
          </button>

          <button
            type="button"
            onClick={windowTimer.reset}
            className="select-none min-h-[54px] px-3 rounded-2xl border border-slate-800 bg-slate-950/75 hover:border-slate-700 active:scale-[0.985] transition-all flex items-center justify-center gap-1.5 text-xs font-semibold tracking-wider uppercase text-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500"
          >
            <RotateCcw className="w-4 h-4" />
            Reset
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Level2Wave() {
  const [activeTab, setActiveTab] = useState('decoder');

  const handleSelectTab = (tabId) => {
    triggerHaptic(6);
    setActiveTab(tabId);
  };

  return (
    <section
      aria-label="Modalità 02 — Onda Media"
      className="flex flex-col gap-3.5 pt-1 pb-2"
    >
      {/* Barra compatta a 3 tab: Decoder, Scenari, Anti-Loop */}
      <div
        role="tablist"
        aria-label="Strumenti Onda Media"
        className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-slate-900/90 border border-slate-800/90"
      >
        {WAVE_TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => handleSelectTab(tab.id)}
              className={`select-none min-h-[52px] px-2 rounded-xl text-xs font-semibold tracking-wide transition-all duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f59e0b] ${
                isActive
                  ? 'bg-[#f59e0b]/16 text-[#f59e0b] border border-[#f59e0b]/35'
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
        {activeTab === 'decoder' && <DecoderTab />}
        {activeTab === 'scenari' && <ScenariTab />}
        {activeTab === 'antiloop' && <AntiLoopTab />}
      </div>
    </section>
  );
}
