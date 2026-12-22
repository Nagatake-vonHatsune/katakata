// Warna & Saiz · Pelangi: the rainbow colour slider (Sam, 22 Dec 2026: «a rainbow and color slider that names each color», beside
// today's colour trainer, which stays as it is). Pure: two slider positions in, the live colour and its Malay name out (no DOM), so
// every name and sentence the screen can show is unit-tested (tests/unit/pelangi.test.ts).
//
// Two sliders: `pos` runs along the rainbow (merah … merah jambu, then a grey end), `shade` runs from light (0) through the pure
// colour (50) to dark (100). The name is the nearest colour. The names follow what the chapters teach:
//   chapter 5   the eleven colours of the Warna part: white and black are the two ends of the light–dark slider, light red is
//               «merah jambu» and dark orange is «coklat», as people say; a light or dark blue is still «biru».
//   chapter 15  shades (`tones`): «biru muda», «biru gelap / biru tua» (ledger L-2036, L-2039, L-2035), as in Level 2.
// Two rainbow colours have no chapter («firus», «indigo»: ledger rows marked for a check): they carry an «extra word» label and
// are never asked in a round.
import { colourOf, SHADE_BASES, TONES, type Tone } from './sifat';

/** Japanese here is a draft until a native speaker has read it. */
export const PELANGI_JA_REVIEW = 'pending';
/** The chapter the shade words («muda», «gelap», «tua») are placed at. */
export const PELANGI_TONE_CHAPTER = 15;
/** The title word (ledger row). */
export const PELANGI_MS = 'Pelangi';

/** A named colour: `ledger` is its row, `extra` a word no chapter teaches, `ja` the Japanese colour noun. */
export interface Hue { id: string; ms: string; also?: string; ledger: string; extra?: true; hex: string; light: string; dark: string; en: string; ja: string }

const core = (id: string, ja: string, light: string, dark: string): Hue => {
  const c = colourOf(id);
  return { id, ms: c.ms, also: c.variant?.ms, ledger: c.ledger, hex: c.hex, light, dark, en: c.en, ja };
};
/** The words of the slider that are not chapter 5 colours: ledger rows of their own. */
export const PELANGI_LEDGER = { pelangi: 'L-2452', firus: 'L-2453', indigo: 'L-2454' };

/** The colours along the slider, in rainbow order; grey is the end of the bar. The hues are the ones the trainer's pictures use. */
export const HUES: Hue[] = [
  core('merah', '赤', '#f48fb1', '#8e1b1b'),
  core('jingga', 'オレンジ色', '#ffcc80', '#795548'),
  core('kuning', '黄色', '#fff59d', '#b28704'),
  core('hijau', '緑', SHADE_BASES.hijau.muda, SHADE_BASES.hijau.gelap),
  { id: 'firus', ms: 'firus', ledger: PELANGI_LEDGER.firus, extra: true, hex: '#1fb8b0', light: '#a3e4df', dark: '#0b5f5b', en: 'turquoise', ja: '青緑' },
  core('biru', '青', SHADE_BASES.biru.muda, SHADE_BASES.biru.gelap),
  { id: 'indigo', ms: 'indigo', ledger: PELANGI_LEDGER.indigo, extra: true, hex: '#3f3d9e', light: '#a9a8dc', dark: '#211f5e', en: 'indigo', ja: '藍色' },
  core('ungu', '紫', '#d3a4dd', '#4a148c'),
  core('merahjambu', 'ピンク', '#fbd3df', '#c2527a'),
  core('kelabu', '灰色', '#d2d2d2', '#555555'),
];
/** The rainbow itself, from the outside in (no pink or grey: they are on the slider, not in a rainbow). */
export const ARC_IDS = ['merah', 'jingga', 'kuning', 'hijau', 'firus', 'biru', 'indigo', 'ungu'];
const PUTIH: Hue = core('putih', '白', '#ffffff', '#ffffff');
const HITAM: Hue = core('hitam', '黒', '#212121', '#212121');
const COKLAT: Hue = core('coklat', '茶色', '#795548', '#3e2723');
/** Every colour the slider names (the «jump to» buttons). */
export const PELANGI_COLOURS: Hue[] = [...HUES.slice(0, 9), COKLAT, PUTIH, HUES[9], HITAM];
export const hueOf = (id: string): Hue => {
  const c = PELANGI_COLOURS.find((x) => x.id === id);
  if (!c) throw new Error(`no colour ${id}`);
  return c;
};

/** Slider units per colour, and the slider's end: a colour's own point is every BAND units. */
export const BAND = 20;
export const POS_MAX = (HUES.length - 1) * BAND;
export const SHADE_MAX = 100;
export const SHADE_PURE = 50;
/** Where a shade starts to have its own name, and where it is white or black. */
const LIGHT = { tone: 33, white: 6 };
const DARK = { tone: 67, black: 94 };
/** The points of the light–dark slider that show a hue's `light` and `dark` colour. */
const LIGHT_AT = 20;
const DARK_AT = 80;

const clamp = (n: number, max: number) => Math.min(max, Math.max(0, n));
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
function mix(a: string, b: string, k: number): string {
  const [x, y] = [rgb(a), rgb(b)];
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join('');
}
/** One hue's colour at a shade: white → light → the colour → dark → black. */
function shadeHex(H: Hue, shade: number): string {
  if (shade <= LIGHT_AT) return mix('#ffffff', H.light, shade / LIGHT_AT);
  if (shade <= SHADE_PURE) return mix(H.light, H.hex, (shade - LIGHT_AT) / (SHADE_PURE - LIGHT_AT));
  if (shade <= DARK_AT) return mix(H.hex, H.dark, (shade - SHADE_PURE) / (DARK_AT - SHADE_PURE));
  return mix(H.dark, HITAM.hex, (shade - DARK_AT) / (SHADE_MAX - DARK_AT));
}
/** The live colour: it runs smoothly between two neighbouring colours. */
export function liveHex(pos: number, shade: number): string {
  const p = clamp(pos, POS_MAX) / BAND;
  const i = Math.min(HUES.length - 2, Math.floor(p));
  const s = clamp(shade, SHADE_MAX);
  return mix(shadeHex(HUES[i], s), shadeHex(HUES[i + 1], s), p - i);
}
/** The nearest colour on the rainbow slider. */
export const hueAt = (pos: number): Hue => HUES[Math.round(clamp(pos, POS_MAX) / BAND)];

/** What the screen says for two slider positions. */
export interface Said {
  /** The colour named (its shade apart). */
  colour: Hue;
  tone?: Tone;
  /** The name in Malay, and its equal other form («oren / jingga», «biru gelap / biru tua»). */
  ms: string;
  also?: string;
  en: string;
  ja: string;
  /** The name in a sentence about the card on the screen: «Kad ini biru.» */
  sentence: { ms: string; en: string; ja: string };
  extra: boolean;
  hex: string;
}
export function sayColour(pos: number, shade: number, tones: boolean): Said {
  const H = hueAt(pos);
  const s = clamp(shade, SHADE_MAX);
  const side: Tone | undefined = s <= LIGHT.tone ? 'muda' : s >= DARK.tone ? 'gelap' : undefined;
  let colour = H;
  let tone = side;
  if (s <= LIGHT.white) [colour, tone] = [PUTIH, undefined];
  else if (s >= DARK.black) [colour, tone] = [HITAM, undefined];
  else if (H.id === 'merah' && side === 'muda') [colour, tone] = [hueOf('merahjambu'), undefined];
  else if (H.id === 'jingga' && side === 'gelap') [colour, tone] = [COKLAT, undefined];
  if (!tones) tone = undefined;
  const T = tone && TONES[tone];
  const ms = T ? `${colour.ms} ${T.ms}` : colour.ms;
  // «oren muda» keeps one line: its other form is taught with the plain colour.
  const also = T ? (T.alt ? `${colour.ms} ${T.alt.ms}` : undefined) : colour.also;
  const en = T ? `${T.en} ${colour.en}` : colour.en;
  const ja = T ? T.ja + colour.ja : colour.ja;
  return { colour, tone, ms, also, en, ja, sentence: { ms: `Kad ini ${ms}.`, en: `This card is ${en}.`, ja: `このカードは${ja}です。` }, extra: !!colour.extra, hex: liveHex(pos, shade) };
}

/** Where the sliders go for a colour's button. */
export function pointOf(id: string): { pos: number; shade: number } {
  const at = (h: string) => HUES.findIndex((x) => x.id === h) * BAND;
  if (id === 'putih') return { pos: at('kelabu'), shade: 0 };
  if (id === 'hitam') return { pos: at('kelabu'), shade: SHADE_MAX };
  if (id === 'coklat') return { pos: at('jingga'), shade: DARK_AT };
  return { pos: at(id), shade: SHADE_PURE };
}

/** The CSS gradients of the two tracks. The handle (34 px wide) stops half its width from each end, so the colours do too. */
const track = (stops: Array<[string, number]>) => `linear-gradient(to right, ${stops.map(([hex, k]) => `${hex} calc(17px + (100% - 34px) * ${k.toFixed(4)})`).join(', ')})`;
export const rainbowTrack = (): string => track(HUES.map((H, i) => [H.hex, i / (HUES.length - 1)]));
export const shadeTrack = (pos: number): string => track([0, LIGHT_AT, SHADE_PURE, DARK_AT, SHADE_MAX].map((s) => [liveHex(pos, s), s / SHADE_MAX]));
