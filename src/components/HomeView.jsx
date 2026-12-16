import { Zap, Waves, SlidersHorizontal, ArrowUpRight } from 'lucide-react';

export default function HomeView({ onNavigate }) {
  return (
    <section
      aria-label="Selezione modalità"
      className="flex flex-col gap-4 pt-2 pb-4"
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
        className="select-none group relative w-full text-left min-h-[176px] p-6 rounded-3xl overflow-hidden border border-[#14b8a6]/35 bg-gradient-to-br from-slate-900 via-slate-900/95 to-[#14b8a6]/15 shadow-[0_12px_40px_-18px_rgba(20,184,166,0.35)] hover:border-[#14b8a6]/60 active:scale-[0.985] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14b8a6]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-12 -right-12 w-40 h-40 rounded-full bg-[#14b8a6]/12 blur-2xl group-hover:bg-[#14b8a6]/18 transition-colors"
        />

        <div className="relative flex flex-col justify-between h-full gap-5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#14b8a6]/12 border border-[#14b8a6]/30 text-[11px] font-mono font-medium tracking-[0.16em] text-[#14b8a6] uppercase">
              01 · Rapido
            </span>
            <span className="flex items-center justify-center w-11 h-11 rounded-2xl bg-[#14b8a6]/15 border border-[#14b8a6]/30 text-[#14b8a6]">
              <Zap className="w-5 h-5" strokeWidth={2} />
            </span>
          </div>

          <div className="space-y-1.5">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-50">
              Reset Rapido
            </h1>
            <p className="text-sm text-slate-300/90 leading-relaxed">
              Stabilizzazione immediata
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

      {/* Card 02 — Onda Media */}
      <button
        type="button"
        onClick={() => onNavigate('wave')}
        className="select-none group relative w-full text-left min-h-[128px] p-5 rounded-3xl overflow-hidden border border-slate-800/90 bg-gradient-to-br from-slate-900/95 via-slate-900/90 to-[#f59e0b]/8 hover:border-[#f59e0b]/45 active:scale-[0.985] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f59e0b]"
      >
        <div className="relative flex flex-col justify-between h-full gap-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#f59e0b]/12 border border-[#f59e0b]/25 text-[11px] font-mono font-medium tracking-[0.16em] text-[#f59e0b] uppercase">
              02 · Continuo
            </span>
            <span className="flex items-center justify-center w-10 h-10 rounded-2xl bg-[#f59e0b]/12 border border-[#f59e0b]/25 text-[#f59e0b]">
              <Waves className="w-5 h-5" strokeWidth={1.9} />
            </span>
          </div>

          <div className="flex items-end justify-between gap-3">
            <div className="space-y-1">
              <h2 className="text-xl font-semibold tracking-tight text-slate-100">
                Onda Media
              </h2>
              <p className="text-sm text-slate-400">
                Gestione carico in corso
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
        className="select-none group relative w-full text-left min-h-[128px] p-5 rounded-3xl overflow-hidden border border-slate-800/90 bg-gradient-to-br from-slate-900/95 via-slate-900/90 to-[#6366f1]/8 hover:border-[#6366f1]/45 active:scale-[0.985] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366f1]"
      >
        <div className="relative flex flex-col justify-between h-full gap-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#6366f1]/12 border border-[#6366f1]/25 text-[11px] font-mono font-medium tracking-[0.16em] text-[#6366f1] uppercase">
              03 · Sistema
            </span>
            <span className="flex items-center justify-center w-10 h-10 rounded-2xl bg-[#6366f1]/12 border border-[#6366f1]/25 text-[#6366f1]">
              <SlidersHorizontal className="w-5 h-5" strokeWidth={1.9} />
            </span>
          </div>

          <div className="flex items-end justify-between gap-3">
            <div className="space-y-1">
              <h2 className="text-xl font-semibold tracking-tight text-slate-100">
                Base Lab
              </h2>
              <p className="text-sm text-slate-400">
                Strumenti e calibrazione
              </p>
            </div>
            <ArrowUpRight className="w-4 h-4 shrink-0 text-slate-500 group-hover:text-[#6366f1] transition-colors mb-1" />
          </div>
        </div>
      </button>
    </section>
  );
}
