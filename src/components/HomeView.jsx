import {
  Zap,
  Waves,
  SlidersHorizontal,
  ArrowUpRight,
  RotateCw,
  Bookmark,
} from 'lucide-react';

export default function HomeView({
  onNavigate,
  showAnchorOnHome = true,
  currentAnchor = null,
  onNextAnchor,
  onOpenAnchors,
}) {
  return (
    <section
      aria-label="Selezione modalità"
      className="flex flex-col gap-3.5 pt-1.5 pb-4"
    >
      <div className="flex items-center justify-between px-1">
        <p className="text-[11px] font-mono tracking-[0.2em] uppercase text-slate-500">
          Accesso rapido
        </p>
        <p className="text-[11px] font-mono tracking-[0.14em] uppercase text-slate-600">
          3 moduli
        </p>
      </div>

      {/* Card 01 — Reset Rapido (Principale, più grande e immediata in alto) */}
      <button
        type="button"
        onClick={() => onNavigate('reset')}
        className="select-none group relative w-full text-left min-h-[164px] p-5 rounded-3xl overflow-hidden border border-[#14b8a6]/35 bg-gradient-to-br from-slate-900 via-slate-900/95 to-[#14b8a6]/15 shadow-[0_12px_40px_-18px_rgba(20,184,166,0.35)] hover:border-[#14b8a6]/60 active:scale-[0.985] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14b8a6]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-12 -right-12 w-40 h-40 rounded-full bg-[#14b8a6]/12 blur-2xl group-hover:bg-[#14b8a6]/18 transition-colors"
        />

        <div className="relative flex flex-col justify-between h-full gap-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#14b8a6]/12 border border-[#14b8a6]/30 text-[11px] font-mono font-medium tracking-[0.16em] text-[#14b8a6] uppercase">
              01 · Rapido
            </span>
            <span className="flex items-center justify-center w-11 h-11 rounded-2xl bg-[#14b8a6]/15 border border-[#14b8a6]/30 text-[#14b8a6]">
              <Zap className="w-5 h-5" strokeWidth={2} />
            </span>
          </div>

          <div className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-50">
              Reset Rapido
            </h1>
            <p className="text-sm text-slate-300/90 leading-relaxed">
              Strumenti immediati per calmare il picco
            </p>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-800/80">
            <span className="text-xs font-medium tracking-wider uppercase text-[#14b8a6]">
              Avvia modalità
            </span>
            <ArrowUpRight className="w-4 h-4 text-[#14b8a6] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
          </div>
        </div>
      </button>

      {/* Card 02 — Guida & Segnali */}
      <button
        type="button"
        onClick={() => onNavigate('wave')}
        className="select-none group relative w-full text-left min-h-[118px] p-5 rounded-3xl overflow-hidden border border-slate-800/90 bg-gradient-to-br from-slate-900/95 via-slate-900/90 to-[#f59e0b]/8 hover:border-[#f59e0b]/45 active:scale-[0.985] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f59e0b]"
      >
        <div className="relative flex flex-col justify-between h-full gap-3.5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#f59e0b]/12 border border-[#f59e0b]/25 text-[11px] font-mono font-medium tracking-[0.16em] text-[#f59e0b] uppercase">
              02 · Guida
            </span>
            <span className="flex items-center justify-center w-10 h-10 rounded-2xl bg-[#f59e0b]/12 border border-[#f59e0b]/25 text-[#f59e0b]">
              <Waves className="w-5 h-5" strokeWidth={1.9} />
            </span>
          </div>

          <div className="flex items-end justify-between gap-3">
            <div className="space-y-0.5">
              <h2 className="text-xl font-semibold tracking-tight text-slate-100">
                Guida &amp; Segnali
              </h2>
              <p className="text-sm text-slate-400">
                Spiegazioni di cosa senti, test rapido e situazioni
              </p>
            </div>
            <ArrowUpRight className="w-4 h-4 shrink-0 text-slate-500 group-hover:text-[#f59e0b] transition-colors mb-1" />
          </div>
        </div>
      </button>

      {/* Card 03 — Base Lab */}
      <button
        type="button"
        onClick={() => onNavigate('lab')}
        className="select-none group relative w-full text-left min-h-[118px] p-5 rounded-3xl overflow-hidden border border-slate-800/90 bg-gradient-to-br from-slate-900/95 via-slate-900/90 to-[#6366f1]/8 hover:border-[#6366f1]/45 active:scale-[0.985] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366f1]"
      >
        <div className="relative flex flex-col justify-between h-full gap-3.5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#6366f1]/12 border border-[#6366f1]/25 text-[11px] font-mono font-medium tracking-[0.16em] text-[#6366f1] uppercase">
              03 · Sistema
            </span>
            <span className="flex items-center justify-center w-10 h-10 rounded-2xl bg-[#6366f1]/12 border border-[#6366f1]/25 text-[#6366f1]">
              <SlidersHorizontal className="w-5 h-5" strokeWidth={1.9} />
            </span>
          </div>

          <div className="flex items-end justify-between gap-3">
            <div className="space-y-0.5">
              <h2 className="text-xl font-semibold tracking-tight text-slate-100">
                Base Lab
              </h2>
              <p className="text-sm text-slate-400">
                Come funziona il corpo, tenuta e frasi
              </p>
            </div>
            <ArrowUpRight className="w-4 h-4 shrink-0 text-slate-500 group-hover:text-[#6366f1] transition-colors mb-1" />
          </div>
        </div>
      </button>

      {/* Card Frase-Ancora Random 100% Stealth ("Focus del momento") */}
      {showAnchorOnHome && currentAnchor && (
        <div
          aria-label="Focus del momento"
          className="rounded-2xl p-4 border border-indigo-500/30 bg-gradient-to-br from-slate-900/95 via-slate-900/90 to-teal-950/30 flex flex-col gap-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-indigo-500/12 border border-indigo-400/25 text-[10px] font-mono font-medium tracking-[0.16em] text-indigo-300 uppercase">
              <Bookmark className="w-3 h-3 text-teal-400" />
              Focus del momento
            </span>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={onNextAnchor}
                aria-label="Cambia frase"
                title="Cambia frase"
                className="select-none inline-flex items-center justify-center min-h-[38px] min-w-[38px] rounded-xl border border-slate-800 bg-slate-950/75 text-slate-300 hover:text-teal-300 hover:border-teal-500/40 active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400"
              >
                <RotateCw className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={onOpenAnchors}
                className="select-none inline-flex items-center gap-1 min-h-[38px] px-2.5 rounded-xl border border-slate-800 bg-slate-950/75 text-[10px] font-mono uppercase tracking-wider text-indigo-300 hover:border-indigo-400/40 active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
              >
                Ancore
                <ArrowUpRight className="w-3 h-3" />
              </button>
            </div>
          </div>

          <p className="text-xs sm:text-[13px] text-slate-100 leading-relaxed font-medium">
            “{currentAnchor.text}”
          </p>
        </div>
      )}
    </section>
  );
}
