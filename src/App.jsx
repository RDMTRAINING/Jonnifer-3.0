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

function normalizeSection(section) {
  if (section === 'guida') return 'wave';
  if (['home', 'reset', 'wave', 'score', 'lab'].includes(section)) {
    return section;
  }
  return 'home';
}

export default function App() {
  const [activeView, setActiveView] = useState('home');
  const [labInitialTab, setLabInitialTab] = useState('sistema');
  const [prefs, setPrefs] = useState(() => loadPrefs());
  const [scoreSummary, setScoreSummary] = useState(() => getScoreSummary());
  const [homeAnchor, setHomeAnchor] = useState(() =>
    pickRandomActiveAnchor(loadPrefs().anchors)
  );
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isImmersive, setIsImmersive] = useState(false);
  const [navIntent, setNavIntent] = useState(null);

  const oledMode = Boolean(prefs.oledMode);

  useEffect(() => {
    cleanRefreshParam();
  }, []);

  // Sincronizza la classe oled-mode su html/body e il meta theme-color per iOS
  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.classList.toggle('oled-mode', oledMode);
    document.body.classList.toggle('oled-mode', oledMode);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', oledMode ? '#000000' : '#020617');
    }
  }, [oledMode]);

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

  const clearNavIntent = useCallback(() => {
    setNavIntent(null);
  }, []);

  /**
   * Router interno con ponti a 1 tap tra moduli.
   * Esempi:
   * - navigateWithIntent('reset', { tab: 'breath' | 'focus' | ..., startAutoPilot: true })
   * - navigateWithIntent('guida', { tab: 'antiloop', subTab: 'fiveMin' | 'challenge', openPreEntry: true })
   * - navigateWithIntent('score', { quickClaim: { type: 'wave', bestTool: 'Sospiro', actions: [...] } })
   */
  const navigateWithIntent = useCallback(
    (rawSection, intent = null) => {
      triggerHaptic(20);
      const nextView = normalizeSection(rawSection);
      setIsImmersive(false);

      if (nextView === 'lab') {
        setLabInitialTab(intent?.tab || 'sistema');
      }

      if (intent && typeof intent === 'object') {
        setNavIntent({
          section: nextView,
          payload: intent,
          token: Date.now() + Math.random(),
        });
      } else {
        setNavIntent(null);
      }

      const updated = savePrefs({ lastModule: nextView });
      setPrefs(updated);
      if (nextView === 'home') {
        syncHomeAnchorFromPrefs(updated);
        setScoreSummary(getScoreSummary());
      }
      setActiveView(nextView);
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'instant' });
      }
    },
    [syncHomeAnchorFromPrefs]
  );

  const handleNavigate = useCallback(
    (nextView) => {
      navigateWithIntent(nextView, null);
    },
    [navigateWithIntent]
  );

  const handleOpenAnchors = useCallback(() => {
    navigateWithIntent('lab', { tab: 'ancore' });
  }, [navigateWithIntent]);

  const handleNextHomeAnchor = useCallback(() => {
    triggerHaptic(20);
    const fresh = loadPrefs();
    setPrefs(fresh);
    setHomeAnchor((prev) =>
      pickRandomActiveAnchor(fresh.anchors, prev?.id || null)
    );
  }, []);

  const handleToggleOled = useCallback(() => {
    triggerHaptic(20);
    setPrefs((current) => savePrefs({ oledMode: !current.oledMode }));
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

  const resetIntent =
    navIntent && navIntent.section === 'reset' ? navIntent : null;
  const waveIntent =
    navIntent && navIntent.section === 'wave' ? navIntent : null;
  const scoreIntent =
    navIntent && navIntent.section === 'score' ? navIntent : null;

  return (
    <div
      className={`min-h-[100dvh] w-full text-slate-100 transition-colors duration-200 ${
        oledMode ? 'oled-mode bg-black' : 'bg-slate-950'
      }`}
    >
      <div
        className={`max-w-md mx-auto min-h-[100dvh] flex flex-col sm:border-x relative transition-colors duration-200 ${
          oledMode
            ? 'bg-black sm:border-white/[0.06]'
            : 'bg-slate-950 sm:border-slate-900/80'
        }`}
      >
        {!isImmersive && (
          <Header
            activeView={activeView}
            onGoHome={() => handleNavigate('home')}
            onRefresh={handleRefresh}
            isRefreshing={isRefreshing}
            oledMode={oledMode}
            onToggleOled={handleToggleOled}
          />
        )}

        <main
          className={`flex-1 px-4 ${
            isImmersive ? 'safe-pt pb-8 flex flex-col justify-center' : 'pt-3 pb-28'
          }`}
        >
          {activeView === 'home' && (
            <HomeView
              onNavigate={handleNavigate}
              onNavigateWithIntent={navigateWithIntent}
              showAnchorOnHome={prefs.showAnchorOnHome}
              currentAnchor={homeAnchor}
              onNextAnchor={handleNextHomeAnchor}
              onOpenAnchors={handleOpenAnchors}
              scoreSummary={scoreSummary}
            />
          )}
          {activeView === 'reset' && (
            <Level1Reset
              isImmersive={isImmersive}
              setIsImmersive={setIsImmersive}
              navigateWithIntent={navigateWithIntent}
              intent={resetIntent}
              onConsumeIntent={clearNavIntent}
            />
          )}
          {activeView === 'wave' && (
            <Level2Wave
              isImmersive={isImmersive}
              setIsImmersive={setIsImmersive}
              navigateWithIntent={navigateWithIntent}
              intent={waveIntent}
              onConsumeIntent={clearNavIntent}
            />
          )}
          {activeView === 'score' && (
            <Level4Score
              onScoreChange={handleScoreChange}
              intent={scoreIntent}
              onConsumeIntent={clearNavIntent}
            />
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

        {!isImmersive && (
          <BottomNav activeView={activeView} onNavigate={handleNavigate} />
        )}
      </div>
    </div>
  );
}
