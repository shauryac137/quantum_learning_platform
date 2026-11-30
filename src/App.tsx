import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import {
  Award,
  BookOpen,
  Compass,
  Cpu,
  Home,
  Link2,
  MessageSquare,
  Moon,
  Search,
  Settings,
  ShieldAlert,
  Sparkles,
  Sun,
  Trophy,
} from 'lucide-react';
import { AlgorithmsView } from './components/AlgorithmsView';
import { BlochSphere } from './components/BlochSphere';
import { ChallengesView } from './components/ChallengesView';
import { CircuitCanvas } from './components/CircuitCanvas';
import { EntanglementPlayground } from './components/EntanglementPlayground';
import { GlossaryTutorView } from './components/GlossaryTutorView';
import { HomeDashboard, type PageId } from './components/HomeDashboard';
import { LandingHero } from './components/LandingHero';
import { NoiseSimulator } from './components/NoiseSimulator';
import { ProbabilityChart } from './components/ProbabilityChart';
import { ProgressBar } from './components/ProgressBar';
import { ProgressView } from './components/ProgressView';
import { QubiMascot } from './components/QubiMascot';
import { ScrollLessons } from './components/ScrollLessons';
import { SettingsView } from './components/SettingsView';
import { t, type Language } from './data/i18n';
import {
  getDefaultProgress,
  getLevelInfo,
  loadProgress,
  saveProgress,
  type UserProgress,
} from './data/progress';
import {
  simulateCircuit,
  stepThroughCircuit,
  type CircuitOp,
} from './quantum/simulator';

const LAB_PRESETS: Record<string, { label: string; qubits: number; ops: CircuitOp[] }> = {
  bell: {
    label: 'Bell Pair',
    qubits: 2,
    ops: [
      { id: 'bp1', gate: 'H', target: 0, step: 0 },
      { id: 'bp2', gate: 'CNOT', control: 0, target: 1, step: 1 },
    ],
  },
  interference: {
    label: 'Interference (H-Z-H)',
    qubits: 1,
    ops: [
      { id: 'in1', gate: 'H', target: 0, step: 0 },
      { id: 'in2', gate: 'Z', target: 0, step: 1 },
      { id: 'in3', gate: 'H', target: 0, step: 2 },
    ],
  },
  ghz: {
    label: '3-Qubit GHZ',
    qubits: 3,
    ops: [
      { id: 'gh1', gate: 'H', target: 0, step: 0 },
      { id: 'gh2', gate: 'CNOT', control: 0, target: 1, step: 1 },
      { id: 'gh3', gate: 'CNOT', control: 1, target: 2, step: 2 },
    ],
  },
};

export function App() {
  const [booting, setBooting] = useState(true);
  const [inLanding, setInLanding] = useState(true);
  const [page, setPage] = useState<PageId>('home');
  const [theme, setTheme] = useState<'sage' | 'dark'>('sage');
  const [lang, setLang] = useState<Language>('en');
  const [searchQuery, setSearchQuery] = useState('');
  const [progress, setProgress] = useState<UserProgress>(() => loadProgress());

  // Shared Circuit Lab state (also inspected by AI Tutor, Noise Simulator, and Algorithms "See it as a circuit")
  const [labQubits, setLabQubits] = useState(2);
  const [labOps, setLabOps] = useState<CircuitOp[]>(LAB_PRESETS.bell.ops);
  const [stepMode, setStepMode] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);

  // Brief cozy loading screen on mount
  useEffect(() => {
    const timer = window.setTimeout(() => setBooting(false), 450);
    return () => window.clearTimeout(timer);
  }, []);

  // Sync theme attribute to <html>
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // Persist progress
  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  const grantBadge = (prev: UserProgress, badgeId: string): string[] =>
    prev.unlockedBadges.includes(badgeId) ? prev.unlockedBadges : [...prev.unlockedBadges, badgeId];

  const handleCompleteLesson = (lessonId: string) => {
    setProgress((prev) => {
      if (prev.completedLessons.includes(lessonId)) return prev;
      return {
        ...prev,
        xp: prev.xp + 40,
        completedLessons: [...prev.completedLessons, lessonId],
        unlockedBadges: grantBadge(prev, 'first-spin'),
      };
    });
  };

  const handleBlochInteract = () => {
    setProgress((prev) => {
      if (prev.unlockedBadges.includes('bloch-pilot')) return prev;
      return {
        ...prev,
        xp: prev.xp + 25,
        unlockedBadges: grantBadge(prev, 'bloch-pilot'),
      };
    });
  };

  const handleEntangleBadge = () => {
    setProgress((prev) => {
      if (prev.unlockedBadges.includes('entangler')) return prev;
      return {
        ...prev,
        xp: prev.xp + 30,
        unlockedBadges: grantBadge(prev, 'entangler'),
      };
    });
  };

  const handleNoiseBadge = () => {
    setProgress((prev) => {
      if (prev.unlockedBadges.includes('noise-buster')) return prev;
      return {
        ...prev,
        xp: prev.xp + 25,
        unlockedBadges: grantBadge(prev, 'noise-buster'),
      };
    });
  };

  const handleQuizPassed = (quizId: string, xp: number) => {
    setProgress((prev) => {
      if (prev.completedQuizzes.includes(quizId)) return prev;
      const nextQuizzes = [...prev.completedQuizzes, quizId];
      let badges = prev.unlockedBadges;
      if (nextQuizzes.length >= 3 && !badges.includes('quiz-whiz')) {
        badges = [...badges, 'quiz-whiz'];
      }
      return {
        ...prev,
        xp: prev.xp + xp,
        completedQuizzes: nextQuizzes,
        unlockedBadges: badges,
      };
    });
  };

  const handlePuzzleSolved = (puzzleId: string, stars: number, xp: number) => {
    setProgress((prev) => {
      const oldStars = prev.puzzleStars[puzzleId] ?? 0;
      const firstTime = oldStars === 0;
      const bestStars = Math.max(oldStars, stars);
      let badges = prev.unlockedBadges;
      if (bestStars === 3 && !badges.includes('puzzle-master')) {
        badges = [...badges, 'puzzle-master'];
      }
      return {
        ...prev,
        xp: prev.xp + (firstTime ? xp : 0),
        puzzleStars: { ...prev.puzzleStars, [puzzleId]: bestStars },
        unlockedBadges: badges,
      };
    });
  };

  // Circuit Lab simulation + Step-Through snapshots
  const snapshots = useMemo(() => stepThroughCircuit(labQubits, labOps), [labQubits, labOps]);
  const safeStepIdx = Math.min(stepIdx, snapshots.length - 1);
  const currentLabState = useMemo(
    () => (stepMode ? snapshots[safeStepIdx].state : simulateCircuit(labQubits, labOps)),
    [stepMode, snapshots, safeStepIdx, labQubits, labOps],
  );

  const navItems: { id: PageId; label: string; icon: React.ReactNode }[] = [
    { id: 'home', label: t(lang, 'navHome'), icon: <Home size={17} /> },
    { id: 'learn', label: t(lang, 'navLearn'), icon: <BookOpen size={17} /> },
    { id: 'bloch', label: t(lang, 'navBloch'), icon: <Compass size={17} /> },
    { id: 'circuit', label: t(lang, 'navCircuit'), icon: <Cpu size={17} /> },
    { id: 'entanglement', label: t(lang, 'navEntanglement'), icon: <Link2 size={17} /> },
    { id: 'algorithms', label: t(lang, 'navAlgorithms'), icon: <Sparkles size={17} /> },
    { id: 'challenges', label: t(lang, 'navChallenges'), icon: <Trophy size={17} /> },
    { id: 'noise', label: t(lang, 'navNoise'), icon: <ShieldAlert size={17} /> },
    { id: 'progress', label: t(lang, 'navProgress'), icon: <Award size={17} /> },
    { id: 'glossary', label: t(lang, 'navGlossary'), icon: <MessageSquare size={17} /> },
    { id: 'settings', label: t(lang, 'navSettings'), icon: <Settings size={17} /> },
  ];

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim().toLowerCase();
    if (!q) return;
    if (q.includes('bloch')) setPage('bloch');
    else if (q.includes('circuit')) setPage('circuit');
    else if (q.includes('entangl') || q.includes('bell')) setPage('entanglement');
    else if (q.includes('grover') || q.includes('shor') || q.includes('deutsch') || q.includes('algo')) setPage('algorithms');
    else if (q.includes('noise') || q.includes('error')) setPage('noise');
    else if (q.includes('quiz') || q.includes('puzzle')) setPage('challenges');
    else if (q.includes('superposition') || q.includes('interference') || q.includes('measure')) setPage('learn');
    else setPage('glossary');
  };

  const lvl = getLevelInfo(progress.xp);

  if (booting) {
    return (
      <div className="min-h-screen bg-[#07090D] text-amber-200 flex flex-col items-center justify-center gap-4">
        <QubiMascot mood="loading" size={110} className="qubi-float" />
        <p className="font-display font-extrabold text-lg amber-glow-text">
          Warming up Cute Qubit...
        </p>
      </div>
    );
  }

  return (
    <MotionConfig reducedMotion={progress.reducedMotionOverride ? 'always' : 'user'}>
      <div className={progress.reducedMotionOverride ? 'reduced-motion' : ''}>
        {inLanding ? (
          <LandingHero
            lang={lang}
            onStart={() => {
              setInLanding(false);
              setPage('home');
            }}
            onOpenBloch={() => {
              setInLanding(false);
              setPage('bloch');
            }}
          />
        ) : (
          <div className="min-h-screen flex flex-col md:flex-row pb-20 md:pb-0">
            {/* Desktop Left Sidebar */}
            <aside className="hidden md:flex md:w-64 lg:w-72 shrink-0 flex-col justify-between p-4 border-r border-[var(--sage-border)] bg-[var(--sage-card)]/85 backdrop-blur-md sticky top-0 h-screen overflow-y-auto">
              <div className="space-y-5">
                {/* Brand */}
                <button
                  type="button"
                  onClick={() => setInLanding(true)}
                  className="flex items-center gap-3 text-left w-full p-2 rounded-2xl hover:bg-[var(--sage-card-alt)] transition"
                >
                  <QubiMascot mood="superposition" size={42} />
                  <div>
                    <div className="font-display font-black text-base leading-tight">
                      {t(lang, 'brandName')}
                    </div>
                    <div className="text-[11px] opacity-70">{t(lang, 'tagline')}</div>
                  </div>
                </button>

                {/* Learner Profile Card */}
                <div className="p-3.5 rounded-2xl bg-[var(--sage-card-alt)] border border-[var(--sage-border)] space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span>
                      {t(lang, 'level')} {lvl.level} • {lvl.title}
                    </span>
                    <span className="text-[#1F5A4A] dark:text-amber-300">
                      {progress.xp} {t(lang, 'xp')}
                    </span>
                  </div>
                  <ProgressBar value={(lvl.intoLevel / lvl.levelSpan) * 100} />
                </div>

                {/* Nav Links */}
                <nav className="space-y-1" aria-label="Dashboard navigation">
                  {navItems.map((item) => {
                    const active = page === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setPage(item.id)}
                        className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-bold transition ${
                          active
                            ? 'bg-[#1F5A4A] text-white shadow-sm'
                            : 'hover:bg-[var(--sage-card-alt)] opacity-85 hover:opacity-100'
                        }`}
                      >
                        {item.icon}
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </nav>
              </div>
            </aside>

            {/* Main Content Column */}
            <div className="flex-1 flex flex-col min-w-0">
              {/* Top Search & Toggles Bar */}
              <header className="sticky top-0 z-30 px-4 sm:px-7 py-3.5 border-b border-[var(--sage-border)] bg-[var(--sage-card)]/80 backdrop-blur-md flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 md:hidden">
                  <QubiMascot mood="superposition" size={32} />
                  <span className="font-display font-black text-sm">{t(lang, 'brandName')}</span>
                </div>

                <form onSubmit={handleSearchSubmit} className="relative flex-1 max-w-md">
                  <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 opacity-50" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t(lang, 'searchPlaceholder')}
                    className="w-full pl-9 pr-4 py-2 rounded-full bg-[var(--sage-card-alt)] border border-[var(--sage-border)] text-xs"
                    aria-label="Search lessons, gates, or glossary terms"
                  />
                </form>

                <div className="flex items-center gap-2">
                  {/* Language Toggle */}
                  <button
                    type="button"
                    onClick={() => setLang((l) => (l === 'en' ? 'hi' : 'en'))}
                    className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-[var(--sage-card-alt)] border border-[var(--sage-border)] hover:border-[#1F5A4A]"
                    aria-label="Toggle language between English and Hindi"
                  >
                    {lang === 'en' ? 'English / हिंदी' : 'हिंदी / English'}
                  </button>

                  {/* Site Theme Toggle */}
                  <button
                    type="button"
                    onClick={() => setTheme((th) => (th === 'sage' ? 'dark' : 'sage'))}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold bg-[var(--sage-card-alt)] border border-[var(--sage-border)] hover:border-[#1F5A4A]"
                    aria-label="Toggle site light or dark theme"
                  >
                    {theme === 'sage' ? <Moon size={13} /> : <Sun size={13} />}
                    <span className="hidden sm:inline">
                      {theme === 'sage' ? t(lang, 'darkSite') : t(lang, 'sageSite')}
                    </span>
                  </button>
                </div>
              </header>

              {/* Page View Area */}
              <main className="flex-1 p-4 sm:p-7 max-w-6xl w-full mx-auto">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={page}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.18 }}
                  >
                    {page === 'home' && (
                      <HomeDashboard lang={lang} progress={progress} onNavigate={setPage} />
                    )}

                    {page === 'learn' && (
                      <ScrollLessons
                        completedLessons={progress.completedLessons}
                        onCompleteLesson={handleCompleteLesson}
                      />
                    )}

                    {page === 'bloch' && <BlochSphere onInteract={handleBlochInteract} />}

                    {page === 'circuit' && (
                      <div className="space-y-5">
                        <div className="sage-card p-4 flex flex-wrap items-center justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-bold opacity-75">Quick Presets:</span>
                            {Object.entries(LAB_PRESETS).map(([k, p]) => (
                              <button
                                key={k}
                                type="button"
                                onClick={() => {
                                  setLabQubits(p.qubits);
                                  setLabOps(p.ops.map((o) => ({ ...o })));
                                  setStepMode(false);
                                  setStepIdx(0);
                                }}
                                className="px-3 py-1.5 rounded-full text-xs font-bold bg-[var(--sage-card-alt)] border border-[var(--sage-border)] hover:border-[#1F5A4A]"
                              >
                                {p.label}
                              </button>
                            ))}
                          </div>
                          <button
                            type="button"
                            onClick={() => setPage('glossary')}
                            className="btn-sage px-4 py-1.5 text-xs"
                          >
                            Ask Tutor / Export Qiskit →
                          </button>
                        </div>

                        <div className="grid lg:grid-cols-12 gap-5 items-start">
                          <div className="lg:col-span-7">
                            <CircuitCanvas
                              numQubits={labQubits}
                              numSteps={7}
                              ops={labOps}
                              activeOpId={stepMode ? snapshots[safeStepIdx].opId : null}
                              stepMode={stepMode}
                              stepLabel={
                                stepMode
                                  ? `Step ${safeStepIdx + 1}/${snapshots.length}: ${snapshots[safeStepIdx].label}`
                                  : undefined
                              }
                              onChangeNumQubits={(n) => {
                                setLabQubits(n);
                                setLabOps((prev) =>
                                  prev.filter((o) => o.target < n && (o.control === undefined || o.control < n)),
                                );
                                setStepMode(false);
                              }}
                              onChangeOps={(ops) => {
                                setLabOps(ops);
                                setStepIdx(0);
                              }}
                              onRun={() => setStepMode(false)}
                              onReset={() => {
                                setLabOps([]);
                                setStepMode(false);
                                setStepIdx(0);
                              }}
                              onToggleStepMode={() => {
                                setStepMode((s) => !s);
                                setStepIdx(0);
                              }}
                              onPrevStep={() => setStepIdx((i) => Math.max(0, i - 1))}
                              onNextStep={() => setStepIdx((i) => Math.min(snapshots.length - 1, i + 1))}
                            />
                          </div>
                          <div className="lg:col-span-5">
                            <ProbabilityChart numQubits={labQubits} state={currentLabState} />
                          </div>
                        </div>
                      </div>
                    )}

                    {page === 'entanglement' && (
                      <EntanglementPlayground onEntangleAchieved={handleEntangleBadge} />
                    )}

                    {page === 'algorithms' && (
                      <AlgorithmsView
                        onLoadCircuitInLab={(qubits, ops) => {
                          setLabQubits(qubits);
                          setLabOps(ops);
                          setStepMode(false);
                          setPage('circuit');
                        }}
                      />
                    )}

                    {page === 'challenges' && (
                      <ChallengesView
                        completedQuizzes={progress.completedQuizzes}
                        puzzleStars={progress.puzzleStars}
                        onQuizPassed={handleQuizPassed}
                        onPuzzleSolved={handlePuzzleSolved}
                      />
                    )}

                    {page === 'noise' && (
                      <NoiseSimulator
                        labNumQubits={labQubits}
                        labOps={labOps}
                        onNoiseUsed={handleNoiseBadge}
                      />
                    )}

                    {page === 'progress' && <ProgressView progress={progress} />}

                    {page === 'glossary' && (
                      <GlossaryTutorView
                        labNumQubits={labQubits}
                        labOps={labOps}
                        initialSearch={searchQuery}
                      />
                    )}

                    {page === 'settings' && (
                      <SettingsView
                        theme={theme}
                        lang={lang}
                        progress={progress}
                        onToggleTheme={() => setTheme((th) => (th === 'sage' ? 'dark' : 'sage'))}
                        onChangeLang={setLang}
                        onToggleReducedMotion={() =>
                          setProgress((prev) => ({
                            ...prev,
                            reducedMotionOverride: !prev.reducedMotionOverride,
                          }))
                        }
                        onResetProgress={() => setProgress(getDefaultProgress())}
                      />
                    )}
                  </motion.div>
                </AnimatePresence>
              </main>
            </div>

            {/* Mobile Bottom Tab Bar */}
            <nav
              className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[var(--sage-card)]/95 backdrop-blur-md border-t border-[var(--sage-border)] flex justify-around py-2 px-1 overflow-x-auto"
              aria-label="Mobile bottom navigation"
            >
              {navItems.slice(0, 6).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setPage(item.id)}
                  className={`flex flex-col items-center gap-0.5 px-2 py-1 rounded-xl text-[10px] font-bold ${
                    page === item.id ? 'text-[#1F5A4A] dark:text-amber-300' : 'opacity-65'
                  }`}
                >
                  {item.icon}
                  <span>{item.label.split(' ')[0]}</span>
                </button>
              ))}
            </nav>
          </div>
        )}
      </div>
    </MotionConfig>
  );
}

export default App;
