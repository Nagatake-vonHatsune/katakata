// A copy of every student on the device in one file, for the teacher to keep (a browser can clear its storage), and to move to another device.
import { markOf, notCopied, withLoaded, type CopyMark, type StudentClasses } from '../classrecord/copied';
import { cleanRecords } from '../classrecord/format';
import { addClasses, classesOf } from './classlog';
import * as db from './db';
import { addSlot, ME, setSid, slots, slotState, updateSlot } from './slots';
import type { AppState } from './types';
import type { ClassRecord } from '../classrecord/format';

export const COPY_KIND = 'katakata-students';

interface CopyStudent {
  id: string;
  sid?: string;
  state: AppState;
  classes: ClassRecord[];
}
export interface StudentsCopy {
  kind: typeof COPY_KIND;
  v: 1;
  savedAt: string;
  students: CopyStudent[];
}

export async function makeCopy(now = new Date()): Promise<StudentsCopy> {
  const students: CopyStudent[] = [];
  for (const m of slots().list) {
    const state = await slotState(m.id);
    if (state) students.push({ id: m.id, ...(m.sid ? { sid: m.sid } : {}), state, classes: await classesOf(m.id) });
  }
  return { kind: COPY_KIND, v: 1, savedAt: now.toISOString(), students };
}

export function readCopy(text: string): StudentsCopy | null {
  try {
    const x = JSON.parse(text) as StudentsCopy;
    if (!x || x.kind !== COPY_KIND || !Array.isArray(x.students)) return null;
    const students = x.students.filter((s) => s && typeof s.id === 'string' && s.state && typeof s.state === 'object' && typeof (s.state as AppState).srs === 'object');
    return { ...x, students: students.map((s) => ({ ...s, classes: cleanRecords(s.classes) })) };
  } catch {
    return null;
  }
}

/** Put a copy in: a student who is here already gets what the copy has more of (nothing is lost on either side), the others are added. */
export async function loadCopy(c: StudentsCopy): Promise<number> {
  const inFile: StudentClasses = [];
  for (const s of c.students) {
    const here = slots().list.find((x) => (s.id === ME ? x.id === ME : x.id === s.id || (!!s.sid && x.sid === s.sid)));
    let id = here?.id;
    if (id) await updateSlot(id, s.state, 'merge');
    else id = (await addSlot(s.state, s.id)).id;
    if (s.sid && !here?.sid) await setSid(id, s.sid);
    if (s.classes.length) await addClasses(id, s.classes);
    inFile.push({ id, classes: s.classes });
  }
  await setMark(withLoaded(mark, inFile));
  return c.students.length;
}

// ---------- the reminder after a class: which classes are in no saved copy yet (src/classrecord/copied.ts) ----------

const MARK = 'students-copied';
let mark: CopyMark | undefined;
/** At the start of the app. */
export async function loadCopyMark(): Promise<void> {
  mark = await db.get<CopyMark>(MARK).catch(() => undefined);
}
async function setMark(m: CopyMark): Promise<void> {
  mark = m;
  await db.set(MARK, m);
}
export const copyMark = (): CopyMark | undefined => mark;
export const hasStudents = (): boolean => slots().list.some((x) => x.id !== ME);
/** The copy was saved (or shared): its classes are safe. */
export const noteCopied = (c: StudentsCopy): Promise<void> => setMark(markOf(c.students, c.savedAt));
/** How many classes no saved copy holds; none on a device without students. */
export async function classesNotCopied(): Promise<number> {
  if (!hasStudents()) return 0;
  return notCopied(mark, await Promise.all(slots().list.map(async (x) => ({ id: x.id, classes: await classesOf(x.id) }))), 'katakata');
}
