// The checks for a course in another language (tools/course-check.mjs, content/rules/en.json and ja.json): every fixture, the words gate,
// and that a pack with a deliberate mistake fails with a message that names it. The English and Japanese courses on disk must pass.
import { describe, expect, it } from 'vitest';
import { courseProblems, courseRowProblems, courses, loadCourse, readingTexts, ruleHits, withEnding, WordGate } from '../../tools/course-check.mjs';
import { cardGlossProblems, loadTabs } from '../../tools/ledger/multilingual.mjs';
import { JaGate } from '../../tools/ja-reader.mjs';
import fixtures from '../../content/rules/en-fixtures.json';
import jaFixtures from '../../content/rules/ja-fixtures.json';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const en: Any = loadCourse('en');
const copy = (): Any => structuredClone(en);
const ja: Any = loadCourse('ja');

describe('the English rules', () => {
  it('leave right English alone at its chapter', () => {
    for (const [ch, text] of fixtures.clean as Array<[number, string]>) expect(ruleHits(en.rules, text, ch), `${ch}: ${text}`).toEqual([]);
  });

  it('catch each slip and each pattern used too early', () => {
    for (const [ch, text, rule] of fixtures.caught as Array<[number, string, string]>) expect(ruleHits(en.rules, text, ch).map((h: Any) => h.id), `${ch}: ${text}`).toContain(rule);
  });

  it('have a fixture for every rule', () => {
    const covered = new Set(fixtures.caught.map((x) => x[2]));
    for (const r of [...en.rules.structures, ...en.rules.never]) expect(covered.has(r.id), r.id).toBe(true);
  });

  it('know the words of the chapter and no others', () => {
    const gate = new WordGate(en.rules, en.packs);
    for (const w of fixtures.words) expect(gate.unknown(w.text, w.chapter)).toEqual(w.unknown);
  });

  it('open the regular forms of a word', () => {
    expect(withEnding('study', 's')).toContain('studies');
    expect(withEnding('watch', 's')).toContain('watches');
    expect(withEnding('go', 's')).toContain('goes');
    expect(withEnding('make', 'ing')).toContain('making');
    expect(withEnding('stop', 'ed')).toContain('stopped');
    expect(withEnding('big', 'er')).toContain('bigger');
    expect(withEnding('busy', 'est')).toContain('busiest');
    const pack = (chapter: number, text: string, pos: string) => ({ chapter, cards: [{ text, pos }] });
    const gate = new WordGate(en.rules, [pack(1, 'go', 'verb'), pack(2, 'book', 'noun')]);
    expect([gate.known('went', 8), gate.known('went', 9), gate.known('books', 1), gate.known('books', 2), gate.known('going', 3), gate.known('going', 4)]).toEqual([false, true, false, true, false, true]);
  });
});

describe('the English course on disk', () => {
  it('is the one course beside Malay, and passes', () => {
    expect(courses()).toContain('en');
    expect(courseProblems(en)).toEqual([]);
  });

  it('stands on the English tab of the shared word sheet, word and meaning', () => {
    const tabs: Any = loadTabs();
    expect(courseRowProblems(en, tabs.english.rows, 'English')).toEqual([]);
    const cards = [...en.packs, ...en.stretch].flatMap((p: Any) => p.cards.map((c: Any) => ({ id: c.id, gloss_en: c.meaning.en, gloss_ja: c.meaning.ja })));
    expect(cardGlossProblems(tabs, cards, 'english')).toEqual([]);
  });
});

describe('a pack with a mistake fails', () => {
  const cases: Array<[string, (c: Any) => void, RegExp]> = [
    ['a word not taught yet', (c) => (c.packs[0].patterns[0].sentences[1].text = 'Good morning, passenger.'), /«passenger», not taught by chapter 1/],
    ['a pattern from a later chapter', (c) => (c.packs[0].dialogue.lines[2].wrong[0].text = "I'll see you later."), /future, will, going to starts in chapter 9/],
    ['an English meaning that is the sentence', (c) => (c.packs[0].patterns[0].sentences[0].meaning.en = c.packs[0].patterns[0].sentences[0].text), /its en meaning is the sentence itself/],
    ['the same sentence twice', (c) => (c.packs[0].patterns[1].sentences[1].text = c.packs[0].patterns[0].sentences[1].text), /is in en-c01-f01 and en-c01-f02/],
    ['a reply step with no wrong replies', (c) => delete c.packs[0].dialogue.lines[3].wrong, /en-c01-s04 has no wrong replies/],
    ['Japanese missing', (c) => (c.packs[0].cards[4].meaning.ja = 'afternoon'), /«afternoon» is not Japanese/],
    ['a missing language', (c) => delete c.packs[0].cards[4].meaning.ms, /must have required property 'ms'/],
    ['the same word twice', (c) => (c.packs[0].cards[4].text = c.packs[0].cards[3].text), /is already en-c01-004/],
    ['a word in the reading not taught yet', (c) => (c.readings[0].lines[0].text = 'Good morning, passenger.'), /reading «Good morning, passenger.» uses «passenger»/],
    ['no reading', (c) => (c.readings = []), /chapter 1 has no reading/],
    ['a teacher page line not taught yet', (c) => (c.pages[0].grammar[0].qa[0].a = 'Good morning, passenger.'), /note a «Good morning, passenger.» uses «passenger»/],
    ['an English quote in a note not taught yet', (c) => (c.pages[0].culture.ms += ' «Mind the gap»'), /culture.ms «Mind the gap» uses/],
    ['a note that quotes more in one language', (c) => (c.pages[0].culture.ms += ' «Hello»'), /the Malay quotes 1 pieces of English, the English 0/],
    ['a teacher page test answer that does not fit the chapter', (c) => (c.pages[0].test[0].answer = 'passenger'), /test «Good passenger, Mr Tan.» uses «passenger»/],
    ['a teacher page naming no such pattern', (c) => (c.pages[0].grammar[0].patterns = ['f77']), /names pattern f77/],
    ['a conversation with too few gaps', (c) => c.pages[0].conversation.lines.forEach((l: { text: string }) => (l.text = l.text.replace(/\[\[|\]\]/g, ''))), /the conversation has 0 gaps/],
    ['a drill word not taught yet', (c) => (c.drills[0].steps[0].items[0].gap[2] = ', passenger.'), /step a «Good morning, passenger.» uses «passenger»/],
    ['a drill slip that is right', (c) => (c.drills[0].steps[0].items[0].wrong[0][0] = 'Good morning'), /is offered as wrong and is right/],
    ['a drill slip with no reason', (c) => delete c.drills[1].slips.am_i, /slip «am_i» for «am» has no words/],
    ['two drill items with one meaning', (c) => (c.drills[4].steps[0].items[1].meaning.ms = c.drills[4].steps[0].items[0].meaning.ms), /have the same ms meaning/],
    ['a ⚡ word that a chapter teaches', (c) => Object.assign(c.stretch[0].cards[0], { text: c.packs[0].cards[0].text, pos: c.packs[0].cards[0].pos }), /en-x01-001 «.+» is already en-c01-001/],
    ['a ⚡ word of another ⚡ stage', (c) => (c.stretch[1].patterns[0].sentences[0].text = 'Hello, my moustache.'), /en-x02-f01 sentence 1 .* uses «moustache», not taught by chapter 2/],
    ['a ⚡ decoy that is a tile', (c) => (c.stretch[0].patterns[0].decoys = ['are']), /decoy «are» is a tile of/],
    ['a ⚡ stage with two reply steps', (c) => c.stretch[0].dialogue.lines.filter((l: Any) => l.wrong).slice(2).forEach((l: Any) => delete l.wrong), /2 reply steps, 3 to 5 wanted/],
    ['an English drill cue that is the sentence', (c) => (c.drills[1].steps[0].items[0].meaning.en = 'I am from Osaka.'), /its en meaning is the sentence itself/],
  ];
  for (const [name, spoil, want] of cases)
    it(name, () => {
      const c = copy();
      spoil(c);
      expect(courseProblems(c).join('\n')).toMatch(want);
    });

  it('a card with no row, and a row with another word', () => {
    const rows = [{ ID: 'E-0001', English: 'hello', 'Kata-Kata (card IDs)': 'en-c01-002' }];
    const c = { lang: 'en', packs: [{ cards: [{ id: 'en-c01-001', text: 'hello' }, { id: 'en-c01-002', text: 'hi' }] }] };
    expect(courseRowProblems(c, rows, 'English')).toEqual(['en-c01-002 «hi» stands on E-0001 «hello»', 'en-c01-001 «hello» is on no row of the shared word sheet']);
  });

  it('a reading is checked with every value of its pools', () => {
    const texts = readingTexts(en.readings[0]);
    expect(texts.some((t: string) => t.includes('{'))).toBe(false);
    for (const v of en.readings[0].pools.greet) expect(texts.some((t: string) => t.includes(v.text))).toBe(true);
  });
});

describe('the Japanese rules', () => {
  it('leave right Japanese alone at its chapter', () => {
    for (const [ch, text] of jaFixtures.clean as Array<[number, string]>) expect(ruleHits(ja.rules, text, ch), `${ch}: ${text}`).toEqual([]);
  });

  it('catch each slip and each pattern used too early, and have a fixture for every rule', () => {
    for (const [ch, text, rule] of jaFixtures.caught as Array<[number, string, string]>) expect(ruleHits(ja.rules, text, ch).map((h: Any) => h.id), `${ch}: ${text}`).toContain(rule);
    const covered = new Set(jaFixtures.caught.map((x) => x[2]));
    for (const r of [...ja.rules.structures, ...ja.rules.never]) expect(covered.has(r.id), r.id).toBe(true);
  });

  it('know the words of the chapter and no others, however they end', () => {
    const gate = new JaGate(ja.rules, ja.packs);
    for (const w of jaFixtures.words) expect(gate.unknown(w.text, w.chapter)).toEqual(w.unknown);
    const pack = (chapter: number, text: string, pos: string) => ({ chapter, cards: [{ text, pos }] });
    const g = new JaGate(ja.rules, [pack(1, 'は', 'particle'), pack(4, '{食|た}べます', 'verb'), pack(5, '{高|たか}い', 'i-adjective')]);
    const ok = (t: string, ch: number) => g.unknown(t, ch).length === 0;
    expect([ok('{食|た}べます', 3), ok('{食|た}べます', 4), ok('{食|た}べません', 4), ok('{食|た}べました', 8), ok('{食|た}べました', 9), ok('{高|たか}くない', 5), ok('{高|たか}かった', 5)]).toEqual([false, true, true, false, true, true, false]);
  });
});

describe('the Japanese course on disk', () => {
  it('passes, and stands on the Japanese tab of the shared word sheet with its reading and both meanings', () => {
    expect(courses()).toContain('ja');
    expect(courseProblems(ja)).toEqual([]);
    const tabs: Any = loadTabs();
    expect(courseRowProblems(ja, tabs.japanese.rows, 'Japanese')).toEqual([]);
    const cards = ja.packs.flatMap((p: Any) => p.cards.map((c: Any) => ({ id: c.id, gloss_en: c.meaning.en, gloss_ms: c.meaning.ms })));
    expect(cardGlossProblems(tabs, cards, 'japanese')).toEqual([]);
    expect(cardGlossProblems(tabs, [{ ...cards[0], gloss_ms: 'selamat jalan' }], 'japanese').join()).toMatch(/gloss_ms «selamat jalan» is not in its ledger row/);
  });

  const cases: Array<[string, (c: Any) => void, RegExp]> = [
    ['a word not taught yet', (c) => (c.packs[0].patterns[0].sentences[1].text = '{電車|でんしゃ}‿です。'), /not taught by chapter 1/],
    ['kanji with no reading', (c) => (c.packs[0].patterns[0].sentences[1].text = '先生、おはようございます。'), /先生/],
    ['さん after your own name', (c) => (c.packs[0].dialogue.lines[2].wrong[0].text = '{私|わたし}‿は {田中|たなか}‿さん‿です。'), /さん is for other people/],
    ['a Japanese cue that is the sentence', (c) => (c.packs[0].patterns[0].sentences[0].meaning.ja = c.packs[0].patterns[0].sentences[0].text), /its ja meaning is the sentence itself/],
    ['a drill slip that is right', (c) => (c.drills[0].steps[0].items[0].wrong[0][0] = c.drills[0].steps[0].items[0].gap[1]), /is offered as wrong and is right/],
  ];
  for (const [name, spoil, want] of cases)
    it(`${name} fails`, () => {
      const c: Any = structuredClone(ja);
      spoil(c);
      expect(courseProblems(c).join('\n')).toMatch(want);
    });
});

describe('Japanese meanings as labels', () => {
  it('drop the full stop some have in the word sheet', async () => {
    const { asLabel } = await import('../../src/core/packs');
    expect(asLabel('試着する。')).toBe('試着する');
    expect(asLabel('同じではない。違う。')).toBe('同じではない、違う');
    expect(asLabel('りんご')).toBe('りんご');
  });
});
