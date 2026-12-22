// Teacher material (Guru) check, run by npm run content:check (tools/check-content.mjs) and the unit tests.
//
// content/guru/<lang>/cNN.json holds one chapter's classroom material, ported from Cikgu Sensai (frozen 30 Nov 2026) in the
// format content/schema/guru.schema.json. This file checks, for every Guru file:
// - the schema, the file name (cNN = chapter, id gNN) and that a Kelas pack exists for the chapter;
// - links: every card, frame, grammar point and ledger row it names exists, at or before the chapter; every plan step's `ref`
//   names a component of the file; component IDs are unique;
// - time: each block's steps run back to back from minute 0 to its 45 minutes (the fast course's steps too);
// - the conversation: filling the gapped version with gap_key gives the model, line by line;
// - Malay: every Malay string passes the shared stage rules (content/rules/) at the chapter, with every check blocking
//   (affix, Malaysian form, register, ledger placement, ledger gap), as for Stage 2 Kelas packs. Malay is a field named `ms`,
//   an entry of `gap_key`, or a «…» span in any other string; ‹…› marks a root or standard form named in a card note (only the
//   Malaysian-form check applies). The Guru text of chapter N is checked after the core packs of chapters 1 to N (Kelas, then
//   Dunia, as the guard orders them), so the register check sees what the course taught by then; it is its own unit and
//   never counts as teaching for anything else;
// - unmarked Malay: a ledger word outside «…» in an English or Japanese string fails, so Malay cannot slip past the checks
//   (product names and English homographs are listed below).
// Japanese is a draft until a file's ja_review is "reviewed"; the Guru screen says so.

import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv from 'ajv';
import { Checker, loadLedger, tokens } from './stage-rules.mjs';
import { guardChapter, packSegments } from './affix-guard.mjs';
import { loadKataKata, resolvePointer } from './concepts-check.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
export const GURU_DIR = join(ROOT, 'content', 'guru');

export const TARGET = /«([^«»‹›]+)»/g;
export const MENTION = /‹([^«»‹›]+)›/g;

// Product and screen names written in English text without marks (they are names, not Malay teaching).
const PRODUCT_NAMES = ['Kata-Kata', 'Sedia Kelas', 'Tanya Cikgu', 'Cikgu Sensai', 'Susun Ayat', 'Kad Kata', 'Cari Benda', 'Nombor & Masa', 'Sudah & Selalu', 'Lebih & Paling', 'Sebab & Kalau', 'Warna & Saiz', 'Dunia', 'Jambatan', 'Laju', 'Kelas', 'Hanashishou', 'Guru', 'Kamus Dewan'];
// English (or romanised Japanese) words spelt like a ledger entry; Cikgu Sensai's ENGLISH_HOMOGRAPHS plus the ones these files use.
export const ENGLISH_HOMOGRAPHS = new Set(
  ('zip main oh pun best bank hotel menu fail golf set unit april september november hospital internet kilometer pen tin batik ' +
    'bernama label badminton travel hiking deadline slot mamak ' +
    'formal digit idea a b c d e i k l o r u ng kh aa am pm ok per cafe platform hall town radio had data panel tracking neutral minimum yoga').split(' '),
);

/** content/guru/mentions.json: every ‹…› term with its source (Cikgu Sensai's malay-mentions.json rule). */
export function loadMentions(dir = GURU_DIR) {
  const f = join(dir, 'mentions.json');
  return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')).mentions : {};
}

function walk(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith('.json') ? [p] : [];
  });
}

/** Every Guru file on disk, parsed, with `_file` (repo-relative path). */
function loadAll(dir) {
  return walk(dir)
    .filter((f) => basename(f) !== 'mentions.json')
    .sort()
    .map((f) => ({ ...JSON.parse(readFileSync(f, 'utf8')), _file: relative(ROOT, f) }));
}
/** The chapter files (content/guru/<lang>/cNN.json). */
export function loadGuruFiles(dir = GURU_DIR) {
  return loadAll(dir).filter((g) => g.schema !== STAGE_SCHEMA);
}
/** The stage files (content/guru/<lang>/stageN.json): a stage's review, test and record, shown after its last chapter. */
export function loadStageFiles(dir = GURU_DIR) {
  return loadAll(dir).filter((g) => g.schema === STAGE_SCHEMA);
}
export const STAGE_SCHEMA = 'katakata.guru.stage/1';

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);

/**
 * Every string in a Guru file with its JSON path, its role and how the checker reads it.
 * role: 'ms' (whole string Malay), 'prose' (Malay only inside «» / ‹›), 'name' (speaker or label: not checked).
 * kind/field for the stage checker: test items are 'test' (prompt or answer_key); everything else is 'model'.
 */
export function guruStrings(g) {
  const out = [];
  const visit = (v, path, ctx) => {
    if (typeof v === 'string') {
      const keyName = path[path.length - 1];
      const parent = path[path.length - 2];
      let role = 'prose';
      if (keyName === 'ms' || parent === 'gap_key' || parent === 'examples' || keyName === 'a' && ctx.qa || keyName === 'b' && ctx.qa || keyName === 'read' && ctx.test || keyName === 'model' && ctx.write) role = 'ms';
      if (keyName === 'speaker' || keyName === 'label' || keyName === 'id' || keyName === 'card' || keyName === 'frame' || keyName === 'ref' ||
          keyName === 'type' || keyName === 'sub_type' || keyName === 'block' || keyName === 'schema' || keyName === 'lang' || keyName === 'status' ||
          keyName === 'ja_review' || keyName === 'route' || parent === 'source' || parent === 'files' || parent === 'cards' || parent === 'core' || parent === 'frames' ||
          parent === 'points' || parent === 'ledger' || keyName === 'where') role = 'name';
      if (path[0] === 'source') role = 'name';
      let kind = 'model';
      let field;
      if (ctx.test) {
        kind = 'test';
        field = keyName === 'answer' ? 'answer_key' : 'prompt';
      }
      out.push({ path: path.join('.'), text: v, role, kind, field, ja: keyName === 'ja' || (parent === 'ja' && path[0] !== 'source') });
      return;
    }
    if (Array.isArray(v)) return v.forEach((x, i) => visit(x, [...path, i], ctx));
    if (isObj(v)) {
      for (const [k, x] of Object.entries(v)) {
        if (k.startsWith('_')) continue;
        const next = { ...ctx };
        if (k === 'qa') next.qa = true;
        if (k === 'items' && (path[0] === 'tests' || path[0] === 'test')) next.test = true;
        if (k === 'write' || k === 'tasks' && path[0] === 'writing') next.write = true;
        visit(x, [...path, k], next);
      }
    }
  };
  visit(g, [], {});
  return out;
}

/** The Malay spans of one string: [{text, mention}] ('ms' role: the whole string). */
export function malaySpans(s) {
  if (s.role === 'name') return [];
  if (s.role === 'ms') return [{ text: s.text, mention: false }];
  return [...[...s.text.matchAll(TARGET)].map((m) => ({ text: m[1], mention: false })), ...[...s.text.matchAll(MENTION)].map((m) => ({ text: m[1], mention: true }))];
}

/** Text of a prose string outside «…» and ‹…›, with product names and IDs taken out: what must not contain Malay. */
export function unmarked(text) {
  let t = text.replace(TARGET, ' ').replace(MENTION, ' ');
  t = t.replace(/\b(?:ms|L)-[A-Za-z0-9-]+/g, ' ').replace(/\b[cxg]\d\d\b/g, ' ');
  for (const n of PRODUCT_NAMES) t = t.split(n).join(' ');
  return t;
}

/** Component IDs a plan step may name. */
export function componentIds(g) {
  const ids = [];
  for (const k of ['opener', 'grammar', 'examples', 'fast']) if (g[k]?.id) ids.push(g[k].id);
  for (const k of ['drills', 'conversations', 'listening', 'reading', 'writing', 'review', 'tasks', 'culture', 'tests', 'skills']) for (const c of g[k] ?? []) ids.push(c.id);
  for (const n of g.grammar?.notes ?? []) ids.push(n.id);
  return ids;
}

function checkSteps(steps, minutes, where, errors) {
  let at = 0;
  for (const s of steps) {
    if (s.from !== at) errors.push(`${where}: step ${s.from}–${s.to} should start at minute ${at}`);
    if (s.to <= s.from) errors.push(`${where}: step ${s.from}–${s.to} ends before it starts`);
    at = s.to;
  }
  if (at !== minutes) errors.push(`${where}: steps end at minute ${at}, not ${minutes}`);
}

const fill = (line, answers) => line.replace(/___/g, () => answers.shift() ?? '___');

/**
 * Check every Malay string of one Guru or stage file at chapter N, after the core packs of chapters 1 to N, with every check
 * blocking (affix, Malaysian form, register, ledger placement, ledger gap), and that Malay is marked and every mention has a
 * source. Returns the Malay segments (their count is reported).
 */
function checkMalay(g, N, unit, at, ctx, errors) {
  const { checker, mentions, ledgerWords, core } = ctx;
  const segs = [];
  for (const s of guruStrings(g)) {
    for (const span of malaySpans(s)) {
      if (span.mention && !(span.text in mentions)) errors.push(`${at}: ${s.path}: ‹${span.text}› is not listed with a source in content/guru/mentions.json`);
      segs.push({ unit, chapter: N, source: `${at}#${s.path}`, text: span.text, source_text: s.text, kind: span.mention ? 'mention' : s.kind, field: s.field });
    }
    if (s.role === 'prose') {
      const words = tokens(unmarked(s.text)).filter((w) => ledgerWords.has(w) && !ENGLISH_HOMOGRAPHS.has(w) && !checker.proper.has(w));
      if (words.length) errors.push(`${at}: ${s.path}: Malay outside «…»: ${[...new Set(words)].join(', ')} in "${s.text}"`);
    }
    if (/[«»‹›]/.test(s.text.replace(TARGET, '').replace(MENTION, ''))) errors.push(`${at}: ${s.path}: unbalanced «» or ‹› in "${s.text}"`);
  }
  const before = core.filter((p) => guardChapter(p) <= N).flatMap(packSegments);
  const r = checker.inspect([...before, ...segs]);
  for (const e of [...Object.values(r.violations), ...Object.values(r.ledger_gaps)].filter((v) => v.unit === unit))
    for (const ev of e.evidence) errors.push(`${at}: ${e.check} «${e.term}» in «${ev.text}» (${ev.source.split('#')[1]}): ${e.reasons.join(' ')}`);
  return segs;
}

/**
 * Check every Guru file. `packs`: the validated content packs (tools/check-content.mjs). Returns {errors, files}.
 * @param {any[]} packs
 * @param {{files?: any[], stages?: any[], mentions?: Record<string, string>, checker?: Checker, ledger?: any[]}} [opts] `files` limits the check to
 *   those chapter files (and then no stage file is checked unless `stages` is given too)
 */
export function checkGuru(packs, opts = {}) {
  const errors = [];
  const schema = JSON.parse(readFileSync(join(ROOT, 'content', 'schema', 'guru.schema.json'), 'utf8'));
  const validate = new Ajv({ allErrors: true }).compile(schema);
  const files = opts.files ?? loadGuruFiles();
  const ledger = opts.ledger ?? loadLedger();
  const ledgerIds = new Set(ledger.map((r) => r.ID));
  const ledgerWords = new Set(
    ledger.filter((r) => r['Review status'] !== 'Retired').flatMap((r) => r.Malay.replace(/\([^)]*\)/g, '').split('/')).flatMap((f) => tokens(f)),
  );
  const checker = opts.checker ?? new Checker();
  const mentions = opts.mentions ?? loadMentions();
  const cards = new Map();
  for (const p of packs) for (const c of p.cards) cards.set(c.id, c);
  const frames = new Map();
  for (const p of packs.filter((x) => x.kind === 'kelas')) for (const f of p.frames ?? []) frames.set(f.id, p.chapter);
  const core = packs
    .filter((p) => p.kind !== 'stretch' && guardChapter(p) !== null)
    .sort((a, b) => guardChapter(a) - guardChapter(b) || (a.kind === 'kelas' ? -1 : 1) - (b.kind === 'kelas' ? -1 : 1));
  const ok = [];
  const seenChapters = new Set();
  let kataKata = null;

  for (const g of files) {
    const at = g._file;
    const { _file, ...data } = g;
    if (!validate(data)) {
      for (const e of validate.errors) errors.push(`${at}: schema ${e.instancePath || '/'} ${e.message}`);
      continue;
    }
    const N = g.chapter;
    const nn = String(N).padStart(2, '0');
    if (basename(at) !== `c${nn}.json`) errors.push(`${at}: chapter ${N} belongs in c${nn}.json`);
    if (g.id !== `g${nn}`) errors.push(`${at}: id must be g${nn}`);
    if (!at.split(/[\\/]/).includes(g.lang)) errors.push(`${at}: lang ${g.lang} must match its folder`);
    if (seenChapters.has(N)) errors.push(`${at}: a second Guru file for chapter ${N}`);
    seenChapters.add(N);
    if (!packs.some((p) => p.kind === 'kelas' && p.chapter === N)) errors.push(`${at}: no Kelas pack for chapter ${N}`);

    // Links
    const ids = componentIds(g);
    const dup = ids.filter((x, i) => ids.indexOf(x) !== i);
    for (const d of new Set(dup)) errors.push(`${at}: component id ${d} is used twice`);
    const pointIds = new Set((g.grammar?.points ?? []).map((p) => p.id));
    for (const p of g.grammar?.points ?? []) if (Number(p.id.slice(4, 6)) !== N) errors.push(`${at}: grammar point ${p.id} is not a chapter ${N} point`);
    // A point's on-screen drills (`drills`): each route must resolve to a live Kata-Kata page (the concepts pointer check's rules).
    for (const p of g.grammar?.points ?? []) {
      const routes = (p.drills ?? []).map((d) => d.route);
      if (new Set(routes).size !== routes.length) errors.push(`${at}: grammar point ${p.id} lists a drill route twice`);
      for (const d of p.drills ?? []) for (const why of resolvePointer(d.route, 'ms', (kataKata ??= loadKataKata(packs)), null)) errors.push(`${at}: grammar point ${p.id} drill ${why}`);
      // A Level 2 drill (#/sifat/ms/<part>/2, #/kala/ms/<part>/2, #/sambung/ms/<part>/2, #/banding/ms/<part>/2) only from the chapter that part's Level 2 opens at: earlier, the page is not open.
      for (const d of p.drills ?? []) {
        const m = /^#\/(sifat|kala|sambung|banding)\/ms\/([a-z]+)\/2$/.exec(d.route);
        const kk = (kataKata ??= loadKataKata(packs));
        const opens = m && kk[`${m[1]}L2Parts`]?.get(m[2]);
        const name = m && { sifat: 'Warna & Saiz', kala: 'Sudah & Selalu', sambung: 'Sebab & Kalau', banding: 'Lebih & Paling' }[m[1]];
        if (opens && N < opens) errors.push(`${at}: grammar point ${p.id} drill ${d.route}: ${name} Level 2 of "${m[2]}" opens at chapter ${opens}`);
      }
    }
    const walkRefs = (v, path) => {
      if (Array.isArray(v)) return v.forEach((x, i) => walkRefs(x, [...path, i]));
      if (!isObj(v)) return;
      for (const [k, x] of Object.entries(v)) {
        const here = [...path, k].join('.');
        const list = Array.isArray(x) ? x : [x];
        if (k === 'card' || (k === 'cards' && path[0] !== 'tasks') || k === 'core') {
          for (const id of list.filter((y) => typeof y === 'string')) {
            const c = cards.get(id);
            if (!c) errors.push(`${at}: ${here} card ${id} does not exist`);
            else if (typeof c.chapter !== 'number' || c.chapter > N) errors.push(`${at}: ${here} card ${id} is from chapter ${c.chapter}, after ${N}`);
          }
        }
        if (k === 'frame' || k === 'frames') {
          for (const id of list) {
            if (!frames.has(id)) errors.push(`${at}: ${here} frame ${id} does not exist`);
            else if (frames.get(id) > N) errors.push(`${at}: ${here} frame ${id} is from chapter ${frames.get(id)}, after ${N}`);
          }
        }
        if (k === 'points') {
          for (const id of list) if (typeof id === 'string' && !pointIds.has(id)) errors.push(`${at}: ${here} grammar point ${id} is not in grammar.points`);
        }
        if (k === 'ledger') for (const id of list) if (!ledgerIds.has(id)) errors.push(`${at}: ${here} ledger row ${id} does not exist`);
        if (k === 'ref' && !ids.includes(x)) errors.push(`${at}: ${here} names no component (${x})`);
        walkRefs(x, [...path, k]);
      }
    };
    walkRefs(g, []);

    // A review chapter names its stage (both ways) and the Kata-Kata review pack it is built on.
    if (g.kind === 'review') {
      const st = (opts.stages ?? (opts.files ? [] : loadStageFiles())).find((x) => x.id === g.stage);
      if (!g.stage) errors.push(`${at}: a review chapter must name its stage`);
      else if (opts.files && !opts.stages) {
        /* partial run: the stage file is not loaded */
      } else if (!st) errors.push(`${at}: stage ${g.stage} has no file`);
      else {
        if (st.after_chapter !== N) errors.push(`${at}: ${g.stage} is shown after chapter ${st.after_chapter}, not after this review chapter ${N}`);
        if (st.review_chapter?.chapter !== N) errors.push(`${at}: ${st.id} does not name chapter ${N} as its review chapter`);
        for (const id of st.review_chapter?.components ?? []) if (!(g.review ?? []).some((r) => r.id === id)) errors.push(`${at}: ${st.id} review component ${id} is not a review sheet of this chapter`);
        for (const r of g.review ?? []) if (!(st.review_chapter?.components ?? []).includes(r.id) && r.id !== 'opener') errors.push(`${at}: review sheet ${r.id} is not named by ${st.id}`);
      }
      const pack = packs.find((p) => p.kind === 'kelas' && p.chapter === N);
      const rp = g.review_pack;
      if (!rp) errors.push(`${at}: a review chapter needs review_pack`);
      else if (pack) {
        const want = {
          frames: (pack.frames ?? []).map((f) => f.id),
          lines: (pack.scenario?.lines ?? []).map((l) => l.id),
          cards: pack.sedia_kelas?.cards ?? [],
        };
        for (const k of Object.keys(want)) if (JSON.stringify(rp[k]) !== JSON.stringify(want[k])) errors.push(`${at}: review_pack.${k} does not match the Kelas pack of chapter ${N}`);
      }
    } else if (g.stage || g.review_pack) errors.push(`${at}: only a review chapter has stage and review_pack`);
    for (const b of g.plan.blocks) for (const x of b.steps) {
      if (x.stage) {
        const st = (opts.stages ?? loadStageFiles()).find((y) => y.id === x.stage);
        if (!st) errors.push(`${at}: plan block ${b.id} names stage ${x.stage}, which has no file`);
        else if (st.after_chapter !== N) errors.push(`${at}: plan block ${b.id} names ${x.stage}, which is not this chapter's stage`);
        if (x.stage && !x.stage_section) errors.push(`${at}: plan block ${b.id} step ${x.from} names a stage without a section`);
      }
    }

    // Time
    for (const b of g.plan.blocks) checkSteps(b.steps, b.minutes, `${at}: plan block ${b.id}`, errors);
    const blockIds = g.plan.blocks.map((b) => `${b.unit ? b.unit + ' ' : ''}${b.id}`);
    for (const d of new Set(blockIds.filter((x, i) => blockIds.indexOf(x) !== i))) errors.push(`${at}: plan block ${d} is listed twice`);
    const units = (g.plan.units ?? []).map((u) => u.id);
    const walkUnits = (v, path) => {
      if (Array.isArray(v)) return v.forEach((x, i) => walkUnits(x, [...path, i]));
      if (!isObj(v)) return;
      if (typeof v.unit === 'string' && !units.includes(v.unit)) errors.push(`${at}: ${path.join('.')} unit ${v.unit} is not in plan.units`);
      for (const [k, x] of Object.entries(v)) if (k !== 'units') walkUnits(x, [...path, k]);
    };
    walkUnits(g, []);
    if (g.fast) checkSteps(g.fast.steps, g.fast.minutes, `${at}: fast course`, errors);

    // Conversations: the gapped version filled from gap_key is the model.
    for (const c of g.conversations ?? []) {
    const answers = [...c.gap_key];
    const gaps = c.gapped.reduce((n, l) => n + (l.ms?.match(/___/g)?.length ?? 0), 0);
    if (gaps !== c.gap_key.length) errors.push(`${at}: ${c.id} has ${gaps} gaps but ${c.gap_key.length} gap_key entries`);
    if (c.gapped.length !== c.model.length) errors.push(`${at}: ${c.id} gapped has ${c.gapped.length} lines, the model ${c.model.length}`);
    else
      c.gapped.forEach((l, i) => {
        const m = c.model[i];
        if (l.ms === undefined || m.ms === undefined) return;
        const filled = fill(l.ms, answers);
        if (filled !== m.ms || l.speaker !== m.speaker) errors.push(`${at}: ${c.id} line ${i + 1}: filled «${filled}» is not the model «${m.ms}»`);
      });
    }

    // Malay
    const unit = `guru-c${nn}`;
    const segs = checkMalay(g, N, unit, at, { checker, mentions, ledgerWords, core }, errors);
    ok.push({ file: at, chapter: N, segments: segs.length });
  }
  // Stage files (content/guru/<lang>/stageN.json): the stage review, the stage test and the record.
  const stages = opts.stages ?? (opts.files ? [] : loadStageFiles());
  const stageSchema = JSON.parse(readFileSync(join(ROOT, 'content', 'schema', 'guru-stage.schema.json'), 'utf8'));
  const validateStage = new Ajv({ allErrors: true }).compile(stageSchema);
  const seenStages = new Set();
  for (const g of stages) {
    const at = g._file;
    const { _file, ...data } = g;
    if (!validateStage(data)) {
      for (const e of validateStage.errors) errors.push(`${at}: schema ${e.instancePath || '/'} ${e.message}`);
      continue;
    }
    const N = g.after_chapter;
    if (basename(at) !== `${g.id}.json`) errors.push(`${at}: stage ${g.stage} belongs in stage${g.stage}.json`);
    if (g.id !== `stage${g.stage}`) errors.push(`${at}: id must be stage${g.stage}`);
    if (!at.split(/[\\/]/).includes(g.lang)) errors.push(`${at}: lang ${g.lang} must match its folder`);
    if (seenStages.has(g.stage)) errors.push(`${at}: a second Guru file for stage ${g.stage}`);
    seenStages.add(g.stage);
    if (g.chapters[g.chapters.length - 1] !== N) errors.push(`${at}: the stage's last chapter ${g.chapters[g.chapters.length - 1]} is not after_chapter ${N}`);
    if (!g.chapters.every((c, i) => i === 0 || c === g.chapters[i - 1] + 1)) errors.push(`${at}: chapters must be consecutive`);
    for (const c of g.chapters) if (!packs.some((p) => p.kind === 'kelas' && p.chapter === c)) errors.push(`${at}: no Kelas pack for chapter ${c}`);
    const reviewCh = g.review_chapter?.chapter;
    if (!!g.review === !!g.review_chapter) errors.push(`${at}: exactly one of review and review_chapter is needed`);
    if (g.review_chapter) {
      if (reviewCh !== N) errors.push(`${at}: review_chapter ${reviewCh} is not after_chapter ${N}`);
      const rc = files.find((x) => x.chapter === reviewCh);
      if (!opts.files && !rc) errors.push(`${at}: review chapter ${reviewCh} has no Guru file`);
      else if (rc) {
        if (rc.stage !== g.id) errors.push(`${at}: chapter ${reviewCh} does not name ${g.id} in stage`);
        for (const id of g.review_chapter.components) if (!(rc.review ?? []).some((r) => r.id === id)) errors.push(`${at}: review component ${id} is not in chapter ${reviewCh}`);
      }
    }
    const test = g.test;
    const frameIds = new Set(frames.keys());
    // ids unique across the file; cards exist and are not from a later chapter; chapters named are in the stage
    const seen = new Set();
    const items = [];
    for (const v of test.versions) {
      for (const paper of v.papers) {
        if (paper.marks !== test.marks.section) errors.push(`${at}: paper ${paper.id} has ${paper.marks} marks, the section is ${test.marks.section}`);
        if (paper.minutes !== test.minutes[paper.sub_type]) errors.push(`${at}: paper ${paper.id} takes ${paper.minutes} minutes, test.minutes.${paper.sub_type} is ${test.minutes[paper.sub_type]}`);
        for (const part of paper.parts) {
          if (paper.sub_type === 'listening' && !part.script) errors.push(`${at}: ${paper.id} ${part.id} has no script`);
          for (const it of part.items) {
            if (seen.has(it.id)) errors.push(`${at}: item ${it.id} is used twice`);
            seen.add(it.id);
            if (it.id[0] !== v.id) errors.push(`${at}: item ${it.id} is in version ${v.id}`);
            if (it.id[2] !== paper.sub_type[0].toUpperCase()) errors.push(`${at}: item ${it.id} is not a ${paper.sub_type} item`);
            // an item may test an earlier chapter's skill in a stage task (Stage 2: the lost-property form uses chapters 3 and 4 words)
            for (const c of it.chapters) if (!g.chapters.includes(c) && c > N) errors.push(`${at}: item ${it.id} names chapter ${c}, after the stage`);
            for (const id of it.frames ?? []) {
              if (!frameIds.has(id)) errors.push(`${at}: item ${it.id} frame ${id} does not exist`);
              else if (frames.get(id) > N) errors.push(`${at}: item ${it.id} frame ${id} is from chapter ${frames.get(id)}, after ${N}`);
            }
            for (const id of it.cards ?? []) {
              const c = cards.get(id);
              if (!c) errors.push(`${at}: item ${it.id} card ${id} does not exist`);
              else if (typeof c.chapter !== 'number' || c.chapter > N) errors.push(`${at}: item ${it.id} card ${id} is from chapter ${c.chapter}, after ${N}`);
            }
            items.push({ v: v.id, paper: paper.sub_type, part, it });
          }
        }
        // listening, reading and writing papers add up to the section marks; speaking is the self-introduction and two cards
        const marks = paper.parts.flatMap((x) => x.items);
        if (paper.sub_type !== 'speaking') {
          const sum = marks.reduce((n, x) => n + x.marks, 0);
          if (sum !== paper.marks) errors.push(`${at}: ${paper.id} items add up to ${sum} marks, not ${paper.marks}`);
        } else {
          const intro = marks.find((x) => x.id.endsWith('-S1'));
          const cardMarks = marks.filter((x) => /-S2\./.test(x.id));
          // the examiner uses one card of each group: the cards flagged alike are alternatives (Stage 1: the compulsory card and one of the
          // others; Stage 2: one request card and one mishap card)
          const groups = new Map();
          for (const x of cardMarks) groups.set(x.compulsory ?? '', Math.max(groups.get(x.compulsory ?? '') ?? 0, x.marks));
          if (!intro || !groups.size || intro.marks + [...groups.values()].reduce((a, b) => a + b, 0) !== paper.marks)
            errors.push(`${at}: ${paper.id}: the self-introduction and one card of each group must add up to ${paper.marks} marks`);
        }
      }
    }
    if (test.pass.total > test.marks.total || test.pass.section > test.marks.section) errors.push(`${at}: the pass mark is higher than the marks`);
    if (test.marks.total !== test.marks.section * 4) errors.push(`${at}: total marks must be four sections of ${test.marks.section}`);
    // the versions are parallel: same sections, tasks and marks; every chapter of the stage is tested in each version, and each has one compulsory
    // comparison item and one compulsory card (chapter 6, comparing, in Stage 1)
    const [first, ...rest] = test.versions;
    const shape = (v) => v.papers.map((p) => p.parts.map((x) => x.items.map((i) => `${i.id.slice(2)}:${i.marks}:${i.compulsory ?? ''}`).join(' ')).join(' | ')).join(' || ');
    for (const v of rest) if (shape(v) !== shape(first)) errors.push(`${at}: version ${v.id} is not parallel to version ${first.id} (items, marks or the compulsory flags differ)`);
    for (const v of test.versions) {
      const mine = items.filter((x) => x.v === v.id);
      for (const c of g.chapters) if (c !== reviewCh && !mine.some((x) => x.it.chapters.includes(c))) errors.push(`${at}: version ${v.id} has no item for chapter ${c}`);
      const flagged = mine.filter((x) => x.it.compulsory);
      if (test.compulsory_kinds) {
        for (const k of test.compulsory_kinds) {
          const of = flagged.filter((x) => x.it.compulsory === k.kind);
          if (of.length !== k.items) errors.push(`${at}: version ${v.id} needs ${k.items} compulsory ${k.kind} cards, not ${of.length}`);
          for (const x of of) if (!x.it.chapters.includes(k.chapter)) errors.push(`${at}: compulsory item ${x.it.id} does not test chapter ${k.chapter}`);
        }
        for (const x of flagged) if (!test.compulsory_kinds.some((k) => k.kind === x.it.compulsory)) errors.push(`${at}: item ${x.it.id} is compulsory (${x.it.compulsory}) but the test names no such kind`);
      } else {
        if (test.compulsory_chapter === undefined) errors.push(`${at}: the test needs compulsory_chapter or compulsory_kinds`);
        if (flagged.filter((x) => x.it.compulsory === 'comparison').length !== 1 || flagged.filter((x) => x.it.compulsory === 'card').length !== 1)
          errors.push(`${at}: version ${v.id} needs one compulsory comparison item and one compulsory card`);
        for (const x of flagged) if (!x.it.chapters.includes(test.compulsory_chapter)) errors.push(`${at}: compulsory item ${x.it.id} does not test chapter ${test.compulsory_chapter}`);
      }
    }
    // the administration sheet's item maps are made from the items: they must say what the items say
    for (const v of test.versions) {
      const sec = g.sheet.sections.find((x) => x.heading.en === `Item map · Version ${v.id}`);
      if (!sec) {
        errors.push(`${at}: the administration sheet has no item map for version ${v.id}`);
        continue;
      }
      const mine = items.filter((x) => x.v === v.id);
      // Stage 1: `code · marks · ch N · compulsory (chapter 6)`; Stage 2 adds the frames, `code · marks · ch N, M · c12-f04 …`, and ends a pair card with ` · compulsory pair`
      const want = mine.map(
        (x) =>
          `${x.it.id} · ${x.it.marks} · ch ${[...new Set(x.it.chapters)].sort((a, b) => a - b).join(', ')}` +
          (x.it.frames?.length ? ` · ${x.it.frames.map((f) => f.slice(3)).join(' ')}` : '') +
          (x.it.compulsory ? (test.compulsory_kinds ? ' · compulsory pair' : ` · compulsory (chapter ${test.compulsory_chapter})`) : ''),
      );
      const got = sec.lines.map((l) => l.en).filter((l) => new RegExp(`^${v.id}-[LRWS]`).test(l) && l.includes(' · ch '));
      if (JSON.stringify(got) !== JSON.stringify(want)) errors.push(`${at}: the item map of version ${v.id} does not match its items`);
      for (const c of g.chapters.filter((x) => x !== reviewCh)) {
        const line = sec.lines.map((l) => l.en).find((l) => l.startsWith(`Ch ${c} · `));
        const codes = line ? line.slice(line.lastIndexOf(': ') + 2).split(', ') : [];
        const wantCodes = mine.filter((x) => x.it.chapters.includes(c)).map((x) => x.it.id);
        if (JSON.stringify(codes) !== JSON.stringify(wantCodes)) errors.push(`${at}: version ${v.id}: the chapter ${c} line of the item map does not match its items`);
      }
    }
    const hrs = g.record.hours;
    if (hrs) {
      const sum = Object.values(hrs.blocks).reduce((x, y) => x + y, 0);
      if (sum !== hrs.total_blocks) errors.push(`${at}: the hours check blocks add up to ${sum}, not ${hrs.total_blocks}`);
      // Stage 2: the hours check is made from the chapter files: the teaching blocks of its teaching chapters (units × 5), the review and writing blocks
      // after chapters, and the review chapter's own blocks
      if (hrs.blocks.teaching_units !== undefined && !opts.files) {
        const mine = files.filter((x) => g.chapters.includes(x.chapter));
        const teaching = mine.filter((x) => x.kind !== 'review');
        const count = {
          teaching_units: teaching.reduce((n, x) => n + x.plan.blocks.length, 0),
          reviews: teaching.reduce((n, x) => n + (x.review ?? []).filter((r) => r.block === 'R').length, 0),
          writing: teaching.reduce((n, x) => n + (x.writing ?? []).filter((r) => r.block === 'W').length, 0),
          chapter18: mine.filter((x) => x.kind === 'review').reduce((n, x) => n + x.plan.blocks.length, 0),
        };
        for (const [k, v] of Object.entries(count)) if (hrs.blocks[k] !== v) errors.push(`${at}: the hours check says ${hrs.blocks[k]} ${k} blocks, the chapter files have ${v}`);
      }
      if (hrs.total_blocks * hrs.block_minutes / 60 !== hrs.total_hours) errors.push(`${at}: ${hrs.total_blocks} blocks of ${hrs.block_minutes} minutes are ${hrs.total_blocks * hrs.block_minutes / 60} hours, not ${hrs.total_hours}`);
    }
    // Malay: checked at the stage's last chapter, after the core packs of chapters 1 to N, as its own unit
    const segs = checkMalay(g, N, `guru-stage${g.stage}`, at, { checker, mentions, ledgerWords, core }, errors);
    ok.push({ file: at, chapter: N, stage: g.stage, segments: segs.length });
  }
  return { errors, files: ok };
}

/** Item counts of one Guru file by type (for reports and the template). */
export function guruCounts(g) {
  const lines = (ls) => (ls ?? []).filter((l) => l.ms !== undefined).length;
  const drillItems = (g.drills ?? []).reduce((n, d) => n + d.parts.reduce((m, p) => m + p.items.length, 0), 0);
  return {
    plan_blocks: g.plan.blocks.length,
    plan_steps: g.plan.blocks.reduce((n, b) => n + b.steps.length, 0),
    grammar_points: g.grammar?.points.length ?? 0,
    grammar_notes: g.grammar?.notes.length ?? 0,
    grammar_qa: (g.grammar?.notes ?? []).reduce((n, x) => n + x.qa.length, 0),
    examples: (g.examples?.groups ?? []).reduce((n, x) => n + x.items.length, 0),
    drills: (g.drills ?? []).length,
    drill_items: drillItems,
    conversations: (g.conversations ?? []).length,
    conversation_model_turns: (g.conversations ?? []).reduce((n, c) => n + lines(c.model), 0),
    conversation_gaps: (g.conversations ?? []).reduce((n, c) => n + c.gap_key.length, 0),
    conversation_changed_turns: (g.conversations ?? []).reduce((n, c) => n + lines(c.changed.lines), 0),
    listening: (g.listening ?? []).length,
    listening_lines: (g.listening ?? []).reduce((n, x) => n + lines(x.script), 0),
    listening_questions: (g.listening ?? []).reduce((n, x) => n + x.questions.length, 0),
    reading: (g.reading ?? []).length,
    reading_questions: (g.reading ?? []).reduce((n, x) => n + x.questions.length, 0),
    writing_tasks: (g.reading ?? []).reduce((n, x) => n + (x.write?.length ?? 0), 0) + (g.writing ?? []).reduce((n, x) => n + x.tasks.length, 0),
    review_blocks: (g.review ?? []).length,
    task_cards: (g.tasks ?? []).reduce((n, x) => n + x.cards.length, 0),
    culture_notes: (g.culture ?? []).length,
    tests: (g.tests ?? []).length,
    test_items: (g.tests ?? []).reduce((n, x) => n + x.items.length, 0),
    skills_blocks: (g.skills ?? []).length,
    fast_core_words: g.fast?.core.length ?? 0,
  };
}
