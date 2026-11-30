export interface SkillNode {
  id: string;
  title: string;
  desc: string;
  xpRequired: number;
  icon: string;
  tint: 'peach' | 'lavender' | 'butter' | 'sky';
}

export interface BadgeDef {
  id: string;
  name: string;
  desc: string;
  icon: string;
}

export interface UserProgress {
  xp: number;
  streakDays: number;
  lastVisitDate: string;
  completedLessons: string[];
  completedQuizzes: string[];
  puzzleStars: Record<string, number>; // puzzleId -> 1..3 stars
  unlockedBadges: string[];
  reducedMotionOverride: boolean;
}

export const SKILL_TREE: SkillNode[] = [
  {
    id: 'skill-bits',
    title: 'Qubit Basics',
    desc: 'Meet Qubi & explore |0⟩, |1⟩, and the Bloch sphere.',
    xpRequired: 0,
    icon: '🫧',
    tint: 'peach',
  },
  {
    id: 'skill-superposition',
    title: 'Superposition',
    desc: 'Spin Qubi halfway with Hadamard & understand probabilities.',
    xpRequired: 40,
    icon: '🪙',
    tint: 'butter',
  },
  {
    id: 'skill-interference',
    title: 'Phase & Interference',
    desc: 'Steer quantum waves with Z, S, and T gates.',
    xpRequired: 100,
    icon: '🌊',
    tint: 'sky',
  },
  {
    id: 'skill-entanglement',
    title: 'Entanglement',
    desc: 'Link qubits with CNOT & test Bell pair correlations.',
    xpRequired: 160,
    icon: '🤝',
    tint: 'lavender',
  },
  {
    id: 'skill-algorithms',
    title: 'Quantum Algorithms',
    desc: "Step through Deutsch-Jozsa, Grover's Search, and Shor's.",
    xpRequired: 240,
    icon: '🧭',
    tint: 'peach',
  },
  {
    id: 'skill-noise',
    title: 'Noise & Error Correction',
    desc: 'Tame decoherence with the 3-qubit repetition code.',
    xpRequired: 320,
    icon: '🛡️',
    tint: 'sky',
  },
];

export const BADGES: BadgeDef[] = [
  { id: 'first-spin', name: 'First Spin', desc: 'Complete your first interactive lesson', icon: '🌟' },
  { id: 'bloch-pilot', name: 'Bloch Pilot', desc: 'Rotate the 3D Bloch sphere & try gates', icon: '🧭' },
  { id: 'entangler', name: 'Quantum Matchmaker', desc: 'Create an entangled Bell pair', icon: '💞' },
  { id: 'quiz-whiz', name: 'Quiz Whiz', desc: 'Answer 3 quiz questions correctly', icon: '🎓' },
  { id: 'puzzle-master', name: '3-Star Tactician', desc: 'Earn 3 stars on any circuit puzzle', icon: '🏆' },
  { id: 'noise-buster', name: 'Error Buster', desc: 'Test the depolarizing noise simulator', icon: '🛡️' },
];

const STORAGE_KEY = 'cute_qubit_progress_v1';

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

export function getDefaultProgress(): UserProgress {
  return {
    xp: 20,
    streakDays: 1,
    lastVisitDate: todayStr(),
    completedLessons: [],
    completedQuizzes: [],
    puzzleStars: {},
    unlockedBadges: [],
    reducedMotionOverride: false,
  };
}

export function loadProgress(): UserProgress {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultProgress();
    const parsed = JSON.parse(raw) as Partial<UserProgress>;
    const today = todayStr();
    let streak = parsed.streakDays ?? 1;
    if (parsed.lastVisitDate && parsed.lastVisitDate !== today) {
      const prev = new Date(parsed.lastVisitDate).getTime();
      const now = new Date(today).getTime();
      const diffDays = Math.round((now - prev) / (1000 * 60 * 60 * 24));
      streak = diffDays === 1 ? streak + 1 : 1;
    }
    return {
      ...getDefaultProgress(),
      ...parsed,
      streakDays: streak,
      lastVisitDate: today,
    };
  } catch {
    return getDefaultProgress();
  }
}

export function saveProgress(progress: UserProgress): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Gracefully ignore storage quota / privacy mode blocks
  }
}

export function getLevelInfo(xp: number): { level: number; title: string; intoLevel: number; levelSpan: number } {
  const levelSpan = 100;
  const level = Math.floor(xp / levelSpan) + 1;
  const titles = [
    'Curious Sprout',
    'Qubit Friend',
    'Wave Rider',
    'Gate Crafter',
    'Entanglement Guide',
    'Quantum Pathfinder',
  ];
  return {
    level,
    title: titles[Math.min(level - 1, titles.length - 1)],
    intoLevel: xp % levelSpan,
    levelSpan,
  };
}
