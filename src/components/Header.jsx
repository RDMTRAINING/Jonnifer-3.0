import { ArrowLeft, RefreshCw, Moon } from 'lucide-react';

const MODULE_ACCENTS = {
  home: {
    dot: 'bg-emerald-400',
    ring: 'bg-emerald-400/20',
    label: 'ONLINE',
  },
  reset: {
    dot: 'bg-[#14b8a6]',
    ring: 'bg-[#14b8a6]/25',
    label: 'READY',
  },
  wave: {
    dot: 'bg-[#f59e0b]',
    ring: 'bg-[#f59e0b]/25',
    label: 'READY',
  },
  score: {
    dot: 'bg-[#10b981]',
    ring: 'bg-[#10b981]/25',
    label: 'READY',
  },
  lab: {
    dot: 'bg-[#6366f1]',
    ring: 'bg-[#6366f1]/25',
    label: 'READY',
  },
};

function Linea22Badge() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 512 512"
      width="24"
      height="24"
      aria-hidden="true"
      className="w-6 h-6 shrink-0 rounded-[6px] shadow-[0_0_10px_rgba(20,184,166,0.18)]"
    >
      <rect width="512" height="512" rx="112" fill="#020617" />
      <rect
        x="24"
        y="24"
        width="464"
        height="464"
        rx="96"
        fill="none"
        stroke="#1e293b"
        strokeWidth="20"
      />
      <g stroke="#64748b" strokeWidth="18" strokeLinecap="round">
        <line x1="148" y1="148" x2="148" y2="212" />
        <line x1="364" y1="148" x2="364" y2="212" />
        <line x1="148" y1="292" x2="148" y2="356" />
        <line x1="364" y1="292" x2="364" y2="356" />
      </g>
      <line
        x1="92"
        y1="180"
        x2="420"
        y2="180"
        stroke="#475569"
        strokeWidth="22"
        strokeDasharray="34 26"
        strokeLinecap="round"
      />
      <line
        x1="92"
        y1="324"
        x2="420"
        y2="324"
        stroke="#cbd5e1"
        strokeWidth="26"
        strokeLinecap="round"
      />
      <g
        opacity="0.9"
        stroke="#38bdf8"
        strokeWidth="22"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      >
        <line x1="256" y1="324" x2="256" y2="220" />
        <path d="M 224 252 L 256 220 L 288 252" />
      </g>
      <circle
        cx="256"
        cy="324"
        r="52"
        fill="none"
        stroke="#14b8a6"
        strokeOpacity="0.4"
        strokeWidth="14"
      />
      <circle cx="256" cy="324" r="28" fill="#14b8a6" />
      <circle cx="256" cy="324" r="10" fill="#ecfeff" />
    </svg>
  );
}

export default function Header({
  activeView,
  onGoHome,
  onRefresh,
  isRefreshing = false,
  oledMode = false,
  onToggleOled,
}) {
  const isHome = activeView === 'home';
  const status = MODULE_ACCENTS[activeView] || MODULE_ACCENTS.home;

  return (
    <header className="sticky top-0 z-30 safe-pt bg-slate-950/88 backdrop-blur-md border-b border-slate-900/90">
      <div className="flex items-center justify-between gap-1.5 px-3 pb-2 min-h-[54px]">
        <div className="flex items-center gap-1 min-w-0">
          {!isHome && (
            <button
              type="button"
              onClick={onGoHome}
              aria-label="Torna alla Home"
              className="select-none -ml-1 inline-flex items-center justify-center gap-1 min-h-[48px] min-w-[48px] px-2 rounded-2xl text-slate-300 hover:text-slate-100 hover:bg-slate-900/80 active:scale-95 active:bg-slate-900 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" strokeWidth={2} />
              <span className="text-[11px] font-medium tracking-wider uppercase">
                Home
              </span>
            </button>
          )}

          <div
            className={`flex items-center gap-2 min-w-0 ${isHome ? 'pl-1' : ''}`}
          >
            <Linea22Badge />
            <span className="text-[11px] sm:text-[13px] font-semibold tracking-[0.16em] sm:tracking-[0.22em] text-slate-100 uppercase truncate">
              JONNIFER 3.0
            </span>
          </div>
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          <div
            className="select-none inline-flex items-center gap-1.5 px-2 py-1 rounded-full bg-slate-900/90 border border-slate-800/90"
            aria-label={`Stato sistema: ${status.label}`}
          >
            <span className="relative flex h-2 w-2">
              <span
                className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-60 ${status.ring}`}
              />
              <span
                className={`relative inline-flex rounded-full h-2 w-2 ${status.dot}`}
              />
            </span>
            <span className="text-[10px] font-mono font-medium tracking-[0.14em] text-slate-300 uppercase">
              {status.label}
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleOled}
            aria-pressed={oledMode}
            aria-label="Modalità Notte OLED"
            title={oledMode ? 'Modalità Notte OLED attiva' : 'Attiva Modalità Notte OLED'}
            className={`select-none inline-flex items-center justify-center min-h-[48px] min-w-[44px] rounded-2xl transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 ${
              oledMode
                ? 'text-indigo-300 bg-white/[0.06] border border-white/10'
                : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900/80 border border-transparent'
            }`}
          >
            <Moon
              className="w-[17px] h-[17px]"
              strokeWidth={2}
              fill={oledMode ? 'currentColor' : 'none'}
            />
          </button>

          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            aria-label="Ricarica aggiornamenti"
            title="Ricarica aggiornamenti"
            className="select-none -mr-1 inline-flex items-center justify-center min-h-[48px] min-w-[44px] rounded-2xl text-slate-400 hover:text-slate-100 hover:bg-slate-900/80 active:scale-95 active:bg-slate-900 disabled:opacity-60 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500"
          >
            <RefreshCw
              className={`w-[17px] h-[17px] ${isRefreshing ? 'animate-spin text-teal-400' : ''}`}
              strokeWidth={2}
            />
          </button>
        </div>
      </div>
    </header>
  );
}
