# Cute Qubit — Architecture

Status: 2026-12-06.  
This document describes the shipped app, not an aspirational design.

## 1. Containers / processes

| Process | Technology | Responsibility |
|---|---|---|
| Web client | React 19 + TypeScript + Vite | UI, hash routing, local guest progress, calls `/api` |
| API server | Node.js 20.19+ + Express 4 | Auth, sessions, enrollments, progress, streaks, admin, course/content APIs |
| Database | Node built-in `node:sqlite` (SQLite) | Users, sessions, courses/modules/lessons, enrollments, progress, stats, audit log, site settings |
| Dev server | Vite dev (port 5173) | Serves the SPA and proxies `/api` to `127.0.0.1:3001` |
| Production | Vite build to `dist/` + API server | `npm run build`, then `npm run server`; a host may serve `dist/` and reverse-proxy `/api` |

The API is a single Express app (`server/app.js`) with no separate queue/cache/worker. SQLite is a single-file, local database; the schema uses foreign keys and migrations are not yet a versioning system.

## 2. Client architecture

- `src/App.tsx` owns the top-level page state, hash route, session restoration, enrollment progress, and the Circuit Lab state. It also provides the desktop sidebar, mobile bottom tab bar, header search, theme/language toggles, and auth/admin guards.
- `src/data/i18n.ts` holds the English/Hindi message dictionaries and a tiny `t(lang, key, vars?)` formatter. `MESSAGES` merges the base and extra dictionaries; missing Hindi keys fall back to English.
- `src/data/progress.ts` owns the guest progress schema, localStorage sanitization, streak-aware loading, level info, and the skill-tree/badge definitions. The server has an equivalent `user_progress` / `user_stats` schema.
- `src/lib/api.ts` is the typed client for `/api`. It uses `credentials: 'include'` so the httpOnly session cookie is sent.
- `src/components/` contains the pages: `LandingHero`, `HomeDashboard`, `CoursesView`, `AuthView`, `AdminView`, `ScrollLessons`, `BlochSphere`, `CircuitCanvas`, `EntanglementPlayground`, `AlgorithmsView`, `ChallengesView`, `NoiseSimulator`, `ProgressView`, `GlossaryTutorView`, `SettingsView`, and small shared UI primitives.
- `src/quantum/simulator.ts` is the client-side state-vector engine used by the Circuit Lab, Bloch sphere, entanglement playground, algorithms, and noise/error-correction demos. It is deterministic for a given circuit and supports step-through snapshots, sampling, Pauli noise, and the 3-qubit repetition-code demo.
- The new course player (`CoursesView`) is content-driven: it fetches a course detail from `/api/courses/:id`, lists modules/lessons, lets a signed-in enrolled learner mark a lesson complete through `/api/lessons/:id/complete`, and links to the legacy lab pages where a lesson has a `labId`.

## 3. Routing and session

- Hash routing: `#/home`, `#/courses`, `#/auth`, `#/admin`, `#/learn`, `#/bloch`, `#/circuit`, `#/entanglement`, `#/algorithms`, `#/challenges`, `#/noise`, `#/progress`, `#/glossary`, `#/settings`. The hash is the source of truth; `popstate`/`hashchange` restore the page.
- On mount, the client calls `/api/auth/me`. If it succeeds, the server progress/stats/enrollments and the user's language are loaded. If it fails, the app stays usable as a guest with localStorage progress.
- Signup/login create an httpOnly, SameSite=Lax, 30-day session cookie (`cq_session`). The token is stored server-side hashed with SHA-256; the raw token is never in the database.
- Login/signup now navigate to `#/courses` so a new account starts with course selection, not the legacy home dashboard.
- `/api/auth/language` persists the UI language on the user record. The client also keeps a local `cute_qubit_lang` key for instant rendering before/without a session.
- Admin routes require an active `role = 'admin'` user. Deactivating a user now invalidates their existing sessions because session lookup joins on `is_active = 1`.
- Guest mode is intentional: the legacy interactive features work without an account. Signing up/learning in a course syncs to the account when available.

## 4. Data model

SQLite tables (see `server/db.js`):

| Table | Purpose | Key fields |
|---|---|---|
| `users` | Accounts and roles | `id`, `email` unique, `password_hash` (bcrypt), `name`, `role` (`learner`/`admin`), `language` (`en`/`hi`), `is_active`, `created_at`, `last_login_at` |
| `sessions` | Server-side sessions | `token_hash` primary key, `user_id`, `expires_at`, `created_at`; FK cascade |
| `courses` | Course catalog | `id`, `slug` unique, `title`, `description`, `level`, `topic`, `icon`, `tint`, `xp_reward`, `published`, timestamps |
| `modules` | Course modules | `id`, `course_id`, `title`, `description`, `order_index` |
| `lessons` | Course lessons | `id`, `module_id`, `course_id`, `title`, `summary`, `body`, `exercise`, `lab_id`, `xp`, `order_index`, `published` |
| `enrollments` | User course registrations | `id`, `user_id`, `course_id`, `level`, `status` (`active`/`completed`/`dropped`), `enrolled_at`, `completed_at`; unique `(user_id, course_id, level)` |
| `user_progress` | Per-user learning progress | `user_id`, `xp`, `completed_lessons` JSON array, `completed_quizzes`, `puzzle_stars`, `unlocked_badges`, `updated_at` |
| `user_stats` | Streak state | `user_id`, `current_streak`, `longest_streak`, `last_active_date`, `updated_at` |
| `admin_audit_log` | Admin action trail | `id`, `admin_id`, `action`, `target_type`, `target_id`, `details` JSON, `created_at` |
| `site_settings` | Public site text | `key` (`announcement`), `value`, `updated_at` |

Conventions:
- Timestamps are ISO 8601 UTC strings; the streak uses the India Standard Calendar date (`todayIST`, UTC+5:30) because the product's primary audience is in India and the original streak logic was IST-local. This is a deliberate simplification, not a full timezone-per-user feature.
- JSON columns store arrays/objects and are sanitized on read/write. Progress writes dedupe strings, clamp XP to non-negative integers, and keep only string IDs.
- Course enrollment level is the course's level at enrollment time; the unique key prevents duplicates.
- The curriculum is seeded from `server/curriculum.json` only when the `courses` table is empty. Admin-created courses/lessons live in the database.
- Admin-created courses use a UUID id and a generated slug unless a slug is supplied; the UI supplies the editable fields.

## 5. API surface

All routes are under `/api`.

Public:
- `GET /api/health` — liveness.
- `GET /api/site` — announcement text.
- `GET /api/catalog` — published courses with lesson counts.
- `GET /api/courses/:id` — published course detail with modules/lessons.

Auth:
- `POST /api/auth/signup` — validate name/email/password, create user + progress/stats + session, return user/progress/stats/enrollments.
- `POST /api/auth/login` — bcrypt compare, active check, last-login update, session, same response shape.
- `POST /api/auth/logout` — delete session and clear cookie.
- `GET /api/auth/me` — current user/progress/stats/enrollments; updates the streak.
- `PATCH /api/auth/language` — set `en` or `hi`.

Learner:
- `GET /api/enrollments` — current enrollments with course/summary counts.
- `POST /api/enrollments` — enroll in a published course; idempotent for the same level.
- `DELETE /api/enrollments/:id` — drop an enrollment (owner only).
- `GET /api/progress` — progress + updated streak + enrollments.
- `PUT /api/progress` — sanitize/replace progress; does not award XP by itself.
- `POST /api/progress/visit` — streak touch.
- `POST /api/lessons/:id/complete` — requires an active/completed enrollment; marks the lesson complete, awards the lesson XP, creates `first-spin`, and marks the enrollment completed when all published lessons are done.

Admin (all require an active admin):
- `GET /api/admin/stats` — counts, active-today, completions, streak distribution, recent signups.
- `GET /api/admin/users` — users with enrollment/completed-course/XP/lesson counts.
- `PATCH /api/admin/users/:id` — rename, change role, activate/deactivate; prevents deactivating/demoting the last active admin.
- `DELETE /api/admin/users/:id/progress` — reset a learner's progress/stats; audit-logged.
- `GET /api/admin/enrollments` — enrollments joined to user/course.
- `GET/POST/PUT/DELETE /api/admin/courses` — course CRUD.
- `GET /api/admin/lessons?courseId=` — lesson list.
- `POST/PUT/DELETE /api/admin/lessons/:id` — lesson CRUD.
- `GET/PUT /api/admin/site` — announcement text.
- `GET /api/admin/audit` — recent admin actions.

Security notes:
- Passwords are hashed with bcrypt (cost 12). Passwords are never returned.
- Sessions are httpOnly cookies; the API never stores the raw token.
- Auth routes are rate-limited in memory (10 signups/15 min per IP; 10 logins/15 min per IP+email).
- Admin routes enforce role and active status; the last active admin cannot be demoted/deactivated.
- Deactivating a user invalidates existing sessions (is_active join).
- The app sets `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, and a CSP in `vercel.json`; the Express app sets a few headers but does not implement full CSRF tokens or HTTPS termination. Use HTTPS and a reverse proxy in production; `secure` cookies are enabled when `NODE_ENV=production`.
- SQLite is local and single-writer; for multi-instance production, move to PostgreSQL/MySQL and make rate limiting/session storage shared.

## 6. Progress, XP, and streaks

- New users start at 20 XP, streak 0, no completed lessons.
- Completing a course lesson awards the lesson's XP (`lesson.xp`) through the API and marks the lesson complete; the enrollment becomes `completed` when all published lessons in that course are complete.
- The legacy local features award fixed XP (e.g. 40 for a scroll lesson, 25 for Bloch, etc.) and, when signed in, mirror the local progress to the server via `PUT /api/progress`. The server preserves the client's XP array/IDs but does not re-validate XP against a lesson catalog; the course completion endpoint is the authoritative course-progress path.
- Streaks update on login, `/api/progress`, `/api/progress/visit`, and course completion. `updateStreak` uses the IST date; same-day activity is idempotent, a one-day gap increments, and a larger gap resets to 1. Longest streak is monotonic.
- The client's `mergeServerProgress` replaces `streakDays` with the server's current streak, so the server is authoritative for streak while the client remains authoritative for the local UI between syncs.

## 7. Admin area

The admin console is a client-side tabbed view (`AdminView`) backed by the admin API:
- Overview: users, active today, enrollments, completions, streak distribution, recent signups.
- Users: table with role/status/XP/lesson counts, rename, promote/demote, activate/deactivate, reset progress. The last active admin guard is server-enforced.
- Courses: list all courses with module/lesson/enrollment counts; create/edit/publish/unpublish/delete; lesson add/edit/delete inside a course.
- Enrollments: all enrollments with user/course/status/time.
- Audit log: recent admin actions.
- Site settings: announcement text.

Admin actions are audit-logged with the acting admin id, action, target, and JSON details.

## 8. i18n and content

- `i18n.ts` has base translations and extra translations for English/Hindi. `t()` supports `{name}` interpolation.
- The new auth, courses, admin, home, settings, and progress surfaces are translated in Hindi. The legacy tool chrome was partially translated; the authored lesson bodies, exercises, and some legacy tool explanations remain English content. This is a content-translation boundary, not a rendering failure.
- The user's language is persisted in the database and in localStorage; the server is authoritative for logged-in users.
- Course titles/descriptions/lessons are content stored in SQLite/admin; they are not auto-translated. A future content workflow can add `hi` fields per lesson without changing the API shape.

## 9. Build, test, and deployment

- `npm test` runs Vitest: progress sanitization, challenge data, the quantum simulator, and the Express/Supertest API suite (auth, enrollment, lesson completion, admin CRUD, progress sanitization, deactivation).
- `npm run typecheck` runs `tsc --noEmit`; `npm run build` runs `tsc -b && vite build`.
- `npm run dev` runs the Vite client on 5173; `npm run server` runs the API on 3001. Use both (two terminals) or run the API separately and point the proxy at it.
- `npm run preview` serves the production build with the `/api` proxy.
- `vercel.json` configures the Vite build/headers; the API is not bundled into the Vercel static build in this repo, so a host that runs both the API and static files is needed for a single deployment. The current setup is local/Node-first.
- The database is created/seeded on first run (`seed: true` by default in `buildApp`). Set `ADMIN_EMAIL` / `ADMIN_PASSWORD` in production; if `ADMIN_PASSWORD` is absent and `NODE_ENV=production`, a random password is generated and printed to the console (and the admin must be reset). `server/data/app.db` is local/generated and should be gitignored.

## 10. Known limits / deliberate choices

- SQLite is fine for a single instance and small teams, not horizontal scaling.
- Rate limiting is in-process; multiple workers/instances need a shared store.
- No refresh-token rotation; sessions expire after 30 days and are invalidated on logout/deactivation. A stolen cookie is valid until expiry.
- No email verification, password reset, or email delivery in this build.
- Progress sync is best-effort for legacy local actions; the course completion API is authoritative for course lessons.
- The lesson content is authored in English; Hindi covers the app chrome and new surfaces. Full content translation is a content task, not a code flag.
- The custom simulator is educational and not a replacement for a real quantum simulator/hardware backend.
- The admin UI has no full user deletion (only deactivation and progress reset); deletion would need a product decision about audit/foreign keys.