import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  Star,
  Play,
  Pause,
  RotateCcw,
  Check,
  Vibrate,
  Headphones,
  Plus,
  Shuffle,
} from 'lucide-react';
import {
  loadPrefs,
  savePrefs,
  triggerHaptic,
} from '../utils/storage';
import {
  supportsTimerVibration,
  triggerTapHaptic,
  triggerBreathPhaseHaptic,
  unlockAudioContext,
  triggerBreathAudioCue,
} from '../utils/haptics';

const TABS = [
  { id: 'respiro', label: 'Respiro' },
  { id: 'focus', label: 'Focus' },
  { id: 'switch', label: 'Switch' },
  { id: 'curva', label: 'Curva' },
];

const CYCLE_DURATION_MS = 9000;
const PHASE_1_END_MS = 2000;
const PHASE_2_END_MS = 3000;

function easeInOutSine(t) {
  const clamped = Math.max(0, Math.min(1, t));
  return -(Math.cos(Math.PI * clamped) - 1) / 2;
}

function getBreathState(msInCycle) {
  if (msInCycle < PHASE_1_END_MS) {
    const progress = msInCycle / PHASE_1_END_MS;
    return {
      phaseKey: 'inhale1',
      label: 'INSPIRA DAL NASO',
      accent: '#14b8a6',
      scale: 0.35 + 0.4 * easeInOutSine(progress),
      remainingSec: Math.ceil((PHASE_1_END_MS - msInCycle) / 1000),
    };
  }
  if (msInCycle < PHASE_2_END_MS) {
    const progress = (msInCycle - PHASE_1_END_MS) / (PHASE_2_END_MS - PHASE_1_END_MS);
    return {
      phaseKey: 'inhale2',
      label: '+ PICCOLO INSPIRO',
      accent: '#38bdf8',
      scale: 0.75 + 0.25 * easeInOutSine(progress),
      remainingSec: Math.ceil((PHASE_2_END_MS - msInCycle) / 1000),
    };
  }
  const progress = (msInCycle - PHASE_2_END_MS) / (CYCLE_DURATION_MS - PHASE_2_END_MS);
  return {
    phaseKey: 'exhale',
    label: 'LASCIA USCIRE DALLA BOCCA',
    accent: '#14b8a6',
    scale: 1.0 - 0.65 * easeInOutSine(progress),
    remainingSec: Math.ceil((CYCLE_DURATION_MS - msInCycle) / 1000),
  };
}

function RespiroTool({
  hapticEnabled,
  breathAudioEnabled,
  onToggleHaptic,
  onToggleAudio,
}) {
  const [isRunning, setIsRunning] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [phaseLabel, setPhaseLabel] = useState('SOSPIRO FISIOLOGICO 2+1');
  const [phaseKey, setPhaseKey] = useState('idle');
  const [cycles, setCycles] = useState(0);

  const circleRef = useRef(null);
  const elapsedMsRef = useRef(0);
  const lastFrameRef = useRef(null);
  const lastPhaseRef = useRef(null);
  const hapticRef = useRef(hapticEnabled);
  const audioRef = useRef(breathAudioEnabled);

  hapticRef.current = hapticEnabled;
  audioRef.current = breathAudioEnabled;

  useEffect(() => {
    hapticRef.current = hapticEnabled;
  }, [hapticEnabled]);

  useEffect(() => {
    audioRef.current = breathAudioEnabled;
  }, [breathAudioEnabled]);

  const applyCircleVisual = useCallback((scale, key) => {
    const el = circleRef.current;
    if (!el) return;
    el.style.transform = `scale(${scale.toFixed(4)})`;
    const opacity = key === 'idle' ? 0.55 : 0.62 + (scale - 0.35) * 0.55;
    el.style.opacity = `${Math.min(1, Math.max(0.45, opacity)).toFixed(3)}`;
  }, []);

  useEffect(() => {
    if (!hasStarted) {
      applyCircleVisual(0.35, 'idle');
    }
  }, [hasStarted, applyCircleVisual]);

  useEffect(() => {
    if (!isRunning) {
      lastFrameRef.current = null;
      lastPhaseRef.current = null;
      return undefined;
    }

    let rafId = 0;

    const firePhaseCues = (key) => {
      triggerBreathPhaseHaptic(key, hapticRef.current);
      triggerBreathAudioCue(key, audioRef.current);
    };

    const initial = getBreathState(elapsedMsRef.current);
    applyCircleVisual(initial.scale, initial.phaseKey);
    if (lastPhaseRef.current !== initial.phaseKey) {
      lastPhaseRef.current = initial.phaseKey;
      setPhaseKey(initial.phaseKey);
      setPhaseLabel(initial.label);
      firePhaseCues(initial.phaseKey);
    }

    const tick = (now) => {
      if (lastFrameRef.current === null) {
        lastFrameRef.current = now;
      }
      const delta = Math.min(100, now - lastFrameRef.current);
      lastFrameRef.current = now;

      let nextElapsed = elapsedMsRef.current + delta;
      if (nextElapsed >= CYCLE_DURATION_MS) {
        const completedNow = Math.floor(nextElapsed / CYCLE_DURATION_MS);
        nextElapsed %= CYCLE_DURATION_MS;
        setCycles((prev) => prev + completedNow);
      }
      elapsedMsRef.current = nextElapsed;

      const state = getBreathState(nextElapsed);
      applyCircleVisual(state.scale, state.phaseKey);

      if (lastPhaseRef.current !== state.phaseKey) {
        lastPhaseRef.current = state.phaseKey;
        setPhaseKey(state.phaseKey);
        setPhaseLabel(state.label);
        firePhaseCues(state.phaseKey);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      lastFrameRef.current = null;
      lastPhaseRef.current = null;
    };
  }, [isRunning, applyCircleVisual]);

  const handleToggleRun = () => {
    triggerTapHaptic(hapticRef.current);
    if (!isRunning) {
      unlockAudioContext();
      setHasStarted(true);
      setIsRunning(true);
    } else {
      lastPhaseRef.current = null;
      setIsRunning(false);
    }
  };

  const handleReset = () => {
    triggerTapHaptic(hapticRef.current);
    setIsRunning(false);
    setHasStarted(false);
    elapsedMsRef.current = 0;
    lastPhaseRef.current = null;
    setPhaseKey('idle');
    setPhaseLabel('SOSPIRO FISIOLOGICO 2+1');
    setCycles(0);
    applyCircleVisual(0.35, 'idle');
  };

  const handleClickHapticToggle = () => {
    onToggleHaptic();
  };

  const handleClickAudioToggle = () => {
    const nextAudio = !audioRef.current;
    if (nextAudio) {
      unlockAudioContext();
      if (!isRunning) {
        triggerBreathAudioCue('inhale1', true);
      }
    }
    onToggleAudio();
  };

  return (
    <div className="flex flex-col items-center gap-3.5 pt-1">
      {/* Testo fase fissa in altezza + contatore cicli discreto */}
      <div className="w-full flex items-center justify-between gap-2 px-1 min-h-[28px]">
        <p
          className={`text-xs sm:text-sm font-mono font-semibold tracking-[0.14em] uppercase transition-opacity duration-300 ${
            phaseKey === 'inhale2'
              ? 'text-[#38bdf8]'
              : phaseKey === 'idle'
                ? 'text-slate-400'
                : 'text-[#14b8a6]'
          }`}
        >
          {phaseLabel}
        </p>
        <span className="shrink-0 px-2.5 py-0.5 rounded-full bg-slate-900/80 border border-slate-800 text-[11px] font-mono text-slate-300 tabular-nums">
          Cicli: {cycles}
        </span>
      </div>

      {/* Visualizzatore circolare minimale */}
      <div className="relative flex items-center justify-center w-48 h-48 select-none">
        <div
          aria-hidden="true"
          className="absolute inset-0 rounded-full border border-slate-800/80"
        />
        <div
          aria-hidden="true"
          className="absolute w-[75%] h-[75%] rounded-full border border-[#14b8a6]/15"
        />
        <div
          ref={circleRef}
          aria-hidden="true"
          style={{
            transform: 'scale(0.35)',
            opacity: 0.55,
            willChange: 'transform, opacity',
          }}
          className="w-44 h-44 rounded-full bg-gradient-to-br from-[#14b8a6]/85 via-[#14b8a6]/50 to-[#38bdf8]/40 border border-[#14b8a6]/50 shadow-[0_0_48px_rgba(20,184,166,0.28)]"
        />
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <span className="text-[11px] font-mono tracking-[0.2em] uppercase text-slate-100/85">
            {isRunning ? '2 + 1' : hasStarted ? 'PAUSA' : '9 SEC'}
          </span>
        </div>
      </div>

      {/* Nota fissa discreta */}
      <p className="text-xs text-slate-400 text-center tracking-wide px-2">
        Mascella morbida • Non spingere con la pancia
      </p>

      {/* Pulsante principale Avvia / Pausa + reset opzionale */}
      <div className="w-full flex items-center gap-2.5">
        <button
          type="button"
          onClick={handleToggleRun}
          className="select-none flex-1 min-h-[56px] px-5 rounded-2xl border border-[#14b8a6]/45 bg-[#14b8a6]/16 hover:bg-[#14b8a6]/24 active:scale-[0.985] transition-all duration-150 flex items-center justify-center gap-2.5 text-sm font-semibold tracking-wider uppercase text-[#14b8a6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14b8a6]"
        >
          {isRunning ? (
            <>
              <Pause className="w-5 h-5" />
              Pausa
            </>
          ) : (
            <>
              <Play className="w-5 h-5" />
              {hasStarted ? 'Riprendi' : 'Avvia'}
            </>
          )}
        </button>

        {hasStarted && (
          <button
            type="button"
            onClick={handleReset}
            aria-label="Azzera sessione respiro"
            className="select-none min-h-[56px] min-w-[56px] px-3 rounded-2xl border border-slate-800 bg-slate-900/80 hover:bg-slate-900 text-slate-400 hover:text-slate-200 active:scale-[0.98] transition-all flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500"
          >
            <RotateCcw className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Toggle Aptica + Audio Soft */}
      <div className="w-full grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={handleClickHapticToggle}
          aria-pressed={hapticEnabled}
          className={`select-none min-h-[52px] px-3 rounded-2xl border transition-all active:scale-[0.985] flex items-center justify-between gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14b8a6] ${
            hapticEnabled
              ? 'border-[#14b8a6]/40 bg-[#14b8a6]/10'
              : 'border-slate-800/90 bg-slate-900/65 hover:border-slate-700'
          }`}
        >
          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono tracking-wider uppercase text-slate-200">
            <Vibrate className="w-3.5 h-3.5 text-[#14b8a6] shrink-0" />
            Aptica
          </span>
          <span
            className={`text-[11px] font-mono font-semibold uppercase ${
              hapticEnabled ? 'text-[#14b8a6]' : 'text-slate-500'
            }`}
          >
            {hapticEnabled ? 'ON' : 'OFF'}
          </span>
        </button>

        <button
          type="button"
          onClick={handleClickAudioToggle}
          aria-pressed={breathAudioEnabled}
          className={`select-none min-h-[52px] px-3 rounded-2xl border transition-all active:scale-[0.985] flex items-center justify-between gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38bdf8] ${
            breathAudioEnabled
              ? 'border-[#38bdf8]/40 bg-[#38bdf8]/10'
              : 'border-slate-800/90 bg-slate-900/65 hover:border-slate-700'
          }`}
        >
          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono tracking-wider uppercase text-slate-200">
            <Headphones className="w-3.5 h-3.5 text-[#38bdf8] shrink-0" />
            Audio Soft
          </span>
          <span
            className={`text-[11px] font-mono font-semibold uppercase ${
              breathAudioEnabled ? 'text-[#38bdf8]' : 'text-slate-500'
            }`}
          >
            {breathAudioEnabled ? 'ON' : 'OFF'}
          </span>
        </button>
      </div>

      {!supportsTimerVibration && (
        <p className="w-full text-xs text-slate-400 leading-relaxed px-1">
          Su iPhone/PC il sistema consente il feedback tattile sui tocchi, ma
          blocca la vibrazione automatica nei timer (usa Audio Soft per la guida
          ad occhi chiusi).
        </p>
      )}
    </div>
  );
}

function createShuffledGrid() {
  const nums = Array.from({ length: 16 }, (_, idx) => idx + 1);
  for (let i = nums.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [nums[i], nums[j]] = [nums[j], nums[i]];
  }
  return nums;
}

const STROOP_COLORS = [
  { id: 'azzurro', label: 'AZZURRO', hex: '#38bdf8' },
  { id: 'ambra', label: 'AMBRA', hex: '#f59e0b' },
  { id: 'viola', label: 'VIOLA', hex: '#a78bfa' },
  { id: 'bianco', label: 'BIANCO', hex: '#f8fafc' },
];

function createStroopStimulus(previous = null) {
  let word = STROOP_COLORS[0];
  let ink = STROOP_COLORS[1];

  for (let attempt = 0; attempt < 12; attempt += 1) {
    const wordIdx = Math.floor(Math.random() * STROOP_COLORS.length);
    const inkOptions = STROOP_COLORS.filter((_, idx) => idx !== wordIdx);
    const inkCandidate =
      inkOptions[Math.floor(Math.random() * inkOptions.length)];
    const wordCandidate = STROOP_COLORS[wordIdx];

    if (
      !previous ||
      wordCandidate.id !== previous.word.id ||
      inkCandidate.id !== previous.ink.id
    ) {
      word = wordCandidate;
      ink = inkCandidate;
      break;
    }
  }

  return { word, ink };
}

function FocusTool({ hapticEnabled }) {
  const [mode, setMode] = useState('grid');

  // Stato Griglia 1-16
  const [gridNumbers, setGridNumbers] = useState(() => createShuffledGrid());
  const [nextNumber, setNextNumber] = useState(1);
  const [gridStartAt, setGridStartAt] = useState(null);
  const [gridElapsedMs, setGridElapsedMs] = useState(0);
  const [gridCompleted, setGridCompleted] = useState(false);

  // Stato Colore Reale (Stroop)
  const [stimulus, setStimulus] = useState(() => createStroopStimulus());
  const [stroopScore, setStroopScore] = useState(0);

  useEffect(() => {
    if (!gridStartAt || gridCompleted) return undefined;

    const intervalId = window.setInterval(() => {
      setGridElapsedMs(Date.now() - gridStartAt);
    }, 100);

    return () => window.clearInterval(intervalId);
  }, [gridStartAt, gridCompleted]);

  const handleGridTap = (num) => {
    if (gridCompleted || num !== nextNumber) return;

    triggerTapHaptic(hapticEnabled);
    const now = Date.now();

    if (num === 1) {
      setGridStartAt(now);
      setGridElapsedMs(0);
    }

    if (num === 16) {
      if (gridStartAt) {
        setGridElapsedMs(now - gridStartAt);
      }
      setNextNumber(17);
      setGridCompleted(true);
      return;
    }

    setNextNumber(num + 1);
  };

  const handleNewGrid = () => {
    triggerTapHaptic(hapticEnabled);
    setGridNumbers(createShuffledGrid());
    setNextNumber(1);
    setGridStartAt(null);
    setGridElapsedMs(0);
    setGridCompleted(false);
  };

  const handleStroopTap = (colorId) => {
    if (colorId !== stimulus.ink.id) return;
    triggerTapHaptic(hapticEnabled);
    setStroopScore((prev) => prev + 1);
    setStimulus((prev) => createStroopStimulus(prev));
  };

  const formattedGridTime = (gridElapsedMs / 1000).toFixed(1);

  return (
    <div className="flex flex-col gap-3.5 pt-1">
      {/* Selettore rapido tra Griglia 1-16 e Colore Reale */}
      <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-slate-900/90 border border-slate-800/90">
        <button
          type="button"
          onClick={() => {
            triggerHaptic(6);
            setMode('grid');
          }}
          className={`select-none min-h-[52px] rounded-xl text-xs font-semibold tracking-wider uppercase transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14b8a6] ${
            mode === 'grid'
              ? 'bg-[#14b8a6]/16 text-[#14b8a6] border border-[#14b8a6]/35'
              : 'text-slate-400 hover:text-slate-200 border border-transparent'
          }`}
        >
          Griglia 1-16
        </button>
        <button
          type="button"
          onClick={() => {
            triggerHaptic(6);
            setMode('stroop');
          }}
          className={`select-none min-h-[52px] rounded-xl text-xs font-semibold tracking-wider uppercase transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38bdf8] ${
            mode === 'stroop'
              ? 'bg-[#38bdf8]/15 text-[#38bdf8] border border-[#38bdf8]/35'
              : 'text-slate-400 hover:text-slate-200 border border-transparent'
          }`}
        >
          Colore Reale
        </button>
      </div>

      {mode === 'grid' ? (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between px-3.5 py-2.5 rounded-2xl bg-slate-900/70 border border-slate-800/80">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                {gridCompleted ? 'Completata' : 'Prossimo:'}
              </span>
              {!gridCompleted && (
                <span className="text-lg font-mono font-bold text-[#14b8a6] tabular-nums">
                  {nextNumber}
                </span>
              )}
            </div>
            <span className="text-sm font-mono text-slate-200 tabular-nums">
              {formattedGridTime}s
            </span>
          </div>

          <div
            role="grid"
            aria-label="Griglia sequenziale da 1 a 16"
            className="grid grid-cols-4 gap-2"
          >
            {gridNumbers.map((num) => {
              const isDone = num < nextNumber;
              return (
                <button
                  key={num}
                  type="button"
                  onClick={() => handleGridTap(num)}
                  disabled={isDone}
                  className={`select-none min-h-[58px] rounded-2xl text-lg font-mono font-semibold tabular-nums transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14b8a6] ${
                    isDone
                      ? 'opacity-25 bg-slate-950/60 border border-slate-900 text-slate-500'
                      : 'bg-slate-900/90 border border-slate-800 text-slate-100 hover:border-[#14b8a6]/45 active:scale-[0.97]'
                  }`}
                >
                  {num}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleNewGrid}
            className={`select-none w-full min-h-[54px] px-4 rounded-2xl border text-xs font-semibold tracking-wider uppercase flex items-center justify-center gap-2 transition-all active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14b8a6] ${
              gridCompleted
                ? 'border-[#14b8a6]/45 bg-[#14b8a6]/16 text-[#14b8a6]'
                : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:text-slate-100'
            }`}
          >
            <Shuffle className="w-4 h-4" />
            {gridCompleted
              ? `Nuova Griglia (${formattedGridTime}s)`
              : 'Nuova Griglia'}
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-3.5">
          <div className="flex items-center justify-between px-3.5 py-2.5 rounded-2xl bg-slate-900/70 border border-slate-800/80">
            <span className="text-xs text-slate-400">
              Tocca il colore dell&apos;inchiostro
            </span>
            <span className="text-xs font-mono uppercase tracking-wider text-[#38bdf8] tabular-nums">
              Corrette: {stroopScore}
            </span>
          </div>

          <div className="min-h-[144px] rounded-3xl border border-slate-800/90 bg-slate-900/75 flex flex-col items-center justify-center px-4 select-none">
            <span
              style={{ color: stimulus.ink.hex }}
              className="text-4xl font-bold tracking-[0.14em] uppercase transition-opacity duration-150"
            >
              {stimulus.word.label}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {STROOP_COLORS.map((color) => (
              <button
                key={color.id}
                type="button"
                onClick={() => handleStroopTap(color.id)}
                className="select-none min-h-[60px] px-4 rounded-2xl border border-slate-800 bg-slate-900/90 hover:border-slate-700 active:scale-[0.98] transition-all duration-150 flex items-center justify-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38bdf8]"
              >
                <span
                  aria-hidden="true"
                  style={{ backgroundColor: color.hex }}
                  className="w-4 h-4 rounded-full shrink-0 border border-slate-950/40"
                />
                <span className="text-xs font-semibold tracking-[0.14em] uppercase text-slate-100">
                  {color.label}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

const SOMATIC_SWITCHES = [
  {
    id: 'cold',
    title: 'Freddo Rapido (20 sec)',
    description:
      "Acqua fredda o oggetto freddo su polsi, lati del collo o guance. Attiva all'istante il riflesso vagale e rallenta i battiti.",
  },
  {
    id: 'jaw',
    title: 'Sgancia Mascella e Lingua',
    description:
      'Stacca i denti, appoggia la lingua morbida in basso e abbassa le spalle. Allenta subito la chiusura della gola.',
  },
  {
    id: 'vision',
    title: 'Vista Periferica 180°',
    description:
      'Fissa un punto davanti a te e, senza muovere gli occhi, nota insieme i bordi destro e sinistro della stanza.',
  },
  {
    id: 'posture',
    title: 'Postura Aperta',
    description:
      "Schiena dritta o appoggiata indietro, piedi ben spinti a terra. Non piegarti in avanti per non comprimere l'addome.",
  },
];

function SwitchTool({ hapticEnabled }) {
  const [checkedMap, setCheckedMap] = useState({});

  const completedCount = Object.values(checkedMap).filter(Boolean).length;

  const toggleCard = (id) => {
    triggerTapHaptic(hapticEnabled);
    setCheckedMap((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const resetAll = () => {
    triggerTapHaptic(hapticEnabled);
    setCheckedMap({});
  };

  return (
    <div className="flex flex-col gap-3 pt-1">
      <div className="flex flex-col gap-2.5">
        {SOMATIC_SWITCHES.map((item) => {
          const isChecked = Boolean(checkedMap[item.id]);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => toggleCard(item.id)}
              aria-pressed={isChecked}
              className={`select-none w-full text-left min-h-[64px] p-3.5 rounded-2xl border transition-all duration-200 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14b8a6] ${
                isChecked
                  ? 'border-[#14b8a6]/45 bg-[#14b8a6]/10 opacity-85'
                  : 'border-slate-800/90 bg-slate-900/75 hover:border-slate-700'
              }`}
            >
              <div className="flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className={`mt-0.5 flex items-center justify-center w-6 h-6 rounded-lg border shrink-0 transition-colors duration-200 ${
                    isChecked
                      ? 'bg-[#14b8a6] border-[#14b8a6] text-slate-950'
                      : 'bg-slate-950/70 border-slate-700 text-transparent'
                  }`}
                >
                  <Check className="w-4 h-4" strokeWidth={2.6} />
                </span>
                <div className="min-w-0">
                  <h2
                    className={`text-sm font-semibold leading-snug ${
                      isChecked ? 'text-[#14b8a6]' : 'text-slate-100'
                    }`}
                  >
                    {item.title}
                  </h2>
                  <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={resetAll}
        className="select-none w-full min-h-[52px] px-4 rounded-2xl border border-slate-800 bg-slate-900/70 hover:border-slate-700 active:scale-[0.985] transition-all flex items-center justify-between text-xs font-mono tracking-wider uppercase text-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500"
      >
        <span className="inline-flex items-center gap-2">
          <RotateCcw className="w-4 h-4 text-slate-400" />
          Azzera spunte
        </span>
        <span className="text-[#14b8a6]">{completedCount}/4</span>
      </button>
    </div>
  );
}

const DEFAULT_CURVE_SEC = 180;
const SVG_W = 320;
const SVG_H = 136;
const PAD_L = 14;
const PAD_R = 14;
const PAD_T = 16;
const PAD_B = 22;

function curveIntensity(u) {
  const clamped = Math.max(0, Math.min(1, u));
  const peak = 0.16;
  const surge =
    clamped === 0
      ? 0
      : Math.pow(clamped / peak, 1.35) * Math.exp(1.35 * (1 - clamped / peak));
  const initialBase = 0.16 * Math.exp(-3.4 * clamped);
  return Math.min(1, initialBase + 0.84 * surge);
}

function getSvgPoint(u) {
  const plotW = SVG_W - PAD_L - PAD_R;
  const plotH = SVG_H - PAD_T - PAD_B;
  const x = PAD_L + Math.max(0, Math.min(1, u)) * plotW;
  const y = PAD_T + (1 - curveIntensity(u)) * plotH;
  return { x, y };
}

function formatClock(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function getCurveStage(elapsedSec, totalSec) {
  if (elapsedSec < 45) {
    return {
      badge: '0s – 45s · Picco',
      color: '#f59e0b',
      text: 'Fase di picco — Il corpo ha messo in pausa lo stomaco per dare energia ai muscoli. È un falso segnale meccanico, non un problema reale.',
    };
  }
  if (elapsedSec < 105) {
    return {
      badge: '45s – 105s · Metabolizzazione',
      color: '#38bdf8',
      text: "Metabolizzazione attiva — Senza nuovi allarmi, gli enzimi stanno già smaltendo l'adrenalina in circolo.",
    };
  }
  return {
    badge: `105s – ${totalSec}s · Discesa`,
    color: '#14b8a6',
    text: 'Discesa vagale — Il tono simpatico scende e la tensione interna inizia a sciogliersi.',
  };
}

function CurvaTool() {
  const [totalSec, setTotalSec] = useState(DEFAULT_CURVE_SEC);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [isRunning, setIsRunning] = useState(false);

  const lastTickRef = useRef(null);
  const totalSecRef = useRef(totalSec);
  const elapsedSecRef = useRef(elapsedSec);

  useEffect(() => {
    totalSecRef.current = totalSec;
  }, [totalSec]);

  useEffect(() => {
    if (!isRunning) {
      lastTickRef.current = null;
      return undefined;
    }

    let rafId = 0;

    const step = (now) => {
      if (lastTickRef.current === null) {
        lastTickRef.current = now;
      }
      const deltaSec = Math.min(0.15, (now - lastTickRef.current) / 1000);
      lastTickRef.current = now;

      const next = Math.min(totalSecRef.current, elapsedSecRef.current + deltaSec);
      elapsedSecRef.current = next;
      setElapsedSec(next);

      if (next >= totalSecRef.current) {
        setIsRunning(false);
        return;
      }

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);

    return () => {
      window.cancelAnimationFrame(rafId);
      lastTickRef.current = null;
    };
  }, [isRunning]);

  const fullPath = useMemo(() => {
    const steps = 84;
    const coords = [];
    for (let i = 0; i <= steps; i += 1) {
      const p = getSvgPoint(i / steps);
      coords.push(`${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`);
    }
    return coords.join(' ');
  }, []);

  const progress = Math.max(0, Math.min(1, elapsedSec / totalSec));
  const currentPoint = getSvgPoint(progress);
  const baselineY = SVG_H - PAD_B;

  const { activePath, activeAreaPath } = useMemo(() => {
    const steps = Math.max(2, Math.round(progress * 84));
    const points = [];
    for (let i = 0; i <= steps; i += 1) {
      const u = (i / steps) * progress;
      points.push(getSvgPoint(u));
    }
    const line = points
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');
    const first = points[0];
    const last = points[points.length - 1];
    const area = `${line} L ${last.x.toFixed(1)} ${baselineY.toFixed(1)} L ${first.x.toFixed(1)} ${baselineY.toFixed(1)} Z`;
    return { activePath: line, activeAreaPath: area };
  }, [progress, baselineY]);

  const stage = getCurveStage(elapsedSec, totalSec);
  const marker45X = PAD_L + Math.min(1, 45 / totalSec) * (SVG_W - PAD_L - PAD_R);
  const marker105X = PAD_L + Math.min(1, 105 / totalSec) * (SVG_W - PAD_L - PAD_R);
  const isCompleted = elapsedSec >= totalSec;

  const handleToggleRun = () => {
    triggerHaptic(8);
    if (isCompleted) {
      elapsedSecRef.current = 0;
      setElapsedSec(0);
      setIsRunning(true);
      return;
    }
    setIsRunning((prev) => !prev);
  };

  const handleRestart = () => {
    triggerHaptic(8);
    setIsRunning(false);
    totalSecRef.current = DEFAULT_CURVE_SEC;
    elapsedSecRef.current = 0;
    setTotalSec(DEFAULT_CURVE_SEC);
    setElapsedSec(0);
  };

  const handleExtend = () => {
    triggerHaptic(10);
    setTotalSec((prev) => {
      const next = prev + 90;
      totalSecRef.current = next;
      return next;
    });
    if (isCompleted) {
      setIsRunning(true);
    }
  };

  return (
    <div className="flex flex-col gap-3.5 pt-1">
      {/* Header stato temporale */}
      <div className="flex items-center justify-between px-3.5 py-2.5 rounded-2xl bg-slate-900/75 border border-slate-800/80">
        <span
          style={{ color: stage.color }}
          className="text-[11px] font-mono uppercase tracking-wider"
        >
          {stage.badge}
        </span>
        <span className="text-sm font-mono font-semibold text-slate-100 tabular-nums">
          {formatClock(elapsedSec)}{' '}
          <span className="text-slate-500">/ {formatClock(totalSec)}</span>
        </span>
      </div>

      {/* Grafico SVG curva fisiologica */}
      <div className="rounded-3xl border border-slate-800/90 bg-slate-900/75 px-3 pt-3 pb-2 select-none">
        <svg
          viewBox={`0 0 ${SVG_W} ${SVG_H}`}
          className="w-full h-auto overflow-visible"
          role="img"
          aria-label="Curva di smaltimento chimico nel tempo"
        >
          <defs>
            <linearGradient id="curveStrokeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#f59e0b" />
              <stop offset="48%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#14b8a6" />
            </linearGradient>
            <linearGradient id="curveFillGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#14b8a6" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#14b8a6" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Linea baseline */}
          <line
            x1={PAD_L}
            y1={baselineY}
            x2={SVG_W - PAD_R}
            y2={baselineY}
            stroke="#1e293b"
            strokeWidth="1"
            strokeDasharray="3 4"
          />

          {/* Marcatori discreti 45s e 105s */}
          <line
            x1={marker45X}
            y1={PAD_T}
            x2={marker45X}
            y2={baselineY}
            stroke="#334155"
            strokeOpacity="0.45"
            strokeWidth="1"
            strokeDasharray="2 4"
          />
          <line
            x1={marker105X}
            y1={PAD_T}
            x2={marker105X}
            y2={baselineY}
            stroke="#334155"
            strokeOpacity="0.45"
            strokeWidth="1"
            strokeDasharray="2 4"
          />

          {/* Traccia completa di riferimento */}
          <path
            d={fullPath}
            fill="none"
            stroke="#334155"
            strokeWidth="2.5"
            strokeLinecap="round"
          />

          {/* Area e linea attiva */}
          {progress > 0 && (
            <>
              <path d={activeAreaPath} fill="url(#curveFillGrad)" />
              <path
                d={activePath}
                fill="none"
                stroke="url(#curveStrokeGrad)"
                strokeWidth="3"
                strokeLinecap="round"
              />
            </>
          )}

          {/* Indicatore luminoso sulla curva */}
          <circle
            cx={currentPoint.x}
            cy={currentPoint.y}
            r="10"
            fill={stage.color}
            opacity="0.22"
          />
          <circle
            cx={currentPoint.x}
            cy={currentPoint.y}
            r="4.5"
            fill={stage.color}
            stroke="#020617"
            strokeWidth="1.5"
          />

          {/* Etichette discrete asse X */}
          <text
            x={PAD_L}
            y={SVG_H - 4}
            fill="#64748b"
            fontSize="9"
            fontFamily="ui-monospace, SFMono-Regular, monospace"
          >
            0s
          </text>
          <text
            x={marker45X}
            y={SVG_H - 4}
            textAnchor="middle"
            fill="#64748b"
            fontSize="9"
            fontFamily="ui-monospace, SFMono-Regular, monospace"
          >
            45s
          </text>
          <text
            x={marker105X}
            y={SVG_H - 4}
            textAnchor="middle"
            fill="#64748b"
            fontSize="9"
            fontFamily="ui-monospace, SFMono-Regular, monospace"
          >
            105s
          </text>
          <text
            x={SVG_W - PAD_R}
            y={SVG_H - 4}
            textAnchor="end"
            fill="#64748b"
            fontSize="9"
            fontFamily="ui-monospace, SFMono-Regular, monospace"
          >
            {totalSec}s
          </text>
        </svg>
      </div>

      {/* Messaggio dinamico fisiologico */}
      <div className="min-h-[88px] rounded-2xl p-3.5 border border-slate-800/90 bg-slate-900/65 flex items-center">
        <p className="text-xs sm:text-[13px] text-slate-200 leading-relaxed transition-opacity duration-300">
          {stage.text}
        </p>
      </div>

      {/* Controlli: Avvia / Pausa, Ricomincia, +90 sec */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={handleToggleRun}
          className="select-none min-h-[56px] px-4 rounded-2xl border border-[#14b8a6]/45 bg-[#14b8a6]/16 hover:bg-[#14b8a6]/24 active:scale-[0.985] transition-all flex items-center justify-center gap-2 text-xs font-semibold tracking-wider uppercase text-[#14b8a6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14b8a6]"
        >
          {isRunning ? (
            <>
              <Pause className="w-4 h-4" />
              Pausa
            </>
          ) : (
            <>
              <Play className="w-4 h-4" />
              {elapsedSec > 0 && !isCompleted ? 'Riprendi' : 'Avvia'}
            </>
          )}
        </button>

        <button
          type="button"
          onClick={handleRestart}
          className="select-none min-h-[56px] px-4 rounded-2xl border border-slate-800 bg-slate-900/80 hover:border-slate-700 active:scale-[0.985] transition-all flex items-center justify-center gap-2 text-xs font-semibold tracking-wider uppercase text-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500"
        >
          <RotateCcw className="w-4 h-4" />
          Ricomincia
        </button>
      </div>

      <button
        type="button"
        onClick={handleExtend}
        className="select-none w-full min-h-[52px] px-4 rounded-2xl border border-[#f59e0b]/35 bg-[#f59e0b]/10 hover:bg-[#f59e0b]/16 active:scale-[0.985] transition-all flex items-center justify-center gap-2 text-xs font-semibold tracking-wider uppercase text-[#f59e0b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f59e0b]"
      >
        <Plus className="w-4 h-4" />
        +90 sec (Onda lunga)
      </button>
    </div>
  );
}

export default function Level1Reset() {
  const [defaultTab, setDefaultTab] = useState(
    () => loadPrefs().defaultResetTab
  );
  const [activeTab, setActiveTab] = useState(() => loadPrefs().defaultResetTab);
  const [hapticEnabled, setHapticEnabled] = useState(
    () => loadPrefs().hapticEnabled
  );
  const [breathAudioEnabled, setBreathAudioEnabled] = useState(
    () => loadPrefs().breathAudioEnabled
  );
  const [pinNotice, setPinNotice] = useState(false);

  const noticeTimeoutRef = useRef(null);

  useEffect(() => {
    return () => {
      if (noticeTimeoutRef.current) {
        window.clearTimeout(noticeTimeoutRef.current);
      }
    };
  }, []);

  const handleSelectTab = (tabId) => {
    triggerTapHaptic(hapticEnabled);
    setActiveTab(tabId);
  };

  const handleToggleHaptic = () => {
    const nextValue = !hapticEnabled;
    const updated = savePrefs({ hapticEnabled: nextValue });
    setHapticEnabled(updated.hapticEnabled);
    if (nextValue) {
      triggerTapHaptic(true, [35, 50, 35]);
    }
  };

  const handleToggleAudio = () => {
    const nextValue = !breathAudioEnabled;
    const updated = savePrefs({ breathAudioEnabled: nextValue });
    setBreathAudioEnabled(updated.breathAudioEnabled);
    triggerTapHaptic(hapticEnabled);
  };

  const handlePinDefault = () => {
    triggerHaptic(10);
    const updated = savePrefs({ defaultResetTab: activeTab });
    setDefaultTab(updated.defaultResetTab);
    setPinNotice(true);
    if (noticeTimeoutRef.current) {
      window.clearTimeout(noticeTimeoutRef.current);
    }
    noticeTimeoutRef.current = window.setTimeout(() => {
      setPinNotice(false);
    }, 1800);
  };

  const isCurrentDefault = activeTab === defaultTab;

  return (
    <section
      aria-label="Modalità 01 — Reset Rapido"
      className="flex flex-col gap-3.5 pt-1 pb-2"
    >
      {/* Barra compatta a 4 tab + icona stella per salvare il tab predefinito */}
      <div className="flex items-center gap-1.5">
        <div
          role="tablist"
          aria-label="Strumenti Reset Rapido"
          className="flex-1 grid grid-cols-4 gap-1 p-1 rounded-2xl bg-slate-900/90 border border-slate-800/90"
        >
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleSelectTab(tab.id)}
                className={`select-none min-h-[52px] px-1 rounded-xl text-[11px] font-semibold tracking-wide transition-all duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14b8a6] ${
                  isActive
                    ? 'bg-[#14b8a6]/16 text-[#14b8a6] border border-[#14b8a6]/35'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handlePinDefault}
          aria-label={
            isCurrentDefault
              ? 'Strumento predefinito salvato'
              : 'Salva come strumento predefinito'
          }
          title={
            isCurrentDefault
              ? 'Strumento predefinito salvato'
              : 'Imposta questo tab come predefinito'
          }
          className={`select-none shrink-0 min-h-[58px] min-w-[52px] rounded-2xl border flex items-center justify-center transition-all duration-150 active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14b8a6] ${
            isCurrentDefault
              ? 'border-[#14b8a6]/45 bg-[#14b8a6]/14 text-[#14b8a6]'
              : 'border-slate-800/90 bg-slate-900/90 text-slate-400 hover:text-slate-200'
          }`}
        >
          <Star
            className="w-5 h-5"
            strokeWidth={1.9}
            fill={isCurrentDefault ? 'currentColor' : 'none'}
          />
        </button>
      </div>

      {/* Conferma discreta salvataggio predefinito */}
      {pinNotice && (
        <p
          role="status"
          className="text-center text-[11px] font-mono tracking-wider uppercase text-[#14b8a6] transition-opacity duration-200"
        >
          Predefinito salvato: {TABS.find((t) => t.id === defaultTab)?.label}
        </p>
      )}

      {/* Contenuto dello strumento attivo */}
      <div role="tabpanel">
        {activeTab === 'respiro' && (
          <RespiroTool
            hapticEnabled={hapticEnabled}
            breathAudioEnabled={breathAudioEnabled}
            onToggleHaptic={handleToggleHaptic}
            onToggleAudio={handleToggleAudio}
          />
        )}
        {activeTab === 'focus' && <FocusTool hapticEnabled={hapticEnabled} />}
        {activeTab === 'switch' && <SwitchTool hapticEnabled={hapticEnabled} />}
        {activeTab === 'curva' && <CurvaTool />}
      </div>
    </section>
  );
}
