// Imbuhan (src/core/imbuhan.ts, src/core/imbuhan-words.ts): every word against the ledger (a live row, the whole Meaning in both
// languages), the sound-change rules give every listed form, the wrong spellings are never live ledger words or known real
// words, every sentence word is a live ledger word, and the rounds.
import { describe, expect, it } from 'vitest';
import { loadTabs } from '../../tools/ledger/multilingual.mjs';
import { indonesianForms } from '../../src/core/nombor';
import en from '../../i18n/en.json';
import ja from '../../i18n/ja.json';
import { IMBUHAN_WORDS } from '../../src/core/imbuhan-words';
import { IMB, IMB_PARTS, REAL_LOOKALIKES, berOf, fits, imbMeaning, imbQuestion, imbRound, imbStrings, nasal, wrongSpellings, type ImbDir } from '../../src/core/imbuhan';

function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Row = Record<string, string>;
const tabs = loadTabs() as { ledger: { rows: Row[] } };
const liveRows = tabs.ledger.rows.filter((r) => r['Review status'] !== 'Retired');
const forms = (cell: string) => [cell.trim(), ...cell.split('/').map((a) => a.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim())].map((x) => x.toLowerCase());
const liveWords = new Set(liveRows.flatMap((r) => forms(r.Malay)));
const byId = new Map(tabs.ledger.rows.map((r) => [r.ID, r]));
const tokens = (s: string) => s.toLowerCase().replace(/[.,!?«»"]/g, ' ').split(/\s+/).filter((w) => w && w !== '_____');

describe('words against the ledger', () => {
  it('every entry is a live row with that word and its whole Meaning', () => {
    for (const [w, [id, e, j]] of Object.entries(IMBUHAN_WORDS)) {
      const r = byId.get(id);
      expect(r, `${w} ${id}`).toBeTruthy();
      expect(r!['Review status'], id).not.toBe('Retired');
      expect(forms(r!.Malay), id).toContain(w);
      expect(e, `${id} en`).toBe(r!['Meaning (EN)'].trim());
      expect(j, `${id} ja`).toBe(r!['Meaning (JA)'].trim());
    }
  });
  it('every item and base is in the word list', () => {
    for (const p of IMB_PARTS)
      for (const x of IMB[p].items) {
        expect(IMBUHAN_WORDS[x.form], `${p} ${x.form}`).toBeTruthy();
        if (x.base) expect(IMBUHAN_WORDS[x.base], `${p} ${x.base}`).toBeTruthy();
      }
    for (const f of IMB.akar.families!) for (const w of f) expect(IMBUHAN_WORDS[w], w).toBeTruthy();
  });
});

describe('sound changes', () => {
  it('ber- gives every ber- form', () => {
    for (const x of IMB.ber.items) expect(berOf(x.base!)).toBe(x.form);
  });
  it('meN- gives every meN- form, and the -i forms with meN-', () => {
    for (const x of IMB.meN.items) expect(nasal(x.base!, 'me'), x.base).toBe(x.form);
    for (const x of IMB.i.items) if (x.base) expect(nasal(x.base, 'me') + 'i').toBe(x.form);
  });
  it('peN- gives every peN- person (pe- with ber- verbs aside) and every peN-…-an form', () => {
    for (const x of IMB.peN.items) if (!['pekerja', 'pelajar', 'pesakit'].includes(x.form)) expect(nasal(x.base!, 'pe'), x.base).toBe(x.form);
    for (const x of IMB.peNan.items) if (x.base) expect(nasal(x.base, 'pe') + 'an', x.base).toBe(x.form);
  });
  it('the wrong spellings: three for each spelling question, never the answer, never a live ledger word or a known real word', () => {
    let n = 0;
    for (const p of IMB_PARTS)
      for (const x of IMB[p].items)
        if (fits(p, x, 'form')) {
          n++;
          const w = wrongSpellings(p, x.base!);
          expect(w.length, x.form).toBe(3);
          for (const v of w) {
            expect(v).not.toBe(x.form);
            expect(liveWords.has(v), `${x.form}: ${v}`).toBe(false);
            expect(REAL_LOOKALIKES.has(v)).toBe(false);
          }
        }
    expect(n).toBeGreaterThan(40);
  });
});

describe('sentences and strings', () => {
  it('di- sentences: every word a live ledger word, the two options a meN- and a di- form of one root', () => {
    for (const s of IMB.di.sentences!) {
      expect(s.ms.split('_____').length).toBe(2);
      for (const w of tokens(s.ms)) expect(liveWords.has(w), `${s.ms}: ${w}`).toBe(true);
      expect(liveWords.has(s.me) && liveWords.has(s.di)).toBe(true);
      expect(s.di.startsWith('di')).toBe(true);
      expect(IMB.di.items.some((x) => x.form === s.di)).toBe(true);
      expect(s.ms).not.toMatch(/oleh (saya|kamu|awak|anda)/);
    }
  });
  it('no retired words and no Indonesian forms', () => {
    for (const s of imbStrings()) {
      for (const w of ['set', 'lupakan', 'fon']) expect(tokens(s)).not.toContain(w);
      expect(indonesianForms(s), s).toEqual([]);
    }
  });
});

describe('questions and rounds', () => {
  it('every kind each part uses: the answer once, four options (two for di- sentences, the sort labels for sorts)', () => {
    const rnd = seeded(3);
    for (const p of IMB_PARTS)
      for (const dir of new Set(IMB[p].dirs) as Set<ImbDir>)
        for (const x of IMB[p].items) {
          if (!fits(p, x, dir)) continue;
          const q = imbQuestion(p, x, dir, rnd);
          expect(new Set(q.options).size, `${p} ${dir} ${x.form}`).toBe(q.options.length);
          expect(q.answer, `${p} ${dir} ${x.form}`).toBeGreaterThanOrEqual(0);
          if (dir === 'form' || dir === 'pick') expect(q.options[q.answer]).toBe(x.form);
          if (dir === 'root') expect(q.options[q.answer]).toBe(x.base);
          if (dir === 'meaning') {
            expect(q.options[q.answer]).toBe(`w:${x.form}`);
            expect(new Set(q.options.map((o) => imbMeaning(o, 'en'))).size).toBe(q.options.length);
            expect(q.options.length).toBe(4);
          }
          if (dir === 'cloze') expect(q.options.length).toBe(2);
          if (dir === 'sort') expect(q.options[q.answer]).toBe(x.sort);
        }
  });
  it('a round is eight questions on its part', () => {
    for (const p of IMB_PARTS)
      for (let seed = 1; seed < 8; seed++) {
        const r = imbRound(p, seeded(seed));
        expect(r.length, p).toBe(8);
        for (const q of r) expect(q.part).toBe(p);
      }
  });
});

describe('interface strings', () => {
  it('every imb.* key in both languages, and a label for every sort', () => {
    const keys = Object.keys(en).filter((k) => k.startsWith('imb.'));
    expect(keys.length).toBeGreaterThan(10);
    for (const k of keys) expect((ja as Record<string, string>)[k], k).toBeTruthy();
    for (const p of IMB_PARTS) {
      expect((en as Record<string, string>)[`imb.part.${p}`], p).toBeTruthy();
      for (const s of IMB[p].sorts ?? []) expect((en as Record<string, string>)[`imb.sort.${p}.${s}`], `${p} ${s}`).toBeTruthy();
    }
  });
});
