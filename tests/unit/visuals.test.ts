import { describe, expect, it } from 'vitest';
import manifest from '../../content/visuals/bacaan.json';
import { VISUAL_LANGS, bacaanVisual, visualAlt, visualSrc, visualSrcSet, type VisualManifest } from '../../src/core/visuals';
import { checkVisuals } from '../../tools/visuals-check.mjs';

const fixture: VisualManifest['chapters'] = {
  '2': { file: 'c02-test', ready: true, alt: { ja: 'テスト', en: 'A test', ms: '' } },
  '4': { file: 'c04-test', ready: false, alt: { ja: 'まだ', en: 'Not yet', ms: 'Belum' } },
};

describe('reading pictures', () => {
  it('shows only ready pictures', () => {
    expect(bacaanVisual(2, fixture)?.file).toBe('c02-test');
    expect(bacaanVisual(4, fixture)).toBeUndefined();
    expect(bacaanVisual(99, fixture)).toBeUndefined();
  });

  it('gives the alt text in the interface language, else English', () => {
    expect(visualAlt(fixture['2'], 'ja')).toBe('テスト');
    expect(visualAlt(fixture['2'], 'ms')).toBe('A test');
  });

  it('builds relative file names and a srcset for both widths', () => {
    expect(visualSrc(fixture['2'], 640)).toBe('./visuals/bacaan/c02-test-640.webp');
    expect(visualSrcSet(fixture['2'])).toBe('./visuals/bacaan/c02-test-640.webp 640w, ./visuals/bacaan/c02-test-1280.webp 1280w');
  });

  it('has alt text in every interface language for every picture in the manifest', () => {
    for (const [ch, v] of Object.entries((manifest as unknown as VisualManifest).chapters)) {
      for (const l of VISUAL_LANGS) expect(v.alt[l]?.trim(), `${ch} ${l}`).toBeTruthy();
    }
  });

  it('passes the content check', () => {
    expect(checkVisuals().errors).toEqual([]);
  });
});
