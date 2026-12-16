import { Home, Zap, Waves, Trophy, SlidersHorizontal } from 'lucide-react';

const NAV_ITEMS = [
  {
    id: 'home',
    label: 'Home',
    icon: Home,
    activeText: 'text-slate-50',
    activeBar: 'bg-slate-200',
    activeBg: 'bg-slate-800/70',
  },
  {
    id: 'reset',
    label: 'Reset',
    icon: Zap,
    activeText: 'text-[#14b8a6]',
    activeBar: 'bg-[#14b8a6]',
    activeBg: 'bg-[#14b8a6]/12',
  },
  {
    id: 'wave',
    label: 'Guida',
    icon: Waves,
    activeText: 'text-[#f59e0b]',
    activeBar: 'bg-[#f59e0b]',
    activeBg: 'bg-[#f59e0b]/12',
  },
  {
    id: 'score',
    label: 'Score',
    icon: Trophy,
    activeText: 'text-[#10b981]',
    activeBar: 'bg-[#10b981]',
    activeBg: 'bg-[#10b981]/14',
  },
  {
    id: 'lab',
    label: 'Lab',
    icon: SlidersHorizontal,
    activeText: 'text-[#6366f1]',
    activeBar: 'bg-[#6366f1]',
    activeBg: 'bg-[#6366f1]/12',
  },
];

export default function BottomNav({ activeView, onNavigate }) {
  return (
    <nav
      aria-label="Navigazione principale"
      className="fixed bottom-0 left-0 right-0 z-40 pointer-events-none"
    >
      <div className="max-w-md mx-auto pointer-events-auto bg-slate-950/92 backdrop-blur-lg border-t border-slate-800/80 safe-pb">
        <div className="grid grid-cols-5 gap-0.5 px-1.5 py-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`select-none relative flex flex-col items-center justify-center gap-1 min-h-[56px] px-0.5 rounded-2xl transition-all duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500 ${
                  isActive
                    ? `${item.activeBg} ${item.activeText}`
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`absolute top-1 h-[2px] w-6 rounded-full transition-opacity duration-150 ${
                    isActive ? `${item.activeBar} opacity-100` : 'opacity-0'
                  }`}
                />
                <Icon
                  className="w-[19px] h-[19px]"
                  strokeWidth={isActive ? 2.2 : 1.75}
                />
                <span className="text-[11px] font-medium tracking-tight leading-none">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
