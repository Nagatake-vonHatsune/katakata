// 👥 Students (Sam, 29 Dec 2026: «switch profiles for each student … a progress report … my class report record … export as excel or PDF»).
// The list of students on this device, open to everyone (no teacher mode needed); a student's page with their classes and their progress
// report; and one class, with the teacher's note and its report. A student is one of the slots of src/core/slots.ts (since 17 Nov 2026), so
// memory cards work as before. Nothing here leaves the device but the files and the link the teacher makes.
import { copyCard, lastCopy } from '../classrecord/copied';
import { bundle, packRecords, readBundle } from '../classrecord/link';
import { classDoc, fmtDay, reportFilename, type ReportDoc } from '../classrecord/report';
import { reportEl, reportFile } from '../classrecord/screen';
import { unpackHomework } from '../classrecord/homework';
import { homeworkEl, homeworkPanel } from '../classrecord/homeworkscreen';
import { totals, type ClassRecord } from '../classrecord/format';
import { pick, tr, type StringKey } from '../classrecord/strings';
import { HANASHISHOU_URL } from '../core/bridge';
import { addClasses, classActivity, classesOf, classNow, classStart, deleteClass, dropClasses, saveClass } from '../core/classlog';
import { courseContent, support } from '../core/content';
import { courseAvailable, COURSES, DEFAULT_COURSE, type Course } from '../core/course';
import { getLang, LANGS, t, type Lang } from '../core/i18n';
import { pickFile, safeName, shareOrDownload } from '../core/share';
import { createSlot, deleteSlot, loadSlots, ME, renameSlot, setSid, slots, slotState, switchSlot, type SlotMeta } from '../core/slots';
import { studentProgress } from '../core/studentreport';
import { classesNotCopied, copyMark, loadCopy, makeCopy, noteCopied, readCopy } from '../core/studentscopy';
import { button, confirmDialog, h, mount, sheet, toast } from '../core/ui';
import { finishClass, studentName } from './classlog';
import { speak } from '../core/tts';
import { fmtDate, pickCard, plugIn, saveCard, saveReport } from './memorycard';
import { renderStrip } from './teacher';
import { topBar } from './widgets';

type Go = (r: string) => void;
const T = (k: StringKey, p: Record<string, string | number> = {}): string => tr(getLang(), k, p);
const OTHER = 'Hanashishou';

export async function renderStudents(root: HTMLElement, go: Go, id?: string, cls?: string): Promise<void> {
  const store = await loadSlots();
  const meta = id ? store.list.find((x) => x.id === id) : undefined;
  if (id && !meta) return go('students');
  if (meta && cls) return renderClassPage(root, go, meta, cls);
  if (meta) return renderStudent(root, go, meta);
  return renderList(root, go);
}

/** A class is on with somebody else: it has to end before another student takes the device. False: the teacher changed their mind. */
async function clearClass(id: string): Promise<boolean> {
  const on = classNow();
  if (!on || on.slot === id) return true;
  if (!(await confirmDialog(T('c.switch_ends', { name: studentName(on.slot) }), T('c.end'), T('s.cancel')))) return false;
  await finishClass(() => undefined);
  return true;
}
export async function switchTo(id: string): Promise<boolean> {
  if (!(await clearClass(id))) return false;
  if (slots().active !== id) await switchSlot(id);
  renderStrip();
  return true;
}
/** Start a class with a student and go to Home, which is then the student's. */
async function startFor(go: Go, x: SlotMeta): Promise<void> {
  if (!(await switchTo(x.id))) return;
  classStart();
  toast(T('c.started', { name: x.name }));
  go('');
}

/**
 * A tap on 👤 at the top (Sam, 30 Dec 2026: «Add the quick switch»). On Home the students open in a sheet, and a tap on one switches there and
 * then. A class that is on is ended first, on the teacher's word, so its record stays with its own student. On any other screen, where a switch
 * would put one student's answers into another's progress, and with nobody to switch to, it leads to the Students page as before.
 */
export function quickSwitch(go: Go): void {
  const { active, list } = slots();
  if (list.length < 2 || !document.querySelector('.screen.home')) return go('students');
  void sheet((close) => [
    h('h2', { class: 'h3' }, '👤 ' + T('s.title')),
    h(
      'ul',
      { class: 'slot-list switch-list' },
      list.map((x) =>
        h(
          'li',
          null,
          h(
            'button',
            { class: 'btn btn-wide switch-to' + (x.id === active ? ' active' : ''), type: 'button', 'data-slot': x.id, 'aria-current': x.id === active ? 'true' : undefined, onclick: () => close(x.id) },
            h('span', { class: 'switch-name' }, x.name, x.id === ME ? h('span', { class: 'muted small' }, ` (${t('slots.me')})`) : null),
            x.id === active ? h('span', { class: 'chip chip-class slot-active' }, T('s.on_now')) : null,
          ),
        ),
      ),
    ),
    button('👥 ' + T('s.records'), () => close('students'), 'btn btn-wide switch-all'),
    button(T('s.close'), () => close(), 'btn btn-ghost btn-wide'),
  ]).then(async (v) => {
    if (v === 'students') return go('students');
    const x = list.find((y) => y.id === v);
    if (!x || x.id === active || !(await switchTo(x.id))) return;
    toast(T('s.switched', { name: x.name }));
    go('');
    document.querySelector<HTMLElement>('.home-who .slot-banner, #teacher-strip .slot-banner')?.focus();
  });
}

// ---------------------------------------------------------------- the list

async function renderList(root: HTMLElement, go: Go): Promise<void> {
  const store = slots();
  const last = new Map<string, ClassRecord | undefined>();
  await Promise.all(store.list.map(async (x) => last.set(x.id, (await classesOf(x.id))[0])));
  const redraw = (): void => {
    renderStrip();
    void renderStudents(root, go);
  };
  const note = h('p', { class: 'muted small students-copied' }, copyNote());
  const reminder = await copyReminder(() => void (note.textContent = copyNote()));
  const on = classNow();
  const row = (x: SlotMeta): HTMLElement => {
    const active = x.id === store.active;
    const l = last.get(x.id);
    return h(
      'li',
      { class: 'slot-row' + (active ? ' active' : ''), 'data-slot': x.id },
      h(
        'div',
        { class: 'slot-info' },
        h('b', { class: 'slot-name' }, x.name, x.id === ME ? h('span', { class: 'muted small' }, ` (${t('slots.me')})`) : null),
        active ? h('span', { class: 'chip chip-class slot-active' }, T('s.on_now')) : null,
        h('p', { class: 'small muted' }, t('slots.meta', { date: fmtDate(x.lastPlayed), n: x.chapter, w: x.words })),
        h('p', { class: 'small muted slot-last' }, l ? T('s.last', { date: fmtDay(l.startedAt, getLang()) }) : T('s.none_yet')),
      ),
      h(
        'div',
        { class: 'row slot-actions' },
        on?.slot === x.id
          ? button('■ ' + T('c.end'), () => void finishClass(go), 'btn btn-primary btn-small slot-class-end')
          : button('▶ ' + T('c.start'), () => void startFor(go, x), 'btn btn-primary btn-small slot-class'),
        active
          ? null
          : button(t('slots.switch'), async () => {
              if (!(await switchTo(x.id))) return;
              toast(T('s.switched', { name: x.name }));
              redraw();
            }, 'btn btn-small slot-switch'),
        button('📄 ' + T('s.records'), () => go(`students/${x.id}`), 'btn btn-small slot-records'),
      ),
    );
  };
  mount(
    root,
    h(
      'div',
      { class: 'screen students' },
      topBar('👥 ' + T('s.title'), () => go('')),
      h('p', { class: 'lead' }, T('s.lead')),
      reminder,
      h('ul', { class: 'slot-list' }, store.list.map(row)),
      button('＋ ' + T('s.add'), () => void addStudent(redraw), 'btn btn-primary btn-wide slot-new'),
      h(
        'section',
        { class: 'card-box stack students-more' },
        h(
          'div',
          { class: 'row' },
          button('💾 ' + t('slots.plug_in'), async () => {
            const file = await pickCard();
            if (file) await plugIn(file, redraw);
          }, 'btn btn-small slot-plug'),
          button('📥 ' + T('x.open_file'), () => void openClassFile(root, go), 'btn btn-small class-file-in'),
          button('⬇️ ' + T('s.backup'), () => void saveCopy().then((ok) => ok && redraw()), 'btn btn-small students-copy'),
          button('⬆️ ' + T('s.restore'), () => void openCopy(redraw), 'btn btn-small students-load'),
        ),
        note,
      ),
    ),
  );
}

/** Save the copy of everyone. False: the share sheet was closed, so there is no copy. */
async function saveCopy(): Promise<boolean> {
  const c = await makeCopy();
  const res = await shareOrDownload(`katakata-students_${c.savedAt.slice(0, 10)}.json`, JSON.stringify(c), 'application/json');
  if (res === 'cancelled') return false;
  await noteCopied(c);
  if (res === 'downloaded') toast(t('card.saved'));
  return true;
}
const copyNote = (): string => [T('s.backup_note'), lastCopy(copyMark(), getLang())].filter(Boolean).join(' ');
/** The reminder that some classes are in no saved copy yet; nothing when all are, or on a device without students. */
async function copyReminder(saved?: () => void): Promise<HTMLElement | null> {
  const n = await classesNotCopied();
  return n ? copyCard({ n, ui: getLang(), save: () => saveCopy().then((ok) => (ok && saved?.(), ok)) }) : null;
}
async function openCopy(redraw: () => void): Promise<void> {
  const [f] = await pickFile('.json,application/json');
  if (!f) return;
  const c = readCopy(await f.text());
  if (!c) return toast(T('s.bad_file'));
  const n = await loadCopy(c);
  toast(T('s.restored', { n }));
  redraw();
}

/** Name, language and first chapter of a new student. */
function addStudent(done: () => void, then?: (m: SlotMeta) => Promise<void>): Promise<void> {
  const l = getLang();
  const open = COURSES.filter((c) => courseAvailable(c.id));
  let course: Course = DEFAULT_COURSE;
  const name = h('input', { class: 'input', type: 'text', maxlength: 40, autocomplete: 'off', id: 'new-student-name' }) as HTMLInputElement;
  const start = h('select', { class: 'input', id: 'new-student-start' }) as HTMLSelectElement;
  const fill = (): void =>
    start.replaceChildren(...courseContent(course).chapters.map((c) => h('option', { value: String(c.chapter) }, `${t('common.chapter', { n: c.chapter })} · ${c.title.ms}${support(c.title, l) ? ` (${support(c.title, l)})` : ''}`)));
  fill();
  return sheet((close) => {
    const save = button(T('s.save'), () => (name.value.trim() ? close('ok') : name.focus()), 'btn btn-primary btn-wide new-student-save');
    name.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter') return;
      e.preventDefault(); // or the same key would press «Add a student», which has the focus again once the sheet is gone
      save.click();
    });
    const seg = h('div', { class: 'seg', role: 'radiogroup', 'aria-label': T('s.learning') });
    const draw = (): void =>
      seg.replaceChildren(
        ...open.map((c) =>
          h('button', { class: 'seg-btn' + (c.id === course ? ' on' : ''), type: 'button', role: 'radio', 'aria-checked': String(c.id === course), 'data-course': c.id, onclick: () => ((course = c.id), draw(), fill()) }, T(`l.${c.id}` as StringKey)),
        ),
      );
    draw();
    return [
      h('h2', { class: 'h3' }, T('s.add')),
      h('label', { class: 'field', for: 'new-student-name' }, h('span', null, T('s.name')), name),
      h('div', { class: 'field' }, h('span', null, T('s.learning')), seg),
      h('label', { class: 'field', for: 'new-student-start' }, h('span', null, T('s.start_at')), start),
      h('div', { class: 'stack' }, save, button(T('s.cancel'), () => close(null), 'btn btn-ghost btn-wide')),
    ];
  }).then(async (v) => {
    if (v !== 'ok') return;
    const m = await createSlot(name.value, course, Number(start.value) || 1);
    await then?.(m);
    done();
  });
}

// ---------------------------------------------------------------- a student

let wanted: { lang?: Lang; detail: boolean } = { detail: false };
/** Brief or detailed, the language of the report, and the two files. `make` builds the report; `show` puts it on screen. */
function reportPanel(make: (lang: Lang, detail: boolean) => ReportDoc, file: (ext: string) => string, extra: Array<HTMLElement | null> = []): HTMLElement {
  const view = h('div', { class: 'report-view card-box' });
  const bar = h('div', { class: 'stack report-bar' });
  const lang = (): Lang => wanted.lang ?? getLang();
  const seg = <V extends string>(label: string, all: Array<[V, string]>, now: V, set: (v: V) => void, cls: string): HTMLElement =>
    h(
      'div',
      { class: `seg ${cls}`, role: 'radiogroup', 'aria-label': label },
      all.map(([v, text]) => h('button', { class: 'seg-btn' + (v === now ? ' on' : ''), type: 'button', role: 'radio', 'aria-checked': String(v === now), 'data-v': v, onclick: () => (set(v), draw(), bar.querySelector<HTMLElement>(`.${cls} [data-v="${v}"]`)?.focus()) }, text)),
    );
  const save = async (as: 'pdf' | 'xlsx'): Promise<void> => {
    toast(T('c.making'));
    try {
      const doc = make(lang(), wanted.detail);
      const f = await reportFile(doc, wanted.detail, as);
      const res = await shareOrDownload(file(as), f.bytes, f.mime);
      if (res === 'downloaded') toast(t('card.report_saved'));
    } catch (e) {
      console.warn(e);
      toast(T('c.failed'));
    }
  };
  const draw = (): void => {
    bar.replaceChildren(
      h('div', { class: 'row' }, seg(T('r.brief'), [['brief', T('r.brief')], ['detailed', T('r.detailed')]], wanted.detail ? 'detailed' : 'brief', (v) => (wanted.detail = v === 'detailed'), 'report-size')),
      h('div', { class: 'row' }, h('span', { class: 'small muted' }, T('c.report_lang')), seg(T('c.report_lang'), LANGS.map((l): [Lang, string] => [l.id, l.label]), lang(), (v) => (wanted.lang = v), 'report-lang')),
      h('div', { class: 'row' }, button('📄 ' + T('c.pdf'), () => void save('pdf'), 'btn btn-primary report-pdf'), button('📊 ' + T('c.excel'), () => void save('xlsx'), 'btn btn-primary report-xlsx'), ...extra),
    );
    view.replaceChildren(reportEl(make(lang(), wanted.detail)));
  };
  draw();
  return h('section', { class: 'stack report-panel' }, bar, view);
}

async function renderStudent(root: HTMLElement, go: Go, x: SlotMeta): Promise<void> {
  const [s, classes] = await Promise.all([slotState(x.id), classesOf(x.id)]);
  if (!s) return go('students');
  const l = getLang();
  const active = x.id === slots().active;
  mount(
    root,
    h(
      'div',
      { class: 'screen students student-page' },
      topBar('👤 ' + x.name, () => go('students')),
      h(
        'div',
        { class: 'row' },
        classNow()?.slot === x.id ? button('■ ' + T('c.end'), () => void finishClass(go), 'btn btn-primary slot-class-end') : button('▶ ' + T('c.start'), () => void startFor(go, x), 'btn btn-primary slot-class'),
        x.id === ME ? null : button('✏️ ' + T('s.rename'), () => void rename(x, () => go(`students/${x.id}`)), 'btn btn-small slot-rename'),
        button('💾 ' + t('card.save'), () => void saveCard(s), 'btn btn-small slot-card'),
        button('📄 ' + t('card.report'), () => void saveReport(s), 'btn btn-small slot-report'),
        x.id === ME || active
          ? null
          : button('🗑 ' + T('s.delete'), async () => {
              if (!(await confirmDialog(T('s.delete_ask', { name: x.name, n: classes.length }), T('s.delete'), T('s.cancel'), true))) return;
              if (await deleteSlot(x.id)) await dropClasses(x.id);
              go('students');
            }, 'btn btn-small btn-danger-ghost slot-delete'),
      ),
      h('h2', null, T('r.classes')),
      classes.length
        ? h(
            'ul',
            { class: 'class-list' },
            classes.map((r) => {
              const n = totals([r]);
              return h(
                'li',
                null,
                h(
                  'button',
                  { class: 'list-item class-item', type: 'button', 'data-class': r.id, onclick: () => go(`students/${x.id}/${r.id}`) },
                  h('span', { class: 'li-title' }, `${fmtDay(r.startedAt, l)} · ${T('r.min', { n: r.minutes })}`),
                  h('span', { class: 'small muted' }, [r.app === 'hanashishou' ? OTHER : '', [...new Set(r.activities.map((a) => pick(a.title, l)))].slice(0, 3).join('; '), n.asked ? `${n.right}/${n.asked}` : ''].filter(Boolean).join(' · ')),
                ),
              );
            }),
          )
        : h('p', { class: 'muted' }, T('c.empty')),
      classes.some((r) => totals([r]).asked) ? homework(x, classes, new Date().toISOString()) : null,
      h('h2', null, T('r.progress')),
      reportPanel((lang, detail) => studentProgress({ state: s, name: x.name, lang, detail, classes }), (ext) => reportFilename('progress-report', safeName(x.name), new Date().toISOString(), ext)),
    ),
  );
}

async function rename(x: SlotMeta, done: () => void): Promise<void> {
  const name = h('input', { class: 'input', type: 'text', maxlength: 40, value: x.name, id: 'student-name' }) as HTMLInputElement;
  const v = await sheet((close) => [
    h('h2', { class: 'h3' }, T('s.rename')),
    h('label', { class: 'field', for: 'student-name' }, h('span', null, T('s.name')), name),
    h('div', { class: 'row' }, button(T('s.cancel'), () => close(null), 'btn btn-ghost'), button(T('s.save'), () => close('ok'), 'btn btn-primary student-name-save')),
  ]);
  if (v !== 'ok' || !name.value.trim()) return;
  await renameSlot(x.id, name.value);
  renderStrip();
  done();
}

// ---------------------------------------------------------------- one class

async function renderClassPage(root: HTMLElement, go: Go, x: SlotMeta, id: string): Promise<void> {
  const r = (await classesOf(x.id)).find((y) => y.id === id);
  if (!r) return go(`students/${x.id}`);
  let saving: Promise<void> = Promise.resolve();
  const reminder = h('div', { class: 'copy-slot' });
  const remind = async (): Promise<void> => {
    await saving;
    reminder.replaceChildren(...[await copyReminder()].filter((e) => e !== null));
  };
  await remind();
  const area = (key: 'note' | 'next', label: StringKey, ph: StringKey): HTMLElement => {
    const box = h('textarea', { class: 'input', rows: 2, maxlength: 1000, placeholder: T(ph), id: `class-${key}` }) as HTMLTextAreaElement;
    box.value = r[key] ?? '';
    // Kept as it is typed: a teacher closes the app right after a class.
    box.addEventListener('input', () => {
      const v = box.value.trim();
      if (v) r[key] = v;
      else delete r[key];
      saving = saveClass(x.id, r);
    });
    box.addEventListener('change', () => {
      redrawReport();
      void remind(); // a note added after the copy is not in it
    });
    return h('label', { class: 'field', for: `class-${key}` }, h('span', null, T(label)), box);
  };
  const make = (lang: Lang, detail: boolean): ReportDoc => classDoc({ record: r, student: x.name, lang, detail });
  const holder = h('div', null);
  const redrawReport = (): void =>
    holder.replaceChildren(reportPanel(make, (ext) => reportFilename('class-report', safeName(x.name), r.startedAt, ext)));
  redrawReport();
  mount(
    root,
    h(
      'div',
      { class: 'screen students class-page' },
      topBar(`${x.name} · ${fmtDay(r.startedAt, getLang())}`, () => go(`students/${x.id}`)),
      h('div', { class: 'card-box stack class-notes' }, area('note', 'r.note', 'c.note_ph'), area('next', 'r.next', 'c.next_ph')),
      reminder,
      holder,
      totals([r]).asked ? homework(x, [r], r.startedAt) : null,
      r.app === 'katakata'
        ? h(
            'section',
            { class: 'card-box stack class-send' },
            h('div', { class: 'row' }, button('↗ ' + T('x.send', { app: OTHER }), () => void sendOver(r), 'btn class-send-link'), button('📥 ' + T('x.file'), () => void saveClassFile(r), 'btn btn-small class-send-file')),
            h('p', { class: 'muted small' }, T('x.help', { app: 'Kata-Kata' })),
          )
        : null,
      slots().list.length > 1 ? button('⇄ ' + T('c.move'), () => void moveClass(go, x, r), 'btn btn-small class-move') : null,
      button('🗑 ' + T('c.delete'), async () => {
        if (!(await confirmDialog(T('c.delete_ask'), T('c.delete'), T('s.cancel'), true))) return;
        await deleteClass(x.id, r.id);
        go(`students/${x.id}`);
      }, 'btn btn-small btn-danger-ghost class-delete'),
    ),
  );
}

/** 📝 A homework set from the mistakes of some classes: a worksheet, or a link the student opens on their own phone. */
function homework(x: SlotMeta, records: ClassRecord[], iso: string): HTMLElement {
  return h(
    'div',
    { class: 'card-box class-homework' },
    homeworkPanel({
      records,
      student: x.name,
      ui: wanted.lang ?? getLang(),
      base: location.origin + location.pathname,
      file: reportFilename('homework', safeName(x.name), iso, 'pdf'),
      deliver: (name, body, mime) => void shareOrDownload(name, body, mime),
      open: (hash) => void (location.hash = hash),
    }),
  );
}
/** «#/homework?d=…»: a set on the student's own device. The set stays in the address, so a reload starts it again; it holds no name. */
export async function renderHomework(root: HTMLElement, go: Go, packed: string): Promise<void> {
  const set = await unpackHomework(packed);
  if (!set) return void mount(root, h('div', { class: 'screen' }, topBar(T('h.title'), () => go('')), h('p', { class: 'card-box', role: 'status' }, T('h.bad'))));
  classActivity({ kind: 'review', ref: 'homework', title: { en: tr('en', 'h.title'), ja: tr('ja', 'h.title'), ms: tr('ms', 'h.title') } });
  const share = (text: string): void => {
    const copy = (): void => void navigator.clipboard?.writeText(text).then(() => toast(tr(set.ui, 'h.copied_text')));
    if (navigator.share) navigator.share({ text }).catch((e: DOMException) => e.name !== 'AbortError' && copy());
    else copy();
  };
  mount(root, h('div', { class: 'screen homework' }, topBar(tr(set.ui, 'h.title'), () => go('')), homeworkEl(set, { say: (text) => void speak(text, { lang: set.lang }), share })));
}

/** A class that went to the wrong student goes to the right one, and so do the next ones from the other app. */
async function moveClass(go: Go, from: SlotMeta, r: ClassRecord): Promise<void> {
  const to = await sheet((close) => [
    h('h2', { class: 'h3' }, T('x.whose')),
    h('div', { class: 'stack' }, slots().list.filter((y) => y.id !== from.id).map((y) => button(y.name, () => close(y.id), 'btn btn-wide class-move-to')), button(T('s.cancel'), () => close(null), 'btn btn-ghost btn-wide')),
  ]);
  const target = slots().list.find((y) => y.id === to);
  if (!target) return;
  if (r.app !== 'katakata') await setSid(target.id, r.sid);
  await addClasses(target.id, [r]);
  await deleteClass(from.id, r.id);
  toast(T('x.added', { name: target.name }));
  go(`students/${target.id}/${r.id}`);
}

/** Open Hanashishou with this class after the # of its address, which stays in the browser. */
async function sendOver(r: ClassRecord): Promise<void> {
  // The tab is opened at once, while the press still counts for the browser; the address follows when the class is packed.
  const w = window.open('', '_blank');
  const url = `${HANASHISHOU_URL}#/class-in?d=${await packRecords([r])}`;
  if (w) {
    w.opener = null;
    w.location.replace(url);
  } else location.href = url;
}
async function saveClassFile(r: ClassRecord): Promise<void> {
  const res = await shareOrDownload(`class_${r.startedAt.slice(0, 10)}.json`, JSON.stringify(bundle([r])), 'application/json');
  if (res === 'downloaded') toast(t('card.saved'));
}

// ---------------------------------------------------------------- a class from Hanashishou

async function openClassFile(root: HTMLElement, go: Go): Promise<void> {
  const [f] = await pickFile('.json,application/json');
  if (!f) return;
  await receive(root, go, readBundle(await f.text()));
}

/** Classes that came by link or file: they go to the student who had one from the other app before, or the teacher says whose they are. */
export async function receive(root: HTMLElement, go: Go, records: ClassRecord[]): Promise<void> {
  await loadSlots();
  if (!records.length) {
    toast(T('s.bad_file'));
    return go('students');
  }
  const sid = records[0].sid;
  const give = async (x: SlotMeta): Promise<void> => {
    if (sid) await setSid(x.id, sid);
    await addClasses(x.id, records);
    toast(T('x.added', { name: x.name }));
    go(records.length === 1 ? `students/${x.id}/${records[0].id}` : `students/${x.id}`);
  };
  const known = sid ? slots().list.find((x) => x.sid === sid) : undefined;
  if (known) return give(known);
  const r = records[0];
  const app = r.app === 'hanashishou' ? OTHER : 'Kata-Kata';
  mount(
    root,
    h(
      'div',
      { class: 'screen students class-in' },
      topBar('📥 ' + (records.length > 1 ? T('x.arrived_n', { n: records.length, app }) : T('x.arrived', { app })), () => go('students')),
      h('p', { class: 'lead' }, `${fmtDay(r.startedAt, getLang())} · ${T('r.min', { n: r.minutes })} · ${T(`l.${r.lang}` as StringKey)}`),
      h('h2', null, T('x.whose')),
      h('div', { class: 'stack' }, slots().list.map((x) => button(T('x.add_to', { name: x.name }), () => void give(x), 'btn btn-wide class-in-add')), button('＋ ' + T('x.new'), () => void addStudent(() => undefined, give), 'btn btn-ghost btn-wide class-in-new')),
      h('p', { class: 'muted small' }, T('x.help', { app })),
    ),
  );
}
