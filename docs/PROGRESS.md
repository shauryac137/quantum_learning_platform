# Cute Qubit — Progress Checklist

Status: 2026-12-06.  
Legend: ✅ shipped and verified; ⚠️ partial with a known limit; ⬜ not started.

## Acceptance criteria from the user request

1. **Hindi should translate more than the main navigation.**
   - ✅ New auth, courses/admin, home, settings, and progress UI chrome is translated to Hindi.
   - ✅ Skill-tree nodes, badges, level names, streak/badge counts, and settings copy are translated.
   - ✅ Default course/module/lesson metadata, bodies, and exercises are fully Hindi (29 lessons). Admin-authored content is English unless Hindi is provided.
   - ✅ Language persists per user (and in localStorage for guests).

2. **User management with login/signup, per-user streaks, and an admin.**
   - ✅ Signup/login/logout, httpOnly sessions, bcrypt hashes, per-user progress/streaks.
   - ✅ Deactivating a user invalidates existing sessions; last active admin is protected.
   - ✅ Admin console: overview, users, enrollments, audit, site settings, course/lesson management.
   - ✅ Admin can rename/promote/demote/activate/deactivate and reset learner progress.

3. **Multiple courses by topic and level after login.**
   - ✅ Six courses: 2 beginner, 2 intermediate, 2 advanced; 29 lessons.
   - ✅ Level filters, search, enrollment, course detail, module/lesson list, lesson reader, mark complete, progress/enrollment counts.
   - ✅ Login/signup now lands on the Courses page, so course selection is the default next step.
   - ✅ Default course/module/lesson content, including bodies and exercises, is Hindi.
   - ⚠️ No per-course prerequisites, quizzes, or auto-graded exercises yet; completion is mark-complete plus XP.

4. **Deep research on quantum at all levels.**
   - ✅ `docs/quantum-curriculum.md`: level definitions, spine, checklists, app map, five learning paths, assessment ideas, sources, limitations.

5. **Recommendations and a log of everything done.**
   - ✅ `docs/ACTIVITY_LOG.md`, `docs/PROJECT_LOG.md`, README update, architecture/decision docs, curriculum research.
   - ✅ Tests/build/typecheck run and recorded.

## Engineering checklist

- [x] Inventory: React/Vite/TS app, routing, i18n, progress, local simulator, build/test baseline.
- [x] Data model: users, sessions, courses, modules, lessons, enrollments, progress, stats, audit, site settings.
- [x] Backend: signup/login/logout/me/language, catalog/course detail, enrollments, progress/streaks, lesson completion, admin stats/users/courses/lessons/enrollments/audit/site.
- [x] Auth UI: signup/login, validation, error handling, redirect to courses, language toggle, session restore.
- [x] Courses UI: catalog, level filter, search, enrollment, detail, lesson player, completion, empty/error states.
- [x] Admin UI: overview/users/courses/enrollments/audit/site, user actions, course/lesson CRUD, audit trail.
- [x] Progress/streaks: server streak logic, IST date, login/visit/completion updates, client merge.
- [x] i18n: dictionary, interpolation, user language persistence, Hindi fields for skill tree/badges, key new surfaces.
- [x] Security: bcrypt, hashed session tokens, httpOnly cookies, admin role checks, last-admin guard, inactive-session rejection, input sanitization/dedupe.
- [x] Tests: 31 Vitest/Supertest/unit tests.
- [x] Build/typecheck: `tsc -b && vite build` passes.
- [x] Browser E2E: signup/login, enroll, complete lesson, Hindi UI, progress, admin users/courses.
- [x] Docs: README, architecture, decisions, progress, curriculum research, activity log.
- [x] Git: feature work committed in logical commits (after the final verification).

## Known gaps / next steps

- ⚠️ Add optional Hindi fields to the admin lesson data model/admin form so admin-authored content can be bilingual too.
- ⚠️ Translate the remaining hardcoded component/tool strings (Circuit Lab, Bloch Sphere, Challenges, Algorithms, Glossary, etc.) and resolve English-only search/tutor intent matching; see `docs/i18n-audit.md`.
- ⚠️ Run a committed Playwright E2E suite instead of a scripted browser smoke.
- ⚠️ Add email verification/password reset (not implemented).
- ⚠️ Add per-course prerequisites, quizzes, and auto-graded circuit exercises.
- ⚠️ Migrate SQLite to a managed Postgres for multi-instance production; add shared rate limiting/session storage.
- ⚠️ Add CSRF tokens/strict CSP nonce if the deployment embeds the app cross-site or changes the cookie policy.
- ⚠️ Add soft-delete/archiving for lessons/courses and a reconciliation job for legacy XP.
- ⚠️ Add a real Qiskit code-lab mode (sandboxed notebooks/backend) instead of export-only.

## Verification commands

```bash
npm test
npm run typecheck
npm run build
```

Latest recorded result: 31 tests passed; build passed; browser E2E completed signup → enroll → lesson complete → Hindi progress/admin checks.