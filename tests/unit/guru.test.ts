import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkGuru, guruCounts, loadGuruFiles, malaySpans, guruStrings } from '../../tools/guru-check.mjs';
import { runs, sectionsOf, sectionOfComponent, pick, type GuruChapter } from '../../src/core/guru';

const ROOT = join(__dirname, '../..');
function allPacks() {
  const walk = (d: string): string[] => readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : n.endsWith('.json') ? [join(d, n)] : []));
  return walk(join(ROOT, 'content/ms')).map((f) => JSON.parse(readFileSync(f, 'utf8')));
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
    g.grammar.notes[0].frame = 'ms-c02-f01';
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
