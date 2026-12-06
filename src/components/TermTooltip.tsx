import React, { useState } from 'react';
import { lookupTerm } from '../data/glossary';

interface TermTooltipProps {
  term: string;
  children?: React.ReactNode;
}

/**
 * Inline hover/focus tooltip explaining technical quantum terms in plain language.
 */
export const TermTooltip: React.FC<TermTooltipProps> = ({ term, children }) => {
  const [open, setOpen] = useState(false);
  const entry = lookupTerm(term);

  if (!entry) return <>{children ?? term}</>;

  return (
    <span
      className="relative inline-block"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onClick={() => setOpen((o) => !o)}
        className="underline decoration-dotted decoration-amber-500/80 underline-offset-4 font-semibold hover:text-amber-500 transition-colors cursor-help"
        aria-label={`${typeof children === 'string' ? children : term} — explain ${entry.term}`}
      >
        {children ?? term}
      </button>

      {open && (
        <span
          role="tooltip"
          className="absolute z-50 bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 p-3 rounded-2xl bg-[#0E1420] text-[#F8FBF7] border border-amber-400/35 shadow-xl text-xs leading-relaxed pointer-events-none text-left"
        >
          <span className="block font-bold text-amber-300 mb-1">{entry.term}</span>
          <span className="block text-slate-200 mb-1.5">{entry.short}</span>
          <span className="block text-emerald-300/90 italic">Analogy: {entry.analogy}</span>
        </span>
      )}
    </span>
  );
};
