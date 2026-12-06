import React, { useState } from 'react';
import { ArrowRight, Compass, Sparkles } from 'lucide-react';
import { BlochSphere } from './BlochSphere';
import { QubiMascot } from './QubiMascot';
import { t, type Language } from '../data/i18n';

interface LandingHeroProps {
  lang: Language;
  onStart: () => void;
  onOpenBloch: () => void;
  onCourses: () => void;
  onSignIn: () => void;
}

export const LandingHero: React.FC<LandingHeroProps> = ({ lang, onStart, onOpenBloch, onCourses, onSignIn }) => {
  const [cursorOffset, setCursorOffset] = useState({ x: 0.2, y: 0.1 });

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    setCursorOffset({ x: nx, y: ny });
  };

  return (
    <section
      onMouseMove={handleMouseMove}
      className="relative min-h-screen bg-[#07090D] text-[#F8FBF7] overflow-hidden flex flex-col justify-between px-6 py-8 md:px-14"
    >
      {/* Glowing Amber Circuit-Board Floor & Bokeh */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full opacity-55"
        preserveAspectRatio="none"
        viewBox="0 0 1200 800"
      >
        <defs>
          <radialGradient id="floorGlow" cx="50%" cy="76%" r="50%">
            <stop offset="0%" stopColor="#FFA726" stopOpacity="0.34" />
            <stop offset="55%" stopColor="#C77B30" stopOpacity="0.1" />
            <stop offset="100%" stopColor="#07090D" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="1200" height="800" fill="url(#floorGlow)" />
        {/* Perspective Circuit Trace Floor */}
        <g stroke="#C77B30" strokeWidth="1.4" fill="none" opacity="0.55">
          <path d="M 600 500 L 140 800 M 600 500 L 320 800 M 600 500 L 480 800 M 600 500 L 720 800 M 600 500 L 880 800 M 600 500 L 1060 800" />
          <path d="M 120 620 L 420 620 L 460 660 L 740 660 L 780 620 L 1080 620" stroke="#FFA726" />
          <path d="M 60 700 L 340 700 L 390 740 L 810 740 L 860 700 L 1140 700" stroke="#FFA726" opacity="0.7" />
        </g>
        {/* Bokeh dots */}
        <circle cx="190" cy="180" r="3" fill="#FFC15E" opacity="0.5" />
        <circle cx="980" cy="150" r="4" fill="#FFA726" opacity="0.4" />
        <circle cx="840" cy="330" r="2.5" fill="#FFC15E" opacity="0.6" />
        <circle cx="290" cy="410" r="3.5" fill="#FFA726" opacity="0.35" />
      </svg>

      {/* Top Bar */}
      <header role="banner" className="relative z-10 flex items-center justify-between max-w-6xl w-full mx-auto">
              <div className="flex items-center gap-3">
                <QubiMascot mood="superposition" size={42} />
                <span className="font-display font-extrabold text-lg tracking-wide text-amber-300">
                  CUTE QUBIT
                </span>
              </div>
              <nav aria-label="Landing page actions">
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={onCourses}
                                  className="px-4 py-2 rounded-full text-xs font-bold border border-amber-400/40 text-amber-200 hover:bg-amber-400/15 transition"
                                >
                                  Explore courses
                                </button>
                                <button
                                  type="button"
                                  onClick={onSignIn}
                                  className="px-4 py-2 rounded-full text-xs font-bold bg-amber-400 text-[#07090D] hover:bg-amber-300 transition"
                                >
                                  Sign in / Join
                                </button>
                              </div>
                            </nav>
            </header>

            {/* Hero Centerpiece */}
            <main className="relative z-10 max-w-6xl w-full mx-auto grid lg:grid-cols-12 gap-10 items-center my-auto py-10">
        <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-300 text-xs font-bold">
            <Sparkles size={13} /> Cozy, beginner-first quantum study space
          </span>

          <h1 className="font-display font-black text-5xl sm:text-6xl md:text-7xl tracking-tight amber-glow-text">
            CUTE QUBIT
          </h1>

          <p className="text-lg sm:text-xl text-slate-200 max-w-xl mx-auto lg:mx-0 leading-relaxed">
            {t(lang, 'tagline')} Meet <strong className="text-amber-300">Qubi</strong>—explore qubits,
            entanglement, circuits, and quantum algorithms through gentle visuals instead of scary equations.
          </p>

          <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4 pt-2">
            <button
              type="button"
              onClick={onStart}
              className="btn-amber amber-pulse inline-flex items-center gap-2 px-7 py-3.5 text-base"
            >
              {t(lang, 'startLearning')} <ArrowRight size={18} />
            </button>
            <button
              type="button"
              onClick={onOpenBloch}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full border border-amber-400/35 bg-[#0E1420]/90 text-amber-100 font-bold text-sm hover:border-amber-300 transition"
            >
              <Compass size={16} /> {t(lang, 'exploreBloch')}
            </button>
          </div>
        </div>

        {/* Right: Floating Qubi + Cursor-Following Mini Bloch Sphere */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center relative">
          <div className="circuit-subpanel p-6 rounded-3xl border border-amber-400/30 bg-[#0E1420]/80 backdrop-blur-md shadow-[0_0_50px_rgba(255,167,38,0.18)] flex flex-col items-center">
            <QubiMascot mood="superposition" size={115} className="qubi-float -mb-3 relative z-10" />
            <BlochSphere mini cursorOffset={cursorOffset} />
            <p className="text-xs text-amber-200/80 text-center mt-2">
              Move your cursor—the mini Bloch sphere follows you live!
            </p>
          </div>
        </div>
      </main>

            {/* Bottom strip */}
      <footer role="contentinfo" className="relative z-10 max-w-6xl w-full mx-auto flex flex-wrap justify-between items-center gap-3 text-xs text-slate-400 border-t border-amber-500/15 pt-4">
        <span>Real client-side quantum statevector simulator • Zero setup</span>
        <span>Sage UI + Circuit Glow Panels • English / हिंदी</span>
      </footer>
    </section>
  );
};
