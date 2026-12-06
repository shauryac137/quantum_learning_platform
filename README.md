# Cute Qubit

> **Quantum computing, made friendly.**

Cute Qubit is an interactive quantum learning platform with a calm Sage study dashboard, dark Circuit Glow canvases, and a live qubit mascot. It combines a local quantum simulator with a real account layer: sign up, choose from multiple courses by topic and level, enroll, complete lessons, build a streak, and let an admin manage users, courses, enrollments, and site content.

The new course/account layer uses an Express + SQLite API; the original interactive lessons (Bloch sphere, circuit builder, entanglement, algorithms, noise/error-correction demos, quizzes, and the Qiskit export) remain available as guest or signed-in experiences.

---

## What you can do

### Learn in multiple courses
- **Six published courses, 29 lessons**, across beginner, intermediate, and advanced:
  - **Quantum Foundations** — qubits, measurement, superposition, phase, interference.
  - **Gates & Quantum Circuits** — Pauli/phase gates, rotations, CNOT/CZ/SWAP, measurement and circuit order.
  - **Entanglement & Communication** — Bell states, Bell tests, teleportation, QKD basics, no-cloning.
  - **Quantum Algorithms** — Deutsch-Jozsa, Grover, oracles, QFT, Shor, what quantum algorithms can/cannot do.
  - **Error Correction & Hardware** — decoherence, Pauli noise, repetition codes, stabilizers/surface codes, platforms, calibration/control.
  - **Quantum Chemistry & Materials** — molecular Hamiltonians, fermion-to-qubit mappings, VQE, materials simulation, QML caveats.
- Filter by level, search by title/topic/description, enroll, open a lesson, read the summary/body/exercise, open a linked lab, and mark the lesson complete.
- Course completion is tracked per enrollment; all published lessons completed marks the enrollment completed and awards the lesson XP.

### Keep a real account and streak
- Sign up / log in / log out with bcrypt-hashed passwords and httpOnly, SameSite session cookies.
- Per-user XP, completed lessons/quizzes/puzzle stars, badges, and current/longest streaks.
- Streaks update on login, page visits, and course/lesson completion using the India Standard Calendar date; same-day activity is idempotent.
- Choose English or Hindi; the choice is saved to the account (and in localStorage for guests).
- Login/signup lands on the Courses page so you can pick a course immediately.

### Manage the site as an admin
- Admin console with overview stats, users, enrollments, audit log, site settings, and course/lesson management.
- Admin actions: rename users, promote/demote, activate/deactivate, reset learner progress, create/edit/publish/unpublish/delete courses and lessons, and update the announcement.
- The last active admin cannot be demoted/deactivated; deactivating a user invalidates their existing sessions.
- Admin mutations are written to an audit log.

### Explore the original interactive lab
- **Bloch Sphere** — drag to set a qubit state; apply gates; inspect θ/φ and the state vector.
- **Circuit Lab** — 1–4 qubits, draggable gates, run/reset/step-through, probabilities and phase wheel.
- **Entanglement Playground** — Bell pair, measure A/B, correlation tally, scramble-basis experiment.
- **Algorithm Walkthroughs** — Grover amplitude amplification, Deutsch-Jozsa, Shor/period finding, with “see it as a circuit”.
- **Challenges** — quizzes and circuit puzzles with hints and star ratings.
- **Noise & Error Correction** — Pauli noise and a 3-qubit repetition-code demo.
- **Glossary & Qubi Tutor** — searchable plain-language glossary, circuit-aware tutor, live Qiskit export.
- **Scroll Lessons** — superposition, entanglement, interference, and measurement stories with mini-tasks.

### Hindi interface
- The app shell, navigation, auth, courses/admin, home, settings, and progress surfaces are translated to Hindi; skill-tree nodes, badges, and level names have Hindi text.
- Authored lesson bodies/exercises and some legacy tool explanations remain English. This is a content-translation boundary, not a rendering failure — the Settings page says so explicitly.
- Translation is dictionary-based with `{name}` interpolation; a new Hindi content workflow can add `hi` fields per lesson without changing the API.

---

## Tech stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Three.js, GSAP, Framer Motion, Lucide React.
- **Backend:** Node.js 20.19+, Express 4, `node:sqlite` (SQLite), bcryptjs.
- **Testing:** Vitest, Supertest.
- **Build:** `tsc -b` + Vite production build.

## Project structure

```text
src/
├── components/
│   ├── AdminView.tsx          # admin console (overview/users/courses/enrollments/audit/site)
│   ├── AuthView.tsx           # signup/login
│   ├── CoursesView.tsx        # catalog, enrollment, lesson player
│   ├── HomeDashboard.tsx      # study dashboard
│   ├── ProgressView.tsx       # skill tree, badges, journey
│   ├── SettingsView.tsx       # theme, language, motion, reset
│   ├── BlochSphere.tsx
│   ├── CircuitCanvas.tsx
│   ├── EntanglementPlayground.tsx
│   ├── AlgorithmsView.tsx
│   ├── ChallengesView.tsx
│   ├── NoiseSimulator.tsx
│   ├── GlossaryTutorView.tsx
│   ├── ScrollLessons.tsx
│   └── ... shared UI
├── data/
│   ├── i18n.ts           # English/Hindi UI dictionaries + interpolation
│   ├── contentHi.ts      # default Hindi course/module/lesson text and full lesson bodies
│   ├── progress.ts       # guest progress schema, levels, skill tree, badges
│   ├── challenges.ts
│   └── glossary.ts
├── quantum/simulator.ts  # client-side state-vector engine
├── lib/api.ts            # typed /api client
├── App.tsx               # shell, routing, session, auth/admin guards
├── main.tsx
└── index.css
server/
├── app.js            # Express API + auth + admin + course/progress routes
├── db.js             # SQLite schema, seeding helpers, IST date
├── curriculum.json   # 6 courses / 29 lessons seed content
├── index.js          # API entrypoint
├── data/app.db       # generated local database (gitignored)
└── app.test.js       # Supertest API suite
docs/
├── ACTIVITY_LOG.md       # chronological work log
├── ARCHITECTURE.md       # architecture/data model/API/deployment
├── DECISIONS.md          # context → choice → consequence
├── PROGRESS.md           # acceptance checklist and known gaps
├── PROJECT_LOG.md        # original running log
└── quantum-curriculum.md # deep research / level-by-level map
public/                   # favicon, social image, etc.
```

## Getting started

### Prerequisites
- Node.js **20.19+** and npm.

### Install
```bash
npm install
```

### Run the API and the client (two terminals)
```bash
# Terminal 1 — API on http://127.0.0.1:3001
npm run server

# Terminal 2 — Vite client on http://localhost:5173
npm run dev
```
The Vite dev server proxies `/api` to `127.0.0.1:3001`. For a production build, run `npm run build` and serve `dist/` while the API runs (or reverse-proxy `/api` to the API).

### First account
On first run the API seeds an admin:
- Default local admin: `admin@cutequbit.local` / `Admin123!` (unless you set `ADMIN_EMAIL` / `ADMIN_PASSWORD`).
- In production, set both variables. If `ADMIN_PASSWORD` is absent and `NODE_ENV=production`, a random password is generated and printed to the API console; change it immediately.
- The database is created/seeded at `server/data/app.db` on first run. Delete it (or set `DATABASE_PATH`) to reseed.

### Scripts
```bash
npm run dev          # Vite client (5173)
npm run server       # API (3001)
npm run dev:server   # API with --watch
npm run build        # typecheck + production build
npm run preview      # serve the production build (proxies /api to 3001)
npm run typecheck    # tsc --noEmit
npm test             # Vitest + Supertest API suite
npm run check        # typecheck + tests
```

### Environment
- `PORT` — API port (default 3001).
- `DATABASE_PATH` — SQLite file path (default `server/data/app.db`).
- `ADMIN_EMAIL`, `ADMIN_PASSWORD` — admin bootstrap.
- `NODE_ENV=production` — enables secure cookies and the random-admin fallback if no password is set.

## API overview

All endpoints are under `/api`.

| Area | Endpoints |
|---|---|
| Public | `GET /health`, `GET /site`, `GET /catalog`, `GET /courses/:id` |
| Auth | `POST /auth/signup`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `PATCH /auth/language` |
| Learner | `GET/POST /enrollments`, `DELETE /enrollments/:id`, `GET/PUT /progress`, `POST /progress/visit`, `POST /lessons/:id/complete` |
| Admin | `GET /admin/stats`, `GET/PATCH /admin/users/:id`, `DELETE /admin/users/:id/progress`, `GET /admin/enrollments`, `GET/POST/PUT/DELETE /admin/courses`, `GET/POST/PUT/DELETE /admin/lessons`, `GET/PUT /admin/site`, `GET /admin/audit` |

The API returns JSON. Auth cookies are httpOnly; the browser client uses `credentials: 'include'`. Admin endpoints require an active admin session and are server-enforced.

## Data model (short)

`users` → `sessions`; `users` ↔ `courses` through `enrollments`; `courses` → `modules` → `lessons`; `users` have `user_progress` and `user_stats`; `admin_audit_log` records admin actions; `site_settings` stores the announcement. Full details and constraints are in `docs/ARCHITECTURE.md`.

## Tests and verification

```bash
npm test
npm run typecheck
npm run build
```

The current suite covers progress sanitization, challenge data, the quantum simulator, Hindi content coverage, the i18n dictionary, and the API: signup validation/login/admin protection, catalog levels, enrollment/lesson completion/enforcement, admin CRUD/site text, progress sanitization, and deactivated-session rejection. The latest recorded run is **31 tests passed**.

A browser smoke covered signup → Courses → enroll → lesson complete → Hindi Progress/Settings → admin Users/Courses. That smoke is not a committed Playwright suite; see `docs/PROGRESS.md` for the remaining E2E work.

## Localization

- `src/data/i18n.ts` holds the UI dictionaries; `t(lang, key, vars?)` returns the Hindi value, falls back to English, and supports `{name}` interpolation.
- `src/data/contentHi.ts` holds the default Hindi course/module/lesson text, including full lesson bodies and exercises. `CoursesView` selects the Hindi content when `lang === 'hi'`; the UI dictionaries and `src/data/progress.ts` handle the remaining chrome, skill nodes, badges, and level names.
- **Admin-authored content:** lessons created in the admin console are stored in English in the API. The default 29-lesson catalog is fully translated. Adding optional Hindi fields to the lesson data model/admin form would extend this to admin content; that is not in the current default content.

## Deployment notes

- The API is a Node process; the client is a static Vite build. Serve both behind HTTPS (or run them on one host with `/api` reverse-proxied).
- Use a managed Postgres/MySQL for multi-instance production; SQLite is single-file/single-writer. Make rate limiting and sessions shared if you run more than one API instance.
- Set `ADMIN_EMAIL`/`ADMIN_PASSWORD`, use HTTPS so `secure` cookies work, and back up the database.
- `vercel.json` contains CSP/security headers for the static build; it does not run the Express API, so use a host that can run both the API and static files (or deploy the API separately and point the client at it).
- `server/data/app.db` is generated and gitignored; do not commit it. Seeding creates the admin and curriculum only when the courses table is empty.

## Documentation

- [Architecture](docs/ARCHITECTURE.md) — containers, data model, API, security, progress/streaks, deployment.
- [Decision record](docs/DECISIONS.md) — why the app is built the way it is.
- [Progress checklist](docs/PROGRESS.md) — acceptance criteria, engineering checklist, known gaps.
- [Quantum curriculum research](docs/quantum-curriculum.md) — beginner/intermediate/advanced map, learning paths, sources.
- [Fuller 51-lesson expansion map](docs/quantum-curriculum-full.md) — research artifact with the full target path; not the shipped 29-lesson catalog.
- [i18n audit and translation roadmap](docs/i18n-audit.md) — hardcoded-string inventory, architecture recommendation, pitfalls, and next pass.
- [Activity log](docs/ACTIVITY_LOG.md) — what was done and verified, phase by phase.

## Known limits

- Full lesson/exercise content is not yet translated to Hindi; the app chrome is.
- No email verification/password reset, per-course prerequisites, auto-graded quizzes, or a committed Playwright suite.
- SQLite is for a single instance; rate limiting/sessions are in-process.
- The custom simulator is educational, not a replacement for a real quantum simulator/hardware backend.
- The Qiskit export is a bridge, not a full transpiler/workflow.