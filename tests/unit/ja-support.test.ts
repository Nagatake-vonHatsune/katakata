// Japanese support text on dialogue lines and card notes (content/source/ja-support.json, tools/ja-support.mjs).
import { describe, expect, it } from 'vitest';
import { content, lineMeaning } from '../../src/core/content';
import { replyOptions } from '../../src/core/session';
import { applyJa, jaSupport } from '../../tools/ja-support.mjs';

const KANA = /[ぁ-んァ-ヶ一-龥]/;

describe('Japanese support text', () => {
  it('is in the packs as it is in the source', () => {
    const r = jaSupport();
    expect(r.behind, 'run npm run ja:support').toEqual([]);
    expect(r.gone).toEqual([]);
  });

  it('is Japanese, one text for each wrong reply', () => {
    for (const { line } of content.lines.values()) {
      if (line.ja) expect(line.ja, line.id).toMatch(KANA);
      if (line.choices_ja) expect(line.choices_ja.length, line.id).toBe(line.choices!.length);
      for (const c of line.choices_ja ?? []) expect(c, line.id).toMatch(KANA);
      if (line.choices_ja) expect(new Set([line.ja, ...line.choices_ja]).size, line.id).toBe(3);
    }
    for (const c of content.cards.values()) if (c.note_ja) expect(c.note, c.id).toBeTruthy();
  });

  it('reaches the reply step, and falls back to English', () => {
    const { answer, options } = replyOptions('ms-x08-d06');
    expect(lineMeaning(answer, 'ja')).toBe(answer.ja);
    expect(lineMeaning(answer, 'en')).toBe(answer.en);
    expect(options.every((o) => KANA.test(lineMeaning(o, 'ja')))).toBe(true);
    expect(replyOptions('ms-c01-s04').options.every((o) => KANA.test(lineMeaning(o, 'ja')))).toBe(true);
    expect(lineMeaning({ en: 'Hello' }, 'ja')).toBe('Hello');
  });

  it('is dropped when the line or note it was written for has changed', () => {
    const src = { lines: { l1: { ms: 'Baik.', ja: 'はい。' } }, notes: { c1: { en: 'A note.', ja: 'メモ。' } } };
    const pack = () => ({ cards: [{ id: 'c1', note: 'A note.' } as Record<string, unknown>], scenario: { lines: [{ id: 'l1', ms: 'Baik.', en: 'Okay.' } as Record<string, unknown>] } });
    const ok = pack();
    expect(applyJa(ok, src)).toEqual({ missing: [], stale: [] });
    expect(ok.cards[0].note_ja).toBe('メモ。');
    expect(ok.scenario.lines[0].ja).toBe('はい。');
    ok.cards[0].note = 'Another note.';
    ok.scenario.lines[0].ms = 'Tidak.';
    expect(applyJa(ok, src)).toEqual({ missing: [], stale: ['c1', 'l1'] });
    expect(ok.cards[0].note_ja).toBeUndefined();
    expect(ok.scenario.lines[0].ja).toBeUndefined();
  });
});
