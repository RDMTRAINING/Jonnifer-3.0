import {
  Zap,
  Waves,
  Trophy,
  SlidersHorizontal,
  ArrowUpRight,
  RotateCw,
  Bookmark,
  Play,
  Compass,
} from 'lucide-react';
import Linea22Watermark from './Linea22Watermark';

export default function HomeView({
  onNavigate,
  onNavigateWithIntent,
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
      className="relative flex flex-col gap-3 pt-0.5 pb-4"
    >
      {/* Filigrana tattica leggerissima "Linea dei 22" */}
      <Linea22Watermark className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[340px] text-teal-200 opacity-[0.04] z-0" />

      <div className="relative z-10 flex flex-col gap-3">
        {/* 1. In alto: Card Frase-Ancora Random 100% Stealth */}
        {showAnchorOnHome && currentAnchor && (
          <div
            aria-label="Focus del momento"
            className="rounded-2xl p-3.5 border border-indigo-500/30 border-t-white/10 shadow-lg shadow-black/40 bg-gradient-to-br from-slate-900/95 via-slate-900/90 to-teal-950/30 flex flex-col gap-2"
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

        {/* 2. Card Grande 1 — Reset Rapido + Shortcut Pilota Automatico 2 Min */}
        <div className="relative rounded-3xl overflow-hidden border border-[#14b8a6]/35 border-t-white/15 bg-gradient-to-br from-slate-900 via-slate-900/95 to-[#14b8a6]/15 shadow-lg shadow-black/40 flex flex-col">
          <div
            aria-hidden="true"
            className="oled-glow-soft pointer-events-none absolute -top-12 -right-12 w-40 h-40 rounded-full bg-[#14b8a6]/12 blur-2xl"
          />

          <button
            type="button"
            onClick={() => onNavigate('reset')}
            className="select-none group relative w-full text-left px-5 pt-4 pb-3.5 flex flex-col gap-3 active:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#14b8a6]"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#14b8a6]/12 border border-[#14b8a6]/30 text-[11px] font-mono font-medium tracking-[0.16em] text-[#14b8a6] uppercase">
                01 · Rapido
              </span>
              <span className="flex items-center justify-center w-9 h-9 rounded-2xl bg-[#14b8a6]/15 border border-[#14b8a6]/30 text-[#14b8a6]">
                <Zap className="w-4 h-4" strokeWidth={2} />
              </span>
            </div>

            <div className="flex items-end justify-between gap-2">
              <div className="space-y-0.5">
                <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-50">
                  Reset Rapido
                </h1>
                <p className="text-xs sm:text-sm text-slate-300/90 leading-snug">
                  Strumenti immediati per calmare il picco
                </p>
              </div>
              <ArrowUpRight className="w-4 h-4 text-[#14b8a6] shrink-0 mb-1" />
            </div>
          </button>

          {/* Pillola rapida diretta Pilota Automatico (2 Min) */}
          <div className="relative px-3.5 pb-3.5">
            <button
              type="button"
              onClick={() =>
                onNavigateWithIntent('reset', { startAutoPilot: true })
              }
              className="select-none w-full min-h-[46px] px-3.5 rounded-2xl border border-teal-400/45 bg-teal-500/18 hover:bg-teal-500/26 active:scale-[0.985] transition-all flex items-center justify-between gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400"
            >
              <span className="inline-flex items-center gap-2 text-xs font-bold tracking-wide text-teal-200 uppercase">
                <Play className="w-3.5 h-3.5 fill-current shrink-0" />
                Pilota Automatico (2 Min)
              </span>
              <span className="text-[10px] font-mono text-teal-300/90">
                Zero scelte →
              </span>
            </button>
          </div>
        </div>

        {/* 3. Card Grande 2 — Guida & Segnali + Shortcut Pre-Ingresso 90s */}
        <div className="relative rounded-3xl overflow-hidden border border-slate-800/90 border-t-white/10 bg-gradient-to-br from-slate-900/95 via-slate-900/90 to-[#f59e0b]/10 shadow-lg shadow-black/40 flex flex-col">
          <button
            type="button"
            onClick={() => onNavigate('wave')}
            className="select-none group relative w-full text-left px-5 pt-4 pb-3 flex flex-col gap-2.5 active:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#f59e0b]"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#f59e0b]/12 border border-[#f59e0b]/25 text-[11px] font-mono font-medium tracking-[0.16em] text-[#f59e0b] uppercase">
                02 · Guida
              </span>
              <span className="flex items-center justify-center w-9 h-9 rounded-2xl bg-[#f59e0b]/12 border border-[#f59e0b]/25 text-[#f59e0b]">
                <Waves className="w-4 h-4" strokeWidth={1.9} />
              </span>
            </div>

            <div className="flex items-end justify-between gap-3">
              <div className="space-y-0.5">
                <h2 className="text-lg sm:text-xl font-semibold tracking-tight text-slate-100">
                  Guida &amp; Segnali
                </h2>
                <p className="text-xs sm:text-sm text-slate-400 leading-snug">
                  Spiegazioni di cosa senti, test rapido e situazioni
                </p>
              </div>
              <ArrowUpRight className="w-4 h-4 shrink-0 text-slate-500 group-hover:text-[#f59e0b] transition-colors mb-1" />
            </div>
          </button>

          <div className="px-3.5 pb-3.5">
            <button
              type="button"
              onClick={() =>
                onNavigateWithIntent('guida', { openPreEntry: true })
              }
              className="select-none w-full min-h-[42px] px-3.5 rounded-2xl border border-amber-500/35 bg-amber-500/10 hover:bg-amber-500/16 active:scale-[0.985] transition-all flex items-center justify-between gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-300">
                <Compass className="w-3.5 h-3.5 shrink-0" />
                Routine Pre-Ingresso (90s)
              </span>
              <span className="text-[10px] font-mono text-amber-300/80">
                Avvia →
              </span>
            </button>
          </div>
        </div>

        {/* 4. Griglia 2 Colonne: Score & Tenuta | Base Lab */}
        <div className="grid grid-cols-2 gap-3">
          {/* Sinistra: Score & Tenuta (Smeraldo #10b981) */}
          <button
            type="button"
            onClick={() => onNavigate('score')}
            className="select-none group relative text-left min-h-[136px] p-4 rounded-3xl overflow-hidden border border-[#10b981]/35 border-t-white/15 bg-gradient-to-br from-slate-900/95 via-slate-900/90 to-[#10b981]/14 shadow-lg shadow-black/40 hover:border-[#10b981]/60 active:scale-[0.98] transition-all duration-150 flex flex-col justify-between gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10b981]"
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
            className="select-none group relative text-left min-h-[136px] p-4 rounded-3xl overflow-hidden border border-slate-800/90 border-t-white/10 bg-gradient-to-br from-slate-900/95 via-slate-900/90 to-[#6366f1]/12 shadow-lg shadow-black/40 hover:border-[#6366f1]/50 active:scale-[0.98] transition-all duration-150 flex flex-col justify-between gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366f1]"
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
      </div>
    </section>
  );
}
