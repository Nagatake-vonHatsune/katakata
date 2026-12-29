// Kedai Tanaka (src/core/kedai.ts), Jaring! (src/core/jaring.ts) and Cakap (src/core/cakap.ts): the data check, and that every round is fair.
import { describe, expect, it } from 'vitest';
import { checkGames } from '../../tools/games-check.mjs';
import { seeded } from '../../src/core/bacaan';
import { CAKAP_SIZE, conversationOf, hasConversation, rolesOf, sentencesOf } from '../../src/core/cakap';
import { contentFor } from '../../src/core/content';
import { kanaOf, plain } from '../../src/core/ja';
import { numberKana } from '../../tools/ja-reader.mjs';
import { JARING_RIGHT, JARING_SIZE, JARING_WRONG, jaringRound, strangers, webCard, WEBS } from '../../src/core/jaring';
import { change, counterForm, englishNumber, KEDAI_OPTIONS, KEDAI_SIZE, moneyLabel, purchase, PURSE, purseOf, sayMoney, SHOPS, shopFor, showMoney, visit, yenText } from '../../src/core/kedai';

describe('games content', () => {
  it('passes the content check: words by chapter, webs of four, prices', () => {
    expect(checkGames().errors).toEqual([]);
  });
  it('has webs for every chapter of the three courses, 1 to 18', () => {
    for (const lang of ['ms', 'en', 'ja'] as const) {
      const chapters = new Set(WEBS.find((w) => w.lang === lang)!.webs.map((w) => w.chapter));
      for (let c = 1; c <= 18; c++) expect(chapters.has(c), `${lang} ${c}`).toBe(true);
    }
  });
});

describe('Kedai Tanaka', () => {
  it('gives five different things, each with one right counter among four', () => {
    for (const shop of SHOPS)
      for (let seed = 1; seed <= 60; seed++) {
        const v = visit(shop, seeded(seed));
        expect(v.length).toBe(KEDAI_SIZE);
        expect(new Set(v.map((p) => p.item)).size).toBe(KEDAI_SIZE);
        for (const p of v) {
          const at = `${shop.lang} ${p.order}`;
          expect(p.options.length, at).toBeGreaterThanOrEqual(3);
          expect(p.options.length, at).toBeLessThanOrEqual(KEDAI_OPTIONS);
          expect(new Set(p.options).size, at).toBe(p.options.length);
          expect(p.options[p.answer], at).toBe(counterForm(shop, p.item.counter, p.n));
          for (const other of p.item.also ?? []) expect(p.options, at).not.toContain(counterForm(shop, other, p.n));
          expect(p.order, at).toBe(p.gap[0] + p.options[p.answer] + p.gap[1]);
          expect(plain(p.order), at).not.toMatch(/[{}\u0000]|undefined/);
          expect(p.price, at).toContain(p.money);
          expect(p.cents % 10, at).toBe(0);
          expect(p.cents, at).toBeLessThan(10_000);
          expect(p.cents, at).toBeGreaterThan(0);
        }
      }
  });
  it('says one and several as the course does', () => {
    const ms = shopFor('ms')!;
    const en = shopFor('en')!;
    const item = (s: typeof ms, w: string) => s.items.find((i) => i.word === w)!;
    expect(purchase(ms, item(ms, 'telur'), 3, 50, seeded(1))).toMatchObject({ order: 'Saya mahu tiga biji telur.', cents: 150, price: 'Harganya satu ringgit lima puluh sen.' });
    expect(purchase(ms, item(ms, 'ikan'), 1, 800, seeded(1)).order).toBe('Saya mahu seekor ikan.');
    expect(purchase(en, item(en, 'tea'), 1, 250, seeded(1))).toMatchObject({ order: 'Can I have a cup of tea, please?', price: "That's two ringgit fifty sen, please." });
    expect(purchase(en, item(en, 'eggs'), 2, 600, seeded(1)).order).toBe('Can I have two boxes of eggs, please?');
  });
  it('says a Japanese number and its counter as one word, with its own reading', () => {
    const ja = shopFor('ja')!;
    const item = (w: string) => ja.items.find((i) => plain(i.word) === w)!;
    const p = purchase(ja, item('傘'), 3, 1200, seeded(1));
    expect(plain(p.order)).toBe('傘を 3本 ください。');
    expect(kanaOf(p.order)).toBe('かさを さんぼん ください。');
    expect(kanaOf(p.price)).toBe('さんぜんろっぴゃくえんです。');
    expect(p.counters[p.answer]).toBe('本');
    expect(showMoney(p.cents, ja)).toBe('3600円');
    const cards = contentFor('ja').cards;
    for (const [c, id] of Object.entries(ja.cards!)) expect(plain(cards.get(id)!.term), id).toBe(c);
    expect(cards.get(ja.cards!['本'])!.gloss_en).not.toMatch(/book/);
    for (let n = 10; n < 10_000; n += 10) {
      expect(yenText(n)).toBe(`{${n}円|${numberKana(n)}えん}`);
      const coins = change(n, purseOf(ja));
      expect(coins.reduce((a, b) => a + b, 0)).toBe(n);
      expect(coins.length).toBeLessThanOrEqual(18);
    }
  });
  it('every sum can be paid exactly from the purse', () => {
    for (let c = 10; c < 10_000; c += 10) expect(change(c).reduce((a, b) => a + b, 0)).toBe(c);
    expect(PURSE.map((v) => moneyLabel(v)).slice(-4)).toEqual(['RM1', '50 sen', '20 sen', '10 sen']);
    expect(englishNumber(47)).toBe('forty-seven');
    expect(sayMoney(80, 'en')).toBe('eighty sen');
    expect(sayMoney(1200, 'en')).toBe('twelve ringgit');
  });
});

describe('Jaring!', () => {
  it('gives six webs, each with three words that belong and three that have nothing to do with it', () => {
    for (const { lang, webs } of WEBS)
      for (const chapter of new Set(webs.map((w) => w.chapter)))
        for (let seed = 1; seed <= 12; seed++) {
          const round = jaringRound(webs, chapter, seeded(seed));
          expect(round.length, `${lang} ${chapter}`).toBe(Math.min(JARING_SIZE, webs.filter((w) => w.chapter <= chapter).length));
          for (const q of round) {
            const at = `${lang} ${chapter} ${q.web.hub}`;
            expect(q.words.filter((w) => w.right).length, at).toBe(JARING_RIGHT);
            expect(q.words.filter((w) => !w.right).length, at).toBe(JARING_WRONG);
            expect(new Set(q.words.map((w) => w.term)).size, at).toBe(JARING_RIGHT + JARING_WRONG);
            for (const w of q.words) if (!w.right) expect([q.web.hub, ...q.web.links], at).not.toContain(w.term);
          }
        }
  });
  it('a wrong word is on no web with the hub, and always from a chapter already open', () => {
    for (const { webs } of WEBS)
      for (const w of webs) {
        const far = strangers(w, webs, Math.max(2, w.chapter));
        expect(far.length, w.hub).toBeGreaterThanOrEqual(JARING_WRONG);
        for (const x of webs) if (x.hub === w.hub || x.links.includes(w.hub)) for (const t of [x.hub, ...x.links]) expect(far, w.hub).not.toContain(t);
      }
  });
  it('every word has its card, with a meaning', () => {
    for (const { lang, webs } of WEBS) {
      const cards = [...contentFor(lang).cards.values()];
      for (const t of new Set(webs.flatMap((w) => [w.hub, ...w.links]))) expect(webCard(t, cards)?.gloss_en, `${lang} ${t}`).toBeTruthy();
    }
  });
});

describe('Cakap', () => {
  it('has sentences for every chapter, and a conversation with two people or more', () => {
    for (const lang of ['ms', 'en', 'ja'] as const)
      for (const ch of contentFor(lang).chapters) {
        const at = `${lang} ${ch.chapter}`;
        const list = sentencesOf(ch, seeded(ch.chapter));
        expect(list.length, at).toBe(Math.min(CAKAP_SIZE, ch.frames.length));
        expect(new Set(list.map((l) => l.id)).size, at).toBe(list.length);
        for (const l of list) expect(l.ms && l.en, at).toBeTruthy();
        if (!hasConversation(ch)) continue;
        expect(conversationOf(ch).length, at).toBe(ch.scenario.lines.length);
        for (const who of rolesOf(ch)) expect(conversationOf(ch).some((l) => l.who === who), at).toBe(true);
      }
  });
});
