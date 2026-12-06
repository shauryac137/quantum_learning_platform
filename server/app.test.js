import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { buildApp } from './app.js';
import { createDb } from './db.js';

process.env.ADMIN_EMAIL = 'admin@test.local';
process.env.ADMIN_PASSWORD = 'Admin123!';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cute-qubit-test-'));
const dbPath = path.join(dir, 'test.db');
const db = createDb(dbPath);
const app = buildApp({ db, isProduction: false, seed: true });

const agent = request.agent(app);
const adminAgent = request.agent(app);

afterAll(() => {
  db.close();
  fs.rmSync(dir, { recursive: true, force: true });
});

describe('Cute Qubit API', () => {
  it('health and public catalog expose multiple levels', async () => {
    const health = await request(app).get('/api/health').expect(200);
    expect(health.body.ok).toBe(true);
    const catalog = await request(app).get('/api/catalog').expect(200);
    expect(catalog.body.courses.length).toBeGreaterThanOrEqual(5);
    expect(new Set(catalog.body.courses.map((c) => c.level))).toEqual(new Set(['beginner', 'intermediate', 'advanced']));
    for (const course of catalog.body.courses) {
      expect(course.totalLessons).toBeGreaterThan(0);
      expect(['beginner', 'intermediate', 'advanced']).toContain(course.level);
    }
  });

  it('signup validates input, logs in, and protects admin routes', async () => {
    await request(app).post('/api/auth/signup')
      .send({ name: 'A', email: 'weak@example.com', password: 'short' })
      .expect(400);

    const signup = await agent.post('/api/auth/signup')
      .send({ name: 'Learner One', email: 'learner@example.com', password: 'Password123!' })
      .expect(201);
    expect(signup.body.user.role).toBe('learner');
    expect(signup.body.progress.xp).toBe(20);

    await request(app).post('/api/auth/signup')
      .send({ name: 'Learner One', email: 'learner@example.com', password: 'Password123!' })
      .expect(409);

    await agent.get('/api/auth/me').expect(200);
    await agent.get('/api/admin/users').expect(403);

    await agent.post('/api/auth/logout').expect(204);
    await agent.get('/api/auth/me').expect(401);
  });

  it('enrolls, tracks lesson completion, and enforces enrollment', async () => {
    await agent.post('/api/auth/signup')
      .send({ name: 'Learner Two', email: 'learner-two@example.com', password: 'Password123!' })
      .expect(201);

    const detail = await request(app).get('/api/courses/foundations').expect(200);
    const lessonId = detail.body.modules[0].lessons[0].id;
    expect(lessonId).toBeTruthy();

    await agent.post('/api/enrollments').send({ courseId: 'foundations' }).expect(201);
        const firstEnroll = await agent.post('/api/enrollments').send({ courseId: 'foundations' });
        expect([200, 201]).toContain(firstEnroll.status);

        const complete = await agent.post(`/api/lessons/${lessonId}/complete`).expect(200);
        expect(complete.body.progress.completedLessons).toContain(lessonId);
        expect(complete.body.progress.xp).toBeGreaterThan(20);

        await agent.post('/api/lessons/does-not-exist/complete').expect(404);

        const progress = await agent.get('/api/progress').expect(200);
    expect(progress.body.enrollments.length).toBeGreaterThan(0);
    expect(progress.body.stats.currentStreak).toBeGreaterThanOrEqual(1);
  });

  it('admin can manage users, courses, lessons, and site text', async () => {
    const login = await adminAgent.post('/api/auth/login')
      .send({ email: 'admin@test.local', password: 'Admin123!' })
      .expect(200);
    expect(login.body.user.role).toBe('admin');

    const stats = await adminAgent.get('/api/admin/stats').expect(200);
    expect(stats.body.users).toBeGreaterThan(0);

    const users = await adminAgent.get('/api/admin/users').expect(200);
    expect(users.body.users.length).toBeGreaterThan(0);
    expect(users.body.users[0]).toHaveProperty('role');

    const courses = await adminAgent.get('/api/admin/courses').expect(200);
    expect(courses.body.courses.length).toBeGreaterThanOrEqual(6);
    const course = courses.body.courses.find((c) => c.id === 'foundations');

    const updated = await adminAgent.put(`/api/admin/courses/${course.id}`)
      .send({ published: false, title: 'Quantum Foundations (draft)' })
      .expect(200);
    expect(updated.body.ok).toBe(true);

    const catalog = await request(app).get('/api/catalog').expect(200);
    expect(catalog.body.courses.find((c) => c.id === 'foundations')).toBeUndefined();

    const detail = await adminAgent.get(`/api/admin/courses/${course.id}`).expect(200);
    expect(detail.body.modules.length).toBeGreaterThan(0);
    const firstModule = detail.body.modules[0];
    const created = await adminAgent.post('/api/admin/lessons')
      .send({
        courseId: course.id,
        moduleId: firstModule.id,
        title: 'Admin Lesson',
        body: 'Created by the admin test.',
        xp: 10,
      })
      .expect(201);
    expect(created.body.lesson.id).toBeTruthy();

    await adminAgent.put(`/api/admin/courses/${course.id}`)
      .send({ published: true, title: 'Quantum Foundations' })
      .expect(200);

    const site = await adminAgent.get('/api/admin/site').expect(200);
    expect(site.body).toHaveProperty('announcement');
    await adminAgent.put('/api/admin/site').send({ announcement: 'Hello students' }).expect(200);
    const publicSite = await request(app).get('/api/site').expect(200);
    expect(publicSite.body.announcement).toBe('Hello students');
  });

  it('rejects a deactivated learner whose session was already issued', async () => {
    const learner = request.agent(app);
    await learner.post('/api/auth/signup')
      .send({ name: 'Deactivated', email: 'deactivated@example.com', password: 'Password123!' })
      .expect(201);

    const users = await adminAgent.get('/api/admin/users').expect(200);
    const target = users.body.users.find((u) => u.email === 'deactivated@example.com');
    expect(target).toBeTruthy();
    await adminAgent.patch(`/api/admin/users/${target.id}`)
      .send({ isActive: false })
      .expect(200);

    await learner.get('/api/auth/me').expect(401);
  });

  it('sanitizes progress writes and requires auth', async () => {
    await request(app).get('/api/progress').expect(401);
    await agent.post('/api/auth/signup')
      .send({ name: 'Learner Three', email: 'learner-three@example.com', password: 'Password123!' })
      .expect(201);
    const put = await agent.put('/api/progress')
      .send({
        xp: 1000,
        completedLessons: ['a', 'a', 'b'],
        completedQuizzes: ['q1'],
        puzzleStars: { x: 3 },
        unlockedBadges: ['first-spin', 'first-spin'],
      })
      .expect(200);
    expect(put.body.progress.completedLessons).toEqual(['a', 'b']);
    expect(put.body.progress.unlockedBadges).toEqual(['first-spin']);
    expect(put.body.progress.xp).toBe(1000);
  });
});