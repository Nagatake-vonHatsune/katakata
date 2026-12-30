import './styles.css';
import { content, courseContent, setCourse } from './core/content';
import { chapterOpen, course, courseAvailable, DEFAULT_COURSE, readRoute, routeChapter, routeIn, savedCourse } from './core/course';
import { loadShared } from './core/shared';
import { isLang, setLang, t } from './core/i18n';
import { buildDialogue, buildKata, buildSedia, buildStretch, buildStretchDialogue, buildToday, buildUlang, type Session } from './core/session';
import { dialogueReplyIds, stretchUnlocked } from './core/progress';
import { loadState, saveNow, state, update } from './core/state';
import { setRate } from './core/tts';
import { renderHome } from './views/home';
import { renderJaring, renderMain, renderSediaChapter, renderSediaList } from './views/modes';
import { renderOnboarding, type StartWith } from './views/onboarding';
import { buildFirst, buildTaste, tasteOf } from './core/firstvisit';
import { suggested } from './views/firstvisit';
import { applyTheme, renderRekod } from './views/rekod';
import { runSession } from './views/session';
import { renderTanya } from './views/tanya';
import { renderJambatan } from './views/jambatan';
import { renderSettings } from './views/settings';
import { renderLaju } from './views/laju';
import { renderNombor } from './views/nombor';
import { renderKala } from './views/kala';
import { renderBanding } from './views/banding';
import { renderSambung } from './views/sambung';
import { renderSifat } from './views/sifat';
import { renderSemak } from './views/semak';
import { renderUjian } from './views/ujian';
import { renderKaji } from './views/kaji';
import { hasCourseGuru } from './core/course-guru';
import { drillPacks } from './core/latihan';
import { renderSilap } from './views/silap';
import { renderLatihan } from './views/latihan';
import { renderKonsep } from './views/konsep';
import { renderLanjut } from './views/lanjut';
import { renderTahap3 } from './views/tahap3';
import { deepLink } from './core/route';
import { readHsLink } from './core/hslist';
import { renderChapterClosed, renderCourseClosed } from './views/course';
import { renderStretch } from './views/stretch';
import { LANG_EVENT } from './views/langswitch';
import { loadTeacher, teacher } from './core/teacher';
import { applyTeacher, ordinaryKeys, renderStrip, setTeacherMode } from './views/teacher';
import { runClass } from './views/classroom';
import type { ClassActivity, ClassSource } from './core/classroom';
import { loadSlots } from './core/slots';
import { quickSwitch, receive, renderHomework, renderStudents } from './views/students';
import { classAutoStart, loadClass } from './core/classlog';
import { loadCopyMark } from './core/studentscopy';
import { unpackRecords } from './classrecord/link';
import { classScreen, installClassBar } from './views/classlog';
import { renderCourseGuru } from './views/course-guru';
import { renderGuru } from './views/guru';
import { renderBacaan } from './views/bacaan';
import { renderCakap } from './views/cakap';
import { renderCerita } from './views/cerita';
import { renderJaringGame } from './views/jaring-game';
import { renderKedai } from './views/kedai';
import { renderKilat } from './views/kilat';
import { lessonChip, renderLesson } from './views/lesson';
import { loadCard, saveCard, slotBanner } from './views/memorycard';
import { installSlotHooks } from './views/teacher';
import { installFlag } from './views/flag';
import { watchForPauses } from './views/action';

const root = document.getElementById('app')!;
let inSession = false;

/** Open a screen of the course on screen («sedia/1» in the English course is «#/en/sedia/1»). */
function go(route: string): void {
  const target = '#/' + routeIn(course, route);
  if (location.hash === target) render();
  else location.hash = target;
}

function run(session: Session): void {
  inSession = true;
  void runSession(root, session, (to?: string) => {
    inSession = false;
    go(to ?? session.back ?? '');
    render();
  });
}

/** An address that starts a session of a chapter (the end screens' «What's next»): the chapter's own page stays in the address bar. */
function runAt(session: Session, page: string): void {
  history.replaceState(null, '', '#/' + routeIn(course, page));
  run(session);
}
/** `sedia/N/mula`, `/bual`, `/kata`, `/x/mula`, `/x/bual`: class prep, the dialogue, the other words, ⚡, the ⚡ dialogue. */
function chapterSession(n: number, sub: string | undefined, extra: string | undefined): (() => void) | null {
  if (!content.chapters.some((c) => c.chapter === n)) return null;
  const page = `sedia/${n}`;
  if (sub === 'mula') return () => runAt(buildSedia(n), page);
  if (sub === 'bual' && dialogueReplyIds(n).length) return () => runAt(buildDialogue(n), page);
  if (sub === 'kata') return () => runAt(buildKata(n), page);
  if (sub === 'x' && extra && stretchUnlocked(n)) {
    if (extra === 'mula') return () => runAt(buildStretch(n), `${page}/x`);
    if (extra === 'bual') return () => runAt(buildStretchDialogue(n), `${page}/x`);
  }
  return null;
}

/** A class run from the teacher-mode launcher: like a session, the hash router waits until it ends. */
function runClassRun(src: ClassSource, activity: ClassActivity): void {
  inSession = true;
  void runClass(root, src, activity, {
    exit: () => {
      inSession = false;
      go('');
      render();
    },
    turnOff: () => {
      inSession = false;
      void setTeacherMode(false).then(() => {
        go('');
        render();
      });
    },
  });
}

/** A class run that is a step of a class lesson or a quick class: when it ends, the teacher is back there (`pelajaran/N`, `kilat/now`). */
function runLessonStep(src: ClassSource, activity: ClassActivity, limit: number | undefined, back: string): void {
  inSession = true;
  void runClass(
    root,
    src,
    activity,
    {
      exit: () => {
        inSession = false;
        go(back);
        render();
      },
      turnOff: () => {
        inSession = false;
        void setTeacherMode(false).then(() => {
          go('');
          render();
        });
      },
    },
    { limit, lesson: true },
  );
}

const nav = { go, run, startToday: () => run(buildToday()), runClass: runClassRun, runLessonStep };

function render(): void {
  if (inSession) return;
  renderRoute();
  lessonChip(go);
}

/** The browser tab names the course on screen, in the interface language. */
function nameTab(): void {
  document.title = `Kata-Kata · ${t('app.subtitle')}`;
}

function renderRoute(): void {
  // Homework sent by a teacher opens at once, also on a phone that has never opened the app.
  const hw = /^#\/?homework\?d=([\w-]+)$/.exec(location.hash);
  if (hw) return void renderHomework(root, go, hw[1]);
  // A first-run deep link (a shared #/banding/ms, a Guru drill link) waits through onboarding, then opens.
  if (!state.profile.onboarded) {
    const asked = deepLink(location.hash);
    // The link says which course it is; with no link the learner chooses, and how to start.
    if (asked) setCourse(readRoute(asked, savedCourse(state)).course);
    return renderOnboarding(root, !!asked, (how: StartWith) => {
      if (asked || how === 'home') return go(asked);
      history.replaceState(null, '', '#/' + routeIn(course, ''));
      nameTab();
      if (how === 'first') run(buildFirst());
      else go('cuba');
    });
  }
  // Hanashishou's link with its weak ideas: kept with the learner, then the plain address, so a reload doesn't take it again.
  const hs = readHsLink(location.hash);
  if (hs) {
    update((s) => void (s.hs = hs));
    void saveNow();
    history.replaceState(null, '', '#/semak');
  }
  // A class sent from Hanashishou («#/class-in?d=…»): taken out of the address at once, so a reload or a shared address holds no record.
  const sent = /^#\/?class-in\?d=([\w-]+)$/.exec(location.hash);
  if (sent) {
    history.replaceState(null, '', '#/students');
    return void unpackRecords(sent[1]).then((r) => receive(root, go, r));
  }
  // The address says which course: its content goes on screen before anything is drawn. Opening another course's screen moves the
  // learner to it; a Malay trainer opened from the English course only borrows the Malay content.
  const at = readRoute(location.hash.replace(/^#\/?/, '').replace(/\/+$/, ''), savedCourse(state));
  if (!courseAvailable(at.course)) {
    setCourse(DEFAULT_COURSE);
    nameTab();
    return renderCourseClosed(root, go, at.course);
  }
  setCourse(at.course);
  document.documentElement.dataset.course = at.course;
  nameTab();
  if (!at.keep && savedCourse(state) !== at.course)
    update((s) => {
      if (at.course === DEFAULT_COURSE) delete s.profile.course;
      else s.profile.course = at.course;
    });
  const inChapter = routeChapter(at.route);
  if (inChapter !== null && !chapterOpen(inChapter) && courseContent(at.course).chapters.some((c) => c.chapter === inChapter))
    return renderChapterClosed(root, go, inChapter, at.route);
  const [route, arg, sub, extra] = at.route.split('/');
  // A class lesson is taught to somebody: with a student in use, their class starts being recorded (src/core/classlog.ts).
  if (route === 'pelajaran' && arg && sub !== 'print' && teacher.on) classAutoStart();
  classScreen(at.route);
  switch (route) {
    case 'sedia': {
      const start = arg ? chapterSession(Number(arg), sub, extra) : null;
      if (start) return start();
      if (arg && sub === 'x') return renderStretch(root, Number(arg), nav);
      return arg ? renderSediaChapter(root, Number(arg), nav) : renderSediaList(root, nav);
    }
    case 'ulang':
      history.replaceState(null, '', '#/' + routeIn(course, ''));
      return run(buildUlang());
    case 'main':
      return renderMain(root, nav, arg);
    // Something short to try for fun: «cuba/pasar» a picture scene, «cuba» today's suggestion (an address to share).
    case 'cuba': {
      const taste = arg ? tasteOf(arg) : undefined;
      if (taste) return runAt(buildTaste(taste), '');
      const pick = suggested();
      history.replaceState(null, '', '#/' + routeIn(course, ''));
      return pick && !arg ? go(pick.route) : renderHome(root, nav);
    }
    case 'jaring':
      return arg === 'main' ? renderJaringGame(root, go, sub) : renderJaring(root, nav);
    case 'kedai':
      return renderKedai(root, go);
    case 'cakap':
      return renderCakap(root, go, arg, sub);
    case 'tanya':
      return renderTanya(root, go);
    case 'rekod':
      return renderRekod(root, go);
    case 'semak':
      return renderSemak(root, go);
    case 'ujian':
      return renderUjian(root, go, arg);
    case 'kaji':
      return renderKaji(root, nav, arg);
    case 'jambatan':
      return renderJambatan(root, go);
    case 'settings':
      return renderSettings(root, go);
    case 'laju':
      return renderLaju(root, go);
    case 'nombor':
      return renderNombor(root, go, arg);
    case 'kala':
      return renderKala(root, go, arg, sub, extra);
    case 'banding':
      return renderBanding(root, go, arg, sub, extra);
    case 'sambung':
      return renderSambung(root, go, arg, sub, extra);
    case 'sifat':
      return renderSifat(root, go, arg, sub, extra);
    case 'lanjut':
      return renderLanjut(root, go, arg, sub);
    case 'tahap3':
      return renderTahap3(root, go, arg, sub);
    case 'silap':
      return renderSilap(root, go, arg, sub, extra);
    case 'latihan':
      // A course's own drills (the Malay ones are the trainers above).
      return drillPacks().length ? renderLatihan(root, go, arg, sub) : renderHome(root, nav);
    case 'konsep':
      return renderKonsep(root, go, arg);
    case 'bacaan':
      return renderBacaan(root, go, arg, sub);
    case 'cerita':
      return renderCerita(root, go, arg);
    case 'students':
      return void renderStudents(root, go, arg, sub);
    case 'guru':
      // Malay chapters from 19 on have a page in the format of the other courses (src/core/course-guru.ts).
      return course === DEFAULT_COURSE && !hasCourseGuru(Number(arg)) ? renderGuru(root, nav, arg, sub, extra) : renderCourseGuru(root, nav, arg, sub, extra);
    case 'kilat':
      return renderKilat(root, nav, arg, sub);
    case 'pelajaran':
      return renderLesson(root, nav, arg, sub, extra);
    default:
      return renderHome(root, nav);
  }
}

// Language changed from a 🌐 button: redraw the current screen (a running session picks it up on the next step).
window.addEventListener(LANG_EVENT, () => {
  renderStrip();
  nameTab();
  if (!inSession && state.profile.onboarded) render();
});

// Teacher mode turned off from the strip's badge: redraw the screen in the phone layout.
window.addEventListener('katakata:teacher', () => {
  if (!inSession && state.profile.onboarded) render();
});

// Teacher mode: the keys and a presenter clicker also drive ordinary practice (class runs handle their own keys).
document.addEventListener('keydown', ordinaryKeys);

window.addEventListener('hashchange', () => {
  if (inSession) return;
  render();
});

async function start(): Promise<void> {
  void loadShared();
  await loadState();
  await loadTeacher();
  await loadSlots();
  await loadClass();
  await loadCopyMark();
  installSlotHooks(go, () => {
    renderStrip();
    render();
  }, () => slotBanner(() => quickSwitch(go)), { saveCard: () => saveCard(), loadCard });
  // Shareable language links: /?lang=en or /?lang=ms (or ja).
  const fromUrl = new URLSearchParams(location.search).get('lang');
  if (isLang(fromUrl) && fromUrl !== state.settings.lang) {
    update((s) => (s.settings.lang = fromUrl));
    await saveNow();
  }
  setLang(state.settings.lang);
  setRate(state.settings.speechRate);
  applyTheme();
  applyTeacher();
  installClassBar(go);
  watchForPauses();
  installFlag();
  if (!content.chapters.length) console.warn('No live content packs found.');
  render();
  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    navigator.serviceWorker.register('./sw.js').catch((e) => console.warn('SW registration failed', e));
  }
}

void start();
