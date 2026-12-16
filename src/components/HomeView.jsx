import {
  Zap,
  Waves,
  Trophy,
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
  scoreSummary = null,
}) {
  const totalPoints = scoreSummary?.totalPoints ?? 0;
  const rankLabel = scoreSummary?.currentRank?.label ?? 'Lv.1 • Punto Fermo';

  return (
    <section
      aria-label="Selezione modalità"
      className="flex flex-col gap-3 pt-1 pb-4"
    >
      {/* 1. In alto: Card Frase-Ancora Random 100% Stealth */}
      {showAnchorOnHome && currentAnchor && (
        <div
          aria-label="Focus del momento"
          className="rounded-2xl p-3.5 border border-indigo-500/30 bg-gradient-to-br from-slate-900/95 via-slate-900/90 to-teal-950/30 flex flex-col gap-2"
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
                className="select-none inline-flex items-center justify-center min-h-[36px] min-w-[36px] rounded-xl border border-slate-800 bg-slate-950/75 text-slate-300 hover:text-teal-300 hover:border-teal-500/40 active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400"
              >
                <RotateCw className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={onOpenAnchors}
                className="select-none inline-flex items-center gap-1 min-h-[36px] px-2.5 rounded-xl border border-slate-800 bg-slate-950/75 text-[10px] font-mono uppercase tracking-wider text-indigo-300 hover:border-indigo-400/40 active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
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

      {/* 2. Card Grande 1 — Reset Rapido */}
      <button
        type="button"
        onClick={() => onNavigate('reset')}
        className="select-none group relative w-full text-left min-h-[154px] p-5 rounded-3xl overflow-hidden border border-[#14b8a6]/35 bg-gradient-to-br from-slate-900 via-slate-900/95 to-[#14b8a6]/15 shadow-[0_12px_40px_-18px_rgba(20,184,166,0.35)] hover:border-[#14b8a6]/60 active:scale-[0.985] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14b8a6]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-12 -right-12 w-40 h-40 rounded-full bg-[#14b8a6]/12 blur-2xl group-hover:bg-[#14b8a6]/18 transition-colors"
        />

        <div className="relative flex flex-col justify-between h-full gap-3.5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#14b8a6]/12 border border-[#14b8a6]/30 text-[11px] font-mono font-medium tracking-[0.16em] text-[#14b8a6] uppercase">
              01 · Rapido
            </span>
            <span className="flex items-center justify-center w-10 h-10 rounded-2xl bg-[#14b8a6]/15 border border-[#14b8a6]/30 text-[#14b8a6]">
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

      {/* 3. Card Grande 2 — Guida & Segnali */}
      <button
        type="button"
        onClick={() => onNavigate('wave')}
        className="select-none group relative w-full text-left min-h-[116px] p-5 rounded-3xl overflow-hidden border border-slate-800/90 bg-gradient-to-br from-slate-900/95 via-slate-900/90 to-[#f59e0b]/10 hover:border-[#f59e0b]/45 active:scale-[0.985] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f59e0b]"
      >
        <div className="relative flex flex-col justify-between h-full gap-3">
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
              <p className="text-xs sm:text-sm text-slate-400 leading-snug">
                Spiegazioni di cosa senti, test rapido e situazioni
              </p>
            </div>
            <ArrowUpRight className="w-4 h-4 shrink-0 text-slate-500 group-hover:text-[#f59e0b] transition-colors mb-1" />
          </div>
        </div>
      </button>

      {/* 4. Griglia 2 Colonne: Score & Tenuta | Base Lab */}
      <div className="grid grid-cols-2 gap-3">
        {/* Sinistra: Score & Tenuta (Smeraldo #10b981) */}
        <button
          type="button"
          onClick={() => onNavigate('score')}
          className="select-none group relative text-left min-h-[146px] p-4 rounded-3xl overflow-hidden border border-[#10b981]/35 bg-gradient-to-br from-slate-900/95 via-slate-900/90 to-[#10b981]/14 hover:border-[#10b981]/60 active:scale-[0.98] transition-all duration-150 flex flex-col justify-between gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10b981]"
        >
          <div className="flex items-center justify-between gap-1">
            <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#10b981]/15 border border-[#10b981]/35 text-[10px] font-mono font-bold text-[#34d399] tabular-nums">
              {totalPoints} PTS
            </span>
            <span className="flex items-center justify-center w-8 h-8 rounded-xl bg-[#10b981]/15 border border-[#10b981]/30 text-[#10b981] shrink-0">
              <Trophy className="w-4 h-4" strokeWidth={2} />
            </span>
          </div>

          <div className="space-y-1">
            <h2 className="text-base font-semibold tracking-tight text-slate-50 leading-tight">
              Score &amp; Tenuta
            </h2>
            <p className="text-[11px] font-mono text-emerald-300/90 leading-snug line-clamp-2">
              {rankLabel}
            </p>
          </div>
        </button>

        {/* Destra: Base Lab (Indaco #6366f1) */}
        <button
          type="button"
          onClick={() => onNavigate('lab')}
          className="select-none group relative text-left min-h-[146px] p-4 rounded-3xl overflow-hidden border border-slate-800/90 bg-gradient-to-br from-slate-900/95 via-slate-900/90 to-[#6366f1]/12 hover:border-[#6366f1]/50 active:scale-[0.98] transition-all duration-150 flex flex-col justify-between gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366f1]"
        >
          <div className="flex items-center justify-between gap-1">
            <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#6366f1]/12 border border-[#6366f1]/30 text-[10px] font-mono font-medium text-[#a5b4fc] uppercase">
              Sistema
            </span>
            <span className="flex items-center justify-center w-8 h-8 rounded-xl bg-[#6366f1]/15 border border-[#6366f1]/30 text-[#818cf8] shrink-0">
              <SlidersHorizontal className="w-4 h-4" strokeWidth={1.9} />
            </span>
          </div>

          <div className="space-y-1">
            <h2 className="text-base font-semibold tracking-tight text-slate-50 leading-tight">
              Base Lab
            </h2>
            <p className="text-[11px] text-slate-400 leading-snug">
              Meccanica, regole e frasi
            </p>
          </div>
        </button>
      </div>
    </section>
  );
}
