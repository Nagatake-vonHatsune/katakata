// What Kata-Kata knows of a student, for the progress report (src/classrecord/report.ts draws it).
import { progressDoc, type Cell, type ReportDoc } from '../classrecord/report';
import type { ClassMistake, ClassRecord, L3 } from '../classrecord/format';
import { tr, type StringKey } from '../classrecord/strings';
import { content, support, withCourse } from './content';
import { courseOfId, savedCourse, type Course } from './course';
import type { Lang } from './i18n';
import { groupMistakes } from './mistakes';
import { nextSteps, progressRowsFor } from './progressreport';
import { currentChapter, knownCount, minutesThisWeek, streak } from './progress';
import type { AppState } from './types';

/** The student's own mistake list, as the report's mistakes (every one, the most missed first). */
export function mistakesOf(s: AppState, course?: Course): ClassMistake[] {
  return groupMistakes(s, 300)
    .filter((m) => !course || courseOfId(m.id) === course)
    .map((m) => ({ id: m.id, text: m.text, ...(m.en ? { meaning: { en: m.en, ...(m.ja ? { ja: m.ja } : {}) } as L3 } : {}), answers: m.answers, right: m.right, times: m.count }));
}

export function studentProgress(x: { state: AppState; name: string; lang: Lang; detail: boolean; classes: ClassRecord[]; now?: number }): ReportDoc {
  const { state: s, lang } = x;
  const now = x.now ?? Date.now();
  return withCourse(savedCourse(s), () => {
    const facts: Array<[string, Cell]> = [
      [tr(lang, 'r.words_known'), knownCount(s)],
      [tr(lang, 'r.chapter_now'), content.chapters.length ? currentChapter(s) : 1],
      [tr(lang, 'r.minutes_week'), minutesThisWeek(s)],
      [tr(lang, 'r.streak'), streak(s)],
    ];
    const rows = progressRowsFor(s).filter((r) => r.known > 0 || (r.flames ?? 0) > 0 || r.stretch === 'done');
    const title = (n: number): string => {
      const c = content.chapters.find((y) => y.chapter === n);
      return c ? `${n}. ${c.title.ms}${support(c.title, lang) ? ` (${support(c.title, lang)})` : ''}` : String(n);
    };
    return progressDoc({
      student: x.name,
      lang,
      detail: x.detail,
      now,
      facts,
      ...(rows.length ? { chapters: { head: [tr(lang, 'r.chapters'), tr(lang, 'r.words_known'), tr(lang, 'r.steps_done')], rows: rows.map((r): Cell[] => [title(r.chapter), `${r.known}/${r.total}`, `${r.flames ?? 0}/${r.checkpoints ?? 0}`]), w: [0.66, 0.17, 0.17] } } : {}),
      levels: [],
      mistakes: mistakesOf(s),
      next: nextSteps(s, new Date(now)).map((n) => tr(lang, n.key.replace('rep.next', 'n') as StringKey, n.params)),
      classes: x.classes,
    });
  });
}
