// The course switch on Home, and the screen for a course that is not open yet.
import { t } from '../core/i18n';
import { COURSES, course, courseAvailable, courseInfo, type Course } from '../core/course';
import { button, h, mount } from '../core/ui';
import { setTeacherMode } from './teacher';
import { topBar } from './widgets';

/** «Learning: Bahasa Melayu | English». Only when there is more than one course to choose from. */
export function courseSwitch(go: (r: string) => void): HTMLElement | null {
  const open = COURSES.filter((c) => courseAvailable(c.id));
  if (open.length < 2) return null;
  return h(
    'section',
    { class: 'course-switch' },
    h('span', { class: 'small muted' }, t('course.learning')),
    h(
      'div',
      { class: 'seg', role: 'radiogroup', 'aria-label': t('course.learning') },
      open.map((c) =>
        h(
          'button',
          {
            class: 'seg-btn' + (c.id === course ? ' on' : ''),
            type: 'button',
            role: 'radio',
            'aria-checked': String(c.id === course),
            'data-course': c.id,
            lang: c.id,
            onclick: () => (c.id === course ? undefined : go(c.id)),
          },
          c.label,
          c.open ? null : h('span', { class: 'course-preview' }, ' ' + t('course.preview')),
        ),
      ),
    ),
  );
}

/** «#/en» while the course is still in teacher mode only: what it is, and a button that turns teacher mode on and opens it. */
export function renderCourseClosed(root: HTMLElement, go: (r: string) => void, c: Course): void {
  mount(
    root,
    h(
      'div',
      { class: 'screen course-closed' },
      topBar(courseInfo(c).label, () => go('')),
      h('p', { class: 'lead' }, t('course.closed', { course: courseInfo(c).label })),
      button('🎓 ' + t('course.turn_on'), () => void setTeacherMode(true).then(() => go(c)), 'btn btn-primary btn-wide course-turn-on'),
    ),
  );
}

/** «#/sedia/19» while the chapter is in teacher mode only (course.ts, `openTo`): why, and a button that turns teacher mode on and opens it. */
export function renderChapterClosed(root: HTMLElement, go: (r: string) => void, chapter: number, route: string): void {
  mount(
    root,
    h(
      'div',
      { class: 'screen course-closed chapter-closed' },
      topBar(t('common.chapter', { n: chapter }), () => go('')),
      h('p', { class: 'lead' }, t('course.chapter_closed')),
      button('🎓 ' + t('course.turn_on'), () => void setTeacherMode(true).then(() => go(route)), 'btn btn-primary btn-wide course-turn-on'),
    ),
  );
}
