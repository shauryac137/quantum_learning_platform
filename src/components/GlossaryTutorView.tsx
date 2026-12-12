import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Code2, Copy, MessageCircle, Search, Send } from 'lucide-react';
import { GLOSSARY } from '../data/glossary';
import {
  cAbsSq,
  explainCircuitForTutor,
  exportToQiskit,
  simulateCircuit,
  type CircuitOp,
} from '../quantum/simulator';
import { api } from '../lib/api';
import { QubiMascot } from './QubiMascot';

interface GlossaryTutorViewProps {
  labNumQubits: number;
  labOps: CircuitOp[];
  initialSearch?: string;
}

interface ChatMsg {
  role: 'qubi' | 'user';
  text: string;
}

export const GlossaryTutorView: React.FC<GlossaryTutorViewProps> = ({
  labNumQubits,
  labOps,
  initialSearch = '',
}) => {
  const [search, setSearch] = useState(initialSearch);
  const [category, setCategory] = useState<'All' | 'Core' | 'Gates' | 'Algorithms' | 'Hardware'>('All');

  const labState = useMemo(() => simulateCircuit(labNumQubits, labOps), [labNumQubits, labOps]);
  const qiskitCode = useMemo(() => exportToQiskit(labNumQubits, labOps), [labNumQubits, labOps]);
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
    };
  }, []);

  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      role: 'qubi',
      text: "Hi! I'm Qubi, your quantum study buddy. Ask me anything about the circuit you currently have in Circuit Lab—or click a quick question below!",
    },
  ]);
  const [input, setInput] = useState('');
  const [asking, setAsking] = useState(false);

  const filteredGlossary = GLOSSARY.filter((entry) => {
    const matchesCat = category === 'All' || entry.category === category;
    const q = search.trim().toLowerCase();
    const matchesQuery =
      !q ||
      entry.term.toLowerCase().includes(q) ||
      entry.short.toLowerCase().includes(q) ||
      entry.analogy.toLowerCase().includes(q);
    return matchesCat && matchesQuery;
  });

  const askTutor = async (question: string) => {
    const trimmed = question.trim();
    if (!trimmed || asking) return;
    const historySnapshot = messages;
    setMessages((prev) => [...prev, { role: 'user', text: trimmed }]);
    setInput('');
    setAsking(true);
    try {
      const { reply } = await api.tutorChat({
        question: trimmed,
        history: historySnapshot,
        circuit: {
          numQubits: labNumQubits,
          ops: labOps,
          probabilities: labState.map((amp, i) => ({
            basis: `|${i.toString(2).padStart(labNumQubits, '0')}>`,
            prob: cAbsSq(amp),
          })),
        },
      });
      setMessages((prev) => [...prev, { role: 'qubi', text: reply }]);
    } catch {
      const fallback = explainCircuitForTutor(labNumQubits, labOps, labState, trimmed);
      setMessages((prev) => [...prev, { role: 'qubi', text: fallback }]);
    } finally {
      setAsking(false);
    }
  };

  const copyCode = async () => {
      if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
      try {
        await navigator.clipboard.writeText(qiskitCode);
        setCopied(true);
        copyTimer.current = window.setTimeout(() => {
          copyTimer.current = null;
          setCopied(false);
        }, 1800);
      } catch {
        // ignore clipboard errors in restricted browsers
      }
    };

  return (
    <div className="space-y-6">
      {/* Top Row: AI Chat Tutor + Export to Qiskit */}
      <div className="grid lg:grid-cols-12 gap-5">
        {/* AI Tutor Panel */}
        <div className="lg:col-span-7 sage-card p-5 flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <QubiMascot mood="superposition" size={56} />
            <div>
              <h2 className="text-lg font-black flex items-center gap-2">
                <MessageCircle size={18} className="text-[#1F5A4A]" /> Qubi’s Plain-Language Tutor
              </h2>
              <p className="text-xs opacity-75">
                Inspecting your active Circuit Lab ({labNumQubits} qubit{labNumQubits > 1 ? 's' : ''},{' '}
                {labOps.length} gate{labOps.length === 1 ? '' : 's'}).
              </p>
            </div>
          </div>

          {/* Quick prompts */}
          <div className="flex flex-wrap gap-2">
            {[
              'Why did my output split 50/50?',
              'Are my qubits entangled?',
              'What does phase do?',
              'Explain my current circuit',
            ].map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => askTutor(prompt)}
                className="px-3 py-1.5 rounded-full text-xs font-bold bg-[var(--sage-card-alt)] border border-[var(--sage-border)] hover:border-[#1F5A4A]"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Chat Log */}
          <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`p-3 rounded-2xl text-xs leading-relaxed whitespace-pre-wrap ${
                  m.role === 'qubi'
                    ? 'bg-[var(--sage-card-alt)] border border-[var(--sage-border)]'
                    : 'bg-[#1F5A4A] text-white ml-8'
                }`}
              >
                <strong className="block mb-0.5">{m.role === 'qubi' ? 'Qubi' : 'You'}</strong>
                {m.text}
              </div>
            ))}
            {asking && (
              <div className="p-3 rounded-2xl text-xs leading-relaxed bg-[var(--sage-card-alt)] border border-[var(--sage-border)] opacity-75">
                <strong className="block mb-0.5">Qubi</strong>
                Thinking…
              </div>
            )}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void askTutor(input);
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask why your circuit behaves a certain way..."
              disabled={asking}
              className="flex-1 px-4 py-2 rounded-full bg-[var(--sage-card-alt)] border border-[var(--sage-border)] text-xs disabled:opacity-60"
              aria-label="Ask Qubi tutor a question"
            />
            <button
              type="submit"
              disabled={asking}
              className="btn-sage px-4 py-2 text-xs inline-flex items-center gap-1 disabled:opacity-60"
            >
              <Send size={13} /> {asking ? 'Asking…' : 'Ask'}
            </button>
          </form>
        </div>

        {/* Export to Qiskit */}
        <div className="lg:col-span-5 circuit-glow-panel p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                Python Code Bridge
              </span>
              <h3 className="text-lg font-extrabold text-white flex items-center gap-2">
                <Code2 size={17} className="text-amber-300" /> Export to Qiskit
              </h3>
            </div>
            <button
              type="button"
              onClick={copyCode}
              className="btn-amber inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs"
            >
              {copied ? <Check size={13} /> : <Copy size={13} />}
              {copied ? 'Copied!' : 'Copy Python'}
            </button>
          </div>

          <pre tabIndex={0} role="region" aria-label="Circuit transcript" className="circuit-subpanel p-3.5 text-[11px] leading-relaxed text-amber-100 overflow-x-auto max-h-64">
            <code>{qiskitCode}</code>
          </pre>

          <p className="text-[11px] text-slate-400">
            Generated live from your current Circuit Lab gates. Paste into Python with Qiskit installed to
            run on IBM’s simulators or real quantum hardware!
          </p>
        </div>
      </div>

      {/* Searchable Glossary */}
      <div className="sage-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-black">Friendly Quantum Glossary</h3>
            <p className="text-xs opacity-75">Plain-language definitions + real-world analogies.</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 opacity-50" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter terms..."
                className="pl-8 pr-3 py-1.5 rounded-full bg-[var(--sage-card-alt)] border border-[var(--sage-border)] text-xs"
                aria-label="Search glossary terms"
              />
            </div>

            {(['All', 'Core', 'Gates', 'Algorithms', 'Hardware'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold ${
                  category === cat ? 'btn-sage' : 'bg-[var(--sage-card-alt)]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-3">
          {filteredGlossary.map((item) => (
            <div
              key={item.term}
              className="p-4 rounded-2xl bg-[var(--sage-card-alt)] border border-[var(--sage-border)] space-y-1.5"
            >
              <div className="flex items-center justify-between">
                <h4 className="font-extrabold text-sm">{item.term}</h4>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#1F5A4A]/15 text-emerald-900 dark:text-emerald-300">
                  {item.category}
                </span>
              </div>
              <p className="text-xs opacity-90 leading-relaxed">{item.short}</p>
              <p className="text-xs italic opacity-75">Analogy: {item.analogy}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
