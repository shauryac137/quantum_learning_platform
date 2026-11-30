import React from 'react';
import { Flame, Compass, Cpu, Link2, Sparkles, ShieldAlert, Trophy, BookOpen } from 'lucide-react';
import { QubiMascot } from './QubiMascot';
import { LessonCard } from './LessonCard';
import { ProgressBar } from './ProgressBar';
import { TermTooltip } from './TermTooltip';
import { t, type Language } from '../data/i18n';
import { getLevelInfo, type UserProgress } from '../data/progress';

export type PageId =
  | 'home'
  | 'learn'
  | 'bloch'
  | 'circuit'
  | 'entanglement'
  | 'algorithms'
  | 'challenges'
  | 'noise'
  | 'progress'
  | 'glossary'
  | 'settings';

interface HomeDashboardProps {
  lang: Language;
  progress: UserProgress;
  onNavigate: (page: PageId) => void;
}

const LESSONS_META: { id: string; title: string; subtitle: string; icon: string; tint: 'peach' | 'lavender' | 'butter' | 'sky' }[] = [
  { id: 'superposition', title: 'Superposition', subtitle: 'Spinning the quantum coin before looking', icon: '🪙', tint: 'butter' },
  { id: 'entanglement', title: 'Entanglement', subtitle: 'Qubi & friend linked across any distance', icon: '🤝', tint: 'lavender' },
  { id: 'interference', title: 'Interference', subtitle: 'Canceling wrong answers like sound waves', icon: '🌊', tint: 'sky' },
  { id: 'measurement', title: 'Measurement', subtitle: 'Why checking collapses a qubit to 0 or 1', icon: '🎯', tint: 'peach' },
];

export const HomeDashboard: React.FC<HomeDashboardProps> = ({ lang, progress, onNavigate }) => {
  const lvl = getLevelInfo(progress.xp);
  const completedSet = new Set(progress.completedLessons);
  const nextLesson = LESSONS_META.find((l) => !completedSet.has(l.id)) ?? LESSONS_META[0];

  const tools: { id: PageId; label: string; desc: string; icon: React.ReactNode; tint: string }[] = [
    { id: 'bloch', label: 'Bloch Sphere', desc: 'Rotate 3D qubit state', icon: <Compass size={18} />, tint: 'tint-sky' },
    { id: 'circuit', label: 'Circuit Lab', desc: 'Drag & drop gates', icon: <Cpu size={18} />, tint: 'tint-butter' },
    { id: 'entanglement', label: 'Entanglement', desc: 'Bell pair experiments', icon: <Link2 size={18} />, tint: 'tint-lavender' },
    { id: 'algorithms', label: 'Algorithms', desc: "Grover, Deutsch-Jozsa, Shor's", icon: <Sparkles size={18} />, tint: 'tint-peach' },
    { id: 'challenges', label: 'Challenges', desc: 'Puzzles & star ratings', icon: <Trophy size={18} />, tint: 'tint-butter' },
    { id: 'noise', label: 'Noise Simulator', desc: 'Depolarizing & QEC demo', icon: <ShieldAlert size={18} />, tint: 'tint-sky' },
  ];

  return (
    <div className="space-y-6">
      {/* Top Hero Row: Continue Learning + Daily Streak */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 sage-card p-6 flex flex-col sm:flex-row items-center justify-between gap-5">
          <div className="space-y-2.5 flex-1">
            <span className="inline-block px-3 py-1 rounded-full text-xs font-bold tint-peach text-[#1E2A26]">
              {t(lang, 'continueLearning')}
            </span>
            <h2 className="text-2xl font-black">
              Up next: {nextLesson.title}
            </h2>
            <p className="text-sm opacity-80 leading-relaxed">
              Explore <TermTooltip term={nextLesson.title} /> with an interactive scroll story and a
              cozy mini-task from Qubi.
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('learn')}
                className="btn-sage inline-flex items-center gap-2 px-5 py-2.5 text-sm"
              >
                <BookOpen size={15} /> Jump into {nextLesson.title}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('circuit')}
                className="px-4 py-2.5 rounded-full text-xs font-bold border border-[#1F5A4A]/25 hover:bg-[#1F5A4A]/10 transition"
              >
                Open Circuit Lab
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
              {lvl.title} • Lv.{lvl.level}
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
                {progress.streakDays} day{progress.streakDays > 1 ? 's' : ''}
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
              {lvl.levelSpan - lvl.intoLevel} XP until Level {lvl.level + 1}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('progress')}
            className="text-xs font-bold text-[#1F5A4A] dark:text-emerald-300 hover:underline text-left"
          >
            View skill tree &amp; {progress.unlockedBadges.length} badges →
          </button>
        </div>
      </div>

      {/* Active Lessons Grid */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-lg font-extrabold">{t(lang, 'activeLessons')}</h3>
          <span className="text-xs opacity-75">
            {progress.completedLessons.length}/{LESSONS_META.length} completed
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
                progress={done ? 100 : 25}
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
                <span className={`w-10 h-10 rounded-xl ${tool.tint} grid place-items-center text-[#1E2A26] shrink-0`}>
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
                className="w-full p-3 rounded-2xl tint-butter text-[#1E2A26] text-left font-semibold hover:brightness-95 transition"
              >
                🧩 Try the 3-Gate Puzzle (H → Z → H)
              </button>
              <button
                type="button"
                onClick={() => onNavigate('algorithms')}
                className="w-full p-3 rounded-2xl tint-lavender text-[#1E2A26] text-left font-semibold hover:brightness-95 transition"
              >
                🔍 Watch Grover’s Search amplify a target
              </button>
              <button
                type="button"
                onClick={() => onNavigate('glossary')}
                className="w-full p-3 rounded-2xl tint-sky text-[#1E2A26] text-left font-semibold hover:brightness-95 transition"
              >
                💬 Ask Qubi’s AI Tutor about your circuit
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
