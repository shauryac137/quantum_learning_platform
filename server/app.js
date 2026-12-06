import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import express from 'express';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CURRICULUM = JSON.parse(fs.readFileSync(path.join(__dirname, 'curriculum.json'), 'utf8'));
const COOKIE = 'cq_session';
const SESSION_DAYS = 30;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const LEVEL_RE = /^(beginner|intermediate|advanced)$/;

function isRecord(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function bad(res, status, error) {
  return res.status(status).json({ error });
}

function isoNow() {
  return new Date().toISOString();
}

function todayIST() {
  return new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function tokenHash(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function publicUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role,
    language: row.language,
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
    lastLoginAt: row.last_login_at,
  };
}

function defaultProgress() {
  return {
    xp: 20,
    streakDays: 0,
    lastVisitDate: todayIST(),
    completedLessons: [],
    completedQuizzes: [],
    puzzleStars: {},
    unlockedBadges: [],
    reducedMotionOverride: false,
  };
}

function getProgress(db, userId) {
  const row = db.prepare('SELECT * FROM user_progress WHERE user_id = ?').get(userId);
  const stats = getStats(db, userId);
  if (!row) return { ...defaultProgress(), streakDays: stats.currentStreak, lastVisitDate: stats.lastActiveDate ?? todayIST() };
  const parse = (value, fallback) => {
    try {
      return JSON.parse(value);
    } catch {
      return fallback;
    }
  };
  return {
    xp: Number.isFinite(row.xp) ? row.xp : 20,
    streakDays: stats.currentStreak,
    lastVisitDate: stats.lastActiveDate ?? todayIST(),
    completedLessons: parse(row.completed_lessons, []),
    completedQuizzes: parse(row.completed_quizzes, []),
    puzzleStars: parse(row.puzzle_stars, {}),
    unlockedBadges: parse(row.unlocked_badges, []),
    reducedMotionOverride: false,
  };
}

function saveProgress(db, userId, progress) {
  const now = isoNow();
  db.prepare(`
    INSERT INTO user_progress
      (user_id, xp, completed_lessons, completed_quizzes, puzzle_stars, unlocked_badges, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(user_id) DO UPDATE SET
      xp = excluded.xp,
      completed_lessons = excluded.completed_lessons,
      completed_quizzes = excluded.completed_quizzes,
      puzzle_stars = excluded.puzzle_stars,
      unlocked_badges = excluded.unlocked_badges,
      updated_at = excluded.updated_at
  `).run(
    userId,
    progress.xp,
    JSON.stringify(progress.completedLessons),
    JSON.stringify(progress.completedQuizzes),
    JSON.stringify(progress.puzzleStars),
    JSON.stringify(progress.unlockedBadges),
    now,
  );
}

function getStats(db, userId) {
  const row = db.prepare('SELECT * FROM user_stats WHERE user_id = ?').get(userId);
  if (!row) return { currentStreak: 0, longestStreak: 0, lastActiveDate: null };
  return {
    currentStreak: row.current_streak,
    longestStreak: row.longest_streak,
    lastActiveDate: row.last_active_date,
  };
}

function saveStats(db, userId, stats) {
  db.prepare(`
    INSERT INTO user_stats (user_id, current_streak, longest_streak, last_active_date, updated_at)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(user_id) DO UPDATE SET
      current_streak = excluded.current_streak,
      longest_streak = excluded.longest_streak,
      last_active_date = excluded.last_active_date,
      updated_at = excluded.updated_at
  `).run(userId, stats.currentStreak, stats.longestStreak, stats.lastActiveDate, isoNow());
}

function updateStreak(db, userId) {
  const today = todayIST();
  const stats = getStats(db, userId);
  let current = stats.currentStreak;
  let last = stats.lastActiveDate;
  if (!last) {
    current = 1;
  } else if (last === today) {
    // Already counted today.
  } else {
    const lastTime = new Date(`${last}T00:00:00Z`).getTime();
    const todayTime = new Date(`${today}T00:00:00Z`).getTime();
    const day = 24 * 60 * 60 * 1000;
    current = Math.round((todayTime - lastTime) / day) === 1 ? current + 1 : 1;
  }
  const next = {
    currentStreak: current,
    longestStreak: Math.max(stats.longestStreak, current),
    lastActiveDate: today,
  };
  saveStats(db, userId, next);
  return next;
}

function getEnrollments(db, userId) {
  const rows = db.prepare(`
    SELECT e.*, c.title, c.description, c.level, c.topic, c.icon, c.tint, c.xp_reward, c.published
    FROM enrollments e
    JOIN courses c ON c.id = e.course_id
    WHERE e.user_id = ?
    ORDER BY e.enrolled_at DESC
  `).all(userId);
  const progress = getProgress(db, userId);
  return rows.map((row) => {
    const total = db.prepare('SELECT COUNT(*) AS n FROM lessons WHERE course_id = ? AND published = 1').get(row.course_id).n;
    const done = progress.completedLessons.filter((id) => {
      const lesson = db.prepare('SELECT course_id FROM lessons WHERE id = ?').get(id);
      return lesson?.course_id === row.course_id;
    }).length;
    return {
      id: row.id,
      courseId: row.course_id,
      level: row.level,
      status: row.status,
      enrolledAt: row.enrolled_at,
      completedAt: row.completed_at,
      course: {
        id: row.course_id,
        title: row.title,
        description: row.description,
        level: row.level,
        topic: row.topic,
        icon: row.icon,
        tint: row.tint,
        xpReward: row.xp_reward,
      },
      totalLessons: total,
      completedLessons: done,
    };
  });
}

function createSession(db, userId) {
  const token = crypto.randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000).toISOString();
  db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)')
    .run(tokenHash(token), userId, expiresAt, isoNow());
  return { token, expiresAt };
}

function getUserFromToken(db, token) {
  if (!token) return null;
  const row = db.prepare(`
    SELECT u.*, s.expires_at
    FROM sessions s
    JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = ? AND u.is_active = 1
  `).get(tokenHash(token));
  if (!row) return null;
  if (Date.parse(row.expires_at) < Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash(token));
    return null;
  }
  return row;
}

function readCookie(req, name) {
  const header = req.headers.cookie ?? '';
  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index === -1) continue;
    const key = part.slice(0, index).trim();
    if (key === name) {
      try {
        return decodeURIComponent(part.slice(index + 1).trim());
      } catch {
        return part.slice(index + 1).trim();
      }
    }
  }
  return null;
}

function requireAuth(db, req, res, next) {
  const token = readCookie(req, COOKIE);
  const user = getUserFromToken(db, token);
  if (!user) {
    bad(res, 401, 'Please sign in to continue.');
    return null;
  }
  req.user = user;
  if (next) next();
  return user;
}

function requireAdmin(db, req, res, next) {
  const user = requireAuth(db, req, res, null);
  if (!user) return null;
  if (user.role !== 'admin') {
    bad(res, 403, 'Admin access required.');
    return null;
  }
  if (next) next();
  return user;
}

function audit(db, adminId, action, targetType, targetId, details = {}) {
  db.prepare(`
    INSERT INTO admin_audit_log (admin_id, action, target_type, target_id, details, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(adminId, action, targetType, String(targetId), JSON.stringify(details), isoNow());
}

function seedAdmin(db) {
  const existing = db.prepare("SELECT id FROM users WHERE role = 'admin' LIMIT 1").get();
  if (existing) return;
  const email = (process.env.ADMIN_EMAIL || 'admin@cutequbit.local').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD
    || (process.env.NODE_ENV === 'production'
      ? crypto.randomBytes(18).toString('base64url')
      : 'Admin123!');
  const id = crypto.randomUUID();
  const passwordHash = bcrypt.hashSync(password, 12);
  db.prepare(`
    INSERT INTO users (id, email, password_hash, name, role, language, is_active, created_at)
    VALUES (?, ?, ?, ?, 'admin', 'en', 1, ?)
  `).run(id, email, passwordHash, 'Site Administrator', isoNow());
  console.log(`[cute-qubit] Admin ready: ${email}`);
  if (!process.env.ADMIN_PASSWORD) {
    console.log('[cute-qubit] Set ADMIN_EMAIL / ADMIN_PASSWORD before deploying; change this password immediately.');
  }
}

function seedCurriculum(db) {
  const count = db.prepare('SELECT COUNT(*) AS n FROM courses').get().n;
  if (count > 0) return;
  const now = isoNow();
  for (const course of CURRICULUM.courses) {
    db.prepare(`
      INSERT INTO courses
        (id, slug, title, description, level, topic, icon, tint, xp_reward, published, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
    `).run(
      course.id,
      course.slug,
      course.title,
      course.description,
      course.level,
      course.topic,
      course.icon,
      course.tint,
      course.xpReward,
      now,
      now,
    );
    for (const [moduleIndex, mod] of course.modules.entries()) {
      db.prepare(`
        INSERT INTO modules (id, course_id, title, description, order_index)
        VALUES (?, ?, ?, ?, ?)
      `).run(mod.id, course.id, mod.title, mod.description ?? '', mod.orderIndex ?? moduleIndex);
      for (const [lessonIndex, lesson] of mod.lessons.entries()) {
        db.prepare(`
          INSERT INTO lessons
            (id, module_id, course_id, title, summary, body, exercise, lab_id, xp, order_index, published)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
        `).run(
          lesson.id,
          mod.id,
          course.id,
          lesson.title,
          lesson.summary ?? '',
          lesson.body ?? '',
          lesson.exercise ?? '',
          lesson.labId ?? null,
          lesson.xp ?? 20,
          lesson.orderIndex ?? lessonIndex,
        );
      }
    }
  }
}

function seedSite(db) {
  const existing = db.prepare("SELECT key FROM site_settings WHERE key = 'announcement'").get();
  if (!existing) {
    db.prepare('INSERT INTO site_settings (key, value, updated_at) VALUES (?, ?, ?)')
      .run('announcement', '', isoNow());
  }
}

function publicCourse(row, completedCount = 0, totalLessons = 0) {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    description: row.description,
    level: row.level,
    topic: row.topic,
    icon: row.icon,
    tint: row.tint,
    xpReward: row.xp_reward,
    published: Boolean(row.published),
    completedLessons: completedCount,
    totalLessons,
  };
}

function buildApp({ db, isProduction = false, seed = true }) {
  if (seed) {
    seedAdmin(db);
    seedCurriculum(db);
    seedSite(db);
  }

  const app = express();
  app.use(express.json({ limit: '1mb' }));
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  const attempts = new Map();
  function rateLimit(key, max, windowMs) {
    const now = Date.now();
    const entry = attempts.get(key) ?? { count: 0, reset: now + windowMs };
    if (now > entry.reset) {
      entry.count = 0;
      entry.reset = now + windowMs;
    }
    entry.count += 1;
    attempts.set(key, entry);
    return entry.count <= max;
  }

  app.get('/api/health', (_req, res) => res.json({ ok: true }));

  app.get('/api/site', (_req, res) => {
    const row = db.prepare("SELECT value, updated_at FROM site_settings WHERE key = 'announcement'").get();
    res.json({ announcement: row?.value ?? '', updatedAt: row?.updated_at ?? null });
  });

  app.get('/api/catalog', (_req, res) => {
    const rows = db.prepare(`
      SELECT c.*,
        (SELECT COUNT(*) FROM modules m WHERE m.course_id = c.id) AS module_count,
        (SELECT COUNT(*) FROM lessons l WHERE l.course_id = c.id AND l.published = 1) AS lesson_count
      FROM courses c
      WHERE c.published = 1
      ORDER BY CASE c.level WHEN 'beginner' THEN 1 WHEN 'intermediate' THEN 2 ELSE 3 END, c.title
    `).all();
    res.json({ courses: rows.map((row) => publicCourse(row, 0, row.lesson_count)) });
  });

  app.get('/api/courses/:id', (req, res) => {
    const course = db.prepare('SELECT * FROM courses WHERE id = ? AND published = 1').get(req.params.id);
    if (!course) return bad(res, 404, 'Course not found.');
    const modules = db.prepare('SELECT * FROM modules WHERE course_id = ? ORDER BY order_index').all(course.id);
    const lessons = db.prepare('SELECT * FROM lessons WHERE course_id = ? AND published = 1 ORDER BY order_index').all(course.id);
    const lessonCounts = new Map();
    for (const lesson of lessons) lessonCounts.set(lesson.module_id, (lessonCounts.get(lesson.module_id) ?? 0) + 1);
    res.json({
      course: publicCourse(course, 0, lessons.length),
      modules: modules.map((mod) => ({
        id: mod.id,
        title: mod.title,
        description: mod.description,
        orderIndex: mod.order_index,
        lessonCount: lessonCounts.get(mod.id) ?? 0,
        lessons: lessons
          .filter((lesson) => lesson.module_id === mod.id)
          .map((lesson) => ({
            id: lesson.id,
            title: lesson.title,
            summary: lesson.summary,
            body: lesson.body,
            exercise: lesson.exercise,
            xp: lesson.xp,
            orderIndex: lesson.order_index,
            labId: lesson.lab_id,
            published: Boolean(lesson.published),
          })),
      })),
    });
  });

  app.post('/api/auth/signup', async (req, res) => {
    if (!rateLimit(`signup:${req.ip}`, 10, 15 * 60 * 1000)) return bad(res, 429, 'Too many signups. Try again later.');
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (name.length < 2) return bad(res, 400, 'Please enter your name (at least 2 characters).');
    if (!EMAIL_RE.test(email)) return bad(res, 400, 'Please enter a valid email address.');
    if (password.length < 8) return bad(res, 400, 'Password must be at least 8 characters.');
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) return bad(res, 409, 'An account with this email already exists.');
    const id = crypto.randomUUID();
    const now = isoNow();
    const passwordHash = await bcrypt.hash(password, 12);
    db.prepare(`
      INSERT INTO users (id, email, password_hash, name, role, language, is_active, created_at)
      VALUES (?, ?, ?, ?, 'learner', 'en', 1, ?)
    `).run(id, email, passwordHash, name, now);
    db.prepare(`
      INSERT INTO user_progress (user_id, xp, completed_lessons, completed_quizzes, puzzle_stars, unlocked_badges, updated_at)
      VALUES (?, 20, '[]', '[]', '{}', '[]', ?)
    `).run(id, now);
    db.prepare(`
      INSERT INTO user_stats (user_id, current_streak, longest_streak, last_active_date, updated_at)
      VALUES (?, 0, 0, NULL, ?)
    `).run(id, now);
    const { token } = createSession(db, id);
    const stats = updateStreak(db, id);
    res.cookie(COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: isProduction,
      maxAge: SESSION_DAYS * 24 * 60 * 60 * 1000,
      path: '/',
    });
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
    res.status(201).json({
      user: publicUser(user),
      progress: getProgress(db, id),
      stats,
      enrollments: getEnrollments(db, id),
    });
  });

  app.post('/api/auth/login', async (req, res) => {
    if (!rateLimit(`login:${req.ip}:${String(req.body?.email ?? '').toLowerCase()}`, 10, 15 * 60 * 1000)) {
      return bad(res, 429, 'Too many sign-in attempts. Try again later.');
    }
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const row = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (!row || !bcrypt.compareSync(password, row.password_hash)) {
      return bad(res, 401, 'Incorrect email or password.');
    }
    if (!row.is_active) return bad(res, 403, 'This account is disabled. Contact an administrator.');
    db.prepare('UPDATE users SET last_login_at = ? WHERE id = ?').run(isoNow(), row.id);
    const { token } = createSession(db, row.id);
    const stats = updateStreak(db, row.id);
    res.cookie(COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: isProduction,
      maxAge: SESSION_DAYS * 24 * 60 * 60 * 1000,
      path: '/',
    });
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(row.id);
    res.json({
      user: publicUser(user),
      progress: getProgress(db, row.id),
      stats,
      enrollments: getEnrollments(db, row.id),
    });
  });

  app.post('/api/auth/logout', (req, res) => {
    const token = readCookie(req, COOKIE);
    if (token) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash(token));
    res.clearCookie(COOKIE, { httpOnly: true, sameSite: 'lax', secure: isProduction, path: '/' });
    res.status(204).end();
  });

  app.get('/api/auth/me', (req, res) => {
    const token = readCookie(req, COOKIE);
    const user = getUserFromToken(db, token);
    if (!user) return bad(res, 401, 'Please sign in to continue.');
    const userId = user.id;
    res.json({
      user: publicUser(user),
      progress: getProgress(db, userId),
      stats: updateStreak(db, userId),
      enrollments: getEnrollments(db, userId),
    });
  });

  app.patch('/api/auth/language', (req, res) => {
    const user = getUserFromToken(db, readCookie(req, COOKIE));
    if (!user) return bad(res, 401, 'Please sign in to continue.');
    const language = req.body?.language === 'hi' ? 'hi' : 'en';
    db.prepare('UPDATE users SET language = ? WHERE id = ?').run(language, user.id);
    const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id);
    res.json({ user: publicUser(updated) });
  });

  app.get('/api/enrollments', (req, res) => {
    const user = requireAuth(db, req, res, () => {});
    if (!res.headersSent) res.json({ enrollments: getEnrollments(db, user.id) });
  });

  app.post('/api/enrollments', (req, res) => {
    const auth = requireAuth(db, req, res, () => {});
    if (res.headersSent) return;
    const courseId = req.body?.courseId;
    const course = db.prepare('SELECT * FROM courses WHERE id = ? AND published = 1').get(courseId);
    if (!course) return bad(res, 404, 'Course not found.');
    const existing = db.prepare('SELECT * FROM enrollments WHERE user_id = ? AND course_id = ? AND level = ?')
      .get(auth.id, course.id, course.level);
    if (existing) {
      return res.json({ enrollment: { id: existing.id, courseId: existing.course_id, level: existing.level, status: existing.status } });
    }
    const id = crypto.randomUUID();
    db.prepare(`
      INSERT INTO enrollments (id, user_id, course_id, level, status, enrolled_at)
      VALUES (?, ?, ?, ?, 'active', ?)
    `).run(id, auth.id, course.id, course.level, isoNow());
    audit(db, auth.id, 'enroll', 'enrollment', id, { courseId: course.id });
    res.status(201).json({ enrollment: { id, courseId: course.id, level: course.level, status: 'active' } });
  });

  app.delete('/api/enrollments/:id', (req, res) => {
    const auth = requireAuth(db, req, res, () => {});
    if (res.headersSent) return;
    const row = db.prepare('SELECT * FROM enrollments WHERE id = ? AND user_id = ?').get(req.params.id, auth.id);
    if (!row) return bad(res, 404, 'Enrollment not found.');
    db.prepare('DELETE FROM enrollments WHERE id = ?').run(row.id);
    res.status(204).end();
  });

  app.get('/api/progress', (req, res) => {
    const auth = requireAuth(db, req, res, () => {});
    if (res.headersSent) return;
    res.json({
      progress: getProgress(db, auth.id),
      stats: updateStreak(db, auth.id),
      enrollments: getEnrollments(db, auth.id),
    });
  });

  app.put('/api/progress', (req, res) => {
    const auth = requireAuth(db, req, res, () => {});
    if (res.headersSent) return;
    const current = getProgress(db, auth.id);
    const body = req.body ?? {};
    const progress = {
      xp: Number.isFinite(Number(body.xp)) ? Math.max(0, Math.floor(Number(body.xp))) : current.xp,
      completedLessons: [...new Set(Array.isArray(body.completedLessons) ? body.completedLessons.filter((id) => typeof id === 'string') : [])],
      completedQuizzes: [...new Set(Array.isArray(body.completedQuizzes) ? body.completedQuizzes.filter((id) => typeof id === 'string') : [])],
      puzzleStars: isRecord(body.puzzleStars) ? body.puzzleStars : current.puzzleStars,
      unlockedBadges: [...new Set(Array.isArray(body.unlockedBadges) ? body.unlockedBadges.filter((id) => typeof id === 'string') : [])],
      reducedMotionOverride: body.reducedMotionOverride === true,
    };
    saveProgress(db, auth.id, progress);
    res.json({ progress, stats: getStats(db, auth.id) });
  });

  app.post('/api/progress/visit', (req, res) => {
    const auth = requireAuth(db, req, res, () => {});
    if (res.headersSent) return;
    const stats = updateStreak(db, auth.id);
    res.json({ stats, progress: getProgress(db, auth.id) });
  });

  app.post('/api/lessons/:id/complete', (req, res) => {
    const auth = requireAuth(db, req, res, () => {});
    if (res.headersSent) return;
    const lesson = db.prepare('SELECT * FROM lessons WHERE id = ? AND published = 1').get(req.params.id);
    if (!lesson) return bad(res, 404, 'Lesson not found.');
    const enrollment = db.prepare('SELECT * FROM enrollments WHERE user_id = ? AND course_id = ? AND status != \'dropped\'')
      .get(auth.id, lesson.course_id);
    if (!enrollment) return bad(res, 403, 'Enroll in this course to mark lessons complete.');
    const progress = getProgress(db, auth.id);
    if (progress.completedLessons.includes(lesson.id)) {
      return res.json({ progress, stats: getStats(db, auth.id), enrollments: getEnrollments(db, auth.id) });
    }
    const completedLessons = [...progress.completedLessons, lesson.id];
    let xp = progress.xp + Number(lesson.xp ?? 0);
    const unlockedBadges = [...progress.unlockedBadges];
    if (!unlockedBadges.includes('first-spin')) unlockedBadges.push('first-spin');
    const next = {
      ...progress,
      xp,
      completedLessons,
      unlockedBadges,
    };
    saveProgress(db, auth.id, next);
    const total = db.prepare('SELECT COUNT(*) AS n FROM lessons WHERE course_id = ? AND published = 1').get(lesson.course_id).n;
    if (completedLessons.filter((id) => {
      const row = db.prepare('SELECT course_id FROM lessons WHERE id = ?').get(id);
      return row?.course_id === lesson.course_id;
    }).length >= total) {
      db.prepare("UPDATE enrollments SET status = 'completed', completed_at = ? WHERE id = ?").run(isoNow(), enrollment.id);
    }
    res.json({
      progress: next,
      stats: getStats(db, auth.id),
      enrollments: getEnrollments(db, auth.id),
    });
  });

  app.get('/api/admin/stats', (req, res) => {
    const admin = requireAdmin(db, req, res, () => {});
    if (res.headersSent) return;
    const count = (sql) => db.prepare(sql).get().n;
    const today = todayIST();
    const users = count('SELECT COUNT(*) AS n FROM users');
    const activeUsers = db.prepare('SELECT COUNT(*) AS n FROM users WHERE date(last_login_at) = ?').get(todayIST()).n;
    const enrollments = count('SELECT COUNT(*) AS n FROM enrollments');
    const completions = db.prepare('SELECT completed_lessons FROM user_progress').all().reduce((sum, row) =>
      sum + JSON.parse(row.completed_lessons || '[]').length, 0);
    const streakRows = db.prepare('SELECT current_streak FROM user_stats').all();
    const streakDistribution = streakRows.reduce((acc, row) => {
      const key = row.current_streak === 0 ? '0' : row.current_streak <= 3 ? '1-3' : row.current_streak <= 7 ? '4-7' : '8+';
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {});
    res.json({
      users,
      activeUsers,
      enrollments,
      completions,
      streakDistribution,
      today,
      recentSignups: db.prepare('SELECT name, email, created_at FROM users ORDER BY created_at DESC LIMIT 5').all(),
    });
  });

  app.get('/api/admin/users', (req, res) => {
    const admin = requireAdmin(db, req, res, () => {});
    if (res.headersSent) return;
    const rows = db.prepare(`
      SELECT u.*,
        (SELECT COUNT(*) FROM enrollments e WHERE e.user_id = u.id) AS enrollment_count,
        (SELECT COUNT(*) FROM enrollments e WHERE e.user_id = u.id AND e.status = 'completed') AS completed_course_count
      FROM users u
      ORDER BY u.created_at DESC
    `).all();
    const progressRows = new Map(db.prepare('SELECT * FROM user_progress').all().map((row) => [row.user_id, row]));
    res.json({ users: rows.map((row) => {
      const progress = progressRows.get(row.id);
      return {
        id: row.id,
        email: row.email,
        name: row.name,
        role: row.role,
        language: row.language,
        isActive: Boolean(row.is_active),
        createdAt: row.created_at,
        lastLoginAt: row.last_login_at,
        enrollmentCount: row.enrollment_count,
        completedCourseCount: row.completed_course_count,
        xp: progress ? Number(progress.xp) || 0 : 0,
        completedLessons: progress ? JSON.parse(progress.completed_lessons || '[]').length : 0,
      };
    })});
  });

  app.patch('/api/admin/users/:id', (req, res) => {
    const admin = requireAdmin(db, req, res, () => {});
    if (res.headersSent) return;
    const target = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
    if (!target) return bad(res, 404, 'User not found.');
    const role = req.body?.role === 'admin' || req.body?.role === 'learner' ? req.body.role : target.role;
    const isActive = req.body?.isActive === undefined ? Boolean(target.is_active) : Boolean(req.body.isActive);
    const name = typeof req.body?.name === 'string' && req.body.name.trim() ? req.body.name.trim() : target.name;
    if ((role !== 'admin' || !isActive) && target.role === 'admin') {
      const adminCount = db.prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'admin' AND is_active = 1").get().n;
      if (adminCount <= 1) return bad(res, 400, 'At least one active administrator is required.');
    }
    db.prepare('UPDATE users SET role = ?, is_active = ?, name = ? WHERE id = ?').run(role, isActive ? 1 : 0, name, target.id);
    audit(db, admin.id, 'update_user', 'user', target.id, { role, isActive, name });
    res.json({ user: publicUser(db.prepare('SELECT * FROM users WHERE id = ?').get(target.id)) });
  });

  app.delete('/api/admin/users/:id/progress', (req, res) => {
    const admin = requireAdmin(db, req, res, () => {});
    if (res.headersSent) return;
    const target = db.prepare('SELECT id, role FROM users WHERE id = ?').get(req.params.id);
    if (!target) return bad(res, 404, 'User not found.');
    db.prepare('DELETE FROM user_progress WHERE user_id = ?').run(target.id);
    db.prepare('DELETE FROM user_stats WHERE user_id = ?').run(target.id);
    db.prepare("INSERT INTO user_progress (user_id, xp, completed_lessons, completed_quizzes, puzzle_stars, unlocked_badges, updated_at) VALUES (?, 20, '[]', '[]', '{}', '[]', ?)").run(target.id, isoNow());
    db.prepare("INSERT INTO user_stats (user_id, current_streak, longest_streak, last_active_date, updated_at) VALUES (?, 0, 0, NULL, ?)").run(target.id, isoNow());
    audit(db, admin.id, 'reset_progress', 'user', target.id, {});
    res.json({ ok: true });
  });

  app.get('/api/admin/enrollments', (req, res) => {
    const admin = requireAdmin(db, req, res, () => {});
    if (res.headersSent) return;
    const rows = db.prepare(`
      SELECT e.*, u.name AS user_name, u.email AS user_email, c.title AS course_title, c.level AS course_level
      FROM enrollments e
      JOIN users u ON u.id = e.user_id
      JOIN courses c ON c.id = e.course_id
      ORDER BY e.enrolled_at DESC
    `).all();
    res.json({ enrollments: rows });
  });

  app.get('/api/admin/courses', (req, res) => {
    const admin = requireAdmin(db, req, res, () => {});
    if (res.headersSent) return;
    const rows = db.prepare(`
      SELECT c.*,
        (SELECT COUNT(*) FROM modules m WHERE m.course_id = c.id) AS module_count,
        (SELECT COUNT(*) FROM lessons l WHERE l.course_id = c.id) AS lesson_count,
        (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id) AS enrollment_count
      FROM courses c
      ORDER BY c.level, c.title
    `).all();
    res.json({ courses: rows.map((row) => ({
      id: row.id,
      slug: row.slug,
      title: row.title,
      description: row.description,
      level: row.level,
      topic: row.topic,
      icon: row.icon,
      tint: row.tint,
      xpReward: row.xp_reward,
      published: Boolean(row.published),
      moduleCount: row.module_count,
      lessonCount: row.lesson_count,
      enrollmentCount: row.enrollment_count,
    }))});
  });

  app.get('/api/admin/courses/:id', (req, res) => {
    const admin = requireAdmin(db, req, res, () => {});
    if (res.headersSent) return;
    const course = db.prepare('SELECT * FROM courses WHERE id = ?').get(req.params.id);
    if (!course) return bad(res, 404, 'Course not found.');
    const modules = db.prepare('SELECT * FROM modules WHERE course_id = ? ORDER BY order_index').all(course.id);
    const lessons = db.prepare('SELECT * FROM lessons WHERE course_id = ? ORDER BY order_index').all(course.id);
    const lessonCounts = new Map();
    for (const lesson of lessons) lessonCounts.set(lesson.module_id, (lessonCounts.get(lesson.module_id) ?? 0) + 1);
    res.json({
      course: publicCourse(course, 0, lessons.length),
      modules: modules.map((mod) => ({
        id: mod.id,
        title: mod.title,
        description: mod.description,
        orderIndex: mod.order_index,
        lessonCount: lessonCounts.get(mod.id) ?? 0,
        lessons: lessons
          .filter((lesson) => lesson.module_id === mod.id)
          .map((lesson) => ({
            id: lesson.id,
            title: lesson.title,
            summary: lesson.summary,
            body: lesson.body,
            exercise: lesson.exercise,
            labId: lesson.lab_id,
            xp: lesson.xp,
            orderIndex: lesson.order_index,
            published: Boolean(lesson.published),
          })),
      })),
    });
  });

  app.post('/api/admin/courses', (req, res) => {
    const admin = requireAdmin(db, req, res, () => {});
    if (res.headersSent) return;
    const body = req.body ?? {};
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    if (title.length < 3) return bad(res, 400, 'Course title is required.');
    const level = LEVEL_RE.test(body.level) ? body.level : 'beginner';
    const id = crypto.randomUUID();
    const now = isoNow();
    db.prepare(`
      INSERT INTO courses (id, slug, title, description, level, topic, icon, tint, xp_reward, published, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      body.slug || `course-${id.slice(0, 8)}`,
      title,
      typeof body.description === 'string' ? body.description : '',
      level,
      typeof body.topic === 'string' ? body.topic : 'General',
      typeof body.icon === 'string' ? body.icon : '🧠',
      typeof body.tint === 'string' ? body.tint : 'sky',
      Number.isFinite(Number(body.xpReward)) ? Math.max(0, Math.floor(Number(body.xpReward))) : 100,
      body.published === false ? 0 : 1,
      now,
      now,
    );
    audit(db, admin.id, 'create_course', 'course', id, { title });
    res.status(201).json({ course: { id } });
  });

  app.put('/api/admin/courses/:id', (req, res) => {
    const admin = requireAdmin(db, req, res, () => {});
    if (res.headersSent) return;
    const existing = db.prepare('SELECT * FROM courses WHERE id = ?').get(req.params.id);
    if (!existing) return bad(res, 404, 'Course not found.');
    const body = req.body ?? {};
    const title = typeof body.title === 'string' && body.title.trim() ? body.title.trim() : existing.title;
    const level = LEVEL_RE.test(body.level) ? body.level : existing.level;
    db.prepare(`
      UPDATE courses
      SET title = ?, description = ?, level = ?, topic = ?, icon = ?, tint = ?,
          xp_reward = ?, published = ?, updated_at = ?
      WHERE id = ?
    `).run(
      title,
      typeof body.description === 'string' ? body.description : existing.description,
      level,
      typeof body.topic === 'string' ? body.topic : existing.topic,
      typeof body.icon === 'string' ? body.icon : existing.icon,
      typeof body.tint === 'string' ? body.tint : existing.tint,
      Number.isFinite(Number(body.xpReward)) ? Math.max(0, Math.floor(Number(body.xpReward))) : existing.xp_reward,
      body.published === false ? 0 : 1,
      isoNow(),
      existing.id,
    );
    audit(db, admin.id, 'update_course', 'course', existing.id, { title, level, published: body.published });
    res.json({ ok: true });
  });

  app.delete('/api/admin/courses/:id', (req, res) => {
    const admin = requireAdmin(db, req, res, () => {});
    if (res.headersSent) return;
    const existing = db.prepare('SELECT * FROM courses WHERE id = ?').get(req.params.id);
    if (!existing) return bad(res, 404, 'Course not found.');
    db.prepare('DELETE FROM courses WHERE id = ?').run(existing.id);
    audit(db, admin.id, 'delete_course', 'course', existing.id, { title: existing.title });
    res.status(204).end();
  });

  app.get('/api/admin/lessons', (req, res) => {
    const admin = requireAdmin(db, req, res, () => {});
    if (res.headersSent) return;
    const courseId = req.query.courseId;
    const rows = courseId
      ? db.prepare('SELECT * FROM lessons WHERE course_id = ? ORDER BY order_index').all(courseId)
      : db.prepare('SELECT * FROM lessons ORDER BY course_id, order_index').all();
    res.json({ lessons: rows });
  });

  app.post('/api/admin/lessons', (req, res) => {
    const admin = requireAdmin(db, req, res, () => {});
    if (res.headersSent) return;
    const body = req.body ?? {};
    const moduleId = body.moduleId;
    const courseId = body.courseId;
    const module = db.prepare('SELECT * FROM modules WHERE id = ? AND course_id = ?').get(moduleId, courseId);
    if (!module) return bad(res, 400, 'Choose a valid module and course.');
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    if (title.length < 3) return bad(res, 400, 'Lesson title is required.');
    const id = crypto.randomUUID();
    const maxOrder = db.prepare('SELECT COALESCE(MAX(order_index), -1) AS n FROM lessons WHERE module_id = ?').get(moduleId).n;
    db.prepare(`
      INSERT INTO lessons
        (id, module_id, course_id, title, summary, body, exercise, lab_id, xp, order_index, published)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      moduleId,
      courseId,
      title,
      typeof body.summary === 'string' ? body.summary : '',
      typeof body.body === 'string' ? body.body : '',
      typeof body.exercise === 'string' ? body.exercise : '',
      typeof body.labId === 'string' ? body.labId : null,
      Number.isFinite(Number(body.xp)) ? Math.max(0, Math.floor(Number(body.xp))) : 20,
      maxOrder + 1,
      body.published === false ? 0 : 1,
    );
    audit(db, admin.id, 'create_lesson', 'lesson', id, { title, courseId });
    res.status(201).json({ lesson: { id } });
  });

  app.put('/api/admin/lessons/:id', (req, res) => {
    const admin = requireAdmin(db, req, res, () => {});
    if (res.headersSent) return;
    const existing = db.prepare('SELECT * FROM lessons WHERE id = ?').get(req.params.id);
    if (!existing) return bad(res, 404, 'Lesson not found.');
    const body = req.body ?? {};
    db.prepare(`
      UPDATE lessons
      SET title = ?, summary = ?, body = ?, exercise = ?, lab_id = ?, xp = ?, order_index = ?, published = ?
      WHERE id = ?
    `).run(
      typeof body.title === 'string' && body.title.trim() ? body.title.trim() : existing.title,
      typeof body.summary === 'string' ? body.summary : existing.summary,
      typeof body.body === 'string' ? body.body : existing.body,
      typeof body.exercise === 'string' ? body.exercise : existing.exercise,
      body.labId === undefined ? existing.lab_id : body.labId,
      Number.isFinite(Number(body.xp)) ? Math.max(0, Math.floor(Number(body.xp))) : existing.xp,
      Number.isFinite(Number(body.orderIndex)) ? Math.max(0, Math.floor(Number(body.orderIndex))) : existing.order_index,
      body.published === false ? 0 : 1,
      existing.id,
    );
    audit(db, admin.id, 'update_lesson', 'lesson', existing.id, { title: body.title });
    res.json({ ok: true });
  });

  app.delete('/api/admin/lessons/:id', (req, res) => {
    const admin = requireAdmin(db, req, res, () => {});
    if (res.headersSent) return;
    const existing = db.prepare('SELECT * FROM lessons WHERE id = ?').get(req.params.id);
    if (!existing) return bad(res, 404, 'Lesson not found.');
    db.prepare('DELETE FROM lessons WHERE id = ?').run(existing.id);
    audit(db, admin.id, 'delete_lesson', 'lesson', existing.id, { title: existing.title });
    res.status(204).end();
  });

  app.get('/api/admin/audit', (req, res) => {
    const admin = requireAdmin(db, req, res, () => {});
    if (res.headersSent) return;
    const rows = db.prepare(`
      SELECT a.*, u.name AS admin_name
      FROM admin_audit_log a
      JOIN users u ON u.id = a.admin_id
      ORDER BY a.created_at DESC
      LIMIT 100
    `).all();
    res.json({ events: rows });
  });

  app.get('/api/admin/site', (req, res) => {
    const admin = requireAdmin(db, req, res, () => {});
    if (res.headersSent) return;
    const row = db.prepare("SELECT value, updated_at FROM site_settings WHERE key = 'announcement'").get();
    res.json({ announcement: row?.value ?? '', updatedAt: row?.updated_at ?? null });
  });

  app.put('/api/admin/site', (req, res) => {
    const admin = requireAdmin(db, req, res, () => {});
    if (res.headersSent) return;
    const announcement = typeof req.body?.announcement === 'string' ? req.body.announcement.trim().slice(0, 500) : '';
    db.prepare(`
      INSERT INTO site_settings (key, value, updated_at) VALUES ('announcement', ?, ?)
      ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
    `).run(announcement, isoNow());
    audit(db, admin.id, 'update_site', 'site', 'announcement', { length: announcement.length });
    res.json({ ok: true, announcement });
  });

  app.use((err, _req, res, _next) => {
    console.error(err);
    if (res.headersSent) return;
    res.status(500).json({ error: 'Server error' });
  });

  return app;
}

export { buildApp, seedAdmin, seedCurriculum, defaultProgress, getProgress, updateStreak };