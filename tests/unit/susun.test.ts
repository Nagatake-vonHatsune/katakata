// Susun Ayat alternatives (Sam, 12 Dec 2026): each Kelas frame's other sentences pass the stage checker at the
// frame's chapter, use no banned word, differ from the example and from each other, and make a puzzle of 3+ tiles.
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { STAGE3_FROM } from '../../tools/affix-guard.mjs';
import { Checker } from '../../tools/stage-rules.mjs';
import { ALTERNATIVES, STRETCH_ALTERNATIVES, pickVariant, variants } from '../../src/core/susun';
import { forgetRecent } from '../../src/core/fresh';
import { tiles } from '../../src/games/susun-ayat';
import type { Frame } from '../../src/core/types';

const BANNED = [/\bset\b/i, /\blupakan\b/i, /\bfon\b/i, /assalamualaikum/i];
const dir = 'content/ms/kelas';
const frames = new Map<string, Frame & { chapter: number }>();
for (const f of readdirSync(dir).filter((n) => n.endsWith('.json'))) {
  const pack = JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')) as { chapter: number; frames: Frame[] };
  for (const fr of pack.frames) frames.set(fr.id, { ...fr, chapter: pack.chapter });
}

describe('Susun Ayat alternatives', () => {
  it('every Kelas frame has at least two other sentences, and every key is a Kelas frame', () => {
    for (const id of Object.keys(ALTERNATIVES)) expect(frames.has(id), id).toBe(true);
    for (const id of frames.keys()) expect(ALTERNATIVES[id]?.length ?? 0, id).toBeGreaterThanOrEqual(2);
  });

  it('each sentence differs from the example and the others, with English and Japanese and 3+ tiles', () => {
    const problems: string[] = [];
    for (const [id, alts] of Object.entries(ALTERNATIVES)) {
      const f = frames.get(id)!;
      const seen = new Set([f.example.trim()]);
      for (const a of alts) {
        if (seen.has(a.ms.trim())) problems.push(`${id}: repeats «${a.ms}»`);
        seen.add(a.ms.trim());
        if (!a.en?.trim() || !a.ja?.trim()) problems.push(`${id}: missing a gloss for «${a.ms}»`);
        if (tiles(a.ms).length < 3) problems.push(`${id}: under 3 tiles «${a.ms}»`);
        for (const b of BANNED) if (b.test(a.ms)) problems.push(`${id}: banned word in «${a.ms}»`);
      }
    }
    expect(problems).toEqual([]);
  });

  it('every sentence passes the stage checker at its frame\'s chapter', () => {
    const problems: string[] = [];
    const checker = new Checker(); // one for all frames: it reads the whole word list
    for (const [id, alts] of Object.entries(ALTERNATIVES)) {
      const f = frames.get(id)!;
      const r = checker.inspect(
        [f.example, ...alts.map((a) => a.ms)].map((text, i) => ({ unit: `susun-${id}`, chapter: f.chapter, source: `susun|${id}|${i}`, text, kind: 'model', ...(f.chapter >= STAGE3_FROM ? { extension: true } : {}) })),
      );
      // The frame's own example is checked with its pack; a spoken form it teaches («kat», «ni») may recur in its alternatives.
      const own = new Set(tiles(f.example.toLowerCase().replace(/[^\p{L}\s-]/gu, ' ')));
      for (const v of Object.values(r.violations as Record<string, { check: string; term: string; reasons: string[]; evidence: Array<{ text: string }> }>))
        // So may a word of its own example that a later chapter teaches since (chapter 3: «bangunan», Ch29).
        if (!((v.check === 'register' || (v.check === 'ledger' && v.evidence.every((e) => e.text === f.example))) && own.has(v.term)))
        problems.push(`${id} (ch ${f.chapter}) ${v.check} ${v.term}: ${v.reasons.join('; ')} in «${v.evidence[0]?.text}»`);
      for (const v of Object.values(r.ledger_gaps as Record<string, { term: string; evidence: Array<{ text: string }> }>))
        if (v.evidence.some((e) => e.text !== f.example))
        problems.push(`${id} (ch ${f.chapter}) ledger gap ${v.term} in «${v.evidence[0]?.text}»`);
    }
    expect(problems).toEqual([]);
  });

  it('a run picks a sentence the last runs did not use, where the frame has enough', () => {
    forgetRecent();
    const f = frames.get('ms-c06-f01')!;
    expect(variants(f).length).toBe(5);
    const picks = [0, 1, 2].map(() => pickVariant(f).ms);
    expect(new Set(picks).size).toBe(3);
  });

  it('every Malay ⚡ frame has three other sentences: words of its stage, no decoy among the tiles', () => {
    const dir2 = 'content/ms/stretch';
    const checker = new Checker();
    const problems: string[] = [];
    let n = 0;
    for (const file of readdirSync(dir2).filter((x) => x.endsWith('.json'))) {
      const pack = JSON.parse(readFileSync(`${dir2}/${file}`, 'utf8')) as { chapter: number; frames: Frame[] };
      const segs: Array<{ unit: string; chapter: number; source: string; text: string; kind: string; extension: number }> = [];
      for (const f of pack.frames) {
        n++;
        const alts = STRETCH_ALTERNATIVES[f.id] ?? [];
        if (alts.length < 3) problems.push(`${f.id}: ${alts.length} other sentences`);
        if (new Set([f.example, ...alts.map((a) => a.ms)]).size !== alts.length + 1) problems.push(`${f.id}: a sentence twice`);
        expect(variants(f).map((v) => v.ms)).toEqual([f.example, ...alts.map((a) => a.ms)]);
        for (const a of alts) {
          if (!a.en?.trim() || !a.ja?.trim() || tiles(a.ms).length < 3) problems.push(`${f.id}: «${a.ms}» lacks a gloss or tiles`);
          for (const d of f.decoys ?? []) if (tiles(a.ms).some((w) => w.toLowerCase().replace(/[.,?!:]/g, '') === d)) problems.push(`${f.id}: the decoy «${d}» is a tile of «${a.ms}»`);
          for (const b of BANNED) if (b.test(a.ms)) problems.push(`${f.id}: banned word in «${a.ms}»`);
          segs.push({ unit: `susun-${f.id}`, chapter: pack.chapter, source: f.id, text: a.ms, kind: 'model', extension: pack.chapter });
        }
      }
      const r = checker.inspect(segs);
      for (const v of [...Object.values(r.violations), ...Object.values(r.ledger_gaps)] as Array<{ term: string; evidence: Array<{ text: string }> }>) problems.push(`ch ${pack.chapter}: ${v.term} in «${v.evidence[0]?.text}»`);
    }
    expect(problems).toEqual([]);
    expect(Object.keys(STRETCH_ALTERNATIVES).length).toBe(n);
  });
});
