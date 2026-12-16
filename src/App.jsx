import { useState, useCallback, useEffect } from 'react';
import Header from './components/Header';
import BottomNav from './components/BottomNav';
import HomeView from './components/HomeView';
import Level1Reset from './modules/Level1Reset';
import Level2Wave from './modules/Level2Wave';
import Level3Base from './modules/Level3Base';
import Level4Score from './modules/Level4Score';
import {
  loadPrefs,
  savePrefs,
  resetPrefs,
  pickRandomActiveAnchor,
  getScoreSummary,
  triggerHaptic,
} from './utils/storage';
import { cleanRefreshParam, forceAppUpdate } from './utils/refresh';

export default function App() {
  const [activeView, setActiveView] = useState('home');
  const [labInitialTab, setLabInitialTab] = useState('sistema');
  const [prefs, setPrefs] = useState(() => loadPrefs());
  const [scoreSummary, setScoreSummary] = useState(() => getScoreSummary());
  const [homeAnchor, setHomeAnchor] = useState(() =>
    pickRandomActiveAnchor(loadPrefs().anchors)
  );
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    cleanRefreshParam();
  }, []);

  const syncHomeAnchorFromPrefs = useCallback((freshPrefs) => {
    setHomeAnchor((prev) => {
      const activeList = (freshPrefs.anchors || []).filter(
        (a) => a && a.active
      );
      if (activeList.length === 0) return null;
      if (prev && activeList.some((a) => a.id === prev.id)) {
        return activeList.find((a) => a.id === prev.id);
      }
      return pickRandomActiveAnchor(freshPrefs.anchors);
    });
  }, []);

  const handleScoreChange = useCallback(() => {
    const freshPrefs = loadPrefs();
    setPrefs(freshPrefs);
    setScoreSummary(getScoreSummary());
    syncHomeAnchorFromPrefs(freshPrefs);
  }, [syncHomeAnchorFromPrefs]);

  const handleNavigate = useCallback(
    (nextView) => {
      triggerHaptic(20);
      if (nextView === 'lab') {
        setLabInitialTab('sistema');
      }
      const updated = savePrefs({ lastModule: nextView });
      setPrefs(updated);
      if (nextView === 'home') {
        syncHomeAnchorFromPrefs(updated);
        setScoreSummary(getScoreSummary());
      }
      setActiveView(nextView);
    },
    [syncHomeAnchorFromPrefs]
  );

  const handleOpenAnchors = useCallback(() => {
    triggerHaptic(20);
    setLabInitialTab('ancore');
    setPrefs(savePrefs({ lastModule: 'lab' }));
    setActiveView('lab');
  }, []);

  const handleNextHomeAnchor = useCallback(() => {
    triggerHaptic(20);
    const fresh = loadPrefs();
    setPrefs(fresh);
    setHomeAnchor((prev) =>
      pickRandomActiveAnchor(fresh.anchors, prev?.id || null)
    );
  }, []);

  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    forceAppUpdate();
  }, []);

  const handleResetPrefs = useCallback(
    (options) => {
      triggerHaptic(25);
      const next = resetPrefs(options);
      setPrefs(next);
      syncHomeAnchorFromPrefs(next);
      return next;
    },
    [syncHomeAnchorFromPrefs]
  );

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
          {activeView === 'home' && (
            <HomeView
              onNavigate={handleNavigate}
              showAnchorOnHome={prefs.showAnchorOnHome}
              currentAnchor={homeAnchor}
              onNextAnchor={handleNextHomeAnchor}
              onOpenAnchors={handleOpenAnchors}
              scoreSummary={scoreSummary}
            />
          )}
          {activeView === 'reset' && <Level1Reset />}
          {activeView === 'wave' && <Level2Wave />}
          {activeView === 'score' && (
            <Level4Score onScoreChange={handleScoreChange} />
          )}
          {activeView === 'lab' && (
            <Level3Base
              initialTab={labInitialTab}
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
