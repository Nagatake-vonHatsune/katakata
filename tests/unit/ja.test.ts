// Japanese as a language to learn (src/core/ja.ts, content/ja): the reading marks and tile cuts, the word orders that are as right as the
// model, romaji, the voice's text; and the Japanese course's sessions, drills, reading, teacher page and timed test.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { build, COURSE_PASSAGES, passageFor, seeded, shapeProblems } from '../../src/core/bacaan';
import { firstStepsUrl } from '../../src/core/bridge';
import { activities, buildSlides } from '../../src/core/classroom';
import { content, contentFor, setCourse } from '../../src/core/content';
import { courseAvailable, courseInfo, readRoute, routeIn } from '../../src/core/course';
import { hasCourseGuru, loadCourseGuru } from '../../src/core/course-guru';
import { CUT, hasMarks, jaBuilt, jaOrders, jaSpeech, jaTiles, kanaOf, plain, romaji, rubyParts, squash } from '../../src/core/ja';
import { drillPacks, drillSteps } from '../../src/core/latihan';
import { buildDialogue, buildSedia, buildToday, replyOptions } from '../../src/core/session';
import { buildMatches, itemId, silapPool, silapQuestion, silapRound, tilesOf } from '../../src/core/silap';
import { defaultState, replaceState } from '../../src/core/state';
import rules from '../../content/rules/ja.json';
import { wrongCounts } from '../../tools/ja-reader.mjs';

const S = '{私|わたし}‿は {学生|がくせい}‿です。';
const japanese = contentFor('ja');
const rng = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

beforeEach(async () => {
  setCourse('ms');
  await replaceState(defaultState());
});
afterEach(() => setCourse('ms'));

describe('marked Japanese text', () => {
  it('reads plain, in kana, and in pieces; other text is left alone', () => {
    expect(plain(S)).toBe('私は 学生です。');
    expect(kanaOf(S)).toBe('わたしは がくせいです。');
    expect(squash(S)).toBe('私は学生です');
    expect(rubyParts(S)).toEqual([{ base: '私', kana: 'わたし' }, 'は ', { base: '学生', kana: 'がくせい' }, 'です。']);
    expect(hasMarks('Saya {name} pelajar.')).toBe(false);
    for (const x of ['Selamat pagi!', 'I’m {name}.', 'おはよう']) expect(plain(x)).toBe(x);
  });

  it('cuts into tiles at spaces, at the marks, and after a comma or full stop', () => {
    expect(jaTiles(S)).toEqual(['{私|わたし}', 'は', '{学生|がくせい}', 'です。']);
    expect(jaTiles('はい、そうです。また {明日|あした}。')).toEqual(['はい、', 'そうです。', 'また', '{明日|あした}。']);
  });

  it('takes phrases in another right order, but never the predicate first, a topic after its object, or a broken phrase', () => {
    const s = `{私|わたし}${CUT}は {明日|あした} {大阪|おおさか}${CUT}へ {行|い}きます。`;
    const orders = jaOrders(s).map(squash);
    expect(orders).toContain('私は明日大阪へ行きます');
    expect(orders).toContain('明日私は大阪へ行きます');
    expect(orders.every((o) => o.endsWith('行きます'))).toBe(true);
    const shop = `{私|わたし}${CUT}は {大|おお}きい {店|みせ}${CUT}で {本|ほん}${CUT}を {買|か}います。`;
    expect(jaBuilt(['本', 'を', '大きい', '店', 'で', '買います'], shop)).toBe(false);
    expect(jaBuilt(['私', 'は', '本', 'を', '大きい', '店', 'で', '買います'], shop)).toBe(true);
    expect(jaBuilt(['本', 'を', '私', 'は', '大きい', '店', 'で', '買います'], shop)).toBe(false);
    expect(jaBuilt(['私', 'は', '店', 'で', '大きい', '本', 'を', '買います'], shop)).toBe(false);
  });

  it('keeps a smaller clause inside a sentence whole (chapters 10 to 18)', () => {
    const orders = (x: string) => jaOrders(x).map(squash);
    expect(orders(`{友|とも}だち${CUT}が {作|つく}った ケーキ${CUT}を {食|た}べました。`)).toEqual(['友だちが作ったケーキを食べました']);
    expect(orders(`{車|くるま}${CUT}を {運転|うんてん}する こと${CUT}が できます。`)).toEqual(['車を運転することができます']);
    expect(orders(`これ${CUT}を {見|み}て${CUT}も いいです${CUT}か。`)).toEqual(['これを見てもいいですか']);
    expect(orders(`{本当|ほんとう}${CUT}の こと${CUT}を {言|い}わずに${CUT}は いられません。`)).toEqual(['本当のことを言わずにはいられません']);
    expect(orders(`{駅|えき}${CUT}へ {友|とも}だち${CUT}を {迎|むか}え${CUT}に {行|い}きました。`)).toEqual(['駅へ友だちを迎えに行きました']);
    expect(orders(`{駅|えき}${CUT}で {拾|ひろ}った {財布|さいふ}${CUT}を {交番|こうばん}${CUT}に {届|とど}けました。`)).toEqual(expect.arrayContaining(['駅で拾った財布を交番に届けました', '交番に駅で拾った財布を届けました']));
  });

  it('gives romaji with long vowels, and は as wa where it is the particle', () => {
    expect(romaji(`{水|みず}${CUT}を`)).toBe('mizu o');
    expect(romaji('こんにちは')).toBe('konnichiwa');
    expect(romaji('{東京|とうきょう}')).toBe('tōkyō');
    expect(romaji('コーヒー')).toBe('kōhī');
    expect(romaji('{切符|きっぷ}')).toBe('kippu');
    expect(romaji('{金曜日|きんようび}')).toBe("kin'yōbi");
    expect(romaji(S)).toBe('watashi wa gakusei desu.');
  });

  it('speaks from the kanji without spaces, and from kana where a voice may misread', () => {
    expect(jaSpeech(S)).toBe('わたしは学生です。');
    expect(jaSpeech('Selamat pagi')).toBe('Selamat pagi');
    // the days of the month, as words and as figures, and how often (24 Dec 2026)
    expect(jaSpeech('{4月|しがつ} {8日|ようか}‿です。')).toBe('4月ようかです。');
    expect(jaSpeech('{週|しゅう}‿に {2回|にかい}')).toBe('週に 2回');
    expect(jaSpeech('{何日|なんにち}‿です‿か。')).toBe('なんにちですか。');
  });
});

describe('the Japanese course', () => {
  it('is open to every learner, with its own addresses and its own progress', () => {
    expect(courseInfo('ja').open).toBe(true); // Sam, 29 Dec 2026: «no need teacher mode lock let it be open»
    expect([courseAvailable('ja', false), courseAvailable('ja', true)]).toEqual([true, true]);
    expect(readRoute('ja/latihan/c01/a', 'ms')).toEqual({ course: 'ja', route: 'latihan/c01/a', keep: false });
    expect(routeIn('ja', 'guru/1')).toBe('ja/guru/1');
    for (const id of [...japanese.cards.keys(), ...japanese.frames.keys(), ...japanese.lines.keys()]) expect(id.startsWith('ja-'), id).toBe(true);
  });

  it('reads 上, 日 and 人 by their other sound when they end a longer word: 法律上 じょう, 給料日 び, 日本人 じん, 五階建て だて', () => {
    const raw = import.meta.glob(['../../content/ja/{kelas,bacaan,latihan,guru}/*.json', '../../content/cerita/ja/*.json'], { eager: true, query: '?raw', import: 'default' }) as Record<string, string>;
    expect(Object.keys(raw).length).toBeGreaterThan(200);
    for (const [f, text] of Object.entries(raw)) {
      expect(text, f).not.toMatch(/\{(法律|安全|仕事|健康|制度|規則)\|[^}]+\}(",\s*")?\{上\|うえ\}/); // the second part of a drill sentence is a tile of its own
      expect(text, f).not.toMatch(/\{(給料|誕生|記念)\|[^}]+\}\{日\|ひ\}/);
      expect(text, f).not.toMatch(/\{(日本|外国)\|[^}]+\}\{人\|ひと\}/);
      expect(text, f).not.toMatch(/階\|[^}]+\}\{建\|た\}て/);
    }
  });

  it('reads 一日 as «one day» after chapter 9, 降 as ふ for rain and snow, and 日 as ひ in «休みの日»', () => {
    // Two chapters teach two readings of the same kanji: 一日 (ついたち, the 1st; いちにち, a day) and 降 (おります, get off; ふります, fall).
    const raw = import.meta.glob('../../content/ja/{kelas,bacaan,latihan,guru}/c[1-9]*.json', { eager: true, query: '?raw', import: 'default' }) as Record<string, string>;
    expect(Object.keys(raw)).toHaveLength((japanese.chapters.length - 9) * 5);
    for (const [f, text] of Object.entries(raw)) {
      expect(text, f).not.toContain('{一日|ついたち}');
      expect(text, f).not.toMatch(/お\{(兄\|あに|姉\|あね)\}/); // お兄さん is おにいさん, お姉さん is おねえさん
      expect(text, f).not.toMatch(/\{(雨|雪)\|[^}]+\}[^。"]{0,6}\{降\|お\}/);
      if (/latihan\/c1[48]/.test(f)) expect(text, f).not.toContain('{降|お}');
      // 日 is にち only in a date or a count of days (___日); «休みの日», «その日» read ひ.
      expect(text, f).not.toMatch(/(?<!___)\{日\|にち\}/);
    }
  });

  it('reads a number in kanji with its counter as one: 一週間 いっしゅうかん, 三人 さんにん', () => {
    const { counters } = rules;
    expect(wrongCounts('{一|いち}{週間|しゅうかん}、{三|さん}{人|ひと}、{六|ろく}か{月|げつ}、{何|なに}{人|ひと}、{何|なに}{度|ど}', counters)).toHaveLength(5);
    expect(wrongCounts('{一|ひと}{人|り}、{三|さん}{分|ぶん}の{一|いち}、{三|さん}{年|ねん}、{何|なん}{人|にん}', counters)).toEqual([]);
    expect(wrongCounts('{何|なに}でも、{何|なに}だ、{何|なん}でも、{何|なに}も', counters)).toHaveLength(2);
    const raw = import.meta.glob(['../../content/ja/{kelas,bacaan,latihan,guru}/c*.json', '../../content/cerita/ja/c*.json'], { eager: true, query: '?raw', import: 'default' }) as Record<string, string>;
    for (const [f, text] of Object.entries(raw)) expect(wrongCounts(text, counters), f).toEqual([]);
  });

  it('explains every word, sentence and line in English and Malay', () => {
    for (const c of japanese.cards.values()) expect([c.gloss_en, c.gloss_my].every((x) => x && !/[\u3040-\u30ff\u4e00-\u9fff]/.test(x)), c.id).toBe(true);
    for (const ch of japanese.chapters) for (const l of ch.scenario.lines) expect(Boolean(l.en && l.my), l.id).toBe(true);
  });

  it('builds class prep, today, the dialogue and the class activities, with reasons for each wrong reply', () => {
    setCourse('ja');
    for (const ch of content.chapters) {
      expect(buildSedia(ch.chapter).steps.length).toBeGreaterThan(10);
      expect(buildToday().steps.length).toBeGreaterThan(5);
      expect(buildDialogue(ch.chapter).steps.length).toBe(ch.scenario.lines.length - 1);
      for (const a of activities({ kind: 'chapter', chapter: ch.chapter })) if (a.count) expect(buildSlides({ kind: 'chapter', chapter: ch.chapter }, a.id).length, a.id).toBeGreaterThan(0);
      for (const l of ch.scenario.lines.slice(1)) {
        const o = replyOptions(l.id);
        expect(o.options.length, l.id).toBe(3);
        for (const w of o.options.filter((x) => x.why)) expect([w.en, w.my].every(Boolean), l.id).toBe(true);
      }
    }
  });

  it('has a reading, a drill pack and a teacher page for each chapter', async () => {
    expect(COURSE_PASSAGES.flatMap(shapeProblems)).toEqual([]);
    expect(drillPacks('ja').map((p) => p.chapter)).toEqual(japanese.chapters.map((c) => c.chapter));
    for (const ch of japanese.chapters) {
      const p = passageFor(ch.chapter, 'ja')!;
      for (let seed = 1; seed <= 20; seed++) {
        const v = build(p, seeded(seed));
        // A value drawn into a line leaves no slot behind; the reading marks are drawn, so they may stay.
        for (const l of v.lines) for (const x of [l.ms, l.en, l.my]) expect(plain(x!), x).not.toMatch(/[{}‿]/);
        for (const q of v.questions) expect(q.kind === 'truefalse' || q.answer < q.options.length).toBe(true);
      }
      expect(hasCourseGuru(ch.chapter, 'ja')).toBe(true);
      expect((await loadCourseGuru(ch.chapter, 'ja'))!.chapter).toBe(ch.chapter);
    }
  });

  it('has a second reading for each chapter, of its own, with every slot filled', () => {
    for (const ch of japanese.chapters) {
      const p = passageFor(ch.chapter, 'ja', 2)!;
      expect(p?.part, `c${ch.chapter}b`).toBe(2);
      expect(p.title.ms).not.toBe(passageFor(ch.chapter, 'ja')!.title.ms);
      expect(p.ask! < p.questions.length, `c${ch.chapter}b: a repeat visit can ask others`).toBe(true);
      expect(p.questions.filter((q) => q.kind === 'choice').length, `c${ch.chapter}b`).toBeGreaterThanOrEqual(2);
      for (let seed = 1; seed <= 30; seed++) {
        const v = build(p, seeded(seed));
        for (const l of [...v.lines, ...v.questions.map((q) => q.q)]) for (const x of [l.ms, l.en, l.my]) expect(plain(x!), `c${ch.chapter}b`).not.toMatch(/[{}‿]/);
      }
    }
  });

  it('its drills give different questions with one right answer, and tiles that build the sentence', () => {
    for (const s of drillPacks('ja').flatMap(drillSteps)) {
      const r = silapRound(s, rng(11)).map((q) => itemId(q.item));
      expect(new Set(r).size).toBe(r.length);
      for (const it of silapPool(s)) {
        const q = silapQuestion(s, 'build', rng(3), it);
        expect(buildMatches(q, tilesOf(it.ms)), it.ms).toBe(true);
        expect(q.tiles!.length, it.ms).toBe(tilesOf(it.ms).length + 1);
        for (const dir of ['gap', 'fix'] as const) {
          const g = silapQuestion(s, dir, rng(2), it);
          expect(g.options.length, it.ms).toBe(3);
          expect(new Set(g.options.map((o) => plain(o.w ?? JSON.stringify(o)))).size, it.ms).toBe(3);
        }
      }
    }
  });

  it('leads to the same chapter’s Japanese First steps in Hanashishou, with the way back', () => {
    const url = firstStepsUrl(1, 'ja')!;
    const q = new URLSearchParams(url.split('?')[1]);
    expect(q.get('target')).toBe('ja');
    expect(q.get('back')).toBe('#/ja/sedia/1');
  });
});
