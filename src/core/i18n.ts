import en from '../../i18n/en.json';
import ja from '../../i18n/ja.json';
import ms from '../../i18n/ms.json';
import { course, DEFAULT_COURSE } from './course';

export type Lang = 'ja' | 'en' | 'ms';
export const LANGS: Array<{ id: Lang; label: string }> = [
  { id: 'ja', label: '日本語' },
  { id: 'en', label: 'English' },
  { id: 'ms', label: 'Bahasa Melayu' },
];
type Key = keyof typeof ja;
const dicts: Record<Lang, Record<string, string>> = { ja, en, ms };
let lang: Lang = 'ja';

export function isLang(x: unknown): x is Lang {
  return x === 'ja' || x === 'en' || x === 'ms';
}

export function setLang(l: Lang): void {
  lang = l;
  document.documentElement.lang = l;
}

/** What `fn` writes with t(), in each interface language (a class record keeps a title in all three, so its report can be in any). */
export function inEveryLang(fn: () => string): { en: string; ja: string; ms: string } {
  const was = lang;
  const say = (l: Lang): string => ((lang = l), fn());
  try {
    return { en: say('en'), ja: say('ja'), ms: say('ms') };
  } finally {
    lang = was;
  }
}

export function getLang(): Lang {
  return lang;
}

/** A string that names the language being learnt has a second version for another course: «sess.recall@en» in the English course. */
function forCourse(d: Record<string, string>, key: string): string | undefined {
  return (course === DEFAULT_COURSE ? undefined : d[`${key}@${course}`]) ?? d[key];
}

export function t(key: Key | string, params: Record<string, string | number> = {}): string {
  const s = forCourse(dicts[lang], key) ?? forCourse(dicts.en, key) ?? dicts.ja[key] ?? key;
  return s.replace(/\{(\w+)\}/g, (_, k) => String(params[k] ?? `{${k}}`));
}

/** A string in a given language (the progress report is written in en or ja whatever the screen shows). */
export function tIn(l: Lang, key: Key | string, params: Record<string, string | number> = {}): string {
  const s = dicts[l][key] ?? dicts.en[key] ?? key;
  return s.replace(/\{(\w+)\}/g, (_, k) => String(params[k] ?? `{${k}}`));
}
