import React from 'react';
import { Flame, Compass, Cpu, Link2, Sparkles, ShieldAlert, Trophy, GraduationCap, Code2, LogIn } from 'lucide-react';
import { QubiMascot } from './QubiMascot';
import { LessonCard } from './LessonCard';
import { ProgressBar } from './ProgressBar';
import { TermTooltip } from './TermTooltip';
import { t, type Language } from '../data/i18n';
import { getLevelInfo, type UserProgress } from '../data/progress';

export type PageId =
  | 'home'
  | 'courses'
  | 'auth'
  | 'admin'
  | 'learn'
  | 'bloch'
  | 'circuit'
  | 'entanglement'
  | 'algorithms'
    | 'codelab'
    | 'challenges'
  | 'noise'
  | 'progress'
  | 'glossary'
  | 'settings';

interface HomeDashboardProps {
  lang: Language;
  progress: UserProgress;
  user: { id: string; name: string; role: 'learner' | 'admin' } | null;
  onNavigate: (page: PageId) => void;
}

const LESSONS_META: { id: string; title: string; subtitle: string; icon: string; tint: 'peach' | 'lavender' | 'butter' | 'sky' }[] = [
  { id: 'superposition', title: 'Superposition', subtitle: 'Spinning the quantum coin before looking', icon: '🪙', tint: 'butter' },
  { id: 'entanglement', title: 'Entanglement', subtitle: 'Qubi & friend linked across any distance', icon: '🤝', tint: 'lavender' },
  { id: 'interference', title: 'Interference', subtitle: 'Canceling wrong answers like sound waves', icon: '🌊', tint: 'sky' },
  { id: 'measurement', title: 'Measurement', subtitle: 'Why checking collapses a qubit to 0 or 1', icon: '🎯', tint: 'peach' },
];

export const HomeDashboard: React.FC<HomeDashboardProps> = ({ lang, progress, user, onNavigate }) => {
  const lvl = getLevelInfo(progress.xp);
  const levelTitle = lvl.title;
  const completedSet = new Set(progress.completedLessons);
  const nextLesson = LESSONS_META.find((l) => !completedSet.has(l.id)) ?? LESSONS_META[0];
  const nextLessonTitle = nextLesson.title;

  const tools: { id: PageId; label: string; desc: string; icon: React.ReactNode; tint: string }[] = [
    { id: 'bloch', label: 'Bloch Sphere', desc: 'Rotate 3D qubit state', icon: <Compass size={18} />, tint: 'tint-sky' },
    { id: 'circuit', label: 'Circuit Lab', desc: 'Drag & drop gates', icon: <Cpu size={18} />, tint: 'tint-butter' },
    { id: 'entanglement', label: 'Entanglement', desc: 'Bell pair experiments', icon: <Link2 size={18} />, tint: 'tint-lavender' },
    { id: 'algorithms', label: 'Algorithms', desc: "Grover, Deutsch-Jozsa, Shor's", icon: <Sparkles size={18} />, tint: 'tint-peach' },
    { id: 'codelab', label: 'Code Lab', desc: 'Guided Qiskit checks', icon: <Code2 size={18} />, tint: 'tint-sky' },
    { id: 'challenges', label: 'Challenges', desc: 'Puzzles & star ratings', icon: <Trophy size={18} />, tint: 'tint-butter' },
    { id: 'noise', label: 'Noise Simulator', desc: 'Pauli & QEC demo', icon: <ShieldAlert size={18} />, tint: 'tint-sky' },
  ];

  return (
      <div className="space-y-6">
        {!user && (
          <div className="rounded-2xl border border-amber-400/40 bg-amber-500/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-400/20 text-amber-700 dark:text-amber-200">
                <LogIn size={20} />
              </span>
              <div>
                <div className="text-sm font-black">{t(lang, 'guestModeLabel')}</div>
                <p className="text-xs leading-5 opacity-80">{t(lang, 'guestModeBody')}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('auth')}
              className="shrink-0 rounded-full bg-amber-400 px-4 py-2 text-xs font-black text-[#07090D]"
            >
              {t(lang, 'guestCta')}
            </button>
          </div>
        )}

        {/* Top Hero Row: Continue Learning + Daily Streak */}
        <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 sage-card p-6 flex flex-col sm:flex-row items-center justify-between gap-5">
          <div className="space-y-2.5 flex-1">
            <span className="inline-block px-3 py-1 rounded-full text-xs font-bold tint-peach text-[#1E2A26] dark:text-slate-100">
              {t(lang, 'continueLearning')}
            </span>
            <h2 className="text-2xl font-black">
                          {t(lang, 'upNextLabel')}: {nextLessonTitle}
                        </h2>
                        <p className="text-sm opacity-80 leading-relaxed">
                          Explore <TermTooltip term={nextLessonTitle} /> with an interactive scroll story and a
                          cozy mini-task from Qubi.
                        </p>
                        <div className="pt-2 flex flex-wrap items-center gap-3">
                          <button
                                          type="button"
                                          onClick={() => onNavigate('courses')}
                                          className="btn-sage inline-flex items-center gap-2 px-5 py-2.5 text-sm"
                                        >
                                          <GraduationCap size={15} /> {t(lang, 'browseCourses')}
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => onNavigate('learn')}
                                          className="px-4 py-2.5 rounded-full text-xs font-bold border border-[#1F5A4A]/25 hover:bg-[#1F5A4A]/10 transition"
                                        >
                                          {t(lang, 'jumpInto', { title: nextLessonTitle })}
                                        </button>
                          <button
                            type="button"
                            onClick={() => onNavigate('circuit')}
                            className="px-4 py-2.5 rounded-full text-xs font-bold border border-[#1F5A4A]/25 hover:bg-[#1F5A4A]/10 transition"
                          >
                            {t(lang, 'openCircuitLab')}
                          </button>
            </div>
          </div>

          <div className="circuit-glow-panel p-4 flex flex-col items-center justify-center shrink-0 w-44">
            <QubiMascot
              mood={completedSet.size >= 2 ? 'entangled' : 'superposition'}
              size={84}
              className="qubi-float"
            />
            <span className="text-[11px] font-bold text-amber-300 mt-1">
                          {levelTitle} • Lv.{lvl.level}
                        </span>
          </div>
        </div>

        {/* Daily Streak & XP Card */}
        <div className="lg:col-span-4 sage-card p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider opacity-65">
                {t(lang, 'dailyStreak')}
              </span>
              <div className="text-3xl font-black mt-1 flex items-center gap-2">
                              {progress.streakDays} {progress.streakDays === 1 ? t(lang, 'streakDay') : t(lang, 'streakDays')}
                              <span className="w-9 h-9 rounded-2xl tint-peach grid place-items-center text-amber-600">
                                <Flame size={20} />
                              </span>
                            </div>
            </div>
          </div>

          <div className="space-y-2">
            <ProgressBar
              value={(lvl.intoLevel / lvl.levelSpan) * 100}
              label={`Level ${lvl.level} (${progress.xp} XP)`}
            />
            <p className="text-xs opacity-75">
                          {t(lang, 'homeXpUntil', {
                            remaining: lvl.levelSpan - lvl.intoLevel,
                            level: lvl.level + 1,
                          })}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => onNavigate('progress')}
                        className="text-xs font-bold text-[#1F5A4A] dark:text-emerald-300 hover:underline text-left"
                      >
                        {t(lang, 'viewSkillTree', { count: progress.unlockedBadges.length })}
                      </button>
        </div>
      </div>

      {/* Active Lessons Grid */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-lg font-extrabold">{t(lang, 'activeLessons')}</h3>
          <span className="text-xs opacity-75">
                      {t(lang, 'homeCompleted', {
                        done: progress.completedLessons.length,
                        total: LESSONS_META.length,
                      })}
                    </span>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {LESSONS_META.map((lesson) => {
            const done = completedSet.has(lesson.id);
            return (
              <LessonCard
                key={lesson.id}
                title={lesson.title}
                subtitle={lesson.subtitle}
                icon={lesson.icon}
                tint={lesson.tint}
                progress={done ? 100 : 0}
                completed={done}
                onOpen={() => onNavigate('learn')}
              />
            );
          })}
        </div>
      </div>

      {/* Quick-launch Tools + Recommended Next */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 sage-card p-5">
          <h3 className="text-lg font-extrabold mb-3">{t(lang, 'quickLaunch')}</h3>
          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3">
            {tools.map((tool) => (
              <button
                key={tool.id}
                type="button"
                onClick={() => onNavigate(tool.id)}
                className="p-3.5 rounded-2xl border border-[var(--sage-border)] bg-[var(--sage-card-alt)] hover:-translate-y-0.5 transition text-left flex items-start gap-3"
              >
                <span className={`w-10 h-10 rounded-xl ${tool.tint} grid place-items-center text-[#1E2A26] dark:text-slate-100 shrink-0`}>
                  {tool.icon}
                </span>
                <div>
                  <strong className="block text-sm font-bold">{tool.label}</strong>
                                                      <span className="text-xs opacity-75">{tool.desc}</span>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 sage-card p-5 flex flex-col justify-between gap-4">
          <div>
            <h3 className="text-lg font-extrabold mb-2">{t(lang, 'recommendedNext')}</h3>
            <div className="space-y-2.5 text-sm">
              <button
                              type="button"
                              onClick={() => onNavigate('challenges')}
                              className="w-full p-3 rounded-2xl tint-butter text-[#1E2A26] dark:text-slate-100 text-left font-semibold hover:brightness-95 transition"
                            >
                              🧩 {t(lang, 'recommendedCta1')}
                            </button>
                            <button
                              type="button"
                              onClick={() => onNavigate('algorithms')}
                              className="w-full p-3 rounded-2xl tint-lavender text-[#1E2A26] dark:text-slate-100 text-left font-semibold hover:brightness-95 transition"
                            >
                              🔍 {t(lang, 'recommendedCta2')}
                            </button>
                            <button
                              type="button"
                              onClick={() => onNavigate('glossary')}
                              className="w-full p-3 rounded-2xl tint-sky text-[#1E2A26] dark:text-slate-100 text-left font-semibold hover:brightness-95 transition"
                            >
                              💬 {t(lang, 'recommendedCta3')}
                            </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
