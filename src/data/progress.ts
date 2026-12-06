export interface SkillNode {
  id: string;
  title: string;
  titleHi: string;
  desc: string;
  descHi: string;
  xpRequired: number;
  icon: string;
  tint: 'peach' | 'lavender' | 'butter' | 'sky';
}

export interface BadgeDef {
  id: string;
  name: string;
  nameHi: string;
  desc: string;
  descHi: string;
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
    titleHi: 'क्यूबिट की बुनियाद',
    desc: 'Meet Qubi & explore |0⟩, |1⟩, and the Bloch sphere.',
    descHi: 'क्यूबी से मिलें और |0⟩, |1⟩ तथा ब्लॉख स्फीयर की खोज करें।',
    xpRequired: 0,
    icon: '🫧',
    tint: 'peach',
  },
  {
    id: 'skill-superposition',
    title: 'Superposition',
    titleHi: 'सुपरपोज़िशन',
    desc: 'Spin Qubi halfway with Hadamard & understand probabilities.',
    descHi: 'हैडामर्ड से क्यूबी को आधे-अधूरा घुमाएँ और प्रायिकताओं को समझें।',
    xpRequired: 40,
    icon: '🪙',
    tint: 'butter',
  },
  {
    id: 'skill-interference',
    title: 'Phase & Interference',
    titleHi: 'फेज़ और व्यतिकरण',
    desc: 'Steer quantum waves with Z, S, and T gates.',
    descHi: 'Z, S और T गेट्स से क्वांटम तरंगों को नियंत्रित करें।',
    xpRequired: 100,
    icon: '🌊',
    tint: 'sky',
  },
  {
    id: 'skill-entanglement',
    title: 'Entanglement',
    titleHi: 'एंटैंगलमेंट',
    desc: 'Link qubits with CNOT & test Bell pair correlations.',
    descHi: 'CNOT से क्यूबिट्स जोड़ें और बेल जोड़े की सहसंबंधों का परीक्षण करें।',
    xpRequired: 160,
    icon: '🤝',
    tint: 'lavender',
  },
  {
    id: 'skill-algorithms',
    title: 'Quantum Algorithms',
    titleHi: 'क्वांटम एल्गोरिदम',
    desc: "Step through Deutsch-Jozsa, Grover's Search, and Shor's.",
    descHi: 'ड्यू-जोज़ा, ग्रोवर सर्च और शोर के चरणों को समझें।',
    xpRequired: 240,
    icon: '🧭',
    tint: 'peach',
  },
  {
    id: 'skill-noise',
    title: 'Noise & Error Correction',
    titleHi: 'शोर और त्रुटि सुधार',
    desc: 'Tame decoherence with the 3-qubit repetition code.',
    descHi: 'तीन-क्यूबिट पुनरावृत्ति कोड से डीकोहेरेंस को नियंत्रित करें।',
    xpRequired: 320,
    icon: '🛡️',
    tint: 'sky',
  },
];

export const BADGES: BadgeDef[] = [
  { id: 'first-spin', name: 'First Spin', nameHi: 'पहला स्पिन', desc: 'Complete your first interactive lesson', descHi: 'पहला अंतर्क्रियात्मक पाठ पूरा करें', icon: '🌟' },
  { id: 'bloch-pilot', name: 'Bloch Pilot', nameHi: 'ब्लॉख पायलट', desc: 'Rotate the 3D Bloch sphere & try gates', descHi: '3D ब्लॉख स्फीयर घुमाएँ और गेट्स आज़माएँ', icon: '🧭' },
  { id: 'entangler', name: 'Quantum Matchmaker', nameHi: 'क्वांटम मैचमेकर', desc: 'Create an entangled Bell pair', descHi: 'एक एंटैंगल्ड बेल जोड़ा बनाएँ', icon: '💞' },
  { id: 'quiz-whiz', name: 'Quiz Whiz', nameHi: 'क्विज़ व्हाइज़', desc: 'Answer 3 quiz questions correctly', descHi: '3 क्विज़ प्रश्नों के सही उत्तर दें', icon: '🎓' },
  { id: 'puzzle-master', name: '3-Star Tactician', nameHi: '3-स्टार रणनीतिकर', desc: 'Earn 3 stars on any circuit puzzle', descHi: 'किसी भी सर्किट पहेली में 3 तारे अर्जित करें', icon: '🏆' },
  { id: 'noise-buster', name: 'Error Buster', nameHi: 'त्रुटि मातक', desc: 'Test the Pauli noise simulator', descHi: 'पॉली शोर सिम्युलेटर का परीक्षण करें', icon: '🛡️' },
];

export const STORAGE_KEY = 'cute_qubit_progress_v1';
export const CORRUPT_PROGRESS_KEY = 'cute_qubit_progress_v1.corrupt';

function todayStr(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function toFiniteNumber(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string' && value.trim() !== '') {
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function asNonNegativeNumber(value: unknown, fallback: number): number {
  const n = toFiniteNumber(value);
  return n !== null && n >= 0 ? n : fallback;
}

function asIntegerInRange(
  value: unknown,
  min: number,
  max: number,
  fallback: number,
): number {
  const n = toFiniteNumber(value);
  if (n === null) return fallback;
  const rounded = Math.round(n);
  return rounded >= min && rounded <= max ? rounded : fallback;
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === 'string' && item.length > 0);
}

function asUniqueStringArray(value: unknown): string[] {
  return [...new Set(asStringArray(value))];
}

function sanitizePuzzleStars(value: unknown): Record<string, number> {
  if (!isRecord(value)) return {};
  const out: Record<string, number> = {};
  for (const [key, raw] of Object.entries(value)) {
    const stars = asIntegerInRange(raw, 1, 3, 0);
    if (stars > 0) out[key] = stars;
  }
  return out;
}

function sanitizeProgress(parsed: unknown): UserProgress {
  const defaults = getDefaultProgress();
  if (!isRecord(parsed)) return defaults;

  const lastVisitDate =
    typeof parsed.lastVisitDate === 'string' && !Number.isNaN(Date.parse(parsed.lastVisitDate))
      ? parsed.lastVisitDate
      : defaults.lastVisitDate;

  return {
    xp: asNonNegativeNumber(parsed.xp, defaults.xp),
    streakDays: asIntegerInRange(parsed.streakDays, 0, 3650, defaults.streakDays),
    lastVisitDate,
    completedLessons: asUniqueStringArray(parsed.completedLessons),
        completedQuizzes: asUniqueStringArray(parsed.completedQuizzes),
        puzzleStars: sanitizePuzzleStars(parsed.puzzleStars),
        unlockedBadges: asUniqueStringArray(parsed.unlockedBadges).filter((id) =>
          BADGES.some((badge) => badge.id === id),
        ),
    reducedMotionOverride: parsed.reducedMotionOverride === true,
  };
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
  let raw: string | null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return getDefaultProgress();
  }
  if (!raw) return getDefaultProgress();

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    // Preserve the unreadable payload so a corrupt save can be inspected or
    // restored manually instead of being overwritten by the next autosave.
    try {
      window.localStorage.setItem(CORRUPT_PROGRESS_KEY, raw);
    } catch {
      // Best-effort backup only.
    }
    return getDefaultProgress();
  }

  try {
    const clean = sanitizeProgress(parsed);
    const today = todayStr();
    if (clean.lastVisitDate !== today) {
      const prev = new Date(`${clean.lastVisitDate}T00:00:00`).getTime();
      const now = new Date(`${today}T00:00:00`).getTime();
      const diffDays = Math.round((now - prev) / (1000 * 60 * 60 * 24));
      clean.streakDays = diffDays === 1 ? clean.streakDays + 1 : 1;
      clean.lastVisitDate = today;
    }
    return clean;
  } catch {
    return getDefaultProgress();
  }
}

export function saveProgress(progress: UserProgress): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    return true;
  } catch {
    return false;
  }
}

export function getLevelInfo(xp: number): {
  level: number;
  title: string;
  titleHi: string;
  intoLevel: number;
  levelSpan: number;
} {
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
  const titlesHi = [
    'उत्सुक स्प्राउट',
    'क्यूबिट दोस्त',
    'तरंग सवार',
    'गेट शिल्पकार',
    'एंटैंगलमेंट गाइड',
    'क्वांटम पथप्रदर्शक',
  ];
  const index = Math.min(level - 1, titles.length - 1);
  return {
    level,
    title: titles[index],
    titleHi: titlesHi[index],
    intoLevel: xp % levelSpan,
    levelSpan,
  };
}
