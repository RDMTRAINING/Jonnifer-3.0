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
  Dumbbell,
  Train,
  Sunrise,
  Pizza,
  Activity,
  Compass,
  ArrowRight,
  Trophy,
  Zap,
  X,
} from 'lucide-react';
import { loadPrefs } from '../utils/storage';
import {
  triggerTapHaptic,
  unlockIOSAudio,
  triggerBreathPhaseHaptic,
  triggerBreathAudioCue,
  startSilentPlaybackKeepAlive,
  stopSilentPlaybackKeepAlive,
} from '../utils/haptics';
import useWakeLock from '../utils/useWakeLock';

const WAVE_TABS = [
  { id: 'sintomi', label: 'Sintomi' },
  { id: 'filtro', label: 'Filtro' },
  { id: 'scenari', label: 'Scenari' },
  { id: 'antiloop', label: 'Anti-Loop' },
];

function tapHaptic(pattern = 25) {
  const { hapticEnabled } = loadPrefs();
  triggerTapHaptic(hapticEnabled, pattern);
}

// ============================================================================
// 1. TAB SINTOMI — 12 Segnali Fisiologici Reali (2 Gruppi da 6)
// ============================================================================

const SYMPTOM_GROUPS = [
  { id: 'stomach', label: 'Stomaco & Gola (6)' },
  { id: 'body', label: 'Corpo & Testa (6)' },
];

const SYMPTOMS_BY_GROUP = {
  stomach: [
    {
      id: 'nausea',
      label: 'Sensazione di vomitare / Nausea',
      flash: 'NAUSEA ELETTRICA · SCHIENA DRITTA · FOCUS FUORI',
      mechanics:
        "La centralina d'allarme rilascia adrenalina che ferma di colpo la motilità gastrica. Il cervello legge quello 'stop' improvviso come nausea forte, ma è una nausea elettrica centrale: oscilla a onde e non è l'inizio di un riflesso espulsivo reale.",
      action:
        'Non piegarti sulla pancia, raddrizza il busto, bagna solo le labbra e sposta subito gli occhi fuori con 60s di Focus.',
      bridge: {
        label: 'Apri Focus (Griglia 1-16)',
        section: 'reset',
        intent: { tab: 'focus' },
      },
    },
    {
      id: 'dry-heave',
      label: 'Conato a vuoto / Spasmo in gola',
      flash: 'SPASMO ALTO A SECCO · SGANCIA MASCELLE',
      mechanics:
        "È uno spasmo locale dei muscoli della faringe dovuto a gola iper-contratta, respirazione alta e controllo continuo. È un crampo muscolare alto 'a secco': lo stomaco sotto è chiuso e non sta spingendo nulla.",
      action:
        'Stacca i denti, appoggia la lingua piatta sul fondo della bocca, abbassa le spalle ed espira lento dal naso o a labbra socchiuse.',
      bridge: {
        label: 'Apri Switch (Sgancia Mascella)',
        section: 'reset',
        intent: { tab: 'switch' },
      },
    },
    {
      id: 'throat-lump',
      label: 'Nodo in gola / Gola stretta',
      flash: 'CHIUSURA ADRENALINICA · SPALLE BASSE · ESPIRO',
      mechanics:
        "È il muscolo cricofaringeo contratto dall'adrenalina. Meccanicamente è un riflesso di chiusura, l'opposto fisico del rimettere.",
      action:
        "Sbadiglia leggermente a bocca chiusa o fai un micro-sorso d'acqua tenendo il mento dritto.",
      bridge: {
        label: 'Apri Respiro (Sospiro 2+1)',
        section: 'reset',
        intent: { tab: 'breath' },
      },
    },
    {
      id: 'closed-stomach',
      label: 'Stomaco chiuso / Mattone',
      flash: 'DIGESTIONE IN PAUSA · PETTO APERTO · SCORRE',
      mechanics:
        "Durante un allarme il corpo sposta il sangue dallo stomaco ai muscoli delle gambe per prepararti allo scatto. Il cibo non è 'bloccato' né andato a male: la digestione è solo in pausa temporanea.",
      action:
        "Allenta eventuale cintura, tieni il petto aperto e lascia passare l'onda chimica senza forzare.",
      bridge: {
        label: 'Apri Curva Chimica (180s)',
        section: 'reset',
        intent: { tab: 'curve' },
      },
    },
    {
      id: 'acidity',
      label: 'Acidità / Calore che sale',
      flash: 'VALVOLA / DIGIUNO · BUSTO DRITTO · BOCCONE SECCO',
      mechanics:
        "Spesso dipende da stomaco vuoto da troppe ore o tensione diaframmatica che spinge un po' di vapore acido verso l'alto. Il reflusso acido è un fenomeno meccanico di valvola, non fa scattare il vomito.",
      action:
        'Tieni il busto verticale e, se sei a digiuno da ore, mangia un pezzetto piccolo e secco (cracker o pane) per tamponare.',
      bridge: {
        label: 'Apri Respiro (Sospiro 2+1)',
        section: 'reset',
        intent: { tab: 'breath' },
      },
    },
    {
      id: 'rumble',
      label: 'Gorgoglii / Crampi / Aria',
      flash: 'STOMACO ATTIVO · ZERO CHECK · RESPIRO CALMO',
      mechanics:
        'I rumori indicano che stomaco e intestino si stanno muovendo regolarmente (spesso spazzando aria ingoiata respirando tesi o succhi a digiuno). Uno stomaco che gorgoglia è attivo, non bloccato.',
      action:
        "Zero check con la mano sull'addome e respiro lento senza gonfiare la pancia.",
      bridge: {
        label: 'Avvia 60s Fuori-Radar',
        section: 'guida',
        intent: { tab: 'antiloop', subTab: 'challenge' },
      },
    },
  ],
  body: [
    {
      id: 'mouth',
      label: 'Bocca secca o Saliva strana',
      flash: 'EFFETTO AUTONOMICO · BAGNA LABBRA · STOP TEST',
      mechanics:
        "L'adrenalina secca la bocca in pochi secondi; appena inizi a controllare la lingua, il normale ritorno di idratazione sembra 'troppa saliva'. È un effetto autonomico innocuo.",
      action:
        'Sciogli una mentina o inumidisci le labbra senza continuare a deglutire a vuoto per testare la gola.',
      bridge: {
        label: 'Apri Ancoraggio 5-4-3-2-1',
        section: 'reset',
        intent: { tab: 'grounding' },
      },
    },
    {
      id: 'chills',
      label: 'Sudore freddo / Brividi / Pallore',
      flash: 'RIFLESSO ADRENALINA · SPINGI PIEDI 7 SEC',
      mechanics:
        "L'adrenalina ritira il sangue dalla pelle per darlo ai muscoli profondi: per questo senti freddo improvviso o sudore fresco. Sembra l'inizio di un virus, ma è lo stesso identico riflesso di uno spavento improvviso.",
      action:
        'Scarica la tensione spingendo forte i piedi a terra per 7 secondi e rilasciando.',
      bridge: {
        label: 'Apri Switch (Scarico Gambe)',
        section: 'reset',
        intent: { tab: 'switch' },
      },
    },
    {
      id: 'heartbeat',
      label: 'Cuore forte / Battito in pancia',
      flash: 'SPINTA ATLETICA · ALLUNGA ESPIRO 2+1',
      mechanics:
        "Il cuore pompa più veloce e senti pulsare l'aorta addominale dietro lo stomaco. È pura spinta atletica, identica a un riscaldamento pre-partita.",
      action:
        "Fai 4 cicli di Sospiro 2+1 allungando bene l'uscita dell'aria.",
      bridge: {
        label: 'Apri Respiro (Sospiro 2+1)',
        section: 'reset',
        intent: { tab: 'breath' },
      },
    },
    {
      id: 'bloating',
      label: 'Pancia gonfia dopo mangiato',
      flash: 'ARIA DA TENSIONE · BUSTO DRITTO · ZERO CHECK',
      mechanics:
        "Mangiare in tensione fa ingoiare aria (aerofagia) che distende la parte alta dello stomaco. È pressione d'aria innocua, non indigestione.",
      action:
        'Cammina tranquillo 5 minuti o stai seduto dritto senza controllare la pancia.',
      bridge: {
        label: 'Avvia 60s Fuori-Radar',
        section: 'guida',
        intent: { tab: 'antiloop', subTab: 'challenge' },
      },
    },
    {
      id: 'lightheaded',
      label: 'Testa leggera / Stordimento',
      flash: 'CO2 BASSA · FISSA PUNTO FERMO · ESPIRO LENTO',
      mechanics:
        'Respiri brevi e alti abbassano leggermente la CO2 dando senso di irrealtà o vertigine. Durante un allarme la pressione arteriosa sale, quindi non puoi svenire.',
      action:
        'Fissa un oggetto fermo davanti a te e rallenta solo la fase di espirazione.',
      bridge: {
        label: 'Apri Scanner Occhi (60s)',
        section: 'reset',
        intent: { tab: 'eyes' },
      },
    },
    {
      id: 'tremor',
      label: 'Tremore / Gambe molli / Caldo',
      flash: 'CARBURANTE MUSCOLARE · CONTRAI 7 SEC E LASCIA',
      mechanics:
        "È carburante muscolare (adrenalina + glucosio) inviato ai quadricipiti e pronto all'uso. Le gambe tremano per eccesso di energia, non perché stanno cedendo.",
      action:
        'Contrai forte quadricipiti e glutei per 7 secondi, poi lascia andare.',
      bridge: {
        label: 'Apri Ritmo Decelerato (80→50)',
        section: 'reset',
        intent: { tab: 'tapping' },
      },
    },
  ],
};

function SintomiTab({ onNavigateBridge }) {
  const [groupId, setGroupId] = useState('stomach');
  const [selectedId, setSelectedId] = useState(null);

  const items = SYMPTOMS_BY_GROUP[groupId] || SYMPTOMS_BY_GROUP.stomach;
  const selectedItem = items.find((item) => item.id === selectedId) || null;

  const handleSelectGroup = (nextGroup) => {
    tapHaptic();
    setGroupId(nextGroup);
    setSelectedId(null);
  };

  const handleSelectSymptom = (id) => {
    tapHaptic();
    setSelectedId((prev) => (prev === id ? null : id));
  };

  return (
    <div className="flex flex-col gap-3.5 pt-0.5">
      <div className="flex items-center justify-between px-0.5">
        <h2 className="text-[11px] font-mono uppercase tracking-[0.14em] text-slate-400">
          Cosa senti adesso · 12 segnali reali
        </h2>
      </div>

      {/* Selettore rapido 2 gruppi */}
      <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-slate-900/90 border border-slate-800/90">
        {SYMPTOM_GROUPS.map((group) => {
          const active = groupId === group.id;
          return (
            <button
              key={group.id}
              type="button"
              onClick={() => handleSelectGroup(group.id)}
              aria-pressed={active}
              className={`select-none min-h-[46px] px-2 rounded-xl text-xs font-semibold transition-all duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                active
                  ? 'bg-amber-500/18 text-amber-300 border border-amber-500/40'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              {group.label}
            </button>
          );
        })}
      </div>

      {/* Griglia 2x3 di pulsanti tattili */}
      <div className="grid grid-cols-2 gap-2">
        {items.map((item) => {
          const isSelected = selectedId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectSymptom(item.id)}
              aria-pressed={isSelected}
              className={`select-none min-h-[58px] px-3 py-2.5 rounded-2xl border text-left text-xs font-semibold leading-snug transition-all duration-150 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                isSelected
                  ? 'border-amber-500/60 bg-amber-500/18 text-amber-200'
                  : 'border-slate-800 border-t-white/10 bg-slate-900/80 text-slate-200 hover:border-slate-700'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Card esplicativa dettagliata con Riga Lampo e Ponte 1-Tap */}
      {selectedItem ? (
        <div className="rounded-3xl p-4 border border-amber-500/40 border-t-amber-400/50 bg-slate-900/90 shadow-lg shadow-black/40 flex flex-col gap-3 transition-opacity duration-200">
          {/* Riga Lampo ad alto contrasto */}
          <div className="rounded-xl px-3 py-2 border border-amber-400/45 bg-amber-500/15 flex items-center gap-2">
            <Zap className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <p className="text-[11px] font-mono font-bold uppercase tracking-[0.12em] text-amber-200 leading-snug">
              {selectedItem.flash}
            </p>
          </div>

          <p className="text-xs font-semibold text-slate-100">
            {selectedItem.label}
          </p>

          <div className="rounded-2xl p-3 bg-slate-950/80 border border-slate-800/80">
            <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-amber-400 mb-1">
              Cos&apos;è davvero (Meccanica)
            </p>
            <p className="text-xs sm:text-[13px] text-slate-200 leading-relaxed">
              {selectedItem.mechanics}
            </p>
          </div>

          <div className="rounded-2xl p-3 bg-slate-950/80 border border-teal-500/35">
            <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-teal-400 mb-1">
              Cosa fare subito
            </p>
            <p className="text-xs sm:text-[13px] text-slate-100 leading-relaxed">
              {selectedItem.action}
            </p>
          </div>

          {selectedItem.bridge && (
            <button
              type="button"
              onClick={() => onNavigateBridge?.(selectedItem.bridge)}
              className="select-none w-full min-h-[48px] px-4 rounded-2xl border border-teal-400/50 bg-teal-500/16 hover:bg-teal-500/24 active:scale-[0.985] transition-all flex items-center justify-between gap-2 text-xs font-semibold text-teal-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400"
            >
              <span>{selectedItem.bridge.label}</span>
              <ArrowRight className="w-4 h-4 text-teal-300 shrink-0" />
            </button>
          )}
        </div>
      ) : (
        <div className="rounded-2xl px-4 py-3 border border-slate-800/80 bg-slate-900/55">
          <p className="text-xs text-slate-400 leading-relaxed">
            Tocca uno dei 6 segnali sopra per vedere la spiegazione meccanica e
            la mossa immediata.
          </p>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 2. TAB FILTRO — Filtro Rapido Differenziale a 7 Indicatori
// ============================================================================

const FILTER_QUESTIONS = [
  {
    id: 'q1',
    text: 'Test Teletrasporto: se per magia fossi già a casa tua tranquillo, il fastidio calerebbe?',
  },
  {
    id: 'q2',
    text: 'Effetto Focus: se ti distrai davvero per 1 minuto, il segnale cambia o si abbassa?',
  },
  {
    id: 'q3',
    text: 'Déjà-vu: hai già sentito questa identica onda altre volte senza poi stare male davvero?',
  },
  {
    id: 'q4',
    text: 'Innesco Rapido: è partito dopo un pensiero, uno sguardo, un luogo chiuso o prima di uscire/mangiare?',
  },
  {
    id: 'q5',
    text: 'Onda Lunga: va avanti a ondate (sale e scende) da più di 30-40 minuti restando sempre uguale?',
  },
  {
    id: 'q6',
    text: 'Carburante / Sforzo: sei a digiuno da molte ore, hai mangiato pochissimo o vieni da uno sforzo fisico intenso?',
  },
  {
    id: 'q7',
    text: 'Tensione Alta: senti gola stretta, agitazione o cuore veloce più che un problema fisico continuo?',
  },
];

const EMPTY_ANSWERS = {
  q1: null,
  q2: null,
  q3: null,
  q4: null,
  q5: null,
  q6: null,
  q7: null,
};

function FiltroTab() {
  const [answers, setAnswers] = useState(EMPTY_ANSWERS);

  const values = Object.values(answers);
  const yesCount = values.filter((v) => v === 'yes').length;
  const answeredCount = values.filter((v) => v !== null).length;

  const handleSetAnswer = (key, value) => {
    tapHaptic();
    setAnswers((prev) => ({
      ...prev,
      [key]: prev[key] === value ? null : value,
    }));
  };

  const handleReset = () => {
    tapHaptic();
    setAnswers(EMPTY_ANSWERS);
  };

  const getMixedDetail = () => {
    const notes = [];
    if (answers.q1 === 'yes' || answers.q2 === 'yes') {
      notes.push(
        "La variazione con teletrasporto mentale o attenzione indica chiaramente una componente nervosa centrale."
      );
    }
    if (answers.q6 === 'yes') {
      notes.push(
        "Digiuno prolungato o post-sforzo intenso amplificano acidità e contrazioni a vuoto: un micro-boccone secco o recupero lento aiuta subito."
      );
    }
    if (notes.length === 0) {
      notes.push(
        'Rispondi anche agli altri indicatori per completare il quadro e abbassa la spinta con 60s di Respiro o Focus.'
      );
    }
    return notes.join(' ');
  };

  return (
    <div className="flex flex-col gap-3 pt-0.5">
      {/* Header + Barra 7 segmenti + Verdetto sempre visibile in cima */}
      <div className="sticky top-[64px] z-20 rounded-3xl p-3.5 border border-slate-800 bg-slate-950/94 backdrop-blur-md flex flex-col gap-2.5 shadow-[0_8px_24px_-12px_rgba(0,0,0,0.75)]">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Activity className="w-4 h-4 text-amber-400 shrink-0" />
            <h2 className="text-[11px] font-mono uppercase tracking-[0.14em] text-amber-400 truncate">
              Filtro Rapido · {yesCount}/7 SÌ
            </h2>
          </div>

          <button
            type="button"
            onClick={handleReset}
            className="select-none shrink-0 min-h-[36px] px-2.5 rounded-xl border border-slate-800 bg-slate-900 hover:border-slate-700 active:scale-[0.97] transition-all text-[11px] font-mono uppercase tracking-wider text-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          >
            Azzera
          </button>
        </div>

        {/* Barra grafica a 7 segmenti */}
        <div aria-hidden="true" className="grid grid-cols-7 gap-1">
          {FILTER_QUESTIONS.map((q, idx) => {
            const active = idx < yesCount;
            return (
              <div
                key={q.id}
                className={`h-2 rounded-full transition-colors duration-200 ${
                  active
                    ? yesCount >= 3
                      ? 'bg-gradient-to-r from-amber-500 to-teal-400'
                      : 'bg-amber-500'
                    : 'bg-slate-800'
                }`}
              />
            );
          })}
        </div>

        {/* Box verdetto dinamico */}
        {answeredCount === 0 && (
          <div
            role="status"
            className="rounded-2xl p-3 border border-slate-800 bg-slate-900/90"
          >
            <p className="text-xs text-slate-300 leading-relaxed">
              Rispondi ai test rapidi qui sotto per distinguere un allarme
              elettrico da un segnale fisico.
            </p>
          </div>
        )}

        {yesCount >= 3 && (
          <div
            role="status"
            className="rounded-2xl p-3 border border-amber-500/50 bg-gradient-to-br from-amber-500/18 via-slate-950/90 to-teal-500/18 flex flex-col gap-1"
          >
            <p className="text-xs font-semibold text-amber-300">
              Forte Firma da Falso Allarme ({yesCount}/7 indicatori)
            </p>
            <p className="text-xs text-slate-100 leading-relaxed">
              Un malessere gastrico reale non cambia col teletrasporto mentale,
              non oscilla con l&apos;attenzione e non resta in stallo a onde per
              ore. È una scarica adrenalinica gestibile.
            </p>
          </div>
        )}

        {(yesCount === 1 || yesCount === 2) && (
          <div
            role="status"
            className="rounded-2xl p-3 border border-amber-500/40 bg-amber-500/10 flex flex-col gap-1"
          >
            <p className="text-xs font-semibold text-amber-300">
              Segnali Misti / Attivazione Centrale ({yesCount}/7)
            </p>
            <p className="text-xs text-slate-200 leading-relaxed">
              {getMixedDetail()}
            </p>
          </div>
        )}

        {yesCount === 0 && answeredCount > 0 && answeredCount < 4 && (
          <div
            role="status"
            className="rounded-2xl p-3 border border-slate-700 bg-slate-900/90"
          >
            <p className="text-xs text-slate-300 leading-relaxed">
              Lettura parziale (0 SÌ su {answeredCount} risposte) — Completa
              almeno 4 domande per avere il verdetto del filtro.
            </p>
          </div>
        )}

        {yesCount === 0 && answeredCount >= 4 && (
          <div
            role="status"
            className="rounded-2xl p-3 border border-teal-500/40 bg-teal-950/25 flex flex-col gap-1"
          >
            <p className="text-xs font-semibold text-teal-300">
              Nessun indicatore rapido attivo
            </p>
            <p className="text-xs text-teal-100/90 leading-relaxed">
              Anche se il corpo è solo stanco o appesantito, abbassare il tono
              vagale riduce subito il fastidio: usa Sospiro o Finestra 5 Minuti.
            </p>
          </div>
        )}
      </div>

      {/* Le 7 domande differenziali */}
      <div className="flex flex-col gap-2">
        {FILTER_QUESTIONS.map((item, idx) => {
          const current = answers[item.id];
          const isYes = current === 'yes';
          const isNo = current === 'no';

          return (
            <div
              key={item.id}
              className={`rounded-2xl p-3.5 border flex flex-col gap-2.5 transition-colors duration-150 ${
                isYes
                  ? 'border-amber-500/45 bg-amber-500/10'
                  : isNo
                    ? 'border-slate-700 bg-slate-900/90'
                    : 'border-slate-800 bg-slate-900/75'
              }`}
            >
              <div className="flex items-start gap-2">
                <span className="mt-0.5 text-[10px] font-mono text-slate-500 shrink-0">
                  0{idx + 1}
                </span>
                <p className="text-xs text-slate-200 leading-snug">
                  {item.text}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleSetAnswer(item.id, 'yes')}
                  aria-pressed={isYes}
                  className={`select-none min-h-[44px] rounded-xl text-xs font-mono tracking-wider uppercase border transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                    isYes
                      ? 'bg-amber-500 border-amber-400 text-slate-950 font-bold'
                      : 'bg-slate-950/80 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  SÌ
                </button>
                <button
                  type="button"
                  onClick={() => handleSetAnswer(item.id, 'no')}
                  aria-pressed={isNo}
                  className={`select-none min-h-[44px] rounded-xl text-xs font-mono tracking-wider uppercase border transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 ${
                    isNo
                      ? 'bg-slate-700 border-slate-400 text-slate-50 font-bold'
                      : 'bg-slate-950/80 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  NO
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================================
// 3. TAB SCENARI — 10 Playbook Tattici con Filtro Categoria
// ============================================================================

const SCENARIO_CATEGORIES = [
  { id: 'all', label: 'Tutti (10)' },
  { id: 'sport', label: 'Sport & Trasferte' },
  { id: 'food', label: 'Cibo & Tavola' },
  { id: 'school', label: 'Scuola & Sera' },
];

const SCENARIOS = [
  {
    id: 'rugby',
    category: 'sport',
    title: 'Allenamento & Partita (Rugby / Sforzo intenso)',
    icon: Dumbbell,
    flash: 'SFORZO INTENSO · PETTO APERTO · ESPIRO LUNGO',
    what: 'Adrenalina pre-gara, impatti e picco di acido lattico dopo gli scatti stringono lo stomaco e danno fiato corto: è fisiologia da sforzo ad alta intensità, non malessere.',
    error:
      "Piegarsi in avanti con le mani sulle ginocchia comprimendo il diaframma o bere mezza borraccia gelata tutta d'un fiato.",
    move: 'Stai dritto a petto aperto (mani sui fianchi o dietro la nuca), sciacqua la bocca o fai un solo micro-sorso fresco ed espira lungo.',
    bridge: {
      label: 'Avvia Sospiro 2+1 in Reset',
      section: 'reset',
      intent: { tab: 'breath' },
    },
  },
  {
    id: 'team-bus',
    category: 'sport',
    title: 'Pullman di squadra / Auto / Trasferte',
    icon: Car,
    flash: 'ORIZZONTE LONTANO · ARIA FRESCA · SCUDO AUDIO',
    what: "Spazio chiuso + movimento attivano sia l'allerta di non potersi fermare sia il conflitto visivo.",
    error:
      'Guardare fisso in basso sullo schermo del telefono nelle curve o contare i chilometri mancanti.',
    move: "Sguardo sull'orizzonte lontano davanti, aria fresca diretta sul viso, cuffie con Scudo Acustico e viaggio diviso a blocchi di 10 minuti.",
    bridge: {
      label: 'Attiva Scudo Acustico in Reset',
      section: 'reset',
      intent: { tab: 'noise' },
    },
  },
  {
    id: 'post-meal',
    category: 'food',
    title: "30-60 min dopo mangiato ('Ho mangiato troppo?')",
    icon: Utensils,
    flash: 'LAVORO NORMALE · BUSTO DRITTO · FOCUS FUORI',
    what: 'La normale pressione delle pareti dello stomaco che lavora viene scambiata dal radar interno per inizio di nausea.',
    error:
      'Sdraiarsi subito piatti sul letto o premere/controllare continuamente la pancia.',
    move: 'Busto dritto o due passi tranquilli e 15 minuti di impegno esterno (gioco, video, chiacchiere) lasciando lavorare lo stomaco in automatico.',
    bridge: {
      label: 'Avvia 60s Fuori-Radar',
      section: 'guida',
      intent: { tab: 'antiloop', subTab: 'challenge' },
    },
  },
  {
    id: 'pizzeria',
    category: 'food',
    title: 'Pizzeria / Uscita con amici',
    icon: Pizza,
    flash: 'TUO RITMO · ZERO OBBLIGHI · 100% CONVERSAZIONE',
    what: 'Il timore di stare male davanti agli altri chiude lo stomaco ancora prima che arrivi il piatto.',
    error:
      'Non uscire o fissare il piatto mangiando controvoglia a velocità forzata.',
    move: "Mangia al tuo ritmo solo quello che ti va (zero obbligo di finire tutto), tieni acqua fresca vicino e porta l'attenzione al 100% sulle battute al tavolo.",
    bridge: {
      label: 'Avvia Routine Pre-Ingresso (90s)',
      section: 'guida',
      intent: { openPreEntry: true, preEntryContext: 'Tavola / Amici' },
    },
  },
  {
    id: 'fasting-trap',
    category: 'food',
    title: 'A tavola a stomaco già chiuso (Trappola digiuno)',
    icon: Utensils,
    flash: 'DIGIUNO ALZA ACIDITÀ · 2 BOCCONI SECCHI',
    what: "Saltare i pasti per precauzione alza l'acidità e fa contrarre lo stomaco a vuoto, creando proprio la nausea che temi.",
    error:
      'Restare completamente a digiuno per ore aspettando la fame perfetta.',
    move: 'Rompi lo stallo con 2-3 bocconi piccoli e secchi (pane, cracker, pasta semplice): appena entrano, le contrazioni a vuoto si calmano.',
    bridge: {
      label: 'Apri Switch Rapidi in Reset',
      section: 'reset',
      intent: { tab: 'switch' },
    },
  },
  {
    id: 'school',
    category: 'school',
    title: 'A scuola / Interrogazione / Classe',
    icon: Users,
    flash: 'PIEDI PIANTATI · POLSI FRESCHI · FINESTRA 5 MIN',
    what: "Il cervello legge l'aula silenziosa come una gabbia senza uscita immediata e spara adrenalina.",
    error:
      "Scappare fuori al primo secondo di picco: il cervello registrerebbe l'aula come pericolo reale.",
    move: 'Piedi ben spinti sotto il banco, polsi su superficie fredda del banco e attiva la Finestra 5 Minuti prima di decidere se uscire.',
    bridge: {
      label: 'Avvia Finestra 5 Minuti',
      section: 'guida',
      intent: { tab: 'antiloop', subTab: 'fiveMin' },
    },
  },
  {
    id: 'train',
    category: 'sport',
    title: 'Treno / Mezzi pubblici affollati',
    icon: Train,
    flash: 'APRI GIACCA · FINESTRINO · PROSSIMA FERMATA',
    what: 'Caldo e porte chiuse fanno salire la frequenza cardiaca per riflesso claustrofobico.',
    error:
      'Restare incastrato con zaino pesante addosso e giacca chiusa a monitorare il respiro.',
    move: 'Apri subito giacca/collo per disperdere calore, guarda fuori dal finestrino e ragiona solo fino alla prossima singola fermata.',
    bridge: {
      label: 'Apri Ritmo Decelerato (80→50)',
      section: 'reset',
      intent: { tab: 'tapping' },
    },
  },
  {
    id: 'morning',
    category: 'food',
    title: 'Mattina appena sveglio',
    icon: Sunrise,
    flash: 'CORTISOLO + VUOTO · VISO FREDDO · BOCCONE SECCO',
    what: 'Al risveglio c’è il picco naturale di cortisolo sommato a 9 ore di stomaco vuoto: gola e pancia sono più reattive.',
    error:
      'Restare a letto a testare come ti senti o uscire di casa completamente a vuoto e in apnea.',
    move: "Acqua fredda sul viso per attivare il vago, spalle sciolte e un piccolo boccone secco per spegnere l'acidità notturna.",
    bridge: {
      label: 'Apri Switch (Freddo Rapido)',
      section: 'reset',
      intent: { tab: 'switch' },
    },
  },
  {
    id: 'night',
    category: 'school',
    title: 'Sera a letto al buio',
    icon: Moon,
    flash: 'SECONDO CUSCINO · SCUDO AUDIO · STOP RADAR',
    what: 'Senza stimoli visivi esterni, il cervello alza al massimo il volume di ogni micro-movimento digestivo.',
    error: "Fissare il soffitto al buio immobile ascoltando l'addome.",
    move: 'Aggiungi un secondo cuscino per tenere busto e spalle leggermente rialzati e usa 10 minuti di focus leggero esterno o Brown Noise.',
    bridge: {
      label: 'Attiva Scudo Acustico in Reset',
      section: 'reset',
      intent: { tab: 'noise' },
    },
  },
  {
    id: 'around',
    category: 'school',
    title: 'Qualcuno vicino dice di non sentirsi bene',
    icon: Shield,
    flash: '3 SEC = ADRENALINA · DISTANZA CALMA · FOCUS',
    what: 'Se la tua nausea scatta 3 secondi dopo averlo sentito, è 100% adrenalina visiva/empatica: nessun fattore biologico agisce in 3 secondi.',
    error:
      'Rivedere la scena in testa a ripetizione e iniziare a testare la propria gola.',
    move: 'Prendi normale distanza con calma e lancia subito 60 secondi di Sfida Fuori-Radar o Griglia 1-16.',
    bridge: {
      label: 'Apri Focus (Griglia 1-16)',
      section: 'reset',
      intent: { tab: 'focus' },
    },
  },
];

function ScenariTab({ onNavigateBridge }) {
  const [category, setCategory] = useState('all');
  const [openId, setOpenId] = useState(null);

  const visibleScenarios =
    category === 'all'
      ? SCENARIOS
      : SCENARIOS.filter((s) => s.category === category);

  const handleCategoryChange = (catId) => {
    tapHaptic();
    setCategory(catId);
    setOpenId(null);
  };

  const handleToggleScenario = (id) => {
    tapHaptic();
    setOpenId((prev) => (prev === id ? null : id));
  };

  return (
    <div className="flex flex-col gap-3 pt-0.5">
      {/* Filtro categorie */}
      <div className="grid grid-cols-2 gap-1.5">
        {SCENARIO_CATEGORIES.map((cat) => {
          const active = category === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleCategoryChange(cat.id)}
              aria-pressed={active}
              className={`select-none min-h-[42px] px-2.5 rounded-xl border text-[11px] font-semibold transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                active
                  ? 'border-amber-500/50 bg-amber-500/18 text-amber-300'
                  : 'border-slate-800 bg-slate-900/80 text-slate-400 hover:text-slate-200'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Fisarmonica scenari */}
      <div className="flex flex-col gap-2">
        {visibleScenarios.map((scenario) => {
          const Icon = scenario.icon;
          const isOpen = openId === scenario.id;

          return (
            <div
              key={scenario.id}
              className={`rounded-2xl border overflow-hidden transition-colors duration-200 ${
                isOpen
                  ? 'border-amber-500/45 border-t-amber-400/50 bg-slate-900/90 shadow-lg shadow-black/40'
                  : 'border-slate-800 border-t-white/10 bg-slate-900/80'
              }`}
            >
              <button
                type="button"
                onClick={() => handleToggleScenario(scenario.id)}
                aria-expanded={isOpen}
                className="select-none w-full min-h-[56px] px-3.5 py-3 flex items-center justify-between gap-3 text-left active:bg-slate-800/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-amber-500"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`flex items-center justify-center w-9 h-9 rounded-xl border shrink-0 transition-colors ${
                      isOpen
                        ? 'bg-amber-500/18 border-amber-500/40 text-amber-400'
                        : 'bg-slate-950/70 border-slate-800 text-slate-400'
                    }`}
                  >
                    <Icon className="w-4 h-4" strokeWidth={1.9} />
                  </span>
                  <span
                    className={`text-xs sm:text-sm font-semibold leading-snug ${
                      isOpen ? 'text-slate-50' : 'text-slate-200'
                    }`}
                  >
                    {scenario.title}
                  </span>
                </div>

                <ChevronDown
                  className={`w-5 h-5 shrink-0 transition-transform duration-200 ${
                    isOpen ? 'rotate-180 text-amber-400' : 'text-slate-500'
                  }`}
                />
              </button>

              {isOpen && (
                <div className="px-3.5 pb-3.5 pt-2.5 flex flex-col gap-2.5 border-t border-slate-800/80">
                  {/* Riga Lampo ad alto contrasto */}
                  <div className="rounded-xl px-3 py-2 border border-amber-400/45 bg-amber-500/15 flex items-center gap-2">
                    <Zap className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    <p className="text-[11px] font-mono font-bold uppercase tracking-[0.12em] text-amber-200 leading-snug">
                      {scenario.flash}
                    </p>
                  </div>

                  <div className="rounded-xl p-3 bg-slate-950/75 border border-slate-800/80">
                    <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-sky-400 mb-1">
                      Cosa succede
                    </p>
                    <p className="text-xs text-slate-200 leading-relaxed">
                      {scenario.what}
                    </p>
                  </div>

                  <div className="rounded-xl p-3 bg-slate-950/75 border border-amber-500/25">
                    <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-amber-400 mb-1">
                      Errore da evitare
                    </p>
                    <p className="text-xs text-slate-200 leading-relaxed">
                      {scenario.error}
                    </p>
                  </div>

                  <div className="rounded-xl p-3 bg-slate-950/75 border border-teal-500/30">
                    <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-teal-400 mb-1">
                      Mossa da campo
                    </p>
                    <p className="text-xs text-slate-100 leading-relaxed">
                      {scenario.move}
                    </p>
                  </div>

                  {scenario.bridge && (
                    <button
                      type="button"
                      onClick={() => onNavigateBridge?.(scenario.bridge)}
                      className="select-none w-full min-h-[48px] px-4 rounded-xl border border-teal-400/50 bg-teal-500/16 hover:bg-teal-500/24 active:scale-[0.985] transition-all flex items-center justify-between gap-2 text-xs font-semibold text-teal-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400"
                    >
                      <span>{scenario.bridge.label}</span>
                      <ArrowRight className="w-4 h-4 text-teal-300 shrink-0" />
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================================
// 4. TAB ANTI-LOOP — 36 Sfide Fuori-Radar + Finestra 5 Minuti Orbitale SVG
// ============================================================================

const RADAR_MISSIONS = [
  // 9 VISIVO
  {
    cat: 'VISIVO',
    text: 'Trova 6 angoli retti o profili metallici nello spazio davanti a te.',
  },
  {
    cat: 'VISIVO',
    text: 'Individua 5 sfumature diverse di blu, grigio o nero intorno a te.',
  },
  {
    cat: 'VISIVO',
    text: "Scegli una scritta visibile e leggila lettera per lettera dall'ultima alla prima.",
  },
  {
    cat: 'VISIVO',
    text: 'Conta tutte le fonti di luce e tutti i riflessi presenti nella stanza o fuori.',
  },
  {
    cat: 'VISIVO',
    text: 'Osserva le linee del palmo della mano trovando esattamente 5 incroci distinti.',
  },
  {
    cat: 'VISIVO',
    text: 'Trova 4 oggetti di forma circolare o curva e nota quale è il più lontano.',
  },
  {
    cat: 'VISIVO',
    text: 'Cerca 5 dettagli minuscoli (viti, cuciture, targhette) che prima non avevi notato.',
  },
  {
    cat: 'VISIVO',
    text: 'Individua 3 superfici lucide e 3 superfici opache senza muovere la testa.',
  },
  {
    cat: 'VISIVO',
    text: 'Osserva il bordo di una finestra, porta o parete e segui il perimetro completo con gli occhi.',
  },

  // 9 CALCOLO
  {
    cat: 'CALCOLO',
    text: "Sottrai 7 partendo da 103 andando all'indietro (103, 96, 89...) senza saltare numeri.",
  },
  {
    cat: 'CALCOLO',
    text: "Sottrai 6 partendo da 94 andando all'indietro (94, 88, 82...) a ritmo regolare.",
  },
  {
    cat: 'CALCOLO',
    text: 'Raddoppia partendo da 3 (3, 6, 12, 24...) fino a superare 1500.',
  },
  {
    cat: 'CALCOLO',
    text: 'Conta da 1 a 50 sostituendo mentalmente ogni multiplo di 3 con un tocco del dito.',
  },
  {
    cat: 'CALCOLO',
    text: "Somma tutte le cifre dell'ora attuale e moltiplica il risultato per 7.",
  },
  {
    cat: 'CALCOLO',
    text: 'Recita mentalmente la tabellina del 13 dal 13x1 fino al 13x10.',
  },
  {
    cat: 'CALCOLO',
    text: 'Parti da 120 e alterna -4 e +1 (120, 116, 117, 113...) per 15 passaggi.',
  },
  {
    cat: 'CALCOLO',
    text: 'Calcola i quadrati perfetti in ordine: 2x2, 3x3, 4x4 fino a 15x15.',
  },
  {
    cat: 'CALCOLO',
    text: 'Prendi un numero di 3 cifre a caso, invertilo e calcola la differenza tra i due.',
  },

  // 9 PAROLE
  {
    cat: 'PAROLE',
    text: 'Trova mentalmente 6 città italiane o europee che iniziano tutte con lettere diverse.',
  },
  {
    cat: 'PAROLE',
    text: 'Elenca 5 oggetti o animali che iniziano con la lettera S e finiscono con la lettera A.',
  },
  {
    cat: 'PAROLE',
    text: 'Sillaba al contrario il nome della via, della scuola o del luogo in cui ti trovi.',
  },
  {
    cat: 'PAROLE',
    text: 'Trova un oggetto reale visibile intorno a te per ogni lettera della parola CAMPO.',
  },
  {
    cat: 'PAROLE',
    text: "Fai una catena di 8 parole dove ogni parola inizia con l'ultima sillaba della precedente.",
  },
  {
    cat: 'PAROLE',
    text: 'Nomina 6 oggetti tecnologici o attrezzi senza usare mai parole che contengono la lettera R.',
  },
  {
    cat: 'PAROLE',
    text: 'Scegli un mese dell’anno e dì mentalmente tutti i mesi all’indietro fino a tornare lì.',
  },
  {
    cat: 'PAROLE',
    text: 'Trova 5 cognomi famosi (sport, cinema o musica) ordinandoli in ordine alfabetico.',
  },
  {
    cat: 'PAROLE',
    text: 'Componi mentalmente 4 parole di almeno 6 lettere usando la lettera T come seconda lettera.',
  },

  // 9 CAMPO / SPORT
  {
    cat: 'CAMPO / SPORT',
    text: 'Visualizza passo-passo un calcio piazzato o la tua azione migliore notando solo dettagli esterni del campo.',
  },
  {
    cat: 'CAMPO / SPORT',
    text: 'Elenca in ordine i ruoli dal numero 1 al 15 immaginando la loro posizione precisa sul prato.',
  },
  {
    cat: 'CAMPO / SPORT',
    text: 'Nomina 7 squadre o nazionali diverse visualizzando per ognuna il colore esatto di maglia e pantaloncini.',
  },
  {
    cat: 'CAMPO / SPORT',
    text: 'Ripassa mentalmente la meccanica di un passaggio lungo a due mani: presa, passo, rotazione e rilascio.',
  },
  {
    cat: 'CAMPO / SPORT',
    text: 'Disegna in testa le linee del campo da rugby dalla linea di meta fino ai 22, ai 10 e a metà campo.',
  },
  {
    cat: 'CAMPO / SPORT',
    text: 'Ricorda 5 stadi o campi in cui hai giocato o che conosci, visualizzando tribune, pali e cielo.',
  },
  {
    cat: 'CAMPO / SPORT',
    text: 'Immagina uno schema di touche pulito: lancio del tallonatore, spinta dei sostegni e uscita veloce del mediano.',
  },
  {
    cat: 'CAMPO / SPORT',
    text: 'Elenca 6 esercizi di riscaldamento o palestra in sequenza dalla mobilità delle spalle allo scatto.',
  },
  {
    cat: 'CAMPO / SPORT',
    text: 'Ricostruisci mentalmente una meta spettacolare che ricordi: chi ha avviato l’azione, quanti passaggi e dove è finita.',
  },
];

const CATEGORY_BADGE_STYLES = {
  VISIVO: 'border-sky-500/35 bg-sky-500/12 text-sky-300',
  CALCOLO: 'border-amber-500/35 bg-amber-500/12 text-amber-300',
  PAROLE: 'border-indigo-500/35 bg-indigo-500/12 text-indigo-300',
  'CAMPO / SPORT': 'border-teal-500/35 bg-teal-500/12 text-teal-300',
};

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
      const deltaSec = Math.min(0.12, (now - lastTickRef.current) / 1000);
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
    tapHaptic();
    if (remainingRef.current <= 0) {
      remainingRef.current = durationSec;
      setRemainingSec(durationSec);
      setIsRunning(true);
      return;
    }
    setIsRunning((prev) => !prev);
  };

  const reset = () => {
    tapHaptic();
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

function Sfida60sTool() {
  const recentIndicesRef = useRef([]);
  const [missionIndex, setMissionIndex] = useState(() => {
    const initial = Math.floor(Math.random() * RADAR_MISSIONS.length);
    recentIndicesRef.current = [initial];
    return initial;
  });

  const timer = useSmoothCountdown(60);
  useWakeLock(timer.isRunning);

  const handleNextMission = () => {
    tapHaptic();
    const history = recentIndicesRef.current;
    const pool = [];
    for (let i = 0; i < RADAR_MISSIONS.length; i += 1) {
      if (!history.includes(i)) {
        pool.push(i);
      }
    }
    const candidates =
      pool.length > 0
        ? pool
        : RADAR_MISSIONS.map((_, idx) => idx).filter(
            (idx) => idx !== missionIndex
          );
    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    recentIndicesRef.current = [...history, chosen].slice(-15);
    setMissionIndex(chosen);
  };

  const currentMission = RADAR_MISSIONS[missionIndex];
  const badgeStyle =
    CATEGORY_BADGE_STYLES[currentMission.cat] ||
    'border-slate-700 bg-slate-800 text-slate-300';

  return (
    <div className="rounded-3xl p-4 border border-slate-800 bg-slate-900/80 flex flex-col gap-3.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="flex items-center justify-center w-8 h-8 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 shrink-0">
            <Radar className="w-4 h-4" />
          </span>
          <h2 className="text-sm font-semibold text-slate-100 truncate">
            Sfida 60s Fuori-Radar
          </h2>
        </div>
        <span className="text-base font-mono font-bold text-amber-400 tabular-nums shrink-0">
          {formatCountdown(timer.remainingSec)}
        </span>
      </div>

      <p className="text-xs text-slate-400 leading-relaxed">
        Controllare lo stomaco alza il volume del segnale come un microfono
        vicino alla cassa. Porta i sensori al 100% fuori per 60 secondi.
      </p>

      {/* Card missione con tag categoria e anti-ripetizione 15 */}
      <div className="rounded-2xl p-3.5 border border-slate-800 bg-slate-950/85 flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <span
            className={`px-2 py-0.5 rounded-lg border text-[10px] font-mono font-semibold uppercase tracking-wider ${badgeStyle}`}
          >
            {currentMission.cat}
          </span>
          <span className="text-[10px] font-mono text-slate-500 tabular-nums">
            #{String(missionIndex + 1).padStart(2, '0')} / {RADAR_MISSIONS.length}
          </span>
        </div>

        <p className="text-sm font-medium text-slate-100 leading-relaxed min-h-[60px]">
          {currentMission.text}
        </p>

        <button
          type="button"
          onClick={handleNextMission}
          className="select-none w-full min-h-[48px] px-3 rounded-xl border border-slate-800 bg-slate-900 hover:border-slate-700 active:scale-[0.985] transition-all flex items-center justify-center gap-2 text-xs font-semibold tracking-wider uppercase text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
        >
          <RefreshCw className="w-3.5 h-3.5 text-amber-400" />
          Cambia sfida
        </button>
      </div>

      {/* Barra lineare fluida 60s */}
      <div
        aria-hidden="true"
        className="w-full h-2.5 rounded-full bg-slate-950 border border-slate-800 overflow-hidden"
      >
        <div
          style={{ width: `${(timer.progress * 100).toFixed(2)}%` }}
          className="h-full rounded-full bg-gradient-to-r from-amber-500 to-teal-400"
        />
      </div>

      {timer.isCompleted && (
        <div
          role="status"
          className="rounded-xl px-3 py-2.5 border border-teal-500/40 bg-teal-500/12 flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />
          <p className="text-xs text-slate-100">
            60 secondi completati. Sensori riportati sull&apos;esterno.
          </p>
        </div>
      )}

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={timer.toggle}
          className="select-none flex-1 min-h-[54px] px-4 rounded-2xl border border-amber-500/45 bg-amber-500/16 hover:bg-amber-500/24 active:scale-[0.985] transition-all flex items-center justify-center gap-2 text-xs font-semibold tracking-wider uppercase text-amber-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
        >
          {timer.isRunning ? (
            <>
              <Pause className="w-4 h-4" />
              Pausa
            </>
          ) : (
            <>
              <Play className="w-4 h-4" />
              {timer.isCompleted
                ? 'Ripeti 60s'
                : timer.remainingSec < 60
                  ? 'Riprendi 60s'
                  : 'Avvia 60s'}
            </>
          )}
        </button>

        {timer.remainingSec < 60 && (
          <button
            type="button"
            onClick={timer.reset}
            aria-label="Azzera sfida 60 secondi"
            className="select-none min-h-[54px] min-w-[54px] rounded-2xl border border-slate-800 bg-slate-950/80 hover:border-slate-700 active:scale-[0.98] transition-all flex items-center justify-center text-slate-400 hover:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// QUADRANTE ORBITALE SVG — FINESTRA 5 MINUTI (220x220px)
// ============================================================================

function polarToCartesian(cx, cy, radius, angleDeg) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(rad),
    y: cy + radius * Math.sin(rad),
  };
}

function describeArc(cx, cy, radius, startDeg, endDeg) {
  const safeSpan = Math.max(0.5, endDeg - startDeg);
  const start = polarToCartesian(cx, cy, radius, startDeg);
  const end = polarToCartesian(cx, cy, radius, startDeg + safeSpan);
  const largeArc = safeSpan > 180 ? 1 : 0;
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${radius} ${radius} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

function getFiveMinuteStatus(remainingSec) {
  const displaySec = Math.ceil(remainingSec);
  if (displaySec <= 0) {
    return {
      minuteNumber: 5,
      done: true,
      text: '5 Minuti Completati — Picco superato. Ora il comando è tuo.',
    };
  }
  if (displaySec > 240) {
    return {
      minuteNumber: 1,
      done: false,
      text: "Minuto 1 — Assorbi l'impatto iniziale senza reagire. Piedi a terra.",
    };
  }
  if (displaySec > 180) {
    return {
      minuteNumber: 2,
      done: false,
      text: 'Minuto 2 — Senza fuga, la centrale smette di pompare nuova adrenalina.',
    };
  }
  if (displaySec > 120) {
    return {
      minuteNumber: 3,
      done: false,
      text: 'Minuto 3 — Giro di boa: gli enzimi stanno già abbassando il picco chimico.',
    };
  }
  if (displaySec > 60) {
    return {
      minuteNumber: 4,
      done: false,
      text: 'Minuto 4 — Il freno vagale riprende spazio. Mascella e spalle basse.',
    };
  }
  return {
    minuteNumber: 5,
    done: false,
    text: "Minuto 5 — Ultimi 60 secondi: l'onda sta perdendo spinta.",
  };
}

function Finestra5MinTool({ isImmersive, setIsImmersive, navigateWithIntent }) {
  const timer = useSmoothCountdown(300);
  useWakeLock(timer.isRunning);

  useEffect(() => {
    setIsImmersive?.(timer.isRunning);
  }, [timer.isRunning, setIsImmersive]);

  useEffect(() => {
    return () => {
      setIsImmersive?.(false);
    };
  }, [setIsImmersive]);

  const elapsedSec = Math.max(0, Math.min(300, 300 - timer.remainingSec));
  const status = getFiveMinuteStatus(timer.remainingSec);

  const cx = 110;
  const cy = 110;
  const outerRadius = 92;
  const orbitRadius = 72;

  // 1 giro completo ogni 60 secondi (6° al secondo)
  const secondsInCurrentMinute =
    timer.isCompleted ? 0 : elapsedSec % 60;
  const satelliteAngleDeg = -90 + (secondsInCurrentMinute / 60) * 360;
  const satellitePos = polarToCartesian(cx, cy, orbitRadius, satelliteAngleDeg);

  // Alone centrale lento (solo variazione morbida di opacità)
  const haloOpacity = timer.isRunning
    ? 0.45 + 0.35 * ((Math.sin(elapsedSec * 1.1) + 1) / 2)
    : timer.isCompleted
      ? 0.7
      : 0.35;

  return (
    <div className="flex flex-col gap-3">
      {isImmersive && (
        <div className="flex items-center justify-between gap-2 px-0.5">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.14em] text-amber-300">
            <span className="w-2 h-2 rounded-full bg-amber-400" />
            Schermo attivo
          </span>
          <button
            type="button"
            onClick={timer.toggle}
            className="select-none min-h-[38px] px-3 rounded-xl border border-slate-700 bg-slate-900/90 text-[11px] font-mono uppercase tracking-wider text-slate-200 active:scale-95 transition-all"
          >
            Pausa / Menu
          </button>
        </div>
      )}

      <div className="rounded-3xl p-4 border border-slate-800 border-t-white/10 bg-slate-900/80 shadow-lg shadow-black/40 flex flex-col items-center gap-3.5">
        <p className="text-xs text-slate-400 text-center leading-relaxed px-1">
          Mai decidere mentre comanda l&apos;adrenalina. Resta fermo sulla
          posizione per 5 minuti: quando il quadrante si chiude, scegli tu da
          lucido.
        </p>

        {/* Quadrante Orbitale SVG 220x220px */}
        <div className="relative flex items-center justify-center select-none">
          <svg
            width="220"
            height="220"
            viewBox="0 0 220 220"
            role="img"
            aria-label={`Finestra 5 minuti: ${formatCountdown(timer.remainingSec)}`}
          >
            <defs>
              <radialGradient id="orbitalCenterGlow" cx="50%" cy="50%" r="50%">
                <stop
                  offset="0%"
                  stopColor={timer.isCompleted ? '#14b8a6' : '#f59e0b'}
                  stopOpacity="0.22"
                />
                <stop offset="70%" stopColor="#0f172a" stopOpacity="0.04" />
                <stop offset="100%" stopColor="#020617" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Morbido alone centrale pulsante lento */}
            <circle
              cx={cx}
              cy={cy}
              r="60"
              fill="url(#orbitalCenterGlow)"
              opacity={haloOpacity.toFixed(3)}
            />

            {/* Pista orbitale interna */}
            <circle
              cx={cx}
              cy={cy}
              r={orbitRadius}
              fill="none"
              stroke="#1e293b"
              strokeWidth="1.5"
              strokeDasharray="3 5"
            />

            {/* Anello esterno a 5 archi separati (Minuto 1..5) */}
            {[0, 1, 2, 3, 4].map((segIdx) => {
              const startDeg = -90 + segIdx * 72 + 6;
              const endDeg = startDeg + 60;
              const segStartSec = segIdx * 60;
              const segEndSec = (segIdx + 1) * 60;

              const isDone = elapsedSec >= segEndSec;
              const isCurrent =
                !isDone &&
                (elapsedSec > segStartSec ||
                  (segIdx === 0 && timer.isRunning && elapsedSec === 0));
              const partialRatio = isCurrent
                ? Math.max(0, Math.min(1, (elapsedSec - segStartSec) / 60))
                : 0;

              return (
                <g key={segIdx}>
                  {/* Base arco futuro */}
                  <path
                    d={describeArc(cx, cy, outerRadius, startDeg, endDeg)}
                    fill="none"
                    stroke="#1e293b"
                    strokeWidth="10"
                    strokeLinecap="round"
                  />

                  {/* Arco completato in Teal pieno */}
                  {isDone && (
                    <path
                      d={describeArc(cx, cy, outerRadius, startDeg, endDeg)}
                      fill="none"
                      stroke="#14b8a6"
                      strokeWidth="10"
                      strokeLinecap="round"
                    />
                  )}

                  {/* Arco minuto in corso in riempimento Ambra */}
                  {isCurrent && partialRatio > 0 && (
                    <path
                      d={describeArc(
                        cx,
                        cy,
                        outerRadius,
                        startDeg,
                        startDeg + 60 * partialRatio
                      )}
                      fill="none"
                      stroke="#f59e0b"
                      strokeWidth="10"
                      strokeLinecap="round"
                    />
                  )}
                </g>
              );
            })}

            {/* Satellite luminoso orbitale (1 giro / 60s) */}
            <circle
              cx={satellitePos.x}
              cy={satellitePos.y}
              r="10"
              fill={timer.isCompleted ? '#14b8a6' : '#f59e0b'}
              opacity="0.24"
            />
            <circle
              cx={satellitePos.x}
              cy={satellitePos.y}
              r="4.5"
              fill={timer.isCompleted ? '#14b8a6' : '#fbbf24'}
              stroke="#020617"
              strokeWidth="1.5"
            />

            {/* Testo centrale MM:SS e MINUTO X DI 5 */}
            <text
              x={cx}
              y={cy + 2}
              textAnchor="middle"
              fill="#f8fafc"
              fontSize="32"
              fontWeight="700"
              className="tabular-nums"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
            >
              {formatCountdown(timer.remainingSec)}
            </text>
            <text
              x={cx}
              y={cy + 24}
              textAnchor="middle"
              fill={timer.isCompleted ? '#2dd4bf' : '#94a3b8'}
              fontSize="10"
              fontWeight="600"
              letterSpacing="1.8"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
            >
              {status.done ? 'COMPLETATO' : `MINUTO ${status.minuteNumber} DI 5`}
            </text>
          </svg>
        </div>

        {/* Frase di stato dinamica per minuto */}
        <div
          role="status"
          className={`w-full min-h-[64px] rounded-2xl p-3.5 border flex items-center justify-center text-center transition-colors duration-200 ${
            status.done
              ? 'border-teal-500/45 bg-teal-500/12 text-teal-100'
              : 'border-slate-800 bg-slate-950/80 text-slate-200'
          }`}
        >
          <p className="text-xs sm:text-[13px] leading-relaxed font-medium">
            {status.text}
          </p>
        </div>

        {/* Ponte Punti immediato a fine Finestra 5 Minuti */}
        {timer.isCompleted && (
          <button
            type="button"
            onClick={() =>
              navigateWithIntent?.('score', {
                quickClaim: {
                  type: 'wave',
                  actions: ['stayed', 'five_min'],
                  bestTool: 'Guida / Filtro',
                },
              })
            }
            className="select-none w-full min-h-[54px] px-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 font-bold text-xs tracking-wide uppercase flex items-center justify-center gap-2 active:scale-[0.985] transition-all shadow-[0_8px_24px_-8px_rgba(16,185,129,0.65)]"
          >
            <Trophy className="w-4 h-4 shrink-0" />
            5 Minuti Superati! Riscatta +115 PTS →
          </button>
        )}

        {/* Controlli Avvia 5 Minuti / Pausa e Azzera */}
        <div className="w-full grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={timer.toggle}
            className="select-none col-span-2 min-h-[54px] px-4 rounded-2xl border border-amber-500/45 bg-amber-500/16 hover:bg-amber-500/24 active:scale-[0.985] transition-all flex items-center justify-center gap-2 text-xs font-semibold tracking-wider uppercase text-amber-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          >
            {timer.isRunning ? (
              <>
                <Pause className="w-4 h-4" />
                Pausa
              </>
            ) : (
              <>
                <Play className="w-4 h-4" />
                {timer.remainingSec < 300 && !timer.isCompleted
                  ? 'Riprendi'
                  : 'Avvia 5 Minuti'}
              </>
            )}
          </button>

          <button
            type="button"
            onClick={timer.reset}
            className="select-none min-h-[54px] px-3 rounded-2xl border border-slate-800 bg-slate-950/80 hover:border-slate-700 active:scale-[0.985] transition-all flex items-center justify-center gap-1.5 text-xs font-semibold tracking-wider uppercase text-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500"
          >
            <RotateCcw className="w-4 h-4" />
            Azzera
          </button>
        </div>
      </div>
    </div>
  );
}

function AntiLoopTab({
  subMode,
  onSubModeChange,
  isImmersive,
  setIsImmersive,
  navigateWithIntent,
}) {
  return (
    <div className="flex flex-col gap-3 pt-0.5">
      {/* Sub-switch a 2 pillole (nascosto in Modalità Immersione) */}
      {!isImmersive && (
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-slate-900/90 border border-slate-800/90">
          <button
            type="button"
            onClick={() => {
              tapHaptic();
              onSubModeChange('radar');
            }}
            aria-pressed={subMode === 'radar'}
            className={`select-none min-h-[46px] px-2 rounded-xl text-[11px] font-semibold tracking-wide transition-all active:scale-[0.98] flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
              subMode === 'radar'
                ? 'bg-amber-500/18 text-amber-300 border border-amber-500/40'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
            }`}
          >
            <Radar className="w-3.5 h-3.5 shrink-0" />
            Sfida 60s Fuori-Radar
          </button>

          <button
            type="button"
            onClick={() => {
              tapHaptic();
              onSubModeChange('window5');
            }}
            aria-pressed={subMode === 'window5'}
            className={`select-none min-h-[46px] px-2 rounded-xl text-[11px] font-semibold tracking-wide transition-all active:scale-[0.98] flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
              subMode === 'window5'
                ? 'bg-amber-500/18 text-amber-300 border border-amber-500/40'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
            }`}
          >
            <Clock className="w-3.5 h-3.5 shrink-0" />
            Finestra 5 Minuti
          </button>
        </div>
      )}

      {/* Smontando il sub-tool non attivo si fermano e puliscono automaticamente i timer */}
      {subMode === 'radar' && <Sfida60sTool />}
      {subMode === 'window5' && (
        <Finestra5MinTool
          isImmersive={isImmersive}
          setIsImmersive={setIsImmersive}
          navigateWithIntent={navigateWithIntent}
        />
      )}
    </div>
  );
}

// ============================================================================
// 5. ROUTINE PRE-INGRESSO (90s) — 3 FASI PREVENTIVE IMMERSIVE
// ============================================================================

const PRE_ENTRY_DURATION = 90;
const PRE_ENTRY_PHASE1_END = 36; // 4 cicli x 9s Sospiro 2+1
const PRE_ENTRY_PHASE2_END = 66; // 30s Prima Mossa

const PRE_ENTRY_CONTEXTS = [
  {
    id: 'Classe / Scuola',
    shortLabel: 'Classe / Scuola',
    scoreContext: 'Scuola',
    firstMove:
      'Apri subito giacca/collo, piedi piantati sotto il banco, polsi sul fresco e fissa un dettaglio esterno sulla parete.',
  },
  {
    id: 'Tavola / Amici',
    shortLabel: 'Tavola / Amici',
    scoreContext: 'Tavola / Cibo',
    firstMove:
      "Siediti dritto senza stringere l'addome, bagna le labbra e fai subito una domanda a chi hai davanti per portare il focus fuori.",
  },
  {
    id: 'Pullman / Mezzi',
    shortLabel: 'Pullman / Mezzi',
    scoreContext: 'Mezzi / Fuori',
    firstMove:
      "Sguardo fisso sull'orizzonte lontano davanti, bocchetta aria fresca aperta sul viso e Scudo Acustico pronto in cuffia.",
  },
  {
    id: 'Campo / Gara',
    shortLabel: 'Campo / Gara',
    scoreContext: 'Campo / Sport',
    firstMove:
      "Petto aperto, mascella sciolta: l'adrenalina che senti è puro carburante per il primo scatto delle gambe.",
  },
];

function getPreEntryBreathState(elapsedInPhase1) {
  const cyclePos = elapsedInPhase1 % 9;
  const cycleNumber = Math.min(4, Math.floor(elapsedInPhase1 / 9) + 1);
  if (cyclePos < 2) {
    const p = cyclePos / 2;
    return {
      key: `c${cycleNumber}-inhale1`,
      phase: 'inhale1',
      label: 'INSPIRA DAL NASO',
      scale: 0.35 + 0.4 * p,
      cycleNumber,
    };
  }
  if (cyclePos < 3) {
    const p = cyclePos - 2;
    return {
      key: `c${cycleNumber}-inhale2`,
      phase: 'inhale2',
      label: '+ PICCOLO INSPIRO',
      scale: 0.75 + 0.25 * p,
      cycleNumber,
    };
  }
  const p = (cyclePos - 3) / 6;
  return {
    key: `c${cycleNumber}-exhale`,
    phase: 'exhale',
    label: 'LASCIA USCIRE DALLA BOCCA',
    scale: 1 - 0.65 * p,
    cycleNumber,
  };
}

function PreEntry90sFlow({
  initialContext = 'Classe / Scuola',
  isImmersive,
  setIsImmersive,
  onClose,
  navigateWithIntent,
}) {
  const [selectedContextId, setSelectedContextId] = useState(
    PRE_ENTRY_CONTEXTS.some((c) => c.id === initialContext)
      ? initialContext
      : PRE_ENTRY_CONTEXTS[0].id
  );
  const [elapsedSec, setElapsedSec] = useState(0);
  const [isRunning, setIsRunning] = useState(false);

  const elapsedRef = useRef(0);
  const lastTickRef = useRef(null);
  const lastCueKeyRef = useRef(null);

  useWakeLock(isRunning);

  useEffect(() => {
    setIsImmersive?.(isRunning);
  }, [isRunning, setIsImmersive]);

  useEffect(() => {
    return () => {
      setIsImmersive?.(false);
      stopSilentPlaybackKeepAlive();
    };
  }, [setIsImmersive]);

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
      const deltaSec = Math.min(0.12, (now - lastTickRef.current) / 1000);
      lastTickRef.current = now;

      const nextElapsed = Math.min(
        PRE_ENTRY_DURATION,
        elapsedRef.current + deltaSec
      );
      elapsedRef.current = nextElapsed;
      setElapsedSec(nextElapsed);

      // Trigger aptico e audio soft nei 4 cicli della Fase 1 (0-36s)
      if (nextElapsed < PRE_ENTRY_PHASE1_END) {
        const bState = getPreEntryBreathState(nextElapsed);
        if (lastCueKeyRef.current !== bState.key) {
          lastCueKeyRef.current = bState.key;
          const prefs = loadPrefs();
          triggerBreathPhaseHaptic(bState.phase, prefs.hapticEnabled);
          triggerBreathAudioCue(bState.phase, prefs.breathAudioEnabled);
        }
      } else if (lastCueKeyRef.current !== 'phase2-done') {
        lastCueKeyRef.current = 'phase2-done';
        stopSilentPlaybackKeepAlive();
        const prefs = loadPrefs();
        triggerTapHaptic(prefs.hapticEnabled, [30, 50, 30]);
      }

      if (nextElapsed >= PRE_ENTRY_DURATION) {
        setIsRunning(false);
        stopSilentPlaybackKeepAlive();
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

  const activeContext =
    PRE_ENTRY_CONTEXTS.find((c) => c.id === selectedContextId) ||
    PRE_ENTRY_CONTEXTS[0];

  const isCompleted = elapsedSec >= PRE_ENTRY_DURATION;
  const remainingSec = Math.max(0, PRE_ENTRY_DURATION - elapsedSec);
  const progressPct = Math.min(100, (elapsedSec / PRE_ENTRY_DURATION) * 100);

  const currentPhase =
    elapsedSec < PRE_ENTRY_PHASE1_END
      ? 1
      : elapsedSec < PRE_ENTRY_PHASE2_END
        ? 2
        : 3;

  const breathState =
    currentPhase === 1
      ? getPreEntryBreathState(elapsedSec)
      : { label: 'PRONTO', scale: 0.5, cycleNumber: 4 };

  const handleStartOrToggle = () => {
    const prefs = loadPrefs();
    triggerTapHaptic(prefs.hapticEnabled, 25);

    if (isRunning) {
      setIsRunning(false);
      stopSilentPlaybackKeepAlive();
      lastCueKeyRef.current = null;
      return;
    }

    if (prefs.breathAudioEnabled) {
      unlockIOSAudio();
      startSilentPlaybackKeepAlive();
    }

    if (elapsedRef.current >= PRE_ENTRY_DURATION) {
      elapsedRef.current = 0;
      setElapsedSec(0);
    }
    lastCueKeyRef.current = null;
    setIsRunning(true);
  };

  const handleClose = () => {
    tapHaptic();
    setIsRunning(false);
    stopSilentPlaybackKeepAlive();
    setIsImmersive?.(false);
    onClose?.();
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Top bar immersiva o intestazione standard */}
      {isImmersive ? (
        <div className="flex items-center justify-between gap-2 px-0.5">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.14em] text-amber-300">
            <span className="w-2 h-2 rounded-full bg-amber-400" />
            Schermo attivo
          </span>
          <button
            type="button"
            onClick={handleStartOrToggle}
            className="select-none min-h-[38px] px-3 rounded-xl border border-slate-700 bg-slate-900/90 text-[11px] font-mono uppercase tracking-wider text-slate-200 active:scale-95 transition-all"
          >
            Pausa / Menu
          </button>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-2 px-0.5">
          <div className="flex items-center gap-2">
            <Compass className="w-4 h-4 text-amber-400" />
            <span className="text-[11px] font-mono font-semibold uppercase tracking-[0.16em] text-amber-400">
              Routine Pre-Ingresso · 90s
            </span>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Chiudi Routine Pre-Ingresso"
            className="select-none min-h-[38px] px-2.5 rounded-xl border border-slate-800 bg-slate-900/80 text-slate-300 text-[11px] font-mono uppercase flex items-center gap-1 active:scale-95 transition-all"
          >
            <X className="w-3.5 h-3.5" />
            Esci
          </button>
        </div>
      )}

      {/* Barra progresso continua 90s */}
      <div className="rounded-3xl p-4 border border-amber-500/35 border-t-amber-400/45 bg-slate-900/85 shadow-lg shadow-black/40 flex flex-col gap-3.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-mono uppercase tracking-[0.14em] text-amber-300">
            {isCompleted
              ? 'Ingresso Pronto'
              : currentPhase === 1
                ? `Fase 1/3 · Sospiro (${breathState.cycleNumber}/4)`
                : currentPhase === 2
                  ? 'Fase 2/3 · Prima Mossa'
                  : 'Fase 3/3 · Vista 180°'}
          </span>
          <span className="text-base font-mono font-bold text-slate-50 tabular-nums">
            {formatCountdown(remainingSec)}
          </span>
        </div>

        <div
          aria-hidden="true"
          className="w-full h-2 rounded-full bg-slate-950 border border-slate-800 overflow-hidden"
        >
          <div
            style={{ width: `${progressPct.toFixed(1)}%` }}
            className="h-full rounded-full bg-gradient-to-r from-amber-500 via-teal-400 to-emerald-400"
          />
        </div>

        {/* 4 chip contesto selezionabili anche in corsa */}
        <div className="grid grid-cols-2 gap-1.5">
          {PRE_ENTRY_CONTEXTS.map((ctx) => {
            const active = ctx.id === selectedContextId;
            return (
              <button
                key={ctx.id}
                type="button"
                onClick={() => {
                  tapHaptic();
                  setSelectedContextId(ctx.id);
                }}
                aria-pressed={active}
                className={`select-none min-h-[42px] px-2.5 rounded-xl border text-[11px] font-semibold transition-all active:scale-[0.98] ${
                  active
                    ? 'border-amber-400/60 bg-amber-500/20 text-amber-200'
                    : 'border-slate-800 bg-slate-950/75 text-slate-400 hover:text-slate-200'
                }`}
              >
                {ctx.shortLabel}
              </button>
            );
          })}
        </div>

        {/* Contenuto Fase Dinamica */}
        {isCompleted ? (
          <div className="rounded-2xl p-4 border border-emerald-500/40 bg-emerald-500/10 flex flex-col items-center text-center gap-3">
            <CheckCircle2 className="w-8 h-8 text-emerald-400" />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-slate-50">
                Soglia abbassata · Pronto a entrare
              </p>
              <p className="text-xs text-slate-300 leading-relaxed">
                Tieni la vista larga nei primi 5 minuti e lascia girare il corpo
                in automatico.
              </p>
            </div>

            <button
              type="button"
              onClick={handleClose}
              className="select-none w-full min-h-[52px] px-4 rounded-2xl bg-slate-100 text-slate-950 font-bold text-xs uppercase tracking-wider active:scale-[0.985] transition-all"
            >
              Pronto — Chiudi
            </button>

            <button
              type="button"
              onClick={() => {
                setIsImmersive?.(false);
                navigateWithIntent?.('score', {
                  quickClaim: {
                    type: 'win',
                    context: activeContext.scoreContext,
                  },
                });
              }}
              className="select-none w-full min-h-[48px] px-4 rounded-2xl border border-emerald-400/50 bg-emerald-500/15 hover:bg-emerald-500/24 text-emerald-300 font-semibold text-xs flex items-center justify-center gap-1.5 active:scale-[0.985] transition-all"
            >
              <Trophy className="w-4 h-4 shrink-0" />
              È filato tutto liscio? Segna Prova Vinta (+PTS)
            </button>
          </div>
        ) : (
          <div className="min-h-[210px] rounded-2xl p-4 border border-slate-800 bg-slate-950/85 flex flex-col items-center justify-center text-center gap-3.5">
            {currentPhase === 1 && (
              <>
                <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-teal-400">
                  Abbassa la Soglia del 30%
                </p>
                <div className="relative w-32 h-32 flex items-center justify-center">
                  <div
                    aria-hidden="true"
                    style={{
                      transform: `scale(${breathState.scale.toFixed(3)})`,
                    }}
                    className="w-28 h-28 rounded-full bg-teal-500/25 border-2 border-teal-400/80 shadow-[0_0_28px_rgba(20,184,166,0.35)] oled-glow-soft"
                  />
                </div>
                <p className="text-sm font-mono font-bold tracking-wider uppercase text-teal-200">
                  {isRunning ? breathState.label : '4 CICLI DI SOSPIRO 2+1'}
                </p>
                <p className="text-[11px] text-slate-400">
                  Mascella morbida • Spalle basse
                </p>
              </>
            )}

            {currentPhase === 2 && (
              <>
                <span className="px-2.5 py-1 rounded-lg border border-amber-400/40 bg-amber-500/15 text-[10px] font-mono font-semibold uppercase tracking-[0.14em] text-amber-300">
                  La tua Prima Mossa · {activeContext.shortLabel}
                </span>
                <p className="text-sm sm:text-base font-semibold text-slate-50 leading-relaxed px-1">
                  {activeContext.firstMove}
                </p>
                <p className="text-[11px] text-slate-400">
                  Visualizzala ora in 10 secondi: appena entri, eseguila senza
                  esitare.
                </p>
              </>
            )}

            {currentPhase === 3 && (
              <>
                <span className="px-2.5 py-1 rounded-lg border border-sky-400/40 bg-sky-500/15 text-[10px] font-mono font-semibold uppercase tracking-[0.14em] text-sky-300">
                  Vista 180° &amp; Ingresso
                </span>
                <p className="text-sm sm:text-base font-semibold text-slate-50 leading-relaxed px-1">
                  Allarga la vista periferica ai bordi dello spazio. Non cercare
                  garanzia zero: entra e lascia scorrere i primi 5 minuti.
                </p>
                <p className="text-[11px] text-teal-300 font-mono uppercase tracking-wider">
                  Piedi saldi • Sguardo largo
                </p>
              </>
            )}
          </div>
        )}

        {/* Controlli Avvia / Pausa */}
        {!isCompleted && (
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={handleStartOrToggle}
              className="select-none col-span-2 min-h-[54px] px-4 rounded-2xl bg-amber-500 text-slate-950 font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 active:scale-[0.985] transition-all shadow-[0_8px_22px_-8px_rgba(245,158,11,0.6)]"
            >
              {isRunning ? (
                <>
                  <Pause className="w-4 h-4" />
                  Pausa
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" />
                  {elapsedSec > 0 ? 'Riprendi 90s' : 'Avvia Routine 90s'}
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                tapHaptic();
                setIsRunning(false);
                stopSilentPlaybackKeepAlive();
                elapsedRef.current = 0;
                lastCueKeyRef.current = null;
                setElapsedSec(0);
              }}
              className="select-none min-h-[54px] px-3 rounded-2xl border border-slate-800 bg-slate-950/80 text-slate-300 text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-1.5 active:scale-[0.985] transition-all"
            >
              <RotateCcw className="w-4 h-4" />
              Reset
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// CONTENITORE PRINCIPALE — LEVEL 2 GUIDA & SEGNALI (4 TAB + PRE-INGRESSO)
// ============================================================================

export default function Level2Wave({
  isImmersive = false,
  setIsImmersive,
  navigateWithIntent,
  intent = null,
  onConsumeIntent,
}) {
  const [activeTab, setActiveTab] = useState('sintomi');
  const [antiLoopSubMode, setAntiLoopSubMode] = useState('radar');
  const [showPreEntry, setShowPreEntry] = useState(false);
  const [preEntryContext, setPreEntryContext] = useState('Classe / Scuola');

  useEffect(() => {
    return () => {
      setIsImmersive?.(false);
    };
  }, [setIsImmersive]);

  useEffect(() => {
    if (!intent?.payload) return;
    const payload = intent.payload;

    if (payload.openPreEntry) {
      if (payload.preEntryContext) {
        setPreEntryContext(payload.preEntryContext);
      }
      setShowPreEntry(true);
    } else {
      setShowPreEntry(false);
      if (
        payload.tab &&
        WAVE_TABS.some((t) => t.id === payload.tab)
      ) {
        setActiveTab(payload.tab);
      }
      if (payload.subTab === 'fiveMin') {
        setActiveTab('antiloop');
        setAntiLoopSubMode('window5');
      } else if (payload.subTab === 'challenge') {
        setActiveTab('antiloop');
        setAntiLoopSubMode('radar');
      }
    }

    onConsumeIntent?.();
  }, [intent, onConsumeIntent]);

  const handleSelectTab = (tabId) => {
    tapHaptic();
    setShowPreEntry(false);
    setActiveTab(tabId);
  };

  const handleNavigateBridge = (bridge) => {
    if (!bridge) return;
    if (bridge.section === 'guida') {
      tapHaptic();
      const bIntent = bridge.intent || {};
      if (bIntent.openPreEntry) {
        if (bIntent.preEntryContext) {
          setPreEntryContext(bIntent.preEntryContext);
        }
        setShowPreEntry(true);
      } else {
        setShowPreEntry(false);
        if (bIntent.tab && WAVE_TABS.some((t) => t.id === bIntent.tab)) {
          setActiveTab(bIntent.tab);
        }
        if (bIntent.subTab === 'fiveMin') {
          setActiveTab('antiloop');
          setAntiLoopSubMode('window5');
        } else if (bIntent.subTab === 'challenge') {
          setActiveTab('antiloop');
          setAntiLoopSubMode('radar');
        }
      }
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }
    navigateWithIntent?.(bridge.section, bridge.intent);
  };

  return (
    <section
      aria-label="Modalità 02 — Guida & Segnali"
      className="flex flex-col gap-3 pt-0.5 pb-2"
    >
      {!isImmersive && !showPreEntry && (
        <>
          <div className="flex items-center justify-between px-0.5">
            <span className="text-[11px] font-mono font-semibold uppercase tracking-[0.18em] text-amber-400">
              Guida &amp; Segnali
            </span>
          </div>

          {/* Banner Compatto Routine Pre-Ingresso (90s) */}
          <button
            type="button"
            onClick={() => {
              tapHaptic();
              setShowPreEntry(true);
            }}
            className="select-none w-full rounded-2xl p-3.5 border border-amber-500/40 border-t-amber-400/50 bg-gradient-to-r from-amber-500/14 via-slate-900/95 to-teal-500/10 hover:border-amber-400/60 active:scale-[0.985] transition-all text-left flex items-center justify-between gap-3 shadow-lg shadow-black/40"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="flex items-center justify-center w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/40 text-amber-300 shrink-0">
                <Compass className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <p className="text-xs sm:text-[13px] font-semibold text-amber-200 leading-snug">
                  Stai per entrare? → Routine Pre-Ingresso (90s)
                </p>
                <p className="text-[11px] text-slate-400 truncate mt-0.5">
                  Abbassa la soglia prima di classe, tavola, pullman o campo
                </p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-amber-300 shrink-0" />
          </button>

          {/* Barra superiore a 4 tab su singola riga */}
          <div
            role="tablist"
            aria-label="Strumenti Guida & Segnali"
            className="grid grid-cols-4 gap-1.5 p-1 rounded-2xl bg-slate-900/90 border border-slate-800/90"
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
                  className={`select-none min-h-[44px] px-1 rounded-xl text-[11px] font-semibold tracking-wide transition-all duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                    isActive
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/45'
                      : 'text-slate-400 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </>
      )}

      {/* Vista Routine Pre-Ingresso 90s oppure Tab attivo */}
      {showPreEntry ? (
        <PreEntry90sFlow
          key={preEntryContext}
          initialContext={preEntryContext}
          isImmersive={isImmersive}
          setIsImmersive={setIsImmersive}
          onClose={() => {
            setShowPreEntry(false);
            setIsImmersive?.(false);
          }}
          navigateWithIntent={navigateWithIntent}
        />
      ) : (
        <div role="tabpanel">
          {activeTab === 'sintomi' && (
            <SintomiTab onNavigateBridge={handleNavigateBridge} />
          )}
          {activeTab === 'filtro' && <FiltroTab />}
          {activeTab === 'scenari' && (
            <ScenariTab onNavigateBridge={handleNavigateBridge} />
          )}
          {activeTab === 'antiloop' && (
            <AntiLoopTab
              subMode={antiLoopSubMode}
              onSubModeChange={setAntiLoopSubMode}
              isImmersive={isImmersive}
              setIsImmersive={setIsImmersive}
              navigateWithIntent={navigateWithIntent}
            />
          )}
        </div>
      )}
    </section>
  );
}
