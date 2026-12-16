import { useState, useCallback, useEffect } from 'react';
import Header from './components/Header';
import BottomNav from './components/BottomNav';
import HomeView from './components/HomeView';
import Level1Reset from './modules/Level1Reset';
import Level2Wave from './modules/Level2Wave';
import Level3Base from './modules/Level3Base';
import {
  loadPrefs,
  savePrefs,
  resetPrefs,
  triggerHaptic,
} from './utils/storage';
import { cleanRefreshParam, forceAppUpdate } from './utils/refresh';

export default function App() {
  const [activeView, setActiveView] = useState('home');
  const [prefs, setPrefs] = useState(() => loadPrefs());
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    cleanRefreshParam();
  }, []);

  const handleNavigate = useCallback((nextView) => {
    triggerHaptic(8);
    setActiveView(nextView);
    setPrefs(savePrefs({ lastModule: nextView }));
  }, []);

  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    forceAppUpdate();
  }, []);

  const handleToggleHaptics = useCallback(() => {
    setPrefs((current) => {
      const updated = savePrefs({ haptics: !current.haptics });
      if (updated.haptics) {
        triggerHaptic(10);
      }
      return updated;
    });
  }, []);

  const handleResetPrefs = useCallback(() => {
    triggerHaptic(12);
    setPrefs(resetPrefs());
  }, []);

  return (
    <div className="min-h-[100dvh] w-full bg-slate-950 text-slate-100">
      <div className="max-w-md mx-auto min-h-[100dvh] flex flex-col bg-slate-950 sm:border-x sm:border-slate-900/80 relative">
        <Header
          activeView={activeView}
          onGoHome={() => handleNavigate('home')}
          onRefresh={handleRefresh}
          isRefreshing={isRefreshing}
        />

        <main className="flex-1 px-4 pt-3 pb-28">
          {activeView === 'home' && <HomeView onNavigate={handleNavigate} />}
          {activeView === 'reset' && <Level1Reset />}
          {activeView === 'wave' && <Level2Wave />}
          {activeView === 'lab' && (
            <Level3Base
              prefs={prefs}
              onToggleHaptics={handleToggleHaptics}
              onResetPrefs={handleResetPrefs}
              onRefresh={handleRefresh}
              isRefreshing={isRefreshing}
            />
          )}
        </main>

        <BottomNav activeView={activeView} onNavigate={handleNavigate} />
      </div>
    </div>
  );
}
