// The multilingual ledger tabs (content/ledger/*.csv), their links check and the shared-meanings index the word cards read.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { cardGlossProblems, linkProblems, liveCards, loadTabs, sharedJson, sharedMeanings } from '../../tools/ledger/multilingual.mjs';
import { sharedRows, type SharedIndex } from '../../src/core/shared';
import type { Card } from '../../src/core/types';

const root = join(__dirname, '../..');
type Tabs = Record<string, { header: string[]; rows: Record<string, string>[] }>;
const tabs = loadTabs(root) as Tabs;
const index = JSON.parse(readFileSync(join(root, 'content', 'ledger', 'shared-meanings.json'), 'utf8')) as SharedIndex;
const card = (id: string, gloss_en: string, gloss_ja: string) => ({ id, term: 'x', gloss_en, gloss_ja }) as unknown as Card;

describe('multilingual ledger tabs', () => {
  it('give every live card its gloss from its ledger row', () => {
    expect(cardGlossProblems(tabs, liveCards(root))).toEqual([]);
  });

  it('accept a whole meaning, one of its parts or a linked sense, and catch any other gloss', () => {
    // sekali L-0188 «once; very (after an adjective)»; jumpa L-0576 «to find; to meet, see (someone)» (sense «to find»)
    const ok = [
      { id: 'ms-c04-034', gloss_en: 'once', gloss_ja: '一回' },
      { id: 'ms-c06-008', gloss_en: 'very (after an adjective)', gloss_ja: 'とても（後置）' },
      { id: 'ms-c01-024', gloss_en: 'to find; to meet, see (someone)', gloss_ja: '見つける；会う' },
    ];
    expect(cardGlossProblems(tabs, ok)).toEqual([]);
    const p = cardGlossProblems(tabs, [{ id: 'ms-c06-008', gloss_en: 'very much', gloss_ja: 'とても（後置）' }]);
    expect(p).toHaveLength(1);
    expect(p[0]).toContain('ms-c06-008 gloss_en «very much»');
  });

  it('pass the links check', () => {
    expect(linkProblems(tabs)).toEqual([]);
  });

  it('catch a broken link', () => {
    const copy = structuredClone(tabs) as Tabs;
    copy.links.rows[0]['To ID'] = 'S-9999';
    copy.links.rows[1].Type = 'sense';
    copy.links.rows[1]['Fit / subtype'] = 'close';
    const p = linkProblems(copy);
    expect(p.some((x: string) => x.includes(`${copy.links.rows[0].ID} is a sense link to «S-9999»`))).toBe(true);
    expect(p.some((x: string) => x.includes('with «close»'))).toBe(true);
  });

  it('give the committed shared-meanings index', () => {
    const ids = new Set(Object.keys(index.cards));
    expect(sharedJson(sharedMeanings(tabs, ids))).toBe(readFileSync(join(root, 'content', 'ledger', 'shared-meanings.json'), 'utf8'));
  });
});

describe('shared meanings on a card', () => {
  it('sampai shows both of its meanings, with the English word for «to arrive»', () => {
    const c = card('ms-c04-050', 'to arrive; until', '着く；〜まで');
    const en = sharedRows(c, 'en', index)!;
    expect(en.map((r) => r.gloss)).toEqual(['to arrive', 'until']);
    expect(en[0].words).toContainEqual({ lang: 'en', text: 'arrive' });
    expect(sharedRows(c, 'ja', index)!.map((r) => r.gloss)).toEqual(['着く', '〜まで']);
  });

  it('leaves out a meaning that only repeats the card and has no words, and a word that repeats the gloss', () => {
    const x: SharedIndex = {
      cards: { a: ['S-1', 'S-2'] },
      senses: { 'S-1': { en: 'meeting', ja: '会議', words: { en: [], ja: [] } }, 'S-2': { en: 'a gathering', ja: '集まり', words: { en: ['gathering'], ja: ['集まり'] } } },
    };
    const rows = sharedRows(card('a', 'meeting', '会議'), 'ja', x)!;
    expect(rows).toEqual([{ gloss: '集まり', words: [{ lang: 'en', text: 'gathering' }] }]);
    expect(sharedRows(card('a', 'meeting', '会議'), 'en', null)).toBeNull();
  });
});
