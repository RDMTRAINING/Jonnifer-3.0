import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  Pin,
  Play,
  Pause,
  RotateCcw,
  Check,
  Vibrate,
  Headphones,
  Plus,
  Shuffle,
  Volume2,
  VolumeX,
  Eye,
  Hand,
  Sparkles,
} from 'lucide-react';
import { loadPrefs, savePrefs } from '../utils/storage';
import {
  supportsTimerVibration,
  triggerTapHaptic,
  triggerBreathPhaseHaptic,
  unlockAudioContext,
  triggerBreathAudioCue,
} from '../utils/haptics';

const TABS = [
  // Riga 1
  { id: 'breath', label: 'Respiro' },
  { id: 'focus', label: 'Focus' },
  { id: 'eyes', label: 'Occhi' },
  { id: 'grounding', label: '5-4-3-2-1' },
  // Riga 2
  { id: 'tapping', label: 'Ritmo' },
  { id: 'noise', label: 'Audio' },
  { id: 'switch', label: 'Switch' },
  { id: 'curve', label: 'Curva' },
];

// ============================================================================
// 1. RESPIRO — Sospiro Fisiologico 2+1 (9s)
// ============================================================================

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
    };
  }
  if (msInCycle < PHASE_2_END_MS) {
    const progress =
      (msInCycle - PHASE_1_END_MS) / (PHASE_2_END_MS - PHASE_1_END_MS);
    return {
      phaseKey: 'inhale2',
      label: '+ PICCOLO INSPIRO',
      accent: '#38bdf8',
      scale: 0.75 + 0.25 * easeInOutSine(progress),
    };
  }
  const progress =
    (msInCycle - PHASE_2_END_MS) / (CYCLE_DURATION_MS - PHASE_2_END_MS);
  return {
    phaseKey: 'exhale',
    label: 'LASCIA USCIRE DALLA BOCCA',
    accent: '#14b8a6',
    scale: 1.0 - 0.65 * easeInOutSine(progress),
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
    <div className="flex flex-col items-center gap-3 pt-0.5">
      <div className="w-full flex items-center justify-between gap-2 px-1 min-h-[26px]">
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

      <div className="relative flex items-center justify-center w-44 h-44 select-none">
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
          className="w-40 h-40 rounded-full bg-gradient-to-br from-[#14b8a6]/85 via-[#14b8a6]/50 to-[#38bdf8]/40 border border-[#14b8a6]/50 shadow-[0_0_44px_rgba(20,184,166,0.28)]"
        />
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <span className="text-[11px] font-mono tracking-[0.2em] uppercase text-slate-100/85">
            {isRunning ? '2 + 1' : hasStarted ? 'PAUSA' : '9 SEC'}
          </span>
        </div>
      </div>

      <p className="text-xs text-slate-400 text-center tracking-wide px-2">
        Mascella morbida • Non spingere con la pancia
      </p>

      <div className="w-full flex items-center gap-2.5">
        <button
          type="button"
          onClick={handleToggleRun}
          className="select-none flex-1 min-h-[54px] px-5 rounded-2xl border border-[#14b8a6]/45 bg-[#14b8a6]/16 hover:bg-[#14b8a6]/24 active:scale-[0.985] transition-all duration-150 flex items-center justify-center gap-2.5 text-sm font-semibold tracking-wider uppercase text-[#14b8a6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14b8a6]"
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
            className="select-none min-h-[54px] min-w-[54px] px-3 rounded-2xl border border-slate-800 bg-slate-900/80 hover:bg-slate-900 text-slate-400 hover:text-slate-200 active:scale-[0.98] transition-all flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500"
          >
            <RotateCcw className="w-5 h-5" />
          </button>
        )}
      </div>

      <div className="w-full grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={onToggleHaptic}
          aria-pressed={hapticEnabled}
          className={`select-none min-h-[50px] px-3 rounded-2xl border transition-all active:scale-[0.985] flex items-center justify-between gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14b8a6] ${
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
          className={`select-none min-h-[50px] px-3 rounded-2xl border transition-all active:scale-[0.985] flex items-center justify-between gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38bdf8] ${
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

// ============================================================================
// 2. FOCUS — Griglia 1-16 & Colore Reale (Stroop)
// ============================================================================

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

  const [gridNumbers, setGridNumbers] = useState(() => createShuffledGrid());
  const [nextNumber, setNextNumber] = useState(1);
  const [gridStartAt, setGridStartAt] = useState(null);
  const [gridElapsedMs, setGridElapsedMs] = useState(0);
  const [gridCompleted, setGridCompleted] = useState(false);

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
    <div className="flex flex-col gap-3 pt-0.5">
      <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-slate-900/90 border border-slate-800/90">
        <button
          type="button"
          onClick={() => {
            triggerTapHaptic(hapticEnabled);
            setMode('grid');
          }}
          className={`select-none min-h-[48px] rounded-xl text-xs font-semibold tracking-wider uppercase transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14b8a6] ${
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
            triggerTapHaptic(hapticEnabled);
            setMode('stroop');
          }}
          className={`select-none min-h-[48px] rounded-xl text-xs font-semibold tracking-wider uppercase transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38bdf8] ${
            mode === 'stroop'
              ? 'bg-[#38bdf8]/15 text-[#38bdf8] border border-[#38bdf8]/35'
              : 'text-slate-400 hover:text-slate-200 border border-transparent'
          }`}
        >
          Colore Reale
        </button>
      </div>

      {mode === 'grid' ? (
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between px-3.5 py-2 rounded-2xl bg-slate-900/70 border border-slate-800/80">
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
                  className={`select-none min-h-[54px] rounded-2xl text-lg font-mono font-semibold tabular-nums transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14b8a6] ${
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
            className={`select-none w-full min-h-[52px] px-4 rounded-2xl border text-xs font-semibold tracking-wider uppercase flex items-center justify-center gap-2 transition-all active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14b8a6] ${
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
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between px-3.5 py-2 rounded-2xl bg-slate-900/70 border border-slate-800/80">
            <span className="text-xs text-slate-400">
              Tocca il colore dell&apos;inchiostro
            </span>
            <span className="text-xs font-mono uppercase tracking-wider text-[#38bdf8] tabular-nums">
              Corrette: {stroopScore}
            </span>
          </div>

          <div className="min-h-[136px] rounded-3xl border border-slate-800/90 bg-slate-900/75 flex flex-col items-center justify-center px-4 select-none">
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
                className="select-none min-h-[58px] px-4 rounded-2xl border border-slate-800 bg-slate-900/90 hover:border-slate-700 active:scale-[0.98] transition-all duration-150 flex items-center justify-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38bdf8]"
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

// ============================================================================
// 3. OCCHI — Scanner Oculare Bilaterale + Cattura Visiva (60s)
// ============================================================================

const EYES_DURATION_SEC = 60;
const EYES_SPEEDS = {
  calm: { label: 'Calmo', cycleSec: 3.4 },
  medium: { label: 'Medio', cycleSec: 2.4 },
};

function EyesTool({ hapticEnabled }) {
  const [speedKey, setSpeedKey] = useState('calm');
  const [isRunning, setIsRunning] = useState(false);
  const [remainingSec, setRemainingSec] = useState(EYES_DURATION_SEC);
  const [isAmber, setIsAmber] = useState(false);
  const [hits, setHits] = useState(0);
  const [justCaught, setJustCaught] = useState(false);

  const trackRef = useRef(null);
  const sphereRef = useRef(null);
  const angleRef = useRef(Math.PI / 2); // parte al centro del binario
  const elapsedRef = useRef(0);
  const lastFrameRef = useRef(null);
  const speedRef = useRef(EYES_SPEEDS.calm.cycleSec);
  const nextAmberRef = useRef(4 + Math.random() * 2.5);
  const amberUntilRef = useRef(0);
  const isAmberRef = useRef(false);
  const amberCapturedRef = useRef(false);
  const caughtTimerRef = useRef(null);

  useEffect(() => {
    speedRef.current = EYES_SPEEDS[speedKey].cycleSec;
  }, [speedKey]);

  const positionSphere = useCallback((angle) => {
    const track = trackRef.current;
    const sphere = sphereRef.current;
    if (!track || !sphere) return;
    const padding = 24;
    const sphereSize = 36;
    const usableWidth = Math.max(0, track.clientWidth - padding * 2 - sphereSize);
    const xNorm = 0.5 - 0.5 * Math.cos(angle);
    const xPx = padding + xNorm * usableWidth;
    sphere.style.transform = `translate3d(${xPx.toFixed(2)}px, -50%, 0)`;
  }, []);

  useEffect(() => {
    positionSphere(angleRef.current);
    const handleResize = () => positionSphere(angleRef.current);
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      if (caughtTimerRef.current) window.clearTimeout(caughtTimerRef.current);
    };
  }, [positionSphere]);

  useEffect(() => {
    if (!isRunning) {
      lastFrameRef.current = null;
      return undefined;
    }

    let rafId = 0;

    const tick = (now) => {
      if (lastFrameRef.current === null) {
        lastFrameRef.current = now;
      }
      const deltaSec = Math.min(0.08, (now - lastFrameRef.current) / 1000);
      lastFrameRef.current = now;

      const nextElapsed = Math.min(
        EYES_DURATION_SEC,
        elapsedRef.current + deltaSec
      );
      elapsedRef.current = nextElapsed;

      const nextRemaining = Math.max(0, EYES_DURATION_SEC - nextElapsed);
      setRemainingSec((prev) =>
        Math.ceil(prev) !== Math.ceil(nextRemaining) ? nextRemaining : prev
      );

      angleRef.current += (deltaSec / speedRef.current) * Math.PI * 2;
      positionSphere(angleRef.current);

      // Impulso Ambra casuale ogni 4-7 secondi per 0.9s
      if (nextElapsed >= nextAmberRef.current && !isAmberRef.current) {
        isAmberRef.current = true;
        amberCapturedRef.current = false;
        amberUntilRef.current = nextElapsed + 0.9;
        nextAmberRef.current = amberUntilRef.current + 4 + Math.random() * 3;
        setIsAmber(true);
      } else if (isAmberRef.current && nextElapsed >= amberUntilRef.current) {
        isAmberRef.current = false;
        setIsAmber(false);
      }

      if (nextElapsed >= EYES_DURATION_SEC) {
        isAmberRef.current = false;
        setIsAmber(false);
        setIsRunning(false);
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      lastFrameRef.current = null;
    };
  }, [isRunning, positionSphere]);

  const handleToggleRun = () => {
    triggerTapHaptic(hapticEnabled);
    if (elapsedRef.current >= EYES_DURATION_SEC) {
      elapsedRef.current = 0;
      setRemainingSec(EYES_DURATION_SEC);
      setHits(0);
      nextAmberRef.current = 4 + Math.random() * 2.5;
      amberUntilRef.current = 0;
      isAmberRef.current = false;
      setIsAmber(false);
      setIsRunning(true);
      return;
    }
    setIsRunning((prev) => !prev);
  };

  const handleReset = () => {
    triggerTapHaptic(hapticEnabled);
    setIsRunning(false);
    elapsedRef.current = 0;
    angleRef.current = Math.PI / 2;
    nextAmberRef.current = 4 + Math.random() * 2.5;
    amberUntilRef.current = 0;
    isAmberRef.current = false;
    amberCapturedRef.current = false;
    setIsAmber(false);
    setRemainingSec(EYES_DURATION_SEC);
    setHits(0);
    positionSphere(angleRef.current);
  };

  const handleCatchAmber = () => {
    if (!isAmberRef.current || amberCapturedRef.current) return;
    amberCapturedRef.current = true;
    triggerTapHaptic(hapticEnabled, 30);
    setHits((prev) => prev + 1);
    setJustCaught(true);
    if (caughtTimerRef.current) window.clearTimeout(caughtTimerRef.current);
    caughtTimerRef.current = window.setTimeout(() => {
      setJustCaught(false);
    }, 500);
  };

  return (
    <div className="flex flex-col gap-3 pt-0.5">
      <div className="flex items-center justify-between gap-2 px-1">
        <p className="text-xs text-slate-300 flex items-center gap-1.5">
          <Eye className="w-3.5 h-3.5 text-[#14b8a6] shrink-0" />
          Testa ferma • Segui la sfera solo con gli occhi
        </p>
        <span className="shrink-0 text-xs font-mono font-semibold text-slate-200 tabular-nums">
          {Math.ceil(remainingSec)}s
        </span>
      </div>

      {/* Selettore velocità Calmo / Medio */}
      <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-slate-900/90 border border-slate-800/90">
        {Object.entries(EYES_SPEEDS).map(([key, cfg]) => {
          const active = speedKey === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => {
                triggerTapHaptic(hapticEnabled);
                setSpeedKey(key);
              }}
              aria-pressed={active}
              className={`select-none min-h-[44px] rounded-xl text-xs font-semibold tracking-wider uppercase transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14b8a6] ${
                active
                  ? 'bg-[#14b8a6]/16 text-[#14b8a6] border border-[#14b8a6]/35'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              {cfg.label}
            </button>
          );
        })}
      </div>

      {/* Binario orizzontale bilaterale */}
      <div
        ref={trackRef}
        aria-label="Binario di scorrimento oculare"
        className="relative w-full h-28 rounded-3xl border border-slate-800 bg-slate-900/80 overflow-hidden select-none"
      >
        <div
          aria-hidden="true"
          className="absolute left-6 right-6 top-1/2 -translate-y-1/2 h-[2px] bg-slate-800/90 rounded-full"
        />
        <div
          aria-hidden="true"
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[2px] h-5 bg-slate-800 rounded-full"
        />
        <div
          ref={sphereRef}
          aria-hidden="true"
          style={{
            top: '50%',
            left: '0px',
            willChange: 'transform',
          }}
          className={`absolute w-9 h-9 rounded-full transition-colors duration-150 ${
            isAmber
              ? 'bg-[#f59e0b] shadow-[0_0_28px_rgba(245,158,11,0.65)] ring-4 ring-[#f59e0b]/25'
              : 'bg-[#14b8a6] shadow-[0_0_24px_rgba(20,184,166,0.5)] ring-4 ring-[#14b8a6]/20'
          }`}
        />
      </div>

      {/* Pulsante grande Cattura Visiva */}
      <button
        type="button"
        onClick={handleCatchAmber}
        className={`select-none w-full min-h-[64px] px-4 rounded-2xl border transition-all duration-150 active:scale-[0.985] flex items-center justify-between gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f59e0b] ${
          justCaught
            ? 'border-[#14b8a6]/60 bg-[#14b8a6]/18 text-[#14b8a6]'
            : isAmber
              ? 'border-[#f59e0b]/70 bg-[#f59e0b]/20 text-[#fbbf24]'
              : 'border-slate-800 bg-slate-900/85 text-slate-200 hover:border-slate-700'
        }`}
      >
        <span className="text-xs sm:text-sm font-semibold tracking-wider uppercase">
          TOCCA QUANDO È AMBRA
        </span>
        <span className="shrink-0 px-2.5 py-1 rounded-xl bg-slate-950/80 border border-slate-800 text-[11px] font-mono text-slate-200 tabular-nums">
          Impulsi presi: {hits}
        </span>
      </button>

      {/* Controlli Avvia / Pausa / Reset */}
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={handleToggleRun}
          className="select-none flex-1 min-h-[54px] px-4 rounded-2xl border border-[#14b8a6]/45 bg-[#14b8a6]/16 hover:bg-[#14b8a6]/24 active:scale-[0.985] transition-all flex items-center justify-center gap-2 text-xs font-semibold tracking-wider uppercase text-[#14b8a6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14b8a6]"
        >
          {isRunning ? (
            <>
              <Pause className="w-4 h-4" />
              Pausa
            </>
          ) : (
            <>
              <Play className="w-4 h-4" />
              {remainingSec < EYES_DURATION_SEC && remainingSec > 0
                ? 'Riprendi'
                : 'Avvia 60s'}
            </>
          )}
        </button>

        <button
          type="button"
          onClick={handleReset}
          aria-label="Azzera scanner oculare"
          className="select-none min-h-[54px] min-w-[54px] rounded-2xl border border-slate-800 bg-slate-900/80 hover:border-slate-700 active:scale-[0.98] transition-all flex items-center justify-center text-slate-400 hover:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

// ============================================================================
// 4. 5-4-3-2-1 — Ancoraggio Sensoriale Esterno a Tap
// ============================================================================

const GROUNDING_STEPS = [
  {
    step: 5,
    title: '5 dettagli che VEDI',
    hint: 'Guardati intorno e tocca un cerchio per ogni oggetto reale che metti a fuoco',
  },
  {
    step: 4,
    title: '4 superfici che TOCCHI',
    hint: 'Nota consistenza e temperatura di 4 cose (vestiti, sedia, telefono, muro)',
  },
  {
    step: 3,
    title: '3 suoni ESTERNI',
    hint: 'Isola 3 rumori fuori da te, vicini o lontani',
  },
  {
    step: 2,
    title: '2 punti di ARIA o TEMPERATURA',
    hint: 'Aria fresca sul viso, sulle mani o nel respiro',
  },
  {
    step: 1,
    title: '1 appoggio SOLIDO',
    hint: 'Spingi forte entrambi i piedi a terra e tocca per chiudere',
  },
];

function GroundingTool({ hapticEnabled }) {
  const [stepIndex, setStepIndex] = useState(0);
  const [litByStep, setLitByStep] = useState({
    5: [],
    4: [],
    3: [],
    2: [],
    1: [],
  });
  const [completed, setCompleted] = useState(false);

  const advanceTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (advanceTimerRef.current) {
        window.clearTimeout(advanceTimerRef.current);
      }
    };
  }, []);

  const currentStep = GROUNDING_STEPS[stepIndex];
  const litCircles = litByStep[currentStep.step] || [];

  const handleSelectStep = (idx) => {
    if (advanceTimerRef.current) window.clearTimeout(advanceTimerRef.current);
    triggerTapHaptic(hapticEnabled);
    setCompleted(false);
    setStepIndex(idx);
  };

  const handleTapCircle = (circleIdx) => {
    const stepNum = currentStep.step;
    if (litCircles.includes(circleIdx)) return;

    triggerTapHaptic(hapticEnabled, 28);
    const nextLit = [...litCircles, circleIdx];
    setLitByStep((prev) => ({
      ...prev,
      [stepNum]: nextLit,
    }));

    if (nextLit.length >= stepNum) {
      if (advanceTimerRef.current) window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = window.setTimeout(() => {
        if (stepIndex < GROUNDING_STEPS.length - 1) {
          setStepIndex((prev) => prev + 1);
        } else {
          setCompleted(true);
        }
      }, 320);
    }
  };

  const handleRestart = () => {
    if (advanceTimerRef.current) window.clearTimeout(advanceTimerRef.current);
    triggerTapHaptic(hapticEnabled);
    setLitByStep({ 5: [], 4: [], 3: [], 2: [], 1: [] });
    setStepIndex(0);
    setCompleted(false);
  };

  return (
    <div className="flex flex-col gap-3.5 pt-0.5">
      {/* Indicatori 5 • 4 • 3 • 2 • 1 cliccabili */}
      <div className="grid grid-cols-5 gap-1.5">
        {GROUNDING_STEPS.map((item, idx) => {
          const isStepDone = (litByStep[item.step] || []).length >= item.step;
          const isActive = !completed && stepIndex === idx;
          return (
            <button
              key={item.step}
              type="button"
              onClick={() => handleSelectStep(idx)}
              aria-current={isActive ? 'step' : undefined}
              className={`select-none min-h-[44px] rounded-xl border text-xs font-mono font-bold transition-all active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14b8a6] ${
                isActive
                  ? 'border-[#14b8a6] bg-[#14b8a6]/20 text-[#14b8a6]'
                  : isStepDone
                    ? 'border-[#14b8a6]/35 bg-[#14b8a6]/10 text-[#2dd4bf]'
                    : 'border-slate-800 bg-slate-900/80 text-slate-400'
              }`}
            >
              {item.step}
            </button>
          );
        })}
      </div>

      {completed ? (
        <div className="rounded-3xl p-6 border border-[#14b8a6]/40 bg-slate-900/80 flex flex-col items-center text-center gap-4">
          <span className="flex items-center justify-center w-12 h-12 rounded-2xl bg-[#14b8a6]/15 border border-[#14b8a6]/35 text-[#14b8a6]">
            <Sparkles className="w-6 h-6" />
          </span>
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-slate-50">
              Sensori agganciati all&apos;esterno
            </h2>
            <p className="text-xs text-slate-400">
              Tutti i 5 canali esterni sono stati attivati.
            </p>
          </div>
          <button
            type="button"
            onClick={handleRestart}
            className="select-none w-full min-h-[54px] px-4 rounded-2xl border border-[#14b8a6]/45 bg-[#14b8a6]/16 hover:bg-[#14b8a6]/24 active:scale-[0.985] transition-all text-xs font-semibold tracking-wider uppercase text-[#14b8a6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14b8a6]"
          >
            Nuovo giro
          </button>
        </div>
      ) : (
        <div className="rounded-3xl p-5 border border-slate-800 bg-slate-900/80 flex flex-col items-center text-center gap-5">
          <div className="space-y-1.5">
            <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#14b8a6]">
              Step {currentStep.step} di 5
            </p>
            <h2 className="text-lg font-semibold text-slate-50">
              {currentStep.title}
            </h2>
            <p className="text-xs text-slate-400 leading-relaxed max-w-xs mx-auto">
              {currentStep.hint}
            </p>
          </div>

          {currentStep.step === 1 ? (
            <button
              type="button"
              onClick={() => handleTapCircle(0)}
              className={`select-none w-full min-h-[68px] px-5 rounded-2xl border text-sm font-semibold tracking-wider uppercase transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14b8a6] ${
                litCircles.includes(0)
                  ? 'border-[#14b8a6] bg-[#14b8a6]/25 text-[#14b8a6]'
                  : 'border-[#14b8a6]/45 bg-[#14b8a6]/12 text-slate-100 hover:bg-[#14b8a6]/20'
              }`}
            >
              Piedi saldi a terra · Chiudi
            </button>
          ) : (
            <div className="flex flex-wrap items-center justify-center gap-3 py-1">
              {Array.from({ length: currentStep.step }, (_, idx) => {
                const isLit = litCircles.includes(idx);
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleTapCircle(idx)}
                    aria-pressed={isLit}
                    aria-label={`Elemento ${idx + 1} di ${currentStep.step}`}
                    className={`select-none w-16 h-16 rounded-full border-2 flex items-center justify-center transition-all duration-200 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14b8a6] ${
                      isLit
                        ? 'border-[#14b8a6] bg-[#14b8a6]/25 text-[#14b8a6] shadow-[0_0_24px_rgba(20,184,166,0.3)]'
                        : 'border-slate-700 bg-slate-950/80 text-slate-400 hover:border-slate-500'
                    }`}
                  >
                    {isLit ? (
                      <Check className="w-6 h-6" strokeWidth={2.5} />
                    ) : (
                      <span className="text-sm font-mono font-semibold">
                        {idx + 1}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          <p className="text-[11px] font-mono text-slate-500 uppercase tracking-wider">
            {litCircles.length} / {currentStep.step} agganciati
          </p>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 5. RITMO — Tapping Alternato Decelerato 80 → 50 BPM (60s)
// ============================================================================

const TAPPING_DURATION_SEC = 60;
const TAPPING_START_BPM = 80;
const TAPPING_END_BPM = 50;

function TappingTool({ hapticEnabled }) {
  const [isRunning, setIsRunning] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [activeSide, setActiveSide] = useState('left');
  const [syncedTaps, setSyncedTaps] = useState(0);

  const elapsedRef = useRef(0);
  const beatPhaseRef = useRef(0);
  const sideRef = useRef('left');
  const tappedBeatRef = useRef(false);
  const lastFrameRef = useRef(null);

  useEffect(() => {
    if (!isRunning) {
      lastFrameRef.current = null;
      return undefined;
    }

    let rafId = 0;

    const tick = (now) => {
      if (lastFrameRef.current === null) {
        lastFrameRef.current = now;
      }
      const deltaSec = Math.min(0.1, (now - lastFrameRef.current) / 1000);
      lastFrameRef.current = now;

      const nextElapsed = Math.min(
        TAPPING_DURATION_SEC,
        elapsedRef.current + deltaSec
      );
      elapsedRef.current = nextElapsed;
      setElapsedSec(nextElapsed);

      const currentBpm =
        TAPPING_START_BPM -
        (TAPPING_START_BPM - TAPPING_END_BPM) *
          (nextElapsed / TAPPING_DURATION_SEC);

      beatPhaseRef.current += deltaSec * (currentBpm / 60);
      if (beatPhaseRef.current >= 1) {
        beatPhaseRef.current %= 1;
        const nextSide = sideRef.current === 'left' ? 'right' : 'left';
        sideRef.current = nextSide;
        tappedBeatRef.current = false;
        setActiveSide(nextSide);
      }

      if (nextElapsed >= TAPPING_DURATION_SEC) {
        setIsRunning(false);
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      lastFrameRef.current = null;
    };
  }, [isRunning]);

  const progress = Math.max(0, Math.min(1, elapsedSec / TAPPING_DURATION_SEC));
  const currentBpm = Math.round(
    TAPPING_START_BPM - (TAPPING_START_BPM - TAPPING_END_BPM) * progress
  );
  const remainingSec = Math.max(0, Math.ceil(TAPPING_DURATION_SEC - elapsedSec));

  const handlePadTap = (side) => {
    if (!isRunning || side !== sideRef.current) return;
    triggerTapHaptic(hapticEnabled, 25);
    if (!tappedBeatRef.current) {
      tappedBeatRef.current = true;
      setSyncedTaps((prev) => prev + 1);
    }
  };

  const handleToggleRun = () => {
    triggerTapHaptic(hapticEnabled);
    if (elapsedRef.current >= TAPPING_DURATION_SEC) {
      elapsedRef.current = 0;
      beatPhaseRef.current = 0;
      sideRef.current = 'left';
      tappedBeatRef.current = false;
      setElapsedSec(0);
      setActiveSide('left');
      setSyncedTaps(0);
      setIsRunning(true);
      return;
    }
    setIsRunning((prev) => !prev);
  };

  const handleReset = () => {
    triggerTapHaptic(hapticEnabled);
    setIsRunning(false);
    elapsedRef.current = 0;
    beatPhaseRef.current = 0;
    sideRef.current = 'left';
    tappedBeatRef.current = false;
    setElapsedSec(0);
    setActiveSide('left');
    setSyncedTaps(0);
  };

  return (
    <div className="flex flex-col gap-3 pt-0.5">
      {/* Readout BPM + Tempo + Tocchi */}
      <div className="rounded-2xl p-3.5 border border-slate-800 bg-slate-900/80 flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl font-mono font-bold text-[#14b8a6] tabular-nums">
              {currentBpm}
            </span>
            <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
              BPM
            </span>
          </div>
          <span className="text-xs font-mono text-slate-300 tabular-nums">
            Tocchi: {syncedTaps}
          </span>
          <span className="text-xs font-mono text-slate-400 tabular-nums">
            {remainingSec}s
          </span>
        </div>

        {/* Barra di discesa 80 → 50 BPM */}
        <div className="space-y-1">
          <div
            aria-hidden="true"
            className="w-full h-2 rounded-full bg-slate-950 border border-slate-800/80 overflow-hidden"
          >
            <div
              style={{ width: `${(progress * 100).toFixed(1)}%` }}
              className="h-full rounded-full bg-gradient-to-r from-[#38bdf8] to-[#14b8a6]"
            />
          </div>
          <div className="flex items-center justify-between text-[10px] font-mono text-slate-500">
            <span>80 BPM</span>
            <span>Decelerazione guidata</span>
            <span>50 BPM</span>
          </div>
        </div>
      </div>

      {/* Due grandi pad ergonomici SX e DX (min-h 104px) */}
      <div className="grid grid-cols-2 gap-3">
        {[
          { id: 'left', label: 'SX' },
          { id: 'right', label: 'DX' },
        ].map((pad) => {
          const isLit = isRunning && activeSide === pad.id;
          return (
            <button
              key={pad.id}
              type="button"
              onClick={() => handlePadTap(pad.id)}
              className={`select-none min-h-[112px] rounded-3xl border-2 flex flex-col items-center justify-center gap-1.5 transition-all duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14b8a6] ${
                isLit
                  ? 'border-[#14b8a6] bg-[#14b8a6]/22 text-[#14b8a6] shadow-[0_0_28px_rgba(20,184,166,0.24)]'
                  : 'border-slate-800 bg-slate-900/75 text-slate-500'
              }`}
            >
              <Hand className="w-5 h-5" />
              <span className="text-xl font-mono font-bold tracking-widest">
                {pad.label}
              </span>
            </button>
          );
        })}
      </div>

      <p className="text-xs text-slate-400 text-center px-2">
        Alterna pollice sinistro e destro seguendo il pad illuminato
      </p>

      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={handleToggleRun}
          className="select-none flex-1 min-h-[54px] px-4 rounded-2xl border border-[#14b8a6]/45 bg-[#14b8a6]/16 hover:bg-[#14b8a6]/24 active:scale-[0.985] transition-all flex items-center justify-center gap-2 text-xs font-semibold tracking-wider uppercase text-[#14b8a6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14b8a6]"
        >
          {isRunning ? (
            <>
              <Pause className="w-4 h-4" />
              Pausa
            </>
          ) : (
            <>
              <Play className="w-4 h-4" />
              {elapsedSec > 0 && elapsedSec < TAPPING_DURATION_SEC
                ? 'Riprendi'
                : 'Avvia'}
            </>
          )}
        </button>

        <button
          type="button"
          onClick={handleReset}
          className="select-none min-h-[54px] px-4 rounded-2xl border border-slate-800 bg-slate-900/80 hover:border-slate-700 active:scale-[0.985] transition-all flex items-center justify-center gap-1.5 text-xs font-semibold tracking-wider uppercase text-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500"
        >
          <RotateCcw className="w-4 h-4" />
          Reset
        </button>
      </div>
    </div>
  );
}

// ============================================================================
// 6. AUDIO — Scudo Acustico Brown Noise Web Audio
// ============================================================================

const NOISE_FILTERS = [
  { id: 'deep', label: 'Profondo 420Hz', freq: 420 },
  { id: 'soft', label: 'Morbido 720Hz', freq: 720 },
];

const NOISE_TIMERS = [
  { id: 'continuous', label: 'Continuo', seconds: 0 },
  { id: '2m', label: '2 min', seconds: 120 },
  { id: '5m', label: '5 min', seconds: 300 },
];

function createBrownNoiseBuffer(ctx) {
  const durationSec = 4;
  const sampleRate = ctx.sampleRate || 44100;
  const length = sampleRate * durationSec;
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);

  let lastOut = 0;
  for (let i = 0; i < length; i += 1) {
    const white = Math.random() * 2 - 1;
    lastOut = (lastOut + 0.02 * white) / 1.02;
    data[i] = Math.max(-0.92, Math.min(0.92, lastOut * 3.4));
  }

  // Crossfade morbido sui bordi del buffer per loop continuo senza click
  const fadeSamples = Math.min(2048, Math.floor(length / 10));
  for (let i = 0; i < fadeSamples; i += 1) {
    const ratio = i / fadeSamples;
    const endIdx = length - fadeSamples + i;
    data[endIdx] = data[endIdx] * (1 - ratio) + data[i] * ratio;
  }

  return buffer;
}

function volumePercentToGain(percent) {
  const clamped = Math.max(10, Math.min(100, percent));
  return Math.max(0.01, (clamped / 100) * 0.55);
}

function NoiseTool({ hapticEnabled }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [filterId, setFilterId] = useState('deep');
  const [volume, setVolume] = useState(45);
  const [timerId, setTimerId] = useState('continuous');
  const [remainingSec, setRemainingSec] = useState(0);

  const audioCtxRef = useRef(null);
  const bufferRef = useRef(null);
  const sourceRef = useRef(null);
  const filterRef = useRef(null);
  const gainRef = useRef(null);
  const stopTimeoutRef = useRef(null);
  const countdownIntervalRef = useRef(null);

  const disconnectNodesImmediate = useCallback(() => {
    if (stopTimeoutRef.current) {
      window.clearTimeout(stopTimeoutRef.current);
      stopTimeoutRef.current = null;
    }
    try {
      if (sourceRef.current) {
        sourceRef.current.stop();
        sourceRef.current.disconnect();
      }
    } catch {
      // Ignora se già fermato
    }
    try {
      if (filterRef.current) filterRef.current.disconnect();
    } catch {
      // No-op
    }
    try {
      if (gainRef.current) gainRef.current.disconnect();
    } catch {
      // No-op
    }
    sourceRef.current = null;
    filterRef.current = null;
    gainRef.current = null;
  }, []);

  const stopNoiseSmooth = useCallback(() => {
    if (countdownIntervalRef.current) {
      window.clearInterval(countdownIntervalRef.current);
      countdownIntervalRef.current = null;
    }

    const ctx = audioCtxRef.current;
    const gain = gainRef.current;

    if (ctx && gain) {
      try {
        const now = ctx.currentTime;
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);

        if (stopTimeoutRef.current) window.clearTimeout(stopTimeoutRef.current);
        stopTimeoutRef.current = window.setTimeout(() => {
          disconnectNodesImmediate();
        }, 430);
      } catch {
        disconnectNodesImmediate();
      }
    } else {
      disconnectNodesImmediate();
    }

    setIsPlaying(false);
    setRemainingSec(0);
  }, [disconnectNodesImmediate]);

  // Pulizia garantita cambiando tab o uscendo da Level1Reset
  useEffect(() => {
    return () => {
      if (countdownIntervalRef.current) {
        window.clearInterval(countdownIntervalRef.current);
        countdownIntervalRef.current = null;
      }
      disconnectNodesImmediate();
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
      bufferRef.current = null;
    };
  }, [disconnectNodesImmediate]);

  const startNoise = () => {
    if (typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    disconnectNodesImmediate();

    if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
      audioCtxRef.current = new AudioCtx();
    }
    const ctx = audioCtxRef.current;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    if (!bufferRef.current) {
      bufferRef.current = createBrownNoiseBuffer(ctx);
    }

    const selectedFilter =
      NOISE_FILTERS.find((f) => f.id === filterId) || NOISE_FILTERS[0];

    const source = ctx.createBufferSource();
    source.buffer = bufferRef.current;
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(selectedFilter.freq, ctx.currentTime);
    filter.Q.setValueAtTime(0.7, ctx.currentTime);

    const gain = ctx.createGain();
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(
      volumePercentToGain(volume),
      now + 0.4
    );

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start(now);

    sourceRef.current = source;
    filterRef.current = filter;
    gainRef.current = gain;

    const timerConfig =
      NOISE_TIMERS.find((t) => t.id === timerId) || NOISE_TIMERS[0];

    if (countdownIntervalRef.current) {
      window.clearInterval(countdownIntervalRef.current);
      countdownIntervalRef.current = null;
    }

    if (timerConfig.seconds > 0) {
      const endAt = Date.now() + timerConfig.seconds * 1000;
      setRemainingSec(timerConfig.seconds);
      countdownIntervalRef.current = window.setInterval(() => {
        const left = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
        setRemainingSec(left);
        if (left <= 0) {
          stopNoiseSmooth();
        }
      }, 250);
    } else {
      setRemainingSec(0);
    }

    setIsPlaying(true);
  };

  const handleTogglePlay = () => {
    triggerTapHaptic(hapticEnabled);
    if (isPlaying) {
      stopNoiseSmooth();
    } else {
      startNoise();
    }
  };

  const handleFilterChange = (id) => {
    triggerTapHaptic(hapticEnabled);
    setFilterId(id);
    const cfg = NOISE_FILTERS.find((f) => f.id === id);
    if (cfg && filterRef.current && audioCtxRef.current) {
      try {
        filterRef.current.frequency.setTargetAtTime(
          cfg.freq,
          audioCtxRef.current.currentTime,
          0.08
        );
      } catch {
        // No-op
      }
    }
  };

  const handleVolumeChange = (nextVol) => {
    setVolume(nextVol);
    if (gainRef.current && audioCtxRef.current && isPlaying) {
      try {
        gainRef.current.gain.setTargetAtTime(
          volumePercentToGain(nextVol),
          audioCtxRef.current.currentTime,
          0.05
        );
      } catch {
        // No-op
      }
    }
  };

  const handleTimerChange = (id) => {
    triggerTapHaptic(hapticEnabled);
    setTimerId(id);
    if (!isPlaying) return;

    if (countdownIntervalRef.current) {
      window.clearInterval(countdownIntervalRef.current);
      countdownIntervalRef.current = null;
    }

    const cfg = NOISE_TIMERS.find((t) => t.id === id) || NOISE_TIMERS[0];
    if (cfg.seconds > 0) {
      const endAt = Date.now() + cfg.seconds * 1000;
      setRemainingSec(cfg.seconds);
      countdownIntervalRef.current = window.setInterval(() => {
        const left = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
        setRemainingSec(left);
        if (left <= 0) {
          stopNoiseSmooth();
        }
      }, 250);
    } else {
      setRemainingSec(0);
    }
  };

  return (
    <div className="flex flex-col gap-3 pt-0.5">
      {/* Pulsante principale Scudo Acustico */}
      <button
        type="button"
        onClick={handleTogglePlay}
        className={`select-none w-full min-h-[64px] px-5 rounded-2xl border transition-all duration-200 active:scale-[0.985] flex items-center justify-center gap-3 text-sm font-semibold tracking-wider uppercase focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14b8a6] ${
          isPlaying
            ? 'border-[#14b8a6] bg-[#14b8a6]/22 text-[#14b8a6] shadow-[0_0_28px_rgba(20,184,166,0.2)]'
            : 'border-[#14b8a6]/40 bg-slate-900/85 text-slate-100 hover:border-[#14b8a6]/65'
        }`}
      >
        {isPlaying ? (
          <>
            <VolumeX className="w-5 h-5" />
            Ferma Scudo Acustico
          </>
        ) : (
          <>
            <Volume2 className="w-5 h-5 text-[#14b8a6]" />
            Attiva Scudo Acustico
          </>
        )}
      </button>

      {/* Filtro Lowpass: Profondo 420Hz / Morbido 720Hz */}
      <div className="rounded-2xl p-3.5 border border-slate-800 bg-slate-900/80 flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-2">
          {NOISE_FILTERS.map((f) => {
            const active = filterId === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => handleFilterChange(f.id)}
                aria-pressed={active}
                className={`select-none min-h-[48px] px-2 rounded-xl border text-xs font-semibold tracking-wide transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14b8a6] ${
                  active
                    ? 'border-[#14b8a6]/50 bg-[#14b8a6]/16 text-[#14b8a6]'
                    : 'border-slate-800 bg-slate-950/75 text-slate-400 hover:text-slate-200'
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>

        {/* Slider Volume 10% - 100% */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-mono">
            <label htmlFor="brown-noise-volume" className="text-slate-400 uppercase tracking-wider">
              Volume
            </label>
            <span className="text-[#14b8a6] font-semibold tabular-nums">
              {volume}%
            </span>
          </div>
          <input
            id="brown-noise-volume"
            type="range"
            min={10}
            max={100}
            step={1}
            value={volume}
            onChange={(e) => handleVolumeChange(Number(e.target.value))}
            className="w-full h-2.5 rounded-full accent-[#14b8a6] bg-slate-950 cursor-pointer"
          />
        </div>

        {/* Timer spegnimento automatico */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-mono">
            <span className="text-slate-400 uppercase tracking-wider">
              Spegnimento automatico
            </span>
            {isPlaying && remainingSec > 0 && (
              <span className="text-[#38bdf8] tabular-nums">
                {formatClock(remainingSec)}
              </span>
            )}
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {NOISE_TIMERS.map((t) => {
              const active = timerId === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleTimerChange(t.id)}
                  aria-pressed={active}
                  className={`select-none min-h-[44px] rounded-xl border text-xs font-semibold transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14b8a6] ${
                    active
                      ? 'border-[#38bdf8]/45 bg-[#38bdf8]/15 text-[#38bdf8]'
                      : 'border-slate-800 bg-slate-950/75 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <p className="text-xs text-slate-400 text-center px-2">
        Ideale con cuffie per isolare i rumori esterni
      </p>
    </div>
  );
}

// ============================================================================
// 7. SWITCH — 10 Azioni Somatiche con Obiettivo "Scegline 3"
// ============================================================================

const SOMATIC_SWITCHES = [
  {
    id: 'cold',
    title: 'Freddo Rapido (20 sec)',
    description:
      'Acqua fredda o oggetto fresco su polsi, lati del collo o guance. Attiva il freno vagale.',
  },
  {
    id: 'p6',
    title: 'Punto P6 sul Polso',
    description:
      'Premi deciso col pollice 3 dita sotto la piega interna del polso, tra i due tendini, per 20 secondi.',
  },
  {
    id: 'jaw',
    title: 'Sgancia Mascella e Lingua',
    description:
      'Stacca i denti, appoggia la lingua morbida in basso e abbassa le spalle. Allenta subito la gola.',
  },
  {
    id: 'vision',
    title: 'Vista Periferica 180°',
    description:
      'Fissa un punto avanti e nota insieme i bordi destro e sinistro dello spazio senza muovere gli occhi.',
  },
  {
    id: 'posture',
    title: 'Postura Aperta',
    description:
      "Schiena dritta o appoggiata indietro, piedi a terra. Non piegarti in avanti sull'addome.",
  },
  {
    id: 'legs',
    title: 'Scarico Gambe (7 sec)',
    description:
      'Spingi con forza i piedi contro il pavimento per 7 secondi, poi rilascia di colpo per scaricare adrenalina.',
  },
  {
    id: 'scent',
    title: 'Reset Olfattivo / Aria',
    description:
      'Annusa menta forte, agrumi o aria fresca esterna per interrompere il focus interno.',
  },
  {
    id: 'hum',
    title: 'Vibrazione Vocale (10 sec)',
    description:
      "Emetti un 'mmm' grave a labbra chiuse per 10 secondi: la vibrazione stimola direttamente il nervo vago.",
  },
  {
    id: 'lips',
    title: 'Inumidisci Solo le Labbra',
    description:
      'Bagna le labbra o usa una mentina/ghiaccio evitando sorsi grandi tutti insieme.',
  },
  {
    id: 'thermal',
    title: 'Ancoraggio Termico Solido',
    description:
      'Tocca una superficie fredda o metallica (banco, chiavi, parete) concentrandoti solo sulla temperatura per 15s.',
  },
];

function SwitchTool({ hapticEnabled }) {
  const [checkedMap, setCheckedMap] = useState({});

  const completedCount = Object.values(checkedMap).filter(Boolean).length;
  const clampedGoal = Math.min(3, completedCount);
  const goalReached = completedCount >= 3;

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
    <div className="flex flex-col gap-3 pt-0.5">
      {/* Barra di stato fissa in cima allo strumento */}
      <div
        className={`sticky top-[64px] z-20 rounded-2xl p-3 border backdrop-blur-md transition-colors duration-200 ${
          goalReached
            ? 'border-[#14b8a6]/55 bg-slate-950/95 shadow-[0_6px_24px_-10px_rgba(20,184,166,0.35)]'
            : 'border-slate-800 bg-slate-950/92'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            {goalReached ? (
              <p className="text-xs font-semibold text-[#14b8a6] leading-snug">
                3/3 Reset Somatico Completato!
              </p>
            ) : (
              <p className="text-xs font-medium text-slate-200 leading-snug">
                Scegline 3 adatte a dove sei ora
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[11px] font-mono font-semibold text-[#14b8a6] tabular-nums">
              {completedCount}/3
            </span>
            <button
              type="button"
              onClick={resetAll}
              className="select-none min-h-[36px] px-2.5 rounded-xl border border-slate-800 bg-slate-900 hover:border-slate-700 active:scale-[0.97] transition-all text-[11px] font-mono uppercase tracking-wider text-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14b8a6]"
            >
              Azzera
            </button>
          </div>
        </div>

        {/* Indicatore visivo a 3 tacche */}
        <div aria-hidden="true" className="grid grid-cols-3 gap-1.5 mt-2.5">
          {[1, 2, 3].map((step) => (
            <div
              key={step}
              className={`h-1.5 rounded-full transition-colors duration-200 ${
                clampedGoal >= step ? 'bg-[#14b8a6]' : 'bg-slate-800'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Lista 10 card tattili spuntabili */}
      <div className="flex flex-col gap-2">
        {SOMATIC_SWITCHES.map((item, idx) => {
          const isChecked = Boolean(checkedMap[item.id]);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => toggleCard(item.id)}
              aria-pressed={isChecked}
              className={`select-none w-full text-left min-h-[60px] p-3.5 rounded-2xl border transition-all duration-200 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14b8a6] ${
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
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <h2
                      className={`text-sm font-semibold leading-snug ${
                        isChecked ? 'text-[#14b8a6]' : 'text-slate-100'
                      }`}
                    >
                      {item.title}
                    </h2>
                    <span className="text-[10px] font-mono text-slate-500 shrink-0">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================================
// 8. CURVA — Smaltimento Chimico (180s + 90s)
// ============================================================================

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

function CurvaTool({ hapticEnabled }) {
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

      const next = Math.min(
        totalSecRef.current,
        elapsedSecRef.current + deltaSec
      );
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
      .map(
        (p, idx) =>
          `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`
      )
      .join(' ');
    const first = points[0];
    const last = points[points.length - 1];
    const area = `${line} L ${last.x.toFixed(1)} ${baselineY.toFixed(1)} L ${first.x.toFixed(1)} ${baselineY.toFixed(1)} Z`;
    return { activePath: line, activeAreaPath: area };
  }, [progress, baselineY]);

  const stage = getCurveStage(elapsedSec, totalSec);
  const marker45X =
    PAD_L + Math.min(1, 45 / totalSec) * (SVG_W - PAD_L - PAD_R);
  const marker105X =
    PAD_L + Math.min(1, 105 / totalSec) * (SVG_W - PAD_L - PAD_R);
  const isCompleted = elapsedSec >= totalSec;

  const handleToggleRun = () => {
    triggerTapHaptic(hapticEnabled);
    if (isCompleted) {
      elapsedSecRef.current = 0;
      setElapsedSec(0);
      setIsRunning(true);
      return;
    }
    setIsRunning((prev) => !prev);
  };

  const handleRestart = () => {
    triggerTapHaptic(hapticEnabled);
    setIsRunning(false);
    totalSecRef.current = DEFAULT_CURVE_SEC;
    elapsedSecRef.current = 0;
    setTotalSec(DEFAULT_CURVE_SEC);
    setElapsedSec(0);
  };

  const handleExtend = () => {
    triggerTapHaptic(hapticEnabled, 30);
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
    <div className="flex flex-col gap-3 pt-0.5">
      <div className="flex items-center justify-between px-3.5 py-2 rounded-2xl bg-slate-900/75 border border-slate-800/80">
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

      <div className="rounded-3xl border border-slate-800/90 bg-slate-900/75 px-3 pt-3 pb-2 select-none">
        <svg
          viewBox={`0 0 ${SVG_W} ${SVG_H}`}
          className="w-full h-auto overflow-visible"
          role="img"
          aria-label="Curva di smaltimento chimico nel tempo"
        >
          <defs>
            <linearGradient
              id="curveStrokeGrad"
              x1="0%"
              y1="0%"
              x2="100%"
              y2="0%"
            >
              <stop offset="0%" stopColor="#f59e0b" />
              <stop offset="48%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#14b8a6" />
            </linearGradient>
            <linearGradient
              id="curveFillGrad"
              x1="0%"
              y1="0%"
              x2="0%"
              y2="100%"
            >
              <stop offset="0%" stopColor="#14b8a6" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#14b8a6" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          <line
            x1={PAD_L}
            y1={baselineY}
            x2={SVG_W - PAD_R}
            y2={baselineY}
            stroke="#1e293b"
            strokeWidth="1"
            strokeDasharray="3 4"
          />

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

          <path
            d={fullPath}
            fill="none"
            stroke="#334155"
            strokeWidth="2.5"
            strokeLinecap="round"
          />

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

      <div className="min-h-[82px] rounded-2xl p-3.5 border border-slate-800/90 bg-slate-900/65 flex items-center">
        <p className="text-xs sm:text-[13px] text-slate-200 leading-relaxed transition-opacity duration-300">
          {stage.text}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={handleToggleRun}
          className="select-none min-h-[54px] px-4 rounded-2xl border border-[#14b8a6]/45 bg-[#14b8a6]/16 hover:bg-[#14b8a6]/24 active:scale-[0.985] transition-all flex items-center justify-center gap-2 text-xs font-semibold tracking-wider uppercase text-[#14b8a6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14b8a6]"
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
          className="select-none min-h-[54px] px-4 rounded-2xl border border-slate-800 bg-slate-900/80 hover:border-slate-700 active:scale-[0.985] transition-all flex items-center justify-center gap-2 text-xs font-semibold tracking-wider uppercase text-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500"
        >
          <RotateCcw className="w-4 h-4" />
          Ricomincia
        </button>
      </div>

      <button
        type="button"
        onClick={handleExtend}
        className="select-none w-full min-h-[50px] px-4 rounded-2xl border border-[#f59e0b]/35 bg-[#f59e0b]/10 hover:bg-[#f59e0b]/16 active:scale-[0.985] transition-all flex items-center justify-center gap-2 text-xs font-semibold tracking-wider uppercase text-[#f59e0b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f59e0b]"
      >
        <Plus className="w-4 h-4" />
        +90 sec (Onda lunga)
      </button>
    </div>
  );
}

// ============================================================================
// CONTENITORE PRINCIPALE — LEVEL 1 RESET RAPIDO (8 STRUMENTI, GRIGLIA 2x4)
// ============================================================================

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

  const handlePinDefault = () => {
    triggerTapHaptic(hapticEnabled, 30);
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

  const isCurrentDefault = activeTab === defaultTab;

  return (
    <section
      aria-label="Modalità 01 — Reset Rapido"
      className="flex flex-col gap-3 pt-0.5 pb-2"
    >
      {/* Riga titolo compatta + pulsante "Fissa come tab iniziale" */}
      <div className="flex items-center justify-between gap-2 px-0.5">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[11px] font-mono font-semibold uppercase tracking-[0.18em] text-[#14b8a6]">
            Reset Rapido
          </span>
          {pinNotice && (
            <span
              role="status"
              className="text-[10px] font-mono uppercase tracking-wider text-teal-300 truncate"
            >
              · Predefinito salvato
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handlePinDefault}
          aria-label={
            isCurrentDefault
              ? 'Tab salvato come predefinito'
              : 'Fissa come tab iniziale'
          }
          title="Fissa come tab iniziale"
          className={`select-none inline-flex items-center gap-1.5 min-h-[36px] px-2.5 rounded-xl border text-[10px] font-mono uppercase tracking-wider transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14b8a6] ${
            isCurrentDefault
              ? 'border-teal-400/50 bg-teal-500/15 text-teal-300'
              : 'border-slate-800 bg-slate-900/80 text-slate-400 hover:text-slate-200'
          }`}
        >
          <Pin
            className="w-3.5 h-3.5 shrink-0"
            fill={isCurrentDefault ? 'currentColor' : 'none'}
          />
          <span>{isCurrentDefault ? 'Predefinito' : 'Fissa avvio'}</span>
        </button>
      </div>

      {/* Menu compatto a due righe (Griglia 2x4 = 8 pulsanti simmetrici) */}
      <div
        role="tablist"
        aria-label="Strumenti Reset Rapido"
        className="grid grid-cols-4 gap-1.5"
      >
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          const isDefault = defaultTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => handleSelectTab(tab.id)}
              className={`relative min-h-[42px] py-1.5 px-1 rounded-xl text-[11px] font-semibold select-none flex flex-col items-center justify-center gap-0.5 border transition-all duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 ${
                isActive
                  ? 'bg-teal-500/20 border-teal-400 text-teal-300'
                  : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              <span className="leading-none truncate max-w-full">
                {tab.label}
              </span>
              {isDefault && (
                <span
                  aria-hidden="true"
                  className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-teal-400"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Contenuto dello strumento attivo (smontando il precedente per pulizia totale) */}
      <div role="tabpanel">
        {activeTab === 'breath' && (
          <RespiroTool
            hapticEnabled={hapticEnabled}
            breathAudioEnabled={breathAudioEnabled}
            onToggleHaptic={handleToggleHaptic}
            onToggleAudio={handleToggleAudio}
          />
        )}
        {activeTab === 'focus' && <FocusTool hapticEnabled={hapticEnabled} />}
        {activeTab === 'eyes' && <EyesTool hapticEnabled={hapticEnabled} />}
        {activeTab === 'grounding' && (
          <GroundingTool hapticEnabled={hapticEnabled} />
        )}
        {activeTab === 'tapping' && (
          <TappingTool hapticEnabled={hapticEnabled} />
        )}
        {activeTab === 'noise' && <NoiseTool hapticEnabled={hapticEnabled} />}
        {activeTab === 'switch' && <SwitchTool hapticEnabled={hapticEnabled} />}
        {activeTab === 'curve' && <CurvaTool hapticEnabled={hapticEnabled} />}
      </div>
    </section>
  );
}
