import React from 'react';
import { Moon, RotateCcw, Sun } from 'lucide-react';
import type { Language } from '../data/i18n';
import type { UserProgress } from '../data/progress';

interface SettingsViewProps {
  theme: 'sage' | 'dark';
  lang: Language;
  progress: UserProgress;
  onToggleTheme: () => void;
  onChangeLang: (lang: Language) => void;
  onToggleReducedMotion: () => void;
  onResetProgress: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  theme,
  lang,
  progress,
  onToggleTheme,
  onChangeLang,
  onToggleReducedMotion,
  onResetProgress,
}) => {
  return (
    <div className="max-w-2xl space-y-4">
      <div className="sage-card p-6 space-y-5">
        <div>
          <h2 className="text-xl font-black">Study Preferences</h2>
          <p className="text-xs opacity-75">Customize how Cute Qubit looks and feels.</p>
        </div>

        <div className="flex items-center justify-between gap-4 py-3 border-b border-[var(--sage-border)]">
          <div>
            <div className="text-sm font-bold">Site Color Mode</div>
            <div className="text-xs opacity-75">
              Switch between calm Sage wellness mode and full Dark mode (Quantum visuals always glow).
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleTheme}
            className="btn-sage inline-flex items-center gap-2 px-4 py-2 text-xs"
          >
            {theme === 'sage' ? <Moon size={14} /> : <Sun size={14} />}
            {theme === 'sage' ? 'Switch to Dark' : 'Switch to Sage'}
          </button>
        </div>

        <div className="flex items-center justify-between gap-4 py-3 border-b border-[var(--sage-border)]">
          <div>
            <div className="text-sm font-bold">Interface Language</div>
            <div className="text-xs opacity-75">Toggle navigation and labels between English and हिंदी.</div>
          </div>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => onChangeLang('en')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold ${
                lang === 'en' ? 'btn-sage' : 'bg-[var(--sage-card-alt)]'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => onChangeLang('hi')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold ${
                lang === 'hi' ? 'btn-sage' : 'bg-[var(--sage-card-alt)]'
              }`}
            >
              हिंदी
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 py-3 border-b border-[var(--sage-border)]">
          <div>
            <div className="text-sm font-bold">Reduce Motion</div>
            <div className="text-xs opacity-75">Disables floating &amp; glowing pulse animations.</div>
          </div>
          <button
            type="button"
            onClick={onToggleReducedMotion}
            className={`px-4 py-2 rounded-full text-xs font-bold border ${
              progress.reducedMotionOverride
                ? 'bg-[#1F5A4A] text-white border-[#1F5A4A]'
                : 'bg-[var(--sage-card-alt)] border-[var(--sage-border)]'
            }`}
          >
            {progress.reducedMotionOverride ? 'Reduced Motion: ON' : 'Reduced Motion: OFF'}
          </button>
        </div>

        <div className="flex items-center justify-between gap-4 pt-2">
          <div>
            <div className="text-sm font-bold text-rose-600 dark:text-rose-400">Reset Study Progress</div>
            <div className="text-xs opacity-75">Clears locally saved XP, badges, and puzzle stars.</div>
          </div>
          <button
            type="button"
            onClick={onResetProgress}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-rose-500/40 text-rose-600 dark:text-rose-300 text-xs font-bold hover:bg-rose-500/10"
          >
            <RotateCcw size={13} /> Reset All
          </button>
        </div>
      </div>
    </div>
  );
};
