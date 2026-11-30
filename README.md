# Cute Qubit

> **Quantum computing, made friendly.**

**Cute Qubit** is an interactive, beginner-first quantum computing learning platform built with React, TypeScript, Tailwind CSS, Three.js, GSAP, and Framer Motion. It pairs a calm **Sage** study dashboard with dark **Circuit Glow** quantum canvases, guided by **Qubi**—an SVG qubit mascot whose expression reacts live to the quantum state.

All quantum calculations run locally in the browser using a real client-side state-vector quantum simulator—no backend or external quantum hardware account required.

---

## Features

1. **Landing Hero & Cursor-Following Mini Bloch Sphere** (`src/components/LandingHero.tsx`)
   - Dark circuit-board hero featuring Qubi floating above glowing amber traces and a live mini Three.js Bloch sphere that tracks the cursor.
2. **Interactive 3D Bloch Sphere** (`src/components/BlochSphere.tsx`)
   - Built with Three.js: drag directly to set the qubit state (or switch to Orbit View), press `X`, `Y`, `Z`, `H`, `S`, or `T` gates for smooth animated rotation, inspect live $\theta$, $\phi$, and $|\psi\rangle = \alpha|0\rangle + \beta|1\rangle$, and watch Qubi react (`sleepy` for $|0\rangle$, `awake` for $|1\rangle$, `superposition` in between).
3. **Drag-and-Drop Quantum Circuit Builder** (`src/components/CircuitCanvas.tsx`, `src/components/GateTile.tsx`)
   - 1–4 qubit wires with draggable/clickable gates (`H`, `X`, `Y`, `Z`, `S`, `T`, `RX`, `RY`, `RZ`, `CNOT`, `CZ`, `SWAP`, `MEASURE`), gate rearranging/deletion, **Run**, **Reset**, and a **Step Through** mode highlighting each gate and its intermediate state.
4. **Live Probabilities & Phase Color Wheel** (`src/components/ProbabilityChart.tsx`)
   - Animated measurement histogram, complex amplitude table with HSL phase wheels, and a toggle between **Ideal probabilities** and **Run N shots** (20–2000 shots slider) to demonstrate quantum randomness.
5. **Scroll-Driven Concept Stories** (`src/components/ScrollLessons.tsx`)
   - GSAP `ScrollTrigger` stories for **Superposition**, **Entanglement**, **Interference**, and **Measurement**, each ending with an interactive mini-task and Qubi recap.
6. **Entanglement Playground** (`src/components/EntanglementPlayground.tsx`)
   - One-click Bell pair builder, independent **Measure Qubit A** and **Measure Qubit B** controls with projective state collapse, repeated-trial correlation tally (`00`/`11` vs `01`/`10`), and **"Break It"** experiments.
7. **Quantum Algorithm Walkthroughs** (`src/components/AlgorithmsView.tsx`)
   - Step-by-step visualizers for **Grover's Search** (real amplitude amplification bar chart), **Deutsch-Jozsa** (Constant vs. Balanced oracle), and **Shor's Algorithm** (conceptual period finding), each with a **See it as a circuit** button that loads into Circuit Lab.
8. **Quizzes & Circuit Puzzles** (`src/components/ChallengesView.tsx`, `src/data/challenges.ts`)
   - Instant-feedback multiple-choice quizzes and circuit puzzle levels with hints, par gate targets, 1–3 star ratings, and replay.
9. **Progress, Skill Tree & Gamification** (`src/components/ProgressView.tsx`, `src/data/progress.ts`)
   - XP, learner levels, daily streaks, unlockable badges, and a 6-node skill tree persisted safely in `localStorage`.
10. **Noise & Error Correction Simulator** (`src/components/NoiseSimulator.tsx`)
    - Depolarizing noise slider (0–40% per gate) comparing Ideal vs. Noisy histograms side by side, plus an interactive **3-qubit repetition code** demo.
11. **Glossary, AI Tutor & Qiskit Export** (`src/components/GlossaryTutorView.tsx`, `src/components/TermTooltip.tsx`, `src/data/glossary.ts`)
    - Site-wide hover tooltips on quantum terms, searchable glossary, a circuit-aware plain-language Qubi Tutor chat panel, and live copyable **Export to Qiskit** Python code generation.
12. **Accessibility & Localization** (`src/data/i18n.ts`, `src/components/SettingsView.tsx`)
    - Sage / Dark site theme toggle, `English / हिंदी` interface toggle, `prefers-reduced-motion` support, keyboard navigation, and ARIA labels.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`)
- **3D & Animation:** Three.js, GSAP (`ScrollTrigger`), Framer Motion
- **Icons:** Lucide React
- **Testing:** Vitest

---

## Quantum Simulator (`src/quantum/simulator.ts`)

The client-side state-vector engine implements:
- Complex number operations and Kronecker tensor products
- Exact matrix evolution for single-qubit gates (`H`, `X`, `Y`, `Z`, `S`, `T`, `RX`, `RY`, `RZ`) and two-qubit gates (`CNOT`, `CZ`, `SWAP`)
- Step-by-step circuit snapshots (`stepThroughCircuit`)
- Single-qubit projective collapse (`collapseSingleQubit`) and multi-shot sampling (`sampleShots`)
- Monte Carlo depolarizing noise (`simulateNoisyShots`) and 3-qubit bit-flip repetition code simulation (`simulateRepetitionCode`)
- Grover iteration amplitude evolution (`getGroverIterations`)
- Live Qiskit Python code generation (`exportToQiskit`)

---

## Project Structure

```text
src/
├── components/
│   ├── AlgorithmsView.tsx
│   ├── BlochSphere.tsx
│   ├── ChallengesView.tsx
│   ├── CircuitCanvas.tsx
│   ├── EntanglementPlayground.tsx
│   ├── GateTile.tsx
│   ├── GlossaryTutorView.tsx
│   ├── HomeDashboard.tsx
│   ├── LandingHero.tsx
│   ├── LessonCard.tsx
│   ├── NoiseSimulator.tsx
│   ├── ProbabilityChart.tsx
│   ├── ProgressBar.tsx
│   ├── ProgressView.tsx
│   ├── QubiMascot.tsx
│   ├── ScrollLessons.tsx
│   ├── SettingsView.tsx
│   └── TermTooltip.tsx
├── data/
│   ├── challenges.ts
│   ├── glossary.ts
│   ├── i18n.ts
│   └── progress.ts
├── quantum/
│   ├── simulator.ts
│   └── simulator.test.ts
├── App.tsx
├── index.css
└── main.tsx
```

---

## Getting Started

### Prerequisites
- Node.js 18+ and npm

### Install & Run Locally
```bash
npm install
npm run dev
```
Open the local URL printed by Vite (typically `http://localhost:5173`).

### Run Tests & Production Build
```bash
npm test
npm run build
```
