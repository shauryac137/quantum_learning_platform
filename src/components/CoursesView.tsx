import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Cpu,
  GraduationCap,
  Lock,
  PlayCircle,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { api, type CourseDetail, type CourseSummary, type Enrollment, type LessonCompleteResponse, type LessonQuiz } from '../lib/api';
import type { UserProgress } from '../data/progress';
import type { Language } from '../data/i18n';
import { t } from '../data/i18n';
import { courseText, lessonText, moduleText } from '../data/contentHi';
import type { PageId } from './HomeDashboard';

interface CoursesViewProps {
  lang: Language;
  user: { id: string; name: string; role: 'learner' | 'admin' } | null;
  catalog: CourseSummary[];
  enrollments: Enrollment[];
  progress: UserProgress;
  selectedCourseId: string | null;
  onSelectCourse: (id: string | null) => void;
  onEnroll: (courseId: string) => Promise<void>;
  onLessonComplete: (data: LessonCompleteResponse) => void;
  onRequireLogin: (courseId: string) => void;
  onNavigate: (page: PageId) => void;
}

type LevelFilter = 'all' | CourseSummary['level'];

const LEVELS: { value: LevelFilter; label: (lang: Language) => string }[] = [
  { value: 'all', label: (lang) => t(lang, 'allLevels') },
  { value: 'beginner', label: (lang) => t(lang, 'levelBeginner') },
  { value: 'intermediate', label: (lang) => t(lang, 'levelIntermediate') },
  { value: 'advanced', label: (lang) => t(lang, 'levelAdvanced') },
];

const LEVEL_ORDER: Record<CourseSummary['level'], number> = { beginner: 0, intermediate: 1, advanced: 2 };

export const CoursesView: React.FC<CoursesViewProps> = ({
  lang,
  user,
  catalog,
  enrollments,
  progress,
  selectedCourseId,
  onSelectCourse,
  onEnroll,
  onLessonComplete,
  onRequireLogin,
  onNavigate,
}) => {
  const [levelFilter, setLevelFilter] = useState<LevelFilter>('all');
  const [query, setQuery] = useState('');
  const [detail, setDetail] = useState<CourseDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);
  const [completing, setCompleting] = useState(false);
  const [enrollError, setEnrollError] = useState<string | null>(null);
  const [lessonError, setLessonError] = useState<string | null>(null);
  const [lessonQuiz, setLessonQuiz] = useState<LessonQuiz | null>(null);
  const [quizLoading, setQuizLoading] = useState(false);
  const [quizSubmitting, setQuizSubmitting] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizFeedback, setQuizFeedback] = useState<{
    passed: boolean;
    results: { id: string; correct: boolean }[];
    explanations: { id: string; explanation: string }[];
  } | null>(null);

  const prerequisiteCourse = (id: string) => catalog.find((course) => course.id === id);
  const missingPrerequisites = (course: CourseSummary) =>
    (course.prerequisiteCourseIds ?? []).map((id) => prerequisiteCourse(id)).filter(
      (course) => course && !enrollments.some((enrollment) => enrollment.courseId === course.id && enrollment.status === 'completed'),
    );

  const enrolledIds = new Set(enrollments.map((e) => e.courseId));
  const selectedEnrollment = enrollments.find((e) => e.courseId === selectedCourseId && e.status !== 'dropped');

  useEffect(() => {
    let cancelled = false;
    if (!selectedCourseId) {
      setDetail(null);
      setSelectedLessonId(null);
      setDetailError(null);
      return;
    }
    setDetailLoading(true);
    setDetailError(null);
    api.course(selectedCourseId)
      .then((data) => {
        if (cancelled) return;
        setDetail(data);
        const firstLesson = data.modules.flatMap((m) => m.lessons)[0] ?? null;
        setSelectedLessonId(firstLesson?.id ?? null);
      })
      .catch(() => {
        if (!cancelled) {
          setDetail(null);
          setDetailError(t(lang, 'courseUnavailable'));
        }
      })
      .finally(() => {
        if (!cancelled) setDetailLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedCourseId, lang]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return catalog
      .filter((course) => levelFilter === 'all' || course.level === levelFilter)
      .filter((course) => {
        if (!q) return true;
        const text = courseText(course, lang);
        return `${text.title} ${text.description} ${text.topic}`.toLowerCase().includes(q);
      })
      .sort((a, b) => LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level] || a.title.localeCompare(b.title));
  }, [catalog, levelFilter, query, lang]);

  const selectedModule = detail?.modules.find((module) =>
    module.lessons.some((lesson) => lesson.id === selectedLessonId),
  ) ?? detail?.modules[0] ?? null;
  const selectedLesson = selectedModule?.lessons.find((lesson) => lesson.id === selectedLessonId) ?? null;
  const completedCount = detail
    ? detail.modules.flatMap((module) => module.lessons).filter((lesson) => progress.completedLessons.includes(lesson.id)).length
    : 0;
  const totalCount = detail ? detail.modules.reduce((sum, module) => sum + module.lessons.length, 0) : 0;
  const detailLocked = detail ? missingPrerequisites(detail.course).length > 0 && !selectedEnrollment : false;
  const selectedLessonQuizBlocked = Boolean(
    selectedLesson
    && !progress.completedLessons.includes(selectedLesson.id)
    && (quizLoading || Boolean(lessonQuiz && !lessonQuiz.passed))
  );

  useEffect(() => {
    let cancelled = false;
    setLessonQuiz(null);
    setQuizAnswers({});
    setQuizFeedback(null);
    if (!selectedLesson?.id || progress.completedLessons.includes(selectedLesson.id)) {
      setQuizLoading(false);
      return () => { cancelled = true; };
    }
    setQuizLoading(true);
    api.lessonQuiz(selectedLesson.id)
      .then((data) => { if (!cancelled) setLessonQuiz(data.quiz); })
      .catch(() => { if (!cancelled) setLessonQuiz(null); })
      .finally(() => { if (!cancelled) setQuizLoading(false); });
    return () => { cancelled = true; };
  }, [selectedLesson?.id, progress.completedLessons]);

  async function handleEnrollClick(courseId: string) {
    if (!user) {
      onRequireLogin(courseId);
      return;
    }
    if (enrolledIds.has(courseId)) {
      onSelectCourse(courseId);
      return;
    }
    try {
      await onEnroll(courseId);
      setEnrollError(null);
      onSelectCourse(courseId);
    } catch (error) {
      setEnrollError(error instanceof Error && error.message ? error.message : 'Enrollment failed.');
    }
  }

  async function handleCompleteLesson() {
    if (!selectedLesson || !user) return;
    setCompleting(true);
    try {
      const data = await api.completeLesson(selectedLesson.id);
      onLessonComplete(data);
      setLessonError(null);
    } catch (error) {
      setLessonError(error instanceof Error && error.message ? error.message : 'Could not mark this lesson complete.');
    } finally {
      setCompleting(false);
    }
  }

  async function handleQuizSubmit() {
    if (!selectedLesson || !user) return;
    setQuizSubmitting(true);
    setLessonError(null);
    try {
      const result = await api.submitLessonQuiz(selectedLesson.id, quizAnswers);
      setQuizFeedback(result);
      if (result.passed) {
        setLessonQuiz((current) => current ? { ...current, passed: true, attempts: result.attempts } : current);
      }
    } catch (error) {
      setLessonError(error instanceof Error && error.message ? error.message : t(lang, 'lessonError'));
    } finally {
      setQuizSubmitting(false);
    }
  }

  if (selectedCourseId) {
    return (
      <div className="space-y-5">
        <button
          type="button"
          onClick={() => onSelectCourse(null)}
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-400 hover:text-amber-200"
        >
          <ArrowLeft size={14} /> {t(lang, 'backToCourses')}
        </button>

        {detailLoading && (
          <div className="sage-card p-8 text-center text-sm opacity-75">{t(lang, 'loadingCourses')}</div>
        )}
        {detailError && (
          <div className="sage-card p-6 text-sm text-rose-300">{detailError}</div>
        )}
        {detail && (
          <>
            <header className="sage-card p-6 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                    <span className="px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 dark:border-amber-400/30">
                      {t(lang, `level${detail.course.level[0].toUpperCase()}${detail.course.level.slice(1)}`)}
                    </span>
                    <span className="opacity-70">{courseText(detail.course, lang).topic}</span>
                    <span className="opacity-70">{completedCount}/{totalCount} {t(lang, 'lessons')}</span>
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-black">{courseText(detail.course, lang).title}</h2>
                  <p className="text-sm opacity-80 max-w-3xl leading-relaxed">{courseText(detail.course, lang).description}</p>
                </div>
                <div className="flex flex-col items-end gap-2">
                  {selectedEnrollment ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-3 py-1.5 text-xs font-bold text-emerald-200">
                      <CheckCircle2 size={14} /> {t(lang, 'enrolled')}
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleEnrollClick(detail.course.id)}
                      disabled={detailLocked}
                      className="btn-amber inline-flex items-center gap-2 px-4 py-2.5 text-xs disabled:opacity-50"
                    >
                      <GraduationCap size={15} />
                      {detailLocked ? t(lang, 'locked') : user ? t(lang, 'enroll') : t(lang, 'loginToEnroll')}
                    </button>
                  )}
                  <span className="text-[11px] opacity-60">{t(lang, 'xpReward')}: {detail.course.xpReward}</span>
                </div>
              </div>
              <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-amber-400 to-orange-500 transition-all"
                  style={{ width: `${totalCount ? (completedCount / totalCount) * 100 : 0}%` }}
                />
              </div>
              {enrollError && (
                <div className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                  {enrollError}
                </div>
              )}
            </header>

            <div className="grid lg:grid-cols-[320px_1fr] gap-5 items-start">
              <aside className="sage-card p-4 space-y-4 lg:sticky lg:top-20 max-h-[calc(100vh-7rem)] overflow-y-auto">
                <div>
                  <h3 className="text-sm font-black mb-2">{t(lang, 'courseContents')}</h3>
                  {detail.modules.map((module) => (
                    <div key={module.id} className="mb-4">
                      <div className="text-[11px] font-bold uppercase tracking-wider opacity-60 mb-1.5">
                        {moduleText(module, lang)} ({module.lessonCount})
                      </div>
                      <div className="space-y-1">
                        {module.lessons.map((lesson) => {
                          const done = progress.completedLessons.includes(lesson.id);
                          const active = lesson.id === selectedLessonId;
                          return (
                            <button
                              key={lesson.id}
                              type="button"
                              onClick={() => setSelectedLessonId(lesson.id)}
                              className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold transition flex items-start gap-2 ${
                                active ? 'bg-amber-400/15 border border-amber-400/40 text-amber-100' : 'hover:bg-white/5 border border-transparent'
                              }`}
                            >
                              {done ? <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-emerald-400" /> : <PlayCircle size={14} className="mt-0.5 shrink-0 opacity-60" />}
                              <span className="min-w-0">
                                <span className="block leading-snug">{lessonText(lesson, lang).title}</span>
                                <span className="block opacity-60 text-[11px]">{lesson.xp} XP</span>
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
                {!selectedEnrollment && (
                  <div className="rounded-2xl border border-amber-400/30 bg-amber-500/10 p-3 text-xs">
                    <strong className="text-amber-200">{t(lang, 'enrollToTrack')}</strong>
                    <p className="mt-1 opacity-80">{t(lang, 'enrollToTrackHint')}</p>
                    <button
                      type="button"
                      onClick={() => handleEnrollClick(detail.course.id)}
                      disabled={detailLocked}
                      className="mt-2 w-full rounded-full bg-amber-400 px-3 py-2 text-[11px] font-black text-[#07090D] disabled:opacity-50"
                    >
                      {detailLocked ? t(lang, 'locked') : user ? t(lang, 'enroll') : t(lang, 'loginToEnroll')}
                    </button>
                  </div>
                )}
              </aside>

              <section className="sage-card p-5 sm:p-6 space-y-4 min-w-0">
                {selectedLesson ? (
                  <>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="text-[11px] font-bold uppercase tracking-wider opacity-60 mb-1">
                          {t(lang, 'lesson')} • {selectedLesson.xp} XP
                        </div>
                        <h3 className="text-xl font-black">{lessonText(selectedLesson, lang).title}</h3>
                      </div>
                      {progress.completedLessons.includes(selectedLesson.id) ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-3 py-1.5 text-xs font-bold text-emerald-200">
                          <CheckCircle2 size={14} /> {t(lang, 'completed')}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={handleCompleteLesson}
                          disabled={!selectedEnrollment || !user || completing || selectedLessonQuizBlocked}
                          className="btn-amber inline-flex items-center gap-2 px-4 py-2 text-xs disabled:opacity-50"
                        >
                          {completing ? t(lang, 'saving') : quizLoading ? t(lang, 'lessonQuizLoading') : selectedLessonQuizBlocked ? t(lang, 'quizRequired') : t(lang, 'markComplete')}
                        </button>
                      )}
                    </div>

                    <p className="text-sm leading-relaxed opacity-90">{lessonText(selectedLesson, lang).summary}</p>
                    <div className="prose prose-invert max-w-none text-sm leading-7 whitespace-pre-line">
                      {lessonText(selectedLesson, lang).body}
                    </div>

                    {selectedLesson.exercise && (
                      <div className="rounded-2xl border border-amber-400/30 bg-amber-500/10 p-4">
                        <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-amber-200 mb-1.5">
                          <Sparkles size={14} /> {t(lang, 'exercise')}
                        </div>
                        <p className="text-sm leading-6">{lessonText(selectedLesson, lang).exercise}</p>
                      </div>
                    )}

                    {selectedLesson && !progress.completedLessons.includes(selectedLesson.id) && (
                      <div className="rounded-2xl border border-sky-400/30 bg-sky-500/10 p-4 space-y-3">
                        <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-sky-200">
                          <GraduationCap size={14} /> {t(lang, 'lessonQuiz')}
                        </div>
                        {quizLoading && <p className="text-xs opacity-75">{t(lang, 'lessonQuizLoading')}</p>}
                        {lessonQuiz && !lessonQuiz.passed && (
                          <>
                            {lessonQuiz.questions.map((question, questionIndex) => {
                              const feedback = quizFeedback?.results.find((result) => result.id === question.id);
                              const explanation = quizFeedback?.explanations.find((item) => item.id === question.id)?.explanation;
                              return (
                                <div key={question.id} className="space-y-2">
                                  <p className="text-xs font-bold">{questionIndex + 1}. {question.question}</p>
                                  <div className="grid gap-1">
                                    {question.options.map((option, optionIndex) => (
                                      <label key={optionIndex} className="flex items-center gap-2 text-xs">
                                        <input
                                          type="radio"
                                          name={`quiz-${question.id}`}
                                          checked={quizAnswers[question.id] === optionIndex}
                                          onChange={() => setQuizAnswers((current) => ({ ...current, [question.id]: optionIndex }))}
                                          className="accent-amber-400"
                                        />
                                        {option}
                                      </label>
                                    ))}
                                  </div>
                                  {feedback && !feedback.correct && explanation && (
                                    <p className="text-[11px] text-rose-200">{explanation}</p>
                                  )}
                                </div>
                              );
                            })}
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                disabled={quizSubmitting || Object.keys(quizAnswers).length !== lessonQuiz.questions.length}
                                onClick={handleQuizSubmit}
                                className="rounded-full bg-sky-400 px-4 py-2 text-[11px] font-black text-[#07090D] disabled:opacity-50"
                              >
                                {quizSubmitting ? t(lang, 'checkingAnswers') : t(lang, 'checkAnswers')}
                              </button>
                              {quizFeedback && !quizFeedback.passed && (
                                <span className="text-[11px] text-rose-200">{t(lang, 'quizNotQuite')}</span>
                              )}
                            </div>
                          </>
                        )}
                        {lessonQuiz?.passed && (
                          <p className="flex items-center gap-1.5 text-xs font-bold text-emerald-200">
                            <CheckCircle2 size={14} /> {t(lang, 'quizPassed')}
                          </p>
                        )}
                      </div>
                    )}
                    {lessonError && (
                      <p className="text-xs text-rose-200">{lessonError}</p>
                    )}

                    <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-white/10">
                      {selectedLesson.labId ? (
                        <button
                          type="button"
                          onClick={() => onNavigate(selectedLesson.labId as PageId)}
                          className="inline-flex items-center gap-2 rounded-full bg-amber-400 px-4 py-2 text-xs font-black text-[#07090D]"
                        >
                          <Cpu size={15} /> {t(lang, 'openLab')}
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-2 text-xs opacity-50">
                          <BookOpen size={14} /> {t(lang, 'noLab')}
                        </span>
                      )}
                      {!user && (
                        <span className="inline-flex items-center gap-1.5 text-xs opacity-60">
                          <Lock size={13} /> {t(lang, 'loginToTrack')}
                        </span>
                      )}
                      {!selectedEnrollment && user && (
                        <button
                          type="button"
                          onClick={() => handleEnrollClick(detail.course.id)}
                          className="ml-auto rounded-full border border-amber-400/40 px-4 py-2 text-xs font-bold text-amber-200"
                        >
                          {t(lang, 'enroll')}
                        </button>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="py-16 text-center text-sm opacity-70">{t(lang, 'selectLesson')}</div>
                )}
              </section>
            </div>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <header className="sage-card p-6 space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 dark:border-amber-400/30 text-amber-700 dark:text-amber-300 text-xs font-bold">
              <Trophy size={13} /> {t(lang, 'coursesTitle')}
            </span>
            <h2 className="text-2xl sm:text-3xl font-black mt-3">{t(lang, 'coursesTitle')}</h2>
            <p className="text-sm opacity-80 mt-1 max-w-2xl">{t(lang, 'coursesSubtitle')}</p>
          </div>
          <div className="text-right text-xs opacity-70">
            <div>{t(lang, 'enrolledCourses')}: {enrollments.filter((e) => e.status !== 'dropped').length}</div>
          </div>
        </div>
        <div className="flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {LEVELS.map((level) => (
              <button
                key={level.value}
                type="button"
                onClick={() => setLevelFilter(level.value)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition ${
                  levelFilter === level.value
                    ? 'bg-amber-400 border-amber-300 text-[#07090D]'
                    : 'border-slate-200 bg-white/70 text-slate-600 hover:border-amber-400/60 dark:border-white/10 dark:bg-white/5 dark:text-slate-300'
                }`}
              >
                {level.label(lang)}
              </button>
            ))}
          </div>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t(lang, 'searchCourses')}
            className="w-full md:w-72 px-4 py-2 rounded-full bg-white/70 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-xs text-slate-800 dark:text-slate-100 outline-none focus:border-amber-400/70"
            aria-label={t(lang, 'searchCourses')}
          />
        </div>
      </header>

      {filtered.length === 0 ? (
        <div className="sage-card p-10 text-center text-sm opacity-70">{t(lang, 'noCourses')}</div>
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((course) => {
            const enrolled = enrolledIds.has(course.id);
            const enrollment = enrollments.find((e) => e.courseId === course.id && e.status !== 'dropped');
            const lockedPrereqs = missingPrerequisites(course);
            const locked = lockedPrereqs.length > 0 && !enrolled;
            const details = courseText(course, lang);
            return (
              <article key={course.id} className="sage-card p-5 flex flex-col gap-3 hover:-translate-y-0.5 transition">
                <div className="flex items-start justify-between gap-3">
                  <span className="w-12 h-12 rounded-2xl grid place-items-center text-2xl tint-sky">{course.icon}</span>
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold border border-slate-200 bg-slate-100 text-slate-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-300">
                    {t(lang, `level${course.level[0].toUpperCase()}${course.level.slice(1)}`)}
                  </span>
                </div>
                <div className="space-y-1">
                  <h3 className="text-lg font-black leading-snug">{details.title}</h3>
                  <p className="text-xs opacity-70">{details.topic}</p>
                </div>
                {(() => {
                  const locked = missingPrerequisites(course);
                  if (locked.length === 0) return null;
                  return (
                    <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-[11px] leading-5 text-amber-800 dark:text-amber-200">
                      <span className="inline-flex items-center gap-1 font-black"><Lock size={12} /> {t(lang, 'prerequisitesRequired')}</span>
                      <span className="block opacity-80">{locked.map((item) => item?.title).join(' · ')}</span>
                    </div>
                  );
                })()}
                <p className="text-xs leading-5 opacity-80 flex-1">{details.description}</p>
                <div className="flex flex-wrap items-center gap-2 text-[11px] opacity-70">
                  <span>{course.totalLessons} {t(lang, 'lessons')}</span>
                  <span>•</span>
                  <span>{course.xpReward} XP</span>
                  {enrollment && <><span>•</span><span>{enrollment.completedLessons}/{enrollment.totalLessons}</span></>}
                </div>
                <button
                  type="button"
                  onClick={() => handleEnrollClick(course.id)}
                  disabled={locked}
                  title={locked ? `Complete ${lockedPrereqs.map((item) => item?.title).join(' and ')} first` : undefined}
                  className={`mt-auto inline-flex items-center justify-center gap-2 rounded-full px-4 py-2.5 text-xs font-black transition disabled:cursor-not-allowed disabled:opacity-50 ${
                    enrolled
                      ? 'bg-amber-400 text-[#07090D] hover:bg-amber-300'
                      : 'border border-amber-500/40 dark:border-amber-400/40 text-amber-700 dark:text-amber-200 hover:bg-amber-400/10'
                  }`}
                >
                  {locked ? <><Lock size={15} /> {t(lang, 'locked')}</> : enrolled ? <><PlayCircle size={15} /> {t(lang, 'openCourse')}</> : <><GraduationCap size={15} /> {user ? t(lang, 'enroll') : t(lang, 'loginToEnroll')}</>}
                </button>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};