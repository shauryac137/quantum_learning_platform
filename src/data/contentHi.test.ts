import { describe, expect, it } from 'vitest';
import curriculum from '../../server/curriculum.json';
import { coursesHi, lessonsHi, modulesHi } from './contentHi';

const courses = (curriculum as { courses: Array<{
  id: string;
  modules: Array<{ id: string; lessons: Array<{ id: string; title: string }> }>;
}> }).courses;

describe('Hindi content coverage', () => {
  it('covers every course, module, and lesson with real Hindi text', () => {
    const courseIds = new Set<string>();
    const moduleIds = new Set<string>();
    const lessonIds = new Set<string>();

    for (const course of courses) {
      courseIds.add(course.id);
      expect(coursesHi[course.id], `missing course ${course.id}`).toBeTruthy();
      for (const module of course.modules) {
        moduleIds.add(module.id);
        expect(modulesHi[module.id], `missing module ${module.id}`).toBeTruthy();
        for (const lesson of module.lessons) {
          lessonIds.add(lesson.id);
          const hi = lessonsHi[lesson.id];
          expect(hi, `missing lesson ${lesson.id}`).toBeTruthy();
          expect(hi.title.length).toBeGreaterThan(3);
          expect(hi.summary.length).toBeGreaterThan(20);
          expect(hi.body.length).toBeGreaterThan(50);
          expect(hi.title).not.toBe(lesson.title);
        }
      }
    }

    expect(Object.keys(coursesHi).filter((id) => !courseIds.has(id))).toEqual([]);
    expect(Object.keys(modulesHi).filter((id) => !moduleIds.has(id))).toEqual([]);
    expect(Object.keys(lessonsHi).filter((id) => !lessonIds.has(id))).toEqual([]);
  });
});