/**
 * Pictures for the chapter readings (Sam, 22 Dec 2026): text-free pictures made in Canva, shown under a reading's setting
 * line. The words stay in the app: each picture's alt text is in the three interface languages. Manifest:
 * content/visuals/bacaan.json; files: public/visuals/bacaan/<file>-640.webp and <file>-1280.webp (docs/visuals.md).
 */
import manifest from '../../content/visuals/bacaan.json';

export const VISUAL_LANGS = ['ja', 'en', 'ms'] as const;
export const VISUAL_WIDTHS = [640, 1280] as const;
/** Every picture is 16:9; the width and height on the img keep the space while it loads. */
export const VISUAL_SIZE = { width: 1280, height: 720 } as const;

export interface Visual {
  file: string;
  /** The Canva media id the picture was made as, for remaking or replacing it. */
  canva?: string;
  /** False until the files are in public/visuals/bacaan/; only ready pictures show. */
  ready: boolean;
  alt: Record<string, string>;
}

export interface VisualManifest {
  chapters: Record<string, Visual>;
}

const chapters = (manifest as unknown as VisualManifest).chapters;

/** The reading picture for a chapter, or undefined when it has none ready. */
export function bacaanVisual(chapter: number, from: VisualManifest['chapters'] = chapters): Visual | undefined {
  const v = from[String(chapter)];
  return v?.ready ? v : undefined;
}

/** The alt text in the interface language, falling back to English. */
export const visualAlt = (v: Visual, lang: string): string => v.alt[lang] || v.alt.en || '';

/** The file for one width, relative to the app root. */
export const visualSrc = (v: Visual, width: number): string => `./visuals/bacaan/${v.file}-${width}.webp`;

export const visualSrcSet = (v: Visual): string => VISUAL_WIDTHS.map((w) => `${visualSrc(v, w)} ${w}w`).join(', ');
