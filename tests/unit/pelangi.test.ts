// Warna & Saiz · Pelangi (src/core/pelangi.ts), the rainbow colour slider: its words against the ledger, the guard (every name and
// sentence it can show runs the stage checker at chapter 5, or 15 with the shade words; «firus» and «indigo» are the only words
// from outside), what each end and middle of the two sliders is called, the colours, and the interface strings.
import { describe, expect, it } from 'vitest';
import { Checker, isExtensionPlace, loadLedger, placedChapter } from '../../tools/stage-rules.mjs';
import en from '../../i18n/en.json';
import ja from '../../i18n/ja.json';
import ms from '../../i18n/ms.json';
import { indonesianForms } from '../../src/core/nombor';
import {
  ARC_IDS, BAND, HUES, hueAt, liveHex, PELANGI_COLOURS, PELANGI_LEDGER, PELANGI_MS, PELANGI_TONE_CHAPTER, pointOf, POS_MAX, rainbowTrack, sayColour, SHADE_MAX, SHADE_PURE, shadeTrack, type Said,
} from '../../src/core/pelangi';
import { claimReading, COLOURS, TONES } from '../../src/core/sifat';

const byId = new Map((loadLedger() as Array<Record<string, string>>).map((r) => [r.ID, r]));
const core = (id: string) => {
  const place = byId.get(id)!['Kata-Kata place'];
  return isExtensionPlace(place) ? null : placedChapter(place);
};
/** Every slider position the screen can reach (both step by 2). */
function all(tones: boolean): Said[] {
  const out: Said[] = [];
  for (let pos = 0; pos <= POS_MAX; pos += 2) for (let shade = 0; shade <= SHADE_MAX; shade += 2) out.push(sayColour(pos, shade, tones));
  return out;
}
function guard(strings: string[], chapter: number): string[] {
  const r = new Checker().inspect(strings.map((text, i) => ({ unit: 'pelangi', chapter, source: `pelangi|${i}`, text, source_text: text, kind: 'model' })));
  const found = [
    ...Object.values(r.violations as Record<string, { check: string; term: string; reasons: string[] }>).map((v) => `${v.check}: ${v.term} (${v.reasons.join(' ')})`),
    ...Object.values(r.ledger_gaps as Record<string, { term: string }>).map((v) => `ledger gap: ${v.term}`),
  ];
  for (const s of strings) for (const f of indonesianForms(s)) found.push(`indonesian: ${s}: ${f}`);
  return found;
}
const strings = (xs: Said[]) => [...new Set(xs.flatMap((s) => [s.ms, s.sentence.ms, ...(s.also ? [s.also] : [])]))];

describe('words', () => {
  it('names all eleven colours of the Warna part, and only «firus» and «indigo» besides', () => {
    const ids = PELANGI_COLOURS.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const c of COLOURS) expect(ids).toContain(c.id);
    expect(PELANGI_COLOURS.filter((c) => c.extra).map((c) => c.ms)).toEqual(['firus', 'indigo']);
    expect(ids.length).toBe(COLOURS.length + 2);
  });
  it('every word is a live ledger row with that word; the plain colours are chapter 5 core, the shades chapter 15', () => {
    for (const c of PELANGI_COLOURS) {
      const row = byId.get(c.ledger)!;
      expect(row, c.id).toBeTruthy();
      expect(row['Review status']).not.toBe('Retired');
      expect(row.Malay.split('/').map((x) => x.trim())).toContain(c.ms);
      expect(core(c.ledger), c.ms).toBe(c.extra ? null : 5);
    }
    expect(byId.get(PELANGI_LEDGER.pelangi)!.Malay).toBe(PELANGI_MS.toLowerCase());
    for (const T of Object.values(TONES)) expect(core(T.ledger)).toBe(PELANGI_TONE_CHAPTER);
  });
});

describe('guard', () => {
  it('every name and sentence is clean at chapter 5 (without the shade words)', () => {
    expect(guard(strings(all(false).filter((s) => !s.extra)), 5)).toEqual([]);
  });
  it('and at chapter 15 with them; they would fail at chapter 5', () => {
    const xs = strings(all(true).filter((s) => !s.extra));
    expect(xs).toContain('biru muda');
    expect(guard(xs, 15)).toEqual([]);
    expect(guard(['Kad ini biru muda.'], 5)).not.toEqual([]);
  });
  it('before chapter 15 no name has a shade word', () => {
    for (const s of all(false)) {
      expect(s.tone).toBeUndefined();
      expect(s.ms).not.toMatch(/muda|gelap|tua/);
    }
  });
});

describe('names along the sliders', () => {
  const at = (id: string, shade: number, tones = false) => sayColour(pointOf(id).pos, shade, tones).ms;
  it('the rainbow runs in its order, one name per colour, and every colour button lands on its own colour', () => {
    const seen: string[] = [];
    for (let pos = 0; pos <= POS_MAX; pos += 2) {
      const n = sayColour(pos, SHADE_PURE, false).ms;
      if (seen.at(-1) !== n) seen.push(n);
    }
    expect(seen).toEqual(['merah', 'oren', 'kuning', 'hijau', 'firus', 'biru', 'indigo', 'ungu', 'merah jambu', 'kelabu']);
    expect(ARC_IDS).toEqual(HUES.slice(0, 8).map((H) => H.id));
    for (const c of PELANGI_COLOURS)
      for (const tones of [false, true]) {
        const { pos, shade } = pointOf(c.id);
        const s = sayColour(pos, shade, tones);
        expect(s.ms, c.id).toBe(c.ms);
        expect(s.hex, c.id).toBe(c.hex);
      }
  });
  it('white and black are the ends of light to dark, light red is merah jambu, dark orange is coklat', () => {
    for (const H of HUES) {
      expect(at(H.id, 0)).toBe('putih');
      expect(at(H.id, SHADE_MAX)).toBe('hitam');
      expect(liveHex(pointOf(H.id).pos, 0)).toBe('#ffffff');
    }
    for (const tones of [false, true]) {
      expect(at('merah', 20, tones)).toBe('merah jambu');
      expect(at('jingga', 80, tones)).toBe('coklat');
    }
    expect(at('biru', 20)).toBe('biru');
    expect(at('biru', 80)).toBe('biru');
  });
  it('with the shade words: biru muda, biru gelap (also biru tua), the hues of Level 2', () => {
    expect(sayColour(pointOf('biru').pos, 20, true)).toMatchObject({ ms: 'biru muda', en: 'light blue', hex: '#90caf9', also: undefined });
    expect(sayColour(pointOf('biru').pos, 80, true)).toMatchObject({ ms: 'biru gelap', also: 'biru tua', en: 'dark blue', hex: '#0d47a1' });
    expect(sayColour(pointOf('jingga').pos, SHADE_PURE, true).also).toBe('jingga');
  });
  it('the sentence is the trainer\'s own: «Kad ini biru.»', () => {
    for (const c of COLOURS) {
      const { pos, shade } = pointOf(c.id);
      expect(sayColour(pos, shade, false).sentence.ms).toBe(claimReading({ rel: 'colour', noun: 'kad', colour: c.id }).text);
    }
  });
  it('positions outside the sliders are held at their ends', () => {
    expect(hueAt(-5).id).toBe('merah');
    expect(hueAt(POS_MAX + 50).id).toBe('kelabu');
    expect(sayColour(POS_MAX + 50, 999, true).ms).toBe('hitam');
    expect(POS_MAX).toBe((HUES.length - 1) * BAND);
  });
  it('every live colour and track is made of real hex colours', () => {
    for (const s of all(true)) expect(s.hex).toMatch(/^#[0-9a-f]{6}$/);
    expect(rainbowTrack().match(/#[0-9a-f]{6}/g)).toHaveLength(HUES.length);
    expect(shadeTrack(30).match(/#[0-9a-f]{6}/g)).toHaveLength(5);
  });
});

describe('interface strings', () => {
  it('every pelangi.* string is in English, Japanese and Malay', () => {
    const keys = (d: object) => Object.keys(d).filter((k) => k.startsWith('pelangi.')).sort();
    expect(keys(en)).toHaveLength(10);
    expect(keys(ja)).toEqual(keys(en));
    expect(keys(ms)).toEqual(keys(en));
  });
});
