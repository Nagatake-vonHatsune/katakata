import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkGuru, guruCounts, loadGuruFiles, loadStageFiles, malaySpans, guruStrings } from '../../tools/guru-check.mjs';
import {
  chapterPrintKinds,
  chapterPrintSpec,
  defaultPrintKind,
  guruSequence,
  parseStagePrint,
  runs,
  sectionsOf,
  sectionOfComponent,
  stagePrintKinds,
  stagePrintSpec,
  stageSectionsOf,
  pick,
  type GuruChapter,
  type GuruStage,
} from '../../src/core/guru';

const ROOT = join(__dirname, '../..');
function allPacks() {
  const walk = (d: string): string[] => readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : n.endsWith('.json') ? [join(d, n)] : []));
  return walk(join(ROOT, 'content/ms')).filter((f) => !/\/(latihan|guru)\/c\d\d/.test(f)).map((f) => JSON.parse(readFileSync(f, 'utf8')));
}
const packs = allPacks();
const files = loadGuruFiles();
const c01 = () => JSON.parse(JSON.stringify(files.find((f: any) => f.chapter === 1)));
const errorsFor = (g: any) => checkGuru(packs, { files: [g] }).errors;

describe('Guru material (content/guru)', () => {
  it('every Guru file passes the schema, link, timing, conversation and stage-rule checks', () => {
    const r = checkGuru(packs);
    expect(r.errors).toEqual([]);
    expect(r.files.map((f: any) => f.chapter)).toContain(1);
  });

  it('chapter 1 holds the whole Cikgu Sensai unit and fast pack', () => {
    expect(guruCounts(c01())).toMatchObject({
      plan_blocks: 6, grammar_notes: 5, grammar_qa: 23, examples: 45, drills: 7, drill_items: 54, conversation_model_turns: 12,
      conversations: 1, conversation_gaps: 11, conversation_changed_turns: 12, listening_lines: 24, listening_questions: 8, reading_questions: 6,
      writing_tasks: 2, task_cards: 2, culture_notes: 1, tests: 1, test_items: 18, skills_blocks: 1, fast_core_words: 20,
    });
  });

  it('chapters 2 to 13 hold every Cikgu Sensai unit, tagged by unit', () => {
    const want: Record<number, object> = {
      2: { plan_blocks: 11, plan_steps: 49, grammar_points: 13, grammar_notes: 9, grammar_qa: 47, examples: 113, drills: 14, drill_items: 116, conversations: 2, conversation_gaps: 23, listening_lines: 25, reading_questions: 13, writing_tasks: 5, review_blocks: 0, task_cards: 4, test_items: 36, fast_core_words: 20 },
      3: { plan_blocks: 15, plan_steps: 66, grammar_points: 7, grammar_notes: 12, grammar_qa: 48, examples: 120, drills: 21, drill_items: 152, conversations: 3, conversation_gaps: 15, listening_lines: 53, reading_questions: 18, writing_tasks: 5, review_blocks: 1, task_cards: 6, test_items: 54, fast_core_words: 20 },
      4: { plan_blocks: 10, plan_steps: 44, grammar_points: 7, grammar_notes: 9, grammar_qa: 41, examples: 149, drills: 15, drill_items: 116, conversations: 2, conversation_gaps: 10, listening_lines: 37, reading_questions: 13, writing_tasks: 2, review_blocks: 1, task_cards: 4, test_items: 36, fast_core_words: 20 },
      5: { plan_blocks: 5, plan_steps: 22, grammar_points: 5, grammar_notes: 5, grammar_qa: 27, examples: 136, drills: 8, drill_items: 63, conversations: 1, conversation_gaps: 5, listening_lines: 14, reading_questions: 7, writing_tasks: 2, review_blocks: 0, task_cards: 2, test_items: 20, fast_core_words: 20 },
      6: { plan_blocks: 5, plan_steps: 22, grammar_points: 5, grammar_notes: 5, grammar_qa: 30, examples: 79, drills: 8, drill_items: 64, conversations: 1, conversation_gaps: 5, listening_lines: 16, reading_questions: 8, writing_tasks: 1, review_blocks: 1, task_cards: 2, test_items: 20, fast_core_words: 20 },
      7: { plan_blocks: 5, plan_steps: 22, grammar_points: 5, grammar_notes: 5, grammar_qa: 30, examples: 139, drills: 8, drill_items: 73, conversations: 1, conversation_gaps: 5, listening_lines: 19, reading_questions: 8, writing_tasks: 2, review_blocks: 0, task_cards: 2, test_items: 20, fast_core_words: 20 },
      8: { plan_blocks: 5, plan_steps: 22, grammar_points: 5, grammar_notes: 5, grammar_qa: 30, examples: 105, drills: 8, drill_items: 71, conversations: 1, conversation_gaps: 5, listening_lines: 18, reading_questions: 7, writing_tasks: 1, review_blocks: 0, task_cards: 2, test_items: 20, fast_core_words: 20 },
      9: { plan_blocks: 5, plan_steps: 22, grammar_points: 5, grammar_notes: 5, grammar_qa: 30, examples: 149, drills: 8, drill_items: 74, conversations: 1, conversation_gaps: 5, listening_lines: 16, reading_questions: 9, writing_tasks: 1, review_blocks: 0, task_cards: 2, test_items: 21, fast_core_words: 20 },
    };
    for (const [n, counts] of Object.entries(want)) {
      const g: any = files.find((f: any) => f.chapter === Number(n));
      expect(guruCounts(g), `chapter ${n}`).toMatchObject(counts);
      const units = (g.plan.units ?? []).map((u: any) => u.id);
      for (const u of units) expect(g.plan.blocks.filter((b: any) => b.unit === u && 'ABCDE'.includes(b.id)).length, `${n} ${u}`).toBe(5);
    }
    expect((files.find((f: any) => f.chapter === 2) as any).plan.units.map((u: any) => u.id)).toEqual(['2A', '2B']);
    expect((files.find((f: any) => f.chapter === 3) as any).plan.units.map((u: any) => u.id)).toEqual(['3A', '3B', '3C']);
  });

  it('a pattern note links the Kata-Kata frames it drills (none when no frame has its sentence); the plan time wins for the culture note and the test', () => {
    const c2: any = files.find((f: any) => f.chapter === 2);
    expect(c2.grammar.notes.filter((n: any) => !n.frames?.length).map((n: any) => n.id)).toEqual(['2b-pattern-5']);
    const unlinked = (n: number) => (files.find((f: any) => f.chapter === n) as any).grammar.notes.filter((x: any) => !x.frames?.length).map((x: any) => x.id);
    expect(unlinked(3)).toEqual(['3a-pattern-4', '3b-pattern-3', '3b-pattern-4', '3c-pattern-4']);
    expect(unlinked(4)).toEqual(['4a-pattern-2', '4a-pattern-4']);
    const c5: any = files.find((f: any) => f.chapter === 5);
    expect(c5.grammar.notes.find((x: any) => x.id === 'pattern-4').frames).toEqual(['ms-c05-f04', 'ms-c05-f06']);
    expect((files.find((f: any) => f.chapter === 2) as any).grammar.notes.find((x: any) => x.id === '2b-pattern-1').frames).toEqual(['ms-c02-f04', 'ms-c02-f05']);
    // Chapters 6 to 9: every note links its frames; chapter 9's pattern 3 also covers the doer-before-the-verb frame f06; chapter 6's fast pack
    // followed Cikgu Sensai's frame numbers (sama dengan is f03, not f02) and now follows the Kata-Kata frames.
    for (const n of [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17]) expect(unlinked(n), `chapter ${n}`).toEqual([]);
    expect((files.find((f: any) => f.chapter === 9) as any).grammar.notes.find((x: any) => x.id === 'pattern-3').frames).toEqual(['ms-c09-f03', 'ms-c09-f06']);
    // Chapters 10 to 13: Cikgu Sensai's frame numbers equal Kata-Kata's (checked by content); a fast pattern whose second example is another frame's sentence links both
    const fastFrames = (n: number) => (files.find((f: any) => f.chapter === n) as any).fast.patterns.map((p: any) => p.frames.map((f: string) => f.slice(-3)));
    expect(fastFrames(10)).toEqual([['f01'], ['f02'], ['f03'], ['f05'], ['f06']]);
    expect(fastFrames(11)).toEqual([['f01'], ['f02'], ['f03'], ['f04'], ['f06']]);
    expect(fastFrames(12)).toEqual([['f01'], ['f02'], ['f03', 'f02'], ['f05', 'f04'], ['f06', 'f01']]);
    expect(fastFrames(13)).toEqual([['f01'], ['f02'], ['f03'], ['f04'], ['f05', 'f06']]);
    expect(fastFrames(14)).toEqual([['f01'], ['f02', 'f03'], ['f04'], ['f05'], ['f06']]);
    expect(fastFrames(15)).toEqual([['f02'], ['f01', 'f03'], ['f04'], ['f06'], ['f05']]);
    expect(fastFrames(16)).toEqual([['f01'], ['f02'], ['f04'], ['f03', 'f06'], ['f05']]);
    expect(fastFrames(17)).toEqual([['f01'], ['f02'], ['f03'], ['f04', 'f05'], ['f06']]);
    expect((files.find((f: any) => f.chapter === 6) as any).fast.patterns.map((p: any) => p.frames)).toEqual([['ms-c06-f01', 'ms-c06-f02'], ['ms-c06-f03'], ['ms-c06-f04'], ['ms-c06-f06'], ['ms-c06-f05', 'ms-c06-f07']]);
    // Every frame a note or a fast-course pattern names has the sentence its examples use: the fast pack's phone numbers are f07, not f04.
    const c3: any = files.find((f: any) => f.chapter === 3);
    expect(c3.fast.patterns.map((p: any) => p.frames)).toEqual([['ms-c03-f01'], ['ms-c03-f02'], ['ms-c03-f03'], ['ms-c03-f07'], ['ms-c03-f04'], ['ms-c03-f05'], ['ms-c03-f06']]);
    for (const f of files.filter((x: any) => x.chapter >= 2) as any[]) {
      for (const c of f.culture) expect(c.minutes, `${f.chapter} ${c.id}`).toBe(c.id === 'culture-open-houses' ? 10 : 5);
      for (const t of f.tests ?? []) expect(t.minutes).toBe(10);
    }
  });

  it('blocks a Malay word placed after the chapter, an Indonesian form, an untaught spoken form and a ledger gap', () => {
    const g = c01();
    g.examples.groups[0].items[0].ms = 'Saya bekerja di pejabat.';
    g.drills[0].parts[0].items[0].prompt = '«Saya bayar uang.»';
    g.listening[0].script[1].ms = 'Saya nak pergi.';
    g.tests[0].items[0].answer = '«zxqv»';
    const e = errorsFor(g).join('\n');
    expect(e).toMatch(/affix «bekerja»/);
    expect(e).toMatch(/malaysian-form «uang»/);
    expect(e).toMatch(/register «nak»/);
    expect(e).toMatch(/ledger gap «zxqv»/);
  });

  it('blocks Malay outside «…» in English or Japanese text', () => {
    const g = c01();
    g.grammar.notes[0].note.en = 'Say selamat pagi in the morning.';
    expect(errorsFor(g).join('\n')).toMatch(/Malay outside «…»: selamat, pagi/);
  });

  it('blocks a card or frame from a later chapter, a step that names no component, and a block that is not 45 minutes', () => {
    const g = c01();
    g.examples.groups[0].items[0].card = 'ms-c05-001';
    g.grammar.notes[0].frames = ['ms-c02-f01'];
    g.plan.blocks[0].steps[0].ref = 'nothing';
    g.plan.blocks[1].steps[0].to = 4;
    const e = errorsFor(g).join('\n');
    expect(e).toMatch(/card ms-c05-001 is from chapter 5/);
    expect(e).toMatch(/frame ms-c02-f01 is from chapter 2/);
    expect(e).toMatch(/names no component \(nothing\)/);
    expect(e).toMatch(/plan block B: step 5–25 should start at minute 4/);
  });

  it('checks unit tags against plan.units and blocks per unit', () => {
    const g = c01();
    g.drills[0].unit = '1B';
    g.plan.blocks.push({ ...g.plan.blocks[0] });
    const e = errorsFor(g).join('\n');
    expect(e).toMatch(/drills\.0 unit 1B is not in plan\.units/);
    expect(e).toMatch(/plan block A is listed twice/);
  });

  it('needs a source for every ‹…› mention', () => {
    const g = c01();
    g.grammar.notes[0].note.en += ' Compare ‹pergi›.';
    expect(errorsFor(g).join('\n')).toMatch(/‹pergi› is not listed with a source/);
  });

  it('checks the gapped conversation against the model', () => {
    const g = c01();
    g.conversations[0].gap_key[0] = 'petang';
    expect(errorsFor(g).join('\n')).toMatch(/conversation line 1: filled «Selamat petang! Selamat datang\.» is not the model/);
  });

  it('reads Malay from ms fields, gap_key and «» spans; ‹› spans are mentions; speakers and labels are not checked', () => {
    const s = guruStrings(c01());
    const role = (p: string) => s.find((x: any) => x.path === p)?.role;
    expect(role('conversations.0.model.0.ms')).toBe('ms');
    expect(role('conversations.0.model.0.speaker')).toBe('name');
    expect(role('conversations.0.gap_key.0')).toBe('ms');
    expect(role('reading.0.text.0.label')).toBe('name');
    expect(role('tests.0.items.0.read')).toBe('ms');
    expect(malaySpans({ role: 'prose', text: 'Use «Selamat pagi» and ‹dahulu›.' })).toEqual([{ text: 'Selamat pagi', mention: false }, { text: 'dahulu', mention: true }]);
    expect(s.find((x: any) => x.path === 'tests.0.items.0.answer')).toMatchObject({ kind: 'test', field: 'answer_key' });
  });
});

describe('Guru screen helpers', () => {
  const g = c01() as GuruChapter;
  it('splits marked prose into runs', () => {
    expect(runs('A «Selamat pagi» b ‹kasih›.')).toEqual([{ text: 'A ' }, { text: 'Selamat pagi', ms: 'target' }, { text: ' b ' }, { text: 'kasih', ms: 'mention' }, { text: '.' }]);
  });
  it('lists the sections with material and maps components to them', () => {
    expect(sectionsOf(g)).toEqual(['plan', 'grammar', 'words', 'drills', 'conversation', 'listening', 'reading', 'tasks', 'culture', 'test', 'skills', 'fast']);
    expect(sectionOfComponent(g, 'drill-2')).toBe('drills');
    expect(sectionOfComponent(g, 'pronunciation')).toBe('skills');
    expect(sectionOfComponent(g, 'opener')).toBe('plan');
    expect(sectionOfComponent(g, 'conversation-gapped')).toBe('conversation');
  });
  it('falls back to English when a text has no Japanese', () => {
    expect(pick({ en: 'x' }, 'ja')).toBe('x');
    expect(pick({ en: 'x', ja: 'y' }, 'ja')).toBe('y');
  });
  it('the Guru screen never touches learner data (no state, db, slots or savefile imports)', () => {
    for (const f of ['src/views/guru.ts', 'src/core/guru.ts']) {
      const src = readFileSync(join(ROOT, f), 'utf8');
      expect(src, f).not.toMatch(/from '\.\.?\/(core\/)?(state|db|slots|savefile|mistakes)'/);
      expect(src, f).not.toMatch(/indexedDB|localStorage/);
    }
  });
});

describe('Guru grammar points with on-screen drills (4 Dec 2026)', () => {
  const c04 = () => JSON.parse(JSON.stringify(files.find((f: any) => f.chapter === 4)));
  const point = (g: any, id: string) => g.grammar.points.find((p: any) => p.id === id);

  it('chapter 4: the frequency point g04 and the aspect points g06 and g07 link to the matching Sudah & Selalu parts', () => {
    const g = c04();
    expect(point(g, 'ms-c04-g04').label.en).toMatch(/^Frequency/);
    expect(point(g, 'ms-c04-g06').label.en).toMatch(/^Aspect markers/);
    expect(point(g, 'ms-c04-g07').label.en).toMatch(/^Experience with «pernah»/);
    expect(point(g, 'ms-c04-g04').drills.map((d: any) => d.route)).toEqual(['#/kala/ms/kali']);
    expect(point(g, 'ms-c04-g06').drills.map((d: any) => d.route)).toEqual(['#/kala/ms/sudah', '#/kala/ms/sedang', '#/kala/ms/akan']);
    expect(point(g, 'ms-c04-g07').drills.map((d: any) => d.route)).toEqual(['#/kala/ms/pernah']);
    // g08 (sebelum, selepas) links to Sebab & Kalau (see below); the other chapter 4 points carry none; every drill has its label in en, ja and ms.
    expect(g.grammar.points.filter((p: any) => p.drills).map((p: any) => p.id)).toEqual(['ms-c04-g04', 'ms-c04-g06', 'ms-c04-g07', 'ms-c04-g08']);
    for (const p of g.grammar.points) for (const d of p.drills ?? []) for (const k of ['en', 'ja', 'ms']) expect(typeof d.label[k]).toBe('string');
    expect(errorsFor(g)).toEqual([]);
  });

  it('chapter 6: each comparison point g02 to g06 links to the matching Lebih & Paling parts', () => {
    const g = JSON.parse(JSON.stringify(files.find((f: any) => f.chapter === 6)));
    const routes = (id: string) => point(g, id).drills.map((d: any) => d.route);
    expect(routes('ms-c06-g02')).toEqual(['#/banding/ms/lebih', '#/banding/ms/kurang']);
    expect(routes('ms-c06-g03')).toEqual(['#/banding/ms/sama']);
    expect(routes('ms-c06-g04')).toEqual(['#/banding/ms/paling']);
    expect(routes('ms-c06-g05')).toEqual(['#/banding/ms/sangat']);
    expect(routes('ms-c06-g06')).toEqual(['#/banding/ms/mana']);
    for (const p of g.grammar.points) for (const d of p.drills ?? []) for (const k of ['en', 'ja', 'ms']) expect(typeof d.label[k]).toBe('string');
    expect(errorsFor(g)).toEqual([]);
    point(g, 'ms-c06-g04').drills[0].route = '#/banding/ms/ter';
    expect(errorsFor(g).join('\n')).toMatch(/drill #\/banding\/ms\/ter: Lebih & Paling has no page/);
  });

  it('chapters 4, 5 and 7: each linking point links to its Sebab & Kalau part', () => {
    const routes = (ch: number, id: string) => point(JSON.parse(JSON.stringify(files.find((f: any) => f.chapter === ch))), id).drills.map((d: any) => d.route);
    expect(routes(4, 'ms-c04-g08')).toEqual(['#/sambung/ms/sebelum']);
    expect(routes(5, 'ms-c05-g03')).toEqual(['#/sambung/ms/tetapi', '#/sifat/ms/warna', '#/sifat/ms/rasa']);
    expect(routes(5, 'ms-c05-g05')).toEqual(['#/sambung/ms/sebab', '#/sifat/ms/perasaan']);
    expect(routes(7, 'ms-c07-g04')).toEqual(['#/sambung/ms/kemudian']);
    expect(routes(7, 'ms-c07-g05')).toEqual(['#/sambung/ms/kalau']);
    for (const ch of [4, 5, 7]) {
      const g = JSON.parse(JSON.stringify(files.find((f: any) => f.chapter === ch)));
      for (const p of g.grammar.points) for (const d of p.drills ?? []) for (const k of ['en', 'ja', 'ms']) expect(typeof d.label[k]).toBe('string');
      expect(errorsFor(g)).toEqual([]);
    }
    const g7 = JSON.parse(JSON.stringify(files.find((f: any) => f.chapter === 7)));
    point(g7, 'ms-c07-g05').drills[0].route = '#/sambung/ms/jika';
    expect(errorsFor(g7).join('\n')).toMatch(/drill #\/sambung\/ms\/jika: Sebab & Kalau has no page/);
    // The Malay label of a chapter 4 or 5 drill is the part title alone: the product name says «sebab» and «kalau» (chapters 5, 7).
    const g4 = JSON.parse(JSON.stringify(files.find((f: any) => f.chapter === 4)));
    point(g4, 'ms-c04-g08').drills[0].label.ms = 'Sebab & Kalau: Sebelum / Selepas';
    expect(errorsFor(g4).join('\n')).toMatch(/kalau/);
  });

  it('chapter 5: the adjective points link to their Warna & Saiz parts; a part that is not a page is blocked', () => {
    const g = JSON.parse(JSON.stringify(files.find((f: any) => f.chapter === 5)));
    const routes = (id: string) => point(g, id).drills.map((d: any) => d.route);
    expect(routes('ms-c05-g02')).toEqual(['#/sifat/ms/susunan', '#/sifat/ms/saiz', '#/sifat/ms/tidak']);
    expect(routes('ms-c05-g04')).toEqual(['#/sifat/ms/yang']);
    expect(routes('ms-c05-g06')).toEqual(['#/sifat/ms/saiz']);
    expect(errorsFor(g)).toEqual([]);
    point(g, 'ms-c05-g04').drills[0].route = '#/sifat/ms/bentuk';
    expect(errorsFor(g).join('\n')).toMatch(/drill #\/sifat\/ms\/bentuk: Warna & Saiz has no page/);
  });

  it('chapters 8 and 15: the describing points link to Warna & Saiz Level 2; a Level 2 route before its chapter is blocked', () => {
    const routes = (ch: number, id: string) => point(JSON.parse(JSON.stringify(files.find((f: any) => f.chapter === ch))), id).drills.map((d: any) => d.route);
    expect(routes(8, 'ms-c08-g02')).toEqual(['#/sifat/ms/warna/2', '#/sifat/ms/susunan/2']);
    expect(routes(8, 'ms-c08-g05')).toEqual(['#/sifat/ms/saiz/2']);
    expect(routes(15, 'ms-c15-g03')).toEqual(['#/sifat/ms/yang/2']);
    expect(routes(15, 'ms-c15-g04')).toEqual(['#/sifat/ms/warna/2']);
    expect(routes(15, 'ms-c15-g06')).toEqual(['#/sifat/ms/yang/2']);
    expect(routes(15, 'ms-c15-g07')).toEqual(['#/sifat/ms/susunan/2', '#/sifat/ms/saiz/2']);
    expect(routes(15, 'ms-c15-g08')).toEqual(['#/sifat/ms/susunan/2']);
    for (const ch of [8, 15]) {
      const g = JSON.parse(JSON.stringify(files.find((f: any) => f.chapter === ch)));
      for (const p of g.grammar.points) for (const d of p.drills ?? []) for (const k of ['en', 'ja', 'ms']) expect(typeof d.label[k]).toBe('string');
      expect(errorsFor(g)).toEqual([]);
    }
    // «yang» Level 2 opens at chapter 15: a chapter 8 link to it is blocked; a part with no Level 2 is not a page.
    const g8 = JSON.parse(JSON.stringify(files.find((f: any) => f.chapter === 8)));
    point(g8, 'ms-c08-g05').drills[0].route = '#/sifat/ms/yang/2';
    expect(errorsFor(g8).join('\n')).toMatch(/Level 2 of "yang" opens at chapter 15/);
    point(g8, 'ms-c08-g05').drills[0].route = '#/sifat/ms/rasa/2';
    expect(errorsFor(g8).join('\n')).toMatch(/Warna & Saiz has no Level 2 of "rasa"/);
    point(g8, 'ms-c08-g05').drills[0].route = '#/sifat/ms/saiz/3';
    expect(errorsFor(g8).join('\n')).toMatch(/too many segments/);
  });

  it('chapters 9 to 11: the aspect points link to Sudah & Selalu Level 2; a Level 2 route before its chapter is blocked', () => {
    const routes = (ch: number, id: string) => point(JSON.parse(JSON.stringify(files.find((f: any) => f.chapter === ch))), id).drills.map((d: any) => d.route);
    expect(routes(9, 'ms-c09-g04')).toEqual(['#/kala/ms/sudah/2']);
    expect(routes(9, 'ms-c09-g05')).toEqual(['#/kala/ms/bila/2']);
    expect(routes(10, 'ms-c10-g03')).toEqual(['#/kala/ms/kali/2']);
    expect(routes(10, 'ms-c10-g07')).toEqual(['#/kala/ms/sudah/2', '#/kala/ms/sedang/2', '#/kala/ms/pernah/2']);
    expect(routes(11, 'ms-c11-g05')).toEqual(['#/kala/ms/sedang/2', '#/kala/ms/sudah/2', '#/kala/ms/akan/2']);
    for (const ch of [9, 10, 11]) {
      const g = JSON.parse(JSON.stringify(files.find((f: any) => f.chapter === ch)));
      for (const p of g.grammar.points) for (const d of p.drills ?? []) for (const k of ['en', 'ja', 'ms']) expect(typeof d.label[k]).toBe('string');
      expect(errorsFor(g)).toEqual([]);
    }
    // «Berapa kali?» Level 2 opens at chapter 10: a chapter 9 link to it is blocked; Level 3 is not a page.
    const g9 = JSON.parse(JSON.stringify(files.find((f: any) => f.chapter === 9)));
    point(g9, 'ms-c09-g05').drills[0].route = '#/kala/ms/kali/2';
    expect(errorsFor(g9).join('\n')).toMatch(/Sudah & Selalu Level 2 of "kali" opens at chapter 10/);
    point(g9, 'ms-c09-g05').drills[0].route = '#/kala/ms/jarang/2';
    expect(errorsFor(g9).join('\n')).toMatch(/Sudah & Selalu has no Level 2 of "jarang"/);
    point(g9, 'ms-c09-g05').drills[0].route = '#/kala/ms/bila/3';
    expect(errorsFor(g9).join('\n')).toMatch(/too many segments/);
  });

  it('chapter 14: the linking-word points link to Sebab & Kalau Level 2; a Level 2 route before chapter 14 is blocked', () => {
    const g14 = JSON.parse(JSON.stringify(files.find((f: any) => f.chapter === 14)));
    const routes = (id: string) => point(g14, id).drills.map((d: any) => d.route);
    expect(routes('ms-c14-g02')).toEqual(['#/sambung/ms/kalau/2']);
    expect(routes('ms-c14-g04')).toEqual(['#/sambung/ms/sebab/2']);
    expect(routes('ms-c14-g06')).toEqual(['#/sambung/ms/sebelum/2']);
    expect(routes('ms-c14-g08')).toEqual(['#/sambung/ms/sebab/2', '#/sambung/ms/tetapi/2']);
    expect(errorsFor(g14)).toEqual([]);
    const g11 = JSON.parse(JSON.stringify(files.find((f: any) => f.chapter === 11)));
    point(g11, 'ms-c11-g05').drills[0].route = '#/sambung/ms/sebab/2';
    expect(errorsFor(g11).join('\n')).toMatch(/Sebab & Kalau Level 2 of "sebab" opens at chapter 14/);
  });

  it('chapter 16: the two ter- points link to Lebih & Paling Level 2 («ter»); a Level 2 route before chapter 16 is blocked', () => {
    const g16 = JSON.parse(JSON.stringify(files.find((f: any) => f.chapter === 16)));
    const routes = (id: string) => point(g16, id).drills.map((d: any) => d.route);
    expect(routes('ms-c16-g02')).toEqual(['#/banding/ms/ter/2']);
    expect(routes('ms-c16-g06')).toEqual(['#/banding/ms/ter/2']);
    expect(errorsFor(g16)).toEqual([]);
    const g15 = JSON.parse(JSON.stringify(files.find((f: any) => f.chapter === 15)));
    point(g15, g15.grammar.points.find((p: any) => p.drills).id).drills[0].route = '#/banding/ms/lebih/2';
    expect(errorsFor(g15).join('\n')).toMatch(/Lebih & Paling Level 2 of "lebih" opens at chapter 16/);
    point(g15, g15.grammar.points.find((p: any) => p.drills).id).drills[0].route = '#/banding/ms/sangat/2';
    expect(errorsFor(g15).join('\n')).toMatch(/Lebih & Paling has no Level 2 of "sangat"/);
  });

  it('no other chapter has a drill yet', () => {
    for (const f of files as any[]) if (![4, 5, 6, 7, 8, 9, 10, 11, 14, 15, 16].includes(f.chapter)) expect(f.grammar?.points?.some((p: any) => p.drills) ?? false).toBe(false);
  });

  it('blocks a drill route that is not a live page, a duplicate route, a missing label language and a stray key', () => {
    const g = c04();
    point(g, 'ms-c04-g04').drills[0].route = '#/kala/ms/jarang';
    expect(errorsFor(g).join('\n')).toMatch(/grammar point ms-c04-g04 drill #\/kala\/ms\/jarang: Sudah & Selalu has no page/);
    const dup = c04();
    point(dup, 'ms-c04-g06').drills[1].route = '#/kala/ms/sudah';
    expect(errorsFor(dup).join('\n')).toMatch(/lists a drill route twice/);
    const nolang = c04();
    delete point(nolang, 'ms-c04-g07').drills[0].label.ms;
    expect(errorsFor(nolang).join('\n')).toMatch(/schema .*drills\/0\/label must have required property 'ms'/);
    const stray = c04();
    point(stray, 'ms-c04-g07').drills[0].url = 'x';
    expect(errorsFor(stray).join('\n')).toMatch(/schema .*drills\/0 must NOT have additional properties/);
    const gone = c04();
    point(gone, 'ms-c04-g07').drills[0].route = '#/nowhere/ms';
    expect(errorsFor(gone).join('\n')).toMatch(/no route "nowhere"/);
  });

  it('checks the Malay in a drill label at the chapter (a word placed later fails) and the English label for Malay outside «…»', () => {
    const late = c04();
    point(late, 'ms-c04-g07').drills[0].label.ms = 'Sudah & Selalu: bekerja';
    expect(errorsFor(late).join('\n')).toMatch(/bekerja/);
    const raw = c04();
    point(raw, 'ms-c04-g07').drills[0].label.en = 'Sudah & Selalu: makan siang';
    expect(errorsFor(raw).join('\n')).toMatch(/Malay outside «…»/);
  });
});

describe('Guru stage entries (content/guru/ms/stage1.json)', () => {
  const stages = loadStageFiles();
  const st1 = () => JSON.parse(JSON.stringify(stages.find((x: any) => x.stage === 1)));
  const stageErrors = (g: any) => checkGuru(packs, { files: [], stages: [g] }).errors;

  it('Stage 1 passes the schema, links, marks, parallel-versions, item-map and Malay checks (every Malay check blocking, at chapter 9)', () => {
    expect(stages.map((x: any) => x.id)).toEqual(['stage1', 'stage2']);
    expect(stageErrors(st1())).toEqual([]);
    expect(files.some((f: any) => f.id === 'stage1' || f.id === 'stage2' || f.schema !== 'katakata.guru/1')).toBe(false);
  });

  it('holds the review, two parallel test versions, the scripts, the administration sheet and the record', () => {
    const g = st1();
    expect(g.after_chapter).toBe(9);
    expect(g.chapters).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(g.review.sections.map((x: any) => x.heading.en.split(' (')[0])).toEqual(['Goal and the week', 'Recall without notes', 'Model · Read in pairs', 'Your turn · Role cards', 'Read and write', 'Can-do self-check · Stage 1']);
    expect(g.review.minutes).toBe(45);
    expect(g.test.versions.map((v: any) => v.id)).toEqual(['A', 'B']);
    for (const v of g.test.versions) {
      expect(v.papers.map((p: any) => p.sub_type)).toEqual(['listening', 'reading', 'writing', 'speaking']);
      const items = v.papers.flatMap((p: any) => p.parts.flatMap((x: any) => x.items));
      expect(items.length).toBe(27);
      expect(items.filter((i: any) => i.compulsory).map((i: any) => i.compulsory).sort()).toEqual(['card', 'comparison']);
      for (const p of v.papers.filter((x: any) => x.sub_type !== 'speaking')) expect(p.parts.flatMap((x: any) => x.items).reduce((n: number, i: any) => n + i.marks, 0)).toBe(20);
      expect(v.papers[0].parts.every((x: any) => x.script.length > 0)).toBe(true);
    }
    expect(g.sheet.sections.map((x: any) => x.heading.en)).toContain('Item map · Version B');
    expect(g.record).toMatchObject({ cefr: 'A1', completion: { label: 'Malay A1 · Stage 1 complete' } });
  });

  it('the pass mark is teacher guidance (48 of 80, at least 10 of 20 in each section), not a gate: the data says so and no code reads it', () => {
    const g = st1();
    expect(g.test.pass).toMatchObject({ total: 48, section: 10 });
    expect(g.test.marks).toEqual({ section: 20, total: 80 });
    expect(g.test.pass.status.en).toMatch(/not a gate/);
    for (const f of ['src/views/guru.ts', 'src/core/guru.ts']) expect(readFileSync(join(ROOT, f), 'utf8'), f).not.toMatch(/\.pass\.(total|section)\s*[<>]/);
  });

  it('blocks marks that do not add up, versions that are not parallel, an item map that does not match, and a card from a later chapter', () => {
    let g = st1();
    g.test.versions[0].papers[0].parts[0].items[0].marks = 3;
    expect(stageErrors(g).join('\n')).toMatch(/a-listening items add up to 21 marks, not 20/);
    g = st1();
    g.test.versions[1].papers[1].parts[0].items.pop();
    expect(stageErrors(g).join('\n')).toMatch(/version B is not parallel to version A/);
    g = st1();
    g.sheet.sections.find((x: any) => x.heading.en === 'Item map · Version A').lines[1].en = 'A-L1 · 9 · ch 3, 4, 9';
    expect(stageErrors(g).join('\n')).toMatch(/the item map of version A does not match its items/);
    g = st1();
    g.test.versions[0].papers[1].parts[0].items[0].cards = ['ms-c12-001'];
    expect(stageErrors(g).join('\n')).toMatch(/card ms-c12-001 (does not exist|is from chapter 12, after 9)/);
    g = st1();
    g.test.versions[0].papers[2].parts[0].items[0].id = 'A-L1';
    expect(stageErrors(g).join('\n')).toMatch(/item A-L1 is used twice/);
  });

  it('checks the stage Malay at its last chapter: a word placed after chapter 9 and an unmarked Malay word both fail', () => {
    let g = st1();
    g.review.sections[1].lines[0].en = 'Say «Saya bekerja di pejabat.»';
    expect(stageErrors(g).join('\n')).toMatch(/affix|ledger|me-|ber-/);
    g = st1();
    g.review.sections[0].lines[0].en = 'Say selamat pagi in the morning.';
    expect(stageErrors(g).join('\n')).toMatch(/Malay outside «…»: selamat, pagi/);
  });

  it('lists the stage right after chapter 9 and its sections, and keeps the stage out of the chapter list', () => {
    const stage = st1() as GuruStage;
    const chapters = files.map((f: any) => f) as GuruChapter[];
    const seq = guruSequence(chapters, [stage]);
    const at = seq.findIndex((x) => x.kind === 'stage');
    expect(seq[at - 1]).toMatchObject({ kind: 'chapter', chapter: { chapter: 9 } });
    expect(seq.filter((x) => x.kind === 'chapter').length).toBe(chapters.length);
    expect(stageSectionsOf(stage)).toEqual(['review', 'test', 'scripts', 'sheet', 'record']);
  });
});

describe('Guru chapters 14 to 18 and Stage 2 (ported 3 Dec 2026)', () => {
  const ch = (n: number) => files.find((f: any) => f.chapter === n) as any;
  it('chapters 14 to 17 hold their Cikgu Sensai unit and fast pack', () => {
    const want: Record<number, object> = {
      14: { plan_blocks: 5, plan_steps: 22, grammar_points: 8, grammar_notes: 5, grammar_qa: 30, examples: 71, drills: 8, drill_items: 72, conversations: 1, conversation_gaps: 6, listening_lines: 12, reading_questions: 8, writing_tasks: 2, task_cards: 2, culture_notes: 1, test_items: 21, fast_core_words: 29 },
      15: { plan_blocks: 5, plan_steps: 22, grammar_points: 8, grammar_notes: 5, grammar_qa: 30, examples: 60, drills: 8, drill_items: 72, conversations: 1, conversation_gaps: 6, listening_lines: 13, reading_questions: 8, writing_tasks: 1, review_blocks: 1, task_cards: 2, culture_notes: 1, test_items: 21, fast_core_words: 23 },
      16: { plan_blocks: 5, plan_steps: 22, grammar_points: 8, grammar_notes: 5, grammar_qa: 30, examples: 70, drills: 8, drill_items: 72, conversations: 1, conversation_gaps: 5, listening_lines: 12, reading_questions: 7, writing_tasks: 2, task_cards: 2, culture_notes: 1, test_items: 21, fast_core_words: 27 },
      // 17: 72 examples and 25 fast core words until «set» (ms-c17-016) was retired (Sam, 11 Dec 2026).
      17: { plan_blocks: 5, plan_steps: 22, grammar_points: 8, grammar_notes: 5, grammar_qa: 30, examples: 71, drills: 8, drill_items: 72, conversations: 1, conversation_gaps: 5, listening_lines: 14, reading_questions: 7, writing_tasks: 1, task_cards: 2, culture_notes: 1, test_items: 21, fast_core_words: 24 },
    };
    for (const [n, counts] of Object.entries(want)) expect(guruCounts(ch(Number(n))), `chapter ${n}`).toMatchObject(counts);
    // the extra 45-minute blocks of Stage 2: a writing block after 14 and 16, a review block after 15 (Stage 2 plan section 1: 4 writing, 3 review blocks)
    expect([14, 16].map((n) => ch(n).writing.map((w: any) => `${w.id}:${w.block}:${w.minutes}`))).toEqual([['writing-1:W:45'], ['writing-1:W:45']]);
    expect(ch(15).review.map((w: any) => `${w.id}:${w.block}:${w.minutes}`)).toEqual(['review-1:R:45']);
    expect([17].map((n) => ch(n).writing.length + ch(n).review.length)).toEqual([0]);
  });

  it('chapter 18 is the review chapter: three review sheets, no teaching content of its own, linked to the Kata-Kata c18 pack and to Stage 2', () => {
    const g = ch(18);
    expect(g.kind).toBe('review');
    expect(g.stage).toBe('stage2');
    for (const k of ['grammar', 'examples', 'drills', 'conversations', 'listening', 'reading', 'tests']) expect(g[k], k).toBeUndefined();
    expect(g.review.map((x: any) => x.id)).toEqual(['review-18a', 'review-18b', 'review-18e']);
    expect(guruCounts(g)).toMatchObject({ plan_blocks: 5, plan_steps: 19, review_blocks: 3, fast_core_words: 20 });
    const pack: any = packs.find((p: any) => p.kind === 'kelas' && p.chapter === 18);
    expect(g.review_pack.frames).toEqual(pack.frames.map((f: any) => f.id));
    expect(g.review_pack.lines).toHaveLength(22);
    expect(g.review_pack.cards).toEqual(pack.sedia_kelas.cards);
    expect(g.fast.core).toEqual(pack.sedia_kelas.cards);
    for (const b of g.plan.blocks) expect(b.minutes).toBe(45);
    // blocks C and D lead to the stage entry
    const stageSteps = g.plan.blocks.flatMap((b: any) => b.steps.filter((x: any) => x.stage));
    expect(stageSteps.map((x: any) => `${x.stage}/${x.stage_section}`)).toEqual(['stage2/test', 'stage2/test', 'stage2/test', 'stage2/sheet', 'stage2/test']);
    expect(sectionsOf(g as GuruChapter)).toEqual(['plan', 'test', 'fast']);
  });

  it('a chapter file without kind review needs its teaching content; a review chapter needs its stage and pack, and they must match', () => {
    const base = () => JSON.parse(JSON.stringify(ch(18)));
    let g = base();
    g.review_pack.cards.pop();
    expect(errorsFor(g).join('\n')).toMatch(/review_pack\.cards does not match the Kelas pack of chapter 18/);
    g = base();
    g.review_pack.frames = ['ms-c18-f01'];
    expect(errorsFor(g).join('\n')).toMatch(/review_pack\.frames does not match/);
    g = base();
    delete g.review_pack;
    expect(errorsFor(g).join('\n')).toMatch(/a review chapter needs review_pack/);
    g = base();
    delete g.kind;
    expect(errorsFor(g).join('\n')).toMatch(/schema/);
    g = JSON.parse(JSON.stringify(ch(17)));
    g.stage = 'stage2';
    expect(errorsFor(g).join('\n')).toMatch(/only a review chapter has stage and review_pack/);
    g = base();
    g.plan.blocks[2].steps[0].stage = 'stage9';
    expect(errorsFor(g).join('\n')).toMatch(/names stage stage9, which has no file/);
  });

  it('chapter 17 passes the four new register pairs (kesian, makin, mak, ngantuk): it uses none, and a bare spoken form fails there', () => {
    expect(errorsFor(JSON.parse(JSON.stringify(ch(17))))).toEqual([]);
    expect(JSON.stringify(ch(17))).not.toMatch(/\b(kesian|makin|mak|ngantuk)\b/i);
    for (const [spoken, standard] of [['kesian', 'kasihan'], ['makin', 'semakin'], ['mak', 'emak'], ['ngantuk', 'mengantuk']]) {
      const g = JSON.parse(JSON.stringify(ch(17)));
      g.examples.groups[0].items[0].ms = `Saya ${spoken} dia.`;
      expect(errorsFor(g).join('\n'), spoken).toMatch(new RegExp(`register[^\\n]*${spoken}|${spoken}[^\\n]*${standard}`));
    }
  });
});

describe('Guru Stage 2 (content/guru/ms/stage2.json)', () => {
  const stages = loadStageFiles();
  const st2 = () => JSON.parse(JSON.stringify(stages.find((x: any) => x.stage === 2)));
  const stageErrors = (g: any) => checkGuru(packs, { stages: [g] }).errors;

  it('passes the schema, links, marks, parallel-versions, compulsory-pair, item-map and Malay checks (at chapter 18)', () => {
    expect(stageErrors(st2())).toEqual([]);
  });

  it('holds two parallel versions of 27 items, the scripts, the administration sheet and the record, shown after chapter 18', () => {
    const g = st2();
    expect(g.after_chapter).toBe(18);
    expect(g.review).toBeUndefined();
    expect(g.review_chapter).toEqual({ chapter: 18, components: ['review-18a', 'review-18b', 'review-18e'] });
    expect(g.test.minutes).toEqual({ listening: 12, reading: 15, writing: 18, speaking: 7 });
    for (const v of g.test.versions) {
      expect(v.papers.map((p: any) => p.sub_type)).toEqual(['listening', 'reading', 'writing', 'speaking']);
      const items = v.papers.flatMap((p: any) => p.parts.flatMap((x: any) => x.items));
      expect(items.length).toBe(27);
      expect(items.filter((i: any) => i.compulsory).map((i: any) => `${i.id.slice(2)}:${i.compulsory}`)).toEqual(['S2.1:request', 'S2.2:request', 'S2.3:mishap', 'S2.4:mishap']);
      for (const p of v.papers.filter((x: any) => x.sub_type !== 'speaking')) expect(p.parts.flatMap((x: any) => x.items).reduce((n: number, i: any) => n + i.marks, 0)).toBe(20);
      for (const i of items) expect(i.frames?.length, i.id).toBeGreaterThan(0);
    }
    expect(g.record).toMatchObject({ cefr: 'A2', completion: { label: 'Malay A2 · Stage 2 complete' }, hours: { total_blocks: 67, total_hours: 50.25 }, carry_forward: { chapters: [16, 17] } });
    expect(stageSectionsOf(g as GuruStage)).toEqual(['test', 'scripts', 'sheet', 'record']);
  });

  it('the pass mark is teacher guidance (48 of 80, at least 10 of 20 in each section), not a gate', () => {
    const g = st2();
    expect(g.test.pass).toMatchObject({ total: 48, section: 10 });
    expect(g.test.pass.status.en).toMatch(/not a gate/);
  });

  it('is linked both ways with chapter 18, and follows it in the teaching order', () => {
    const chapters = files.map((f: any) => f) as GuruChapter[];
    const seq = guruSequence(chapters, stages as GuruStage[]);
    const at = seq.findIndex((x) => x.kind === 'stage' && x.stage.stage === 2);
    expect(seq[at - 1]).toMatchObject({ kind: 'chapter', chapter: { chapter: 18 } });
    let g = st2();
    g.review_chapter.components[2] = 'review-18z';
    expect(checkGuru(packs, { stages: [g] }).errors.join('\n')).toMatch(/review component review-18z is not in chapter 18/);
  });

  // Each case re-runs the whole chapter check (about 4 s), so six of them in one test came close to the 30 s timeout on a slow CI run.
  // One test per case keeps every assertion and gives each its own budget.
  it('blocks a missing compulsory card', () => {
    const g = st2();
    g.test.versions[0].papers[3].parts[1].items[0].compulsory = 'mishap';
    expect(stageErrors(g).join('\n')).toMatch(/version A needs 2 compulsory request cards, not 1/);
  });

  it('blocks an item map that does not match', () => {
    const g = st2();
    g.sheet.sections.find((x: any) => x.heading.en === 'Item map · Version B').lines[1].en = 'B-L1 · 2 · ch 12 · c12-f04';
    expect(stageErrors(g).join('\n')).toMatch(/the item map of version B does not match its items/);
  });

  it('blocks a version that is not parallel', () => {
    const g = st2();
    g.test.versions[1].papers[1].parts[0].items.pop();
    expect(stageErrors(g).join('\n')).toMatch(/version B is not parallel to version A/);
  });

  it('blocks a frame that does not exist', () => {
    const g = st2();
    g.test.versions[0].papers[0].parts[0].items[0].frames = ['ms-c12-f99'];
    expect(stageErrors(g).join('\n')).toMatch(/frame ms-c12-f99 does not exist/);
  });

  it('blocks a record whose writing blocks differ from the chapter files', () => {
    const g = st2();
    g.record.hours.blocks.writing = 3;
    expect(stageErrors(g).join('\n')).toMatch(/the hours check says 3 writing blocks, the chapter files have 4/);
  });

  it('blocks a record whose total blocks do not add up', () => {
    const g = st2();
    g.record.hours.total_blocks = 66;
    expect(stageErrors(g).join('\n')).toMatch(/hours check blocks add up to 67, not 66/);
  });
});

describe('Guru print export (11 Dec 2026)', () => {
  const chapters = files as GuruChapter[];
  const stages = loadStageFiles() as GuruStage[];
  it('every chapter offers the lesson plan, the class handout, the test paper, the key and the full copy (review chapter 18: no handout)', () => {
    expect(chapters.length).toBe(18);
    for (const g of chapters) expect(chapterPrintKinds(g), `chapter ${g.chapter}`).toEqual(g.chapter === 18 ? ['plan', 'test', 'key', 'all'] : ['plan', 'handout', 'test', 'key', 'all']);
  });
  it('a learner printout has no answers or scripts and leaves out the plan, the culture notes and the fast course', () => {
    for (const g of chapters) {
      for (const k of ['handout', 'test'] as const) {
        const p = chapterPrintSpec(g, k);
        expect(p, `${g.chapter} ${k}`).toMatchObject({ learner: true, answers: false, scripts: false });
        expect(p.sections).not.toContain('plan');
        expect(p.sections).not.toContain('culture');
        expect(p.sections).not.toContain('fast');
      }
      expect(chapterPrintSpec(g, 'test').sections).toEqual(['test']);
      expect(chapterPrintSpec(g, 'plan')).toMatchObject({ sections: ['plan'], learner: false, scripts: false });
      expect(chapterPrintSpec(g, 'key')).toMatchObject({ learner: false, answers: true, scripts: true });
      expect(chapterPrintSpec(g, 'all').sections).toEqual(sectionsOf(g));
    }
    expect(chapterPrintSpec(c01() as GuruChapter, 'handout').sections).toEqual(['grammar', 'words', 'drills', 'conversation', 'listening', 'reading', 'tasks', 'skills']);
  });
  it('the Print button opens the printout that fits the section', () => {
    expect(defaultPrintKind('plan')).toBe('plan');
    expect(defaultPrintKind('fast')).toBe('plan');
    expect(defaultPrintKind('test')).toBe('test');
    expect(defaultPrintKind('drills')).toBe('handout');
    expect(defaultPrintKind(undefined)).toBe('handout');
  });
  it('both stages print the review (Stage 1), the test papers, the scripts, the key and the full copy, one version or both', () => {
    expect(stages.map((s) => s.stage)).toEqual([1, 2]);
    for (const s of stages) {
      expect(stagePrintKinds(s)).toEqual(s.review ? ['review', 'test', 'scripts', 'key', 'all'] : ['test', 'scripts', 'key', 'all']);
      expect(stagePrintSpec(s, 'test')).toMatchObject({ sections: ['test'], learner: true, answers: false, scripts: false });
      expect(stagePrintSpec(s, 'key')).toMatchObject({ sections: ['test', 'scripts'], learner: false, answers: true, scripts: true });
      expect(stagePrintSpec(s, 'all').sections).toEqual(stageSectionsOf(s));
      expect(parseStagePrint('test-a', s)).toEqual({ kind: 'test', version: 'A' });
      expect(parseStagePrint('key', s)).toEqual({ kind: 'key', version: null });
      expect(parseStagePrint('test-z', s)).toBeNull();
      expect(parseStagePrint('print', s)).toBeNull();
    }
  });
});
