import React from 'react';
import { Flame, Lock, Sparkles, Trophy, Unlock } from 'lucide-react';
import { BADGES, getLevelInfo, SKILL_TREE, type UserProgress } from '../data/progress';
import { ProgressBar } from './ProgressBar';
import { QubiMascot } from './QubiMascot';

interface ProgressViewProps {
  progress: UserProgress;
}

export const ProgressView: React.FC<ProgressViewProps> = ({ progress }) => {
  const lvl = getLevelInfo(progress.xp);

  return (
    <div className="space-y-6">
      {/* Summary Header */}
      <div className="sage-card p-6 grid md:grid-cols-12 gap-5 items-center">
        <div className="md:col-span-7 space-y-3">
          <span className="inline-block px-3 py-1 rounded-full text-xs font-bold tint-butter text-[#1E2A26]">
            Level {lvl.level} • {lvl.title}
          </span>
          <h2 className="text-2xl font-black">Your Quantum Journey</h2>
          <ProgressBar
            value={(lvl.intoLevel / lvl.levelSpan) * 100}
            label={`${progress.xp} Total XP (${lvl.levelSpan - lvl.intoLevel} XP to Level ${lvl.level + 1})`}
          />
          <div className="flex flex-wrap gap-4 pt-1 text-xs font-bold">
            <span className="inline-flex items-center gap-1.5">
              <Flame size={15} className="text-amber-500" /> {progress.streakDays}-day streak
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Trophy size={15} className="text-[#1F5A4A]" /> {progress.unlockedBadges.length}/{BADGES.length} badges
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Sparkles size={15} className="text-violet-500" /> {progress.completedLessons.length}/4 stories done
            </span>
          </div>
        </div>

        <div className="md:col-span-5 flex justify-center">
          <div className="circuit-glow-panel px-8 py-4 flex flex-col items-center">
            <QubiMascot mood="cheering" size={96} className="qubi-float" />
            <span className="text-xs font-bold text-amber-300 mt-1">
              Progress saved automatically!
            </span>
          </div>
        </div>
      </div>

      {/* Skill Tree Map */}
      <div className="sage-card p-6">
        <h3 className="text-lg font-extrabold mb-1">Skill Tree Map</h3>
        <p className="text-xs opacity-75 mb-4">
          Earn XP from lessons, Bloch sphere exploration, puzzles, and quizzes to unlock every node.
        </p>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {SKILL_TREE.map((node, idx) => {
            const unlocked = progress.xp >= node.xpRequired;
            return (
              <div
                key={node.id}
                className={`p-4 rounded-2xl border transition flex flex-col justify-between gap-3 ${
                  unlocked
                    ? 'bg-[var(--sage-card-alt)] border-[#1F5A4A]/35'
                    : 'bg-[var(--sage-card-alt)]/50 border-[var(--sage-border)] opacity-60'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className={`w-11 h-11 rounded-2xl tint-${node.tint} grid place-items-center text-xl`}>
                    {node.icon}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                      unlocked ? 'bg-[#1F5A4A] text-white' : 'bg-slate-500/20'
                    }`}
                  >
                    {unlocked ? <Unlock size={11} /> : <Lock size={11} />}
                    {unlocked ? 'Unlocked' : `${node.xpRequired} XP`}
                  </span>
                </div>

                <div>
                  <span className="text-[11px] font-bold opacity-60">Node {idx + 1}</span>
                  <h4 className="font-extrabold text-sm">{node.title}</h4>
                  <p className="text-xs opacity-80 mt-1">{node.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Badges */}
      <div className="sage-card p-6">
        <h3 className="text-lg font-extrabold mb-3">Badges</h3>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {BADGES.map((b) => {
            const has = progress.unlockedBadges.includes(b.id);
            return (
              <div
                key={b.id}
                className={`p-3.5 rounded-2xl border flex items-center gap-3 ${
                  has
                    ? 'bg-[var(--sage-card-alt)] border-amber-400/60'
                    : 'border-[var(--sage-border)] opacity-50 grayscale'
                }`}
              >
                <span className="text-2xl">{b.icon}</span>
                <div>
                  <div className="text-sm font-extrabold">{b.name}</div>
                  <div className="text-xs opacity-75">{b.desc}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
