// Warna & Saiz: every picture the drill shows, drawn in plain inline SVG (no image files, no emoji, no network).
// One flat style: thick dark outlines, true hues, each picture on its own light card, so a colour reads the same in the
// light and the dark theme, on a phone and on the classroom TV. A picture never shows the Malay answer: measurements are
// numbers and units, prices are «RM» and a number, and colour names (the «Show names» toggle, for colour-blind learners)
// are in the interface language: Japanese for ja (赤, 青, 黄色 …), English for en, none for ms (the Malay word is already on
// the picture). Feedback draws the same picture with the Malay words on it (`words`).
import { getLang } from '../core/i18n';
import {
  colourOf, feelOf, nounOf, pairOf, tasteOf, TEMPS, attrKind, TYPICAL, ATTR2, FEATURES, SHADE_BASES, TONES,
  type Attr2, type Feature, type Sex, type SifatShown, type Temp,
} from '../core/sifat';
import { svg } from './nombor-charts';
import { abcSet, type AbcShown } from '../core/sifat-abc';

const INK = '#2b2b2b';
const CARD = '#fffdf8';
const SKIN = '#e0ac69';
const NS_STROKE = { stroke: INK, 'stroke-width': 3, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', 'vector-effect': 'non-scaling-stroke' };

type G = SVGElement;
const g = (attrs: Record<string, string | number>, ...kids: Array<SVGElement | null>): G => svg('g', attrs, ...kids);
const shape = (tag: string, attrs: Record<string, string | number>, fill: string): G => svg(tag, { ...NS_STROKE, fill, ...attrs });

/** A darker or lighter shade of a hex colour (amount −1 … 1). */
export function shade(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => Math.round(amount < 0 ? c * (1 + amount) : c + (255 - c) * amount));
  return '#' + ch.map((c) => c.toString(16).padStart(2, '0')).join('');
}

/** A name in the interface language (English for a Malay interface, so a question never shows its own answer). */
const local = (x: { en: string; ja: string | { attr: string } }): string => (getLang() === 'ja' ? (typeof x.ja === 'string' ? x.ja : x.ja.attr.replace(/[いの]$/, '')) : x.en);
export const colourName = (id: string): string => local(colourOf(id));
/** The label written under a swatch: the colour's name in the interface language, none for ms (never the answer's own word). */
export const colourLabel = (id: string): string => (getLang() === 'ms' ? '' : colourName(id));
/** Are colour names drawn? Asked for (`names`), and not in the Malay interface. */
export const namesOn = (names?: boolean): boolean => !!names && getLang() !== 'ms';
export const thingName = (id: string): string => (id === 'hari' ? (getLang() === 'ja' ? '今日' : 'today') : local(nounOf(id)));

// ---------------------------------------------------------------- things (each in a 100 × 100 box, standing on y = 100)

function rumah(c: string): G {
  return g({},
    shape('rect', { x: 18, y: 48, width: 64, height: 52 }, c),
    shape('path', { d: 'M8 52 L50 14 L92 52 Z' }, shade(c, -0.3)),
    shape('rect', { x: 42, y: 70, width: 16, height: 30 }, '#fff3d6'),
    shape('rect', { x: 23, y: 58, width: 13, height: 12 }, '#bbdefb'),
    shape('rect', { x: 64, y: 58, width: 13, height: 12 }, '#bbdefb'),
  );
}
/** A house with `floors` rows of windows, `h` units tall (the tall and the low building). */
function building(c: string, h: number, floors: number): G {
  const top = 100 - h;
  const kids: G[] = [shape('rect', { x: 20, y: top, width: 60, height: h }, c), shape('path', { d: `M12 ${top + 2} L50 ${top - 18} L88 ${top + 2} Z` }, shade(c, -0.3))];
  for (let f = 0; f < floors; f++) {
    const y = top + 8 + f * 26;
    if (y + 12 > 100 - 22) break;
    kids.push(shape('rect', { x: 28, y, width: 12, height: 12 }, '#bbdefb'), shape('rect', { x: 60, y, width: 12, height: 12 }, '#bbdefb'));
  }
  kids.push(shape('rect', { x: 43, y: 80, width: 14, height: 20 }, '#fff3d6'));
  return g({}, ...kids);
}
function kad(c: string): G {
  return g({},
    shape('rect', { x: 6, y: 40, width: 88, height: 56, rx: 7 }, c),
    svg('rect', { x: 7.5, y: 50, width: 85, height: 10, fill: shade(c, -0.35) }),
    shape('rect', { x: 16, y: 68, width: 16, height: 12, rx: 2 }, '#f2c94c'),
  );
}
function jam(c: string): G {
  return g({},
    shape('circle', { cx: 50, cy: 56, r: 42 }, c),
    shape('circle', { cx: 50, cy: 56, r: 31 }, '#fffdf7'),
    ...[0, 90, 180, 270].map((a) => svg('line', { x1: 50, y1: 29, x2: 50, y2: 34, stroke: INK, 'stroke-width': 3, transform: `rotate(${a} 50 56)` })),
    svg('line', { x1: 50, y1: 56, x2: 50, y2: 36, stroke: INK, 'stroke-width': 4, 'stroke-linecap': 'round' }),
    svg('line', { x1: 50, y1: 56, x2: 64, y2: 62, stroke: INK, 'stroke-width': 4, 'stroke-linecap': 'round' }),
  );
}
function epal(c: string): G {
  return g({},
    shape('path', { d: 'M50 34 C30 20 6 32 10 60 C14 88 36 102 50 94 C64 102 86 88 90 60 C94 32 70 20 50 34 Z' }, c),
    svg('path', { d: 'M50 34 C50 26 52 18 57 12', stroke: '#5d4037', 'stroke-width': 5, fill: 'none', 'stroke-linecap': 'round' }),
    shape('path', { d: 'M55 22 C64 10 78 10 82 16 C74 24 62 26 55 22 Z' }, c === '#43a047' ? '#1b5e20' : '#2e7d32'),
  );
}
function pisang(c: string): G {
  return g({},
    shape('path', { d: 'M8 46 C26 98 82 100 96 56 C84 72 36 80 18 38 Z' }, c),
    svg('path', { d: 'M18 40 C32 70 70 78 90 64', stroke: shade(c, -0.3), 'stroke-width': 2, fill: 'none' }),
    shape('circle', { cx: 12, cy: 42, r: 4 }, '#4e342e'),
    shape('circle', { cx: 95, cy: 58, r: 3 }, '#4e342e'),
  );
}
function mangga(c: string): G {
  return g({},
    shape('path', { d: 'M8 70 C2 50 24 34 52 36 C80 38 98 50 94 70 C90 90 64 98 40 94 C22 92 12 84 8 70 Z' }, c),
    svg('path', { d: 'M86 50 C88 44 92 40 96 38', stroke: '#5d4037', 'stroke-width': 5, fill: 'none', 'stroke-linecap': 'round' }),
  );
}
const BOWL = '#cfd8dc';
function bowl(): G {
  return shape('path', { d: 'M6 62 L94 62 C92 88 72 100 50 100 C28 100 8 88 6 62 Z' }, BOWL);
}
/** A bowl of rice: `amount` 1 is heaped, 0.15 a spoonful. */
function nasi(c: string, amount = 1): G {
  const top = 62 - 34 * amount;
  const w = 6 + 38 * Math.min(1, amount + 0.2);
  return g({},
    shape('path', { d: `M${50 - w} 62 C${50 - w} ${top + 6} ${50 - w / 2} ${top} 50 ${top} C${50 + w / 2} ${top} ${50 + w} ${top + 6} ${50 + w} 62 Z` }, c),
    bowl(),
  );
}
function mi(): G {
  const y = '#f9c74f';
  return g({},
    shape('path', { d: 'M12 62 C14 40 34 30 50 30 C66 30 86 40 88 62 Z' }, y),
    ...[0, 1, 2].map((i) => svg('path', { d: `M${20 + i * 4} ${56 - i * 9} q8 -7 15 0 t15 0 t15 0 t15 0`, stroke: shade(y, -0.35), 'stroke-width': 2.5, fill: 'none' })),
    bowl(),
  );
}
/** Gravy in a bowl: `amount` 1 to the brim, 0.2 a little at the bottom. */
function kuah(amount = 1): G {
  const top = 98 - 34 * amount;
  return g({},
    bowl(),
    svg('path', { d: `M${50 - 42 * Math.min(1, amount + 0.25)} ${top} L${50 + 42 * Math.min(1, amount + 0.25)} ${top} C${50 + 36 * amount} 96 ${50 - 36 * amount} 96 ${50 - 42 * Math.min(1, amount + 0.25)} ${top} Z`, fill: '#a0522d', stroke: INK, 'stroke-width': 2 }),
  );
}
const BREAD = '#e8b77a';
const CRUST = '#a8692e';
function roti(): G {
  return g({},
    shape('path', { d: 'M8 100 L8 58 C8 36 30 32 50 32 C70 32 92 36 92 58 L92 100 Z' }, CRUST),
    svg('path', { d: 'M16 96 L16 60 C16 44 32 40 50 40 C68 40 84 44 84 60 L84 96 Z', fill: BREAD }),
  );
}
/** A slice of bread (roti) from the front: 50 wide, 78 tall. */
const SLICE_D = 'M2 78 L2 38 C-9 25 -1 2 25 2 C51 2 59 25 48 38 L48 78 Z';
const SLICE_W = 50;
const SLICE_H = 78;
/** How far the thickness runs up the page per unit of depth (a corner view). */
const SLICE_RISE = 0.42;
/** The depth of the thick and the thin slice. */
const SLICE_DEPTH = [26, 7];
/**
 * A slice of bread with its thickness `d`: the face (crumb inside a crust ring) at the front and the edge running back to the
 * upper right as crust, so it reads as bread and the thickness is plain. Drawn as a stack of copies: an ink outline pass under a
 * crust pass leaves one clean outline around the whole.
 */
function slice(d: number): G {
  const steps = Math.max(3, Math.round(d / 1.5));
  const at = (i: number, extra: Record<string, string | number>) => svg('path', { d: SLICE_D, transform: `translate(${(d * i) / steps} ${-(d * SLICE_RISE * i) / steps})`, ...extra });
  const order = Array.from({ length: steps + 1 }, (_, i) => steps - i);
  return g({ class: 'sf-slice', 'data-depth': d },
    ...order.map((i) => at(i, { fill: INK, stroke: INK, 'stroke-width': 6, 'stroke-linejoin': 'round' })),
    ...order.map((i) => at(i, { fill: '#9a6226' })),
    svg('path', { d: SLICE_D, fill: '#c0803a', stroke: INK, 'stroke-width': 3, 'stroke-linejoin': 'round' }),
    svg('path', { d: SLICE_D, fill: '#f4e0b3', transform: 'translate(25 42) scale(0.8) translate(-25 -42)' }),
    ...[[17, 40], [31, 34], [24, 56], [36, 50], [15, 62], [33, 66]].map(([x, y]) => svg('circle', { cx: x, cy: y, r: 1.6, fill: '#d6a85f' })),
  );
}

/** Drinks in a glass, so the colour of the drink shows: coffee dark, tea amber with its tag, water clear. */
const DRINK: Record<string, string> = { kopi: '#4e342e', teh: '#c27a2c', air: '#cfe8f7' };
function glass(liquid: string, opts: { level?: number; ice?: number; tag?: boolean } = {}): G {
  const level = opts.level ?? 0.8;
  const top = 98 - 64 * level;
  const kids: G[] = [
    shape('path', { d: 'M20 28 L80 28 L73 100 L27 100 Z' }, '#f2f8fc'),
    svg('path', { d: `M${21.5 + (1 - level) * 6} ${top} L${78.5 - (1 - level) * 6} ${top} L72 98.5 L28 98.5 Z`, fill: liquid }),
  ];
  const cubes = [[34, top + 4], [52, top + 2], [42, top + 20], [58, top + 22], [32, top + 36], [50, top + 40]];
  for (let i = 0; i < (opts.ice ?? 0); i++) {
    const [x, y] = cubes[i];
    kids.push(svg('rect', { x, y: Math.min(y, 82), width: 14, height: 14, rx: 2, fill: '#e3f6ff', stroke: '#7fb3d5', 'stroke-width': 2, transform: `rotate(${(i * 23) % 30 - 12} ${x + 7} ${y + 7})` }));
  }
  kids.push(svg('path', { d: 'M20 28 L80 28 L73 100 L27 100 Z', fill: 'none', ...NS_STROKE }));
  if (opts.tag) kids.push(svg('path', { d: 'M62 50 C64 30 74 22 84 30 L84 40', stroke: INK, 'stroke-width': 2, fill: 'none' }), shape('rect', { x: 77, y: 40, width: 14, height: 16, rx: 2 }, '#fff3e0'));
  return g({}, ...kids);
}
function drink(n: string, opts: { ice?: number; level?: number } = {}): G {
  return glass(DRINK[n] ?? DRINK.air, { ...opts, tag: n === 'teh' });
}
function steam(): G {
  return g({ class: 'sf-steam' }, ...[34, 50, 66].map((x) => svg('path', { d: `M${x} 22 c-7 -7 7 -11 0 -18`, stroke: '#90a4ae', 'stroke-width': 3.5, fill: 'none', 'stroke-linecap': 'round' })));
}
/** A standing person `h` units tall (the tall one 100, the short one about 62). */
function orang(h: number, shirt: string): G {
  const top = 100 - h;
  const head = 11;
  const body = (h - 2 * head) * 0.5;
  return g({},
    svg('line', { x1: 43, y1: top + 2 * head + body - 2, x2: 41, y2: 99, stroke: '#455a64', 'stroke-width': 9, 'stroke-linecap': 'round' }),
    svg('line', { x1: 57, y1: top + 2 * head + body - 2, x2: 59, y2: 99, stroke: '#455a64', 'stroke-width': 9, 'stroke-linecap': 'round' }),
    shape('rect', { x: 34, y: top + 2 * head, width: 32, height: body + 4, rx: 9 }, shirt),
    shape('circle', { cx: 50, cy: top + head, r: head }, SKIN),
  );
}
// ---------------------------------------------------------------- Level 2 things and people

/** The colour a Level 2 thing is drawn in when its colour is not the point. */
const TYPICAL2: Record<string, string> = { baju: 'biru', kasut: 'hitam', buku: 'merah', payung: 'hitam', pen: 'biru', beg: 'hitam', dompet: 'coklat', meja: 'coklat', kotak: 'coklat' };
/** A T-shirt; `stripes` draws it white with bands of the colour. */
function baju(c: string, stripes = false): G {
  const body = 'M30 22 L42 16 Q50 26 58 16 L70 22 L92 40 L81 54 L72 47 L72 98 L28 98 L28 47 L19 54 L8 40 Z';
  return g({ 'data-stripes': stripes ? '1' : '0' },
    shape('path', { d: body }, stripes ? '#ffffff' : c),
    ...(stripes ? [52, 63, 74, 85].map((y) => svg('line', { x1: 29.5, y1: y, x2: 70.5, y2: y, stroke: c, 'stroke-width': 6 })) : []),
    svg('path', { d: body, fill: 'none', ...NS_STROKE }),
    svg('path', { d: 'M42 16 Q50 26 58 16', fill: 'none', stroke: INK, 'stroke-width': 3 }),
  );
}
/** A pair of shoes, side on. */
function kasut(c: string): G {
  const shoe = (dx: number, dy: number) => g({ transform: `translate(${dx} ${dy})` },
    shape('path', { d: 'M6 90 L6 70 Q8 60 20 61 L36 64 Q52 72 72 74 Q90 76 90 90 Z' }, c),
    shape('rect', { x: 5, y: 88, width: 86, height: 6, rx: 2 }, shade(c === '#ffffff' ? '#9e9e9e' : c, -0.45)),
    svg('path', { d: 'M30 66 l8 6 M38 64 l8 7', stroke: c === '#212121' ? '#9e9e9e' : '#ffffff', 'stroke-width': 2 }),
  );
  return g({}, shoe(4, -18), shoe(-2, 4));
}
/** A book: the cover facing, the pages along the right edge; `depth` is its thickness. */
function buku(c: string, depth = 12): G {
  const w = 56;
  const x = 50 - (w + depth) / 2;
  return g({ class: 'sf-book', 'data-depth': depth },
    shape('path', { d: `M${x + w} 22 L${x + w + depth} 14 L${x + w + depth} 92 L${x + w} 100 Z` }, '#fffdf2'),
    ...Array.from({ length: Math.max(1, Math.floor(depth / 5)) }, (_, i) => svg('line', { x1: x + w + 3 + i * 5, y1: 22 - (3 + i * 5) * (8 / Math.max(depth, 1)), x2: x + w + 3 + i * 5, y2: 98, stroke: '#cfc6b0', 'stroke-width': 1 })),
    shape('path', { d: `M${x} 22 L${x + depth} 14 L${x + w + depth} 14 L${x + w} 22 Z` }, shade(c, -0.25)),
    shape('rect', { x, y: 22, width: w, height: 78, rx: 2 }, c),
    svg('rect', { x: x + 4, y: 22, width: 6, height: 78, fill: shade(c, -0.3) }),
    shape('rect', { x: x + 18, y: 38, width: 28, height: 10, rx: 2 }, '#fffdf2'),
  );
}
function payung(c: string): G {
  return g({},
    svg('path', { d: 'M50 52 L50 90 q0 9 -9 9 q-7 0 -7 -7', fill: 'none', stroke: INK, 'stroke-width': 4, 'stroke-linecap': 'round' }),
    shape('path', { d: 'M4 54 Q50 -4 96 54 Q84 45 73 54 Q62 45 50 54 Q38 45 27 54 Q16 45 4 54 Z' }, c),
    svg('path', { d: 'M50 6 L27 54 M50 6 L73 54', stroke: shade(c === '#ffffff' ? '#9e9e9e' : c, -0.35), 'stroke-width': 2, fill: 'none' }),
    shape('circle', { cx: 50, cy: 6, r: 3 }, INK),
  );
}
/** A pen lying on a slant (a ballpoint with a cap in its colour). */
function pen(c: string): G {
  return g({ transform: 'rotate(-38 50 60)' },
    shape('rect', { x: 44, y: 8, width: 12, height: 74, rx: 4 }, '#eceff1'),
    shape('rect', { x: 44, y: 8, width: 12, height: 26, rx: 4 }, c),
    svg('rect', { x: 55, y: 14, width: 3, height: 22, fill: c, stroke: INK, 'stroke-width': 1 }),
    shape('path', { d: 'M44 82 L56 82 L50 98 Z' }, '#b0bec5'),
  );
}
/** A bag in a colour, with one feature: a long strap, a zip along the top, a pocket on the front. */
function beg(c: string, feature?: Feature): G {
  const dark = shade(c === '#ffffff' ? '#9e9e9e' : c, -0.4);
  const kids: G[] = [];
  if (feature === 'tali') kids.push(svg('path', { d: 'M20 46 Q50 -36 80 46', fill: 'none', stroke: dark, 'stroke-width': 6, 'stroke-linecap': 'round', class: 'sf-feature', 'data-feature': 'tali' }));
  else kids.push(svg('path', { d: 'M34 42 q0 -22 16 -22 q16 0 16 22', fill: 'none', stroke: INK, 'stroke-width': 5, 'stroke-linecap': 'round' }));
  kids.push(shape('rect', { x: 12, y: 40, width: 76, height: 58, rx: 9 }, c));
  if (feature === 'zip')
    kids.push(g({ class: 'sf-feature', 'data-feature': 'zip' },
      svg('line', { x1: 18, y1: 50, x2: 82, y2: 50, stroke: '#cfd8dc', 'stroke-width': 4 }),
      ...Array.from({ length: 16 }, (_, i) => svg('line', { x1: 19 + i * 4, y1: 47, x2: 19 + i * 4, y2: 53, stroke: INK, 'stroke-width': 1.3 })),
      shape('rect', { x: 66, y: 50, width: 8, height: 14, rx: 2 }, '#cfd8dc')));
  if (feature === 'poket') kids.push(g({ class: 'sf-feature', 'data-feature': 'poket' }, shape('rect', { x: 28, y: 62, width: 44, height: 28, rx: 4 }, shade(c === '#ffffff' ? '#eeeeee' : c, -0.15)), svg('line', { x1: 28, y1: 70, x2: 72, y2: 70, stroke: INK, 'stroke-width': 2 })));
  return g({}, ...kids);
}
/** A wallet, folded, with one feature (a zip along the top or a pocket on the front). */
function dompet(c: string, feature?: Feature): G {
  const kids: G[] = [shape('rect', { x: 10, y: 46, width: 80, height: 52, rx: 7 }, c), svg('line', { x1: 12, y1: 60, x2: 88, y2: 60, stroke: shade(c, -0.35), 'stroke-width': 2 })];
  if (feature === 'zip')
    kids.push(g({ class: 'sf-feature', 'data-feature': 'zip' },
      svg('line', { x1: 16, y1: 53, x2: 84, y2: 53, stroke: '#cfd8dc', 'stroke-width': 4 }),
      ...Array.from({ length: 17 }, (_, i) => svg('line', { x1: 17 + i * 4, y1: 50, x2: 17 + i * 4, y2: 56, stroke: INK, 'stroke-width': 1.3 })),
      shape('rect', { x: 76, y: 53, width: 7, height: 12, rx: 2 }, '#cfd8dc')));
  if (feature === 'poket') kids.push(g({ class: 'sf-feature', 'data-feature': 'poket' }, shape('rect', { x: 26, y: 68, width: 48, height: 24, rx: 4 }, shade(c, -0.15)), svg('line', { x1: 26, y1: 74, x2: 74, y2: 74, stroke: INK, 'stroke-width': 2 })));
  return g({}, ...kids);
}
function meja(c: string): G {
  return g({},
    shape('rect', { x: 14, y: 54, width: 9, height: 46 }, shade(c, -0.25)),
    shape('rect', { x: 77, y: 54, width: 9, height: 46 }, shade(c, -0.25)),
    shape('rect', { x: 4, y: 44, width: 92, height: 12, rx: 2 }, c),
  );
}

/** How a person is drawn: height, age, build and what they wear. Plain, friendly figures; no feature is exaggerated. */
export interface PersonLook { sex: Sex; h?: number; age?: 'tua' | 'muda'; build?: 'gemuk' | 'kurus' | 'biasa'; shirt?: string; stripes?: boolean; shoes?: string; glasses?: boolean; trousers?: string; hat?: string; hair?: 'panjang' | 'pendek' }
const HAIR = { muda: '#3e2723', tua: '#cfd8dc' };
/** A standing person `h` units tall in a 100-wide box, standing on y = 100. */
export function person(o: PersonLook): G {
  const h = o.h ?? 100;
  const top = 100 - h;
  const k = h / 100;
  const head = 11 * Math.max(k, 0.8);
  const hx = 50;
  const hy = top + head + 2;
  const w = o.build === 'gemuk' ? 46 : o.build === 'kurus' ? 22 : 32;
  const neckY = hy + head;
  const legY = neckY + (h - 2 * head) * 0.46;
  const shirt = o.shirt ?? colourOf('biru').hex;
  const shoes = o.shoes ?? colourOf('hitam').hex;
  const hair = HAIR[o.age ?? 'muda'];
  const trousers = o.trousers ?? '#455a64';
  const legGap = o.build === 'gemuk' ? 9 : o.build === 'kurus' ? 5 : 7;
  const kids: G[] = [];
  // Long hair falls behind the shoulders (drawn first); short hair is a cap on the head.
  const longHair = o.hair ? o.hair === 'panjang' : o.sex === 'perempuan';
  if (longHair) kids.push(shape('path', { d: `M${hx - head - 3} ${hy} Q${hx - head - 4} ${hy + head * 2.4} ${hx - head + 2} ${hy + head * 2.6} L${hx + head - 2} ${hy + head * 2.6} Q${hx + head + 4} ${hy + head * 2.4} ${hx + head + 3} ${hy} Z` }, hair));
  kids.push(
    svg('line', { x1: hx - legGap, y1: legY - 2, x2: hx - legGap - 1, y2: 96, stroke: trousers, 'stroke-width': 9, 'stroke-linecap': 'round', class: 'sf-trousers' }),
    svg('line', { x1: hx + legGap, y1: legY - 2, x2: hx + legGap + 1, y2: 96, stroke: trousers, 'stroke-width': 9, 'stroke-linecap': 'round', class: 'sf-trousers' }),
    shape('ellipse', { cx: hx - legGap - 4, cy: 97, rx: 8, ry: 4, class: 'sf-shoe' }, shoes),
    shape('ellipse', { cx: hx + legGap + 4, cy: 97, rx: 8, ry: 4, class: 'sf-shoe' }, shoes),
    svg('line', { x1: hx - w / 2 + 3, y1: neckY + 6, x2: hx - w / 2 - 5, y2: legY - 4, stroke: SKIN, 'stroke-width': 7, 'stroke-linecap': 'round' }),
    svg('line', { x1: hx + w / 2 - 3, y1: neckY + 6, x2: hx + w / 2 + 5, y2: legY - 4, stroke: SKIN, 'stroke-width': 7, 'stroke-linecap': 'round' }),
    shape('rect', { x: hx - w / 2, y: neckY, width: w, height: legY - neckY + 4, rx: Math.min(10, w / 3), class: 'sf-shirt' }, o.stripes ? '#ffffff' : shirt),
  );
  if (o.stripes) {
    for (let y = neckY + 7; y < legY; y += 8) kids.push(svg('line', { x1: hx - w / 2 + 1.5, y1: y, x2: hx + w / 2 - 1.5, y2: y, stroke: shirt, 'stroke-width': 4 }));
    kids.push(svg('rect', { x: hx - w / 2, y: neckY, width: w, height: legY - neckY + 4, rx: Math.min(10, w / 3), fill: 'none', ...NS_STROKE }));
  }
  kids.push(shape('circle', { cx: hx, cy: hy, r: head }, SKIN));
  kids.push(o.sex === 'perempuan'
    ? shape('path', { d: `M${hx - head - 2} ${hy + 2} Q${hx - head} ${hy - head - 4} ${hx} ${hy - head - 3} Q${hx + head} ${hy - head - 4} ${hx + head + 2} ${hy + 2} Q${hx + 4} ${hy - head + 2} ${hx - head - 2} ${hy + 2} Z` }, hair)
    : shape('path', { d: `M${hx - head - 1} ${hy - 1} Q${hx - head} ${hy - head - 3} ${hx} ${hy - head - 2} Q${hx + head} ${hy - head - 3} ${hx + head + 1} ${hy - 1} Q${hx} ${hy - head + 3} ${hx - head - 1} ${hy - 1} Z` }, hair));
  kids.push(svg('circle', { cx: hx - head * 0.38, cy: hy + 1, r: 1.6, fill: INK }), svg('circle', { cx: hx + head * 0.38, cy: hy + 1, r: 1.6, fill: INK }), svg('path', { d: `M${hx - 3.5} ${hy + head * 0.5} q3.5 3 7 0`, stroke: INK, 'stroke-width': 1.6, fill: 'none', 'stroke-linecap': 'round' }));
  if (o.glasses)
    kids.push(g({ class: 'sf-glasses', 'data-glasses': '1' },
      svg('circle', { cx: hx - head * 0.4, cy: hy + 1, r: head * 0.32, fill: '#e3f2fd', 'fill-opacity': 0.5, stroke: INK, 'stroke-width': 1.8 }),
      svg('circle', { cx: hx + head * 0.4, cy: hy + 1, r: head * 0.32, fill: '#e3f2fd', 'fill-opacity': 0.5, stroke: INK, 'stroke-width': 1.8 }),
      svg('line', { x1: hx - head * 0.08, y1: hy + 1, x2: hx + head * 0.08, y2: hy + 1, stroke: INK, 'stroke-width': 1.8 })));
  // A hat: a crown and a brim on top of the head (the face and eyes stay clear).
  if (o.hat)
    kids.push(g({ class: 'sf-hat', 'data-hat': '1' },
      shape('path', { d: `M${hx - head - 1} ${hy - head + 3} Q${hx - head + 1} ${hy - head - 10} ${hx} ${hy - head - 10} Q${hx + head - 1} ${hy - head - 10} ${hx + head + 1} ${hy - head + 3} Z` }, o.hat),
      shape('ellipse', { cx: hx, cy: hy - head + 3, rx: head + 6, ry: 2.8 }, o.hat),
      svg('ellipse', { cx: hx, cy: hy - head + 3, rx: head + 6, ry: 2.8, fill: 'none', ...NS_STROKE })));
  // An older person: grey hair and a walking stick.
  if (o.age === 'tua') kids.push(svg('path', { d: `M${hx + w / 2 + 6} ${legY - 6} L${hx + w / 2 + 10} 99`, stroke: '#6d4c41', 'stroke-width': 3.5, 'stroke-linecap': 'round', class: 'sf-stick' }), svg('path', { d: `M${hx + w / 2 + 6} ${legY - 6} q-1 -5 -6 -5`, stroke: '#6d4c41', 'stroke-width': 3.5, fill: 'none', 'stroke-linecap': 'round' }));
  return g({ class: 'sf-person', 'data-sex': o.sex, 'data-age': o.age ?? 'muda', 'data-build': o.build ?? 'biasa', 'data-hair': longHair ? 'panjang' : 'pendek' }, ...kids);
}

function kotak(): G {
  return g({}, shape('rect', { x: 14, y: 30, width: 72, height: 70, rx: 3 }, '#c8a165'), svg('line', { x1: 50, y1: 30, x2: 50, y2: 52, stroke: '#8d6e3f', 'stroke-width': 6 }));
}

/** A thing in a colour (its typical colour when the colour is not the point). */
export function thing(noun: string, colour?: string, opts: { amount?: number; t?: Temp; hex?: string; feature?: Feature } = {}): G {
  const c = opts.hex ?? colourOf(colour ?? TYPICAL[noun] ?? TYPICAL2[noun] ?? 'putih').hex;
  switch (noun) {
    case 'rumah': return rumah(c);
    case 'kad': return kad(c);
    case 'jam': return jam(c);
    case 'epal': return epal(c);
    case 'pisang': return pisang(c);
    case 'mangga': return mangga(c);
    case 'nasi': return nasi(c, opts.amount);
    case 'mi': return mi();
    case 'roti': return roti();
    case 'kuah': return kuah(opts.amount);
    case 'ais': return glass(DRINK.teh, { ice: Math.round(1 + 5 * (opts.amount ?? 1)), tag: false });
    case 'kopi':
    case 'teh':
    case 'air': return g({}, drink(noun, { ice: opts.t === 'sejuk' ? 3 : 0 }), opts.t === 'panas' ? steam() : null);
    case 'orang': return orang(100, '#1e88e5');
    case 'kotak': return kotak();
    case 'baju': return baju(c);
    case 'kasut': return kasut(c);
    case 'buku': return buku(c);
    case 'payung': return payung(c);
    case 'pen': return pen(c);
    case 'beg': return beg(c, opts.feature);
    case 'dompet': return dompet(c, opts.feature);
    case 'meja': return meja(c);
    case 'lelaki':
    case 'perempuan': return person({ sex: noun });
    default: return g({});
  }
}

/** Put a 100-unit thing at centre `cx`, standing on `base`, at `scale`. */
const place = (el: G, cx: number, base: number, scale = 1): G => g({ transform: `translate(${cx - 50 * scale} ${base - 100 * scale}) scale(${scale})` }, el);

// ---------------------------------------------------------------- marks and labels

/** The arrow that marks the one meant by «ini» (a downward arrow above it, or a sideways one beside it). */
function pointer(x: number, y: number, dir: 'down' | 'right' = 'down'): G {
  const d = dir === 'down' ? `M${x - 9} ${y - 22} L${x + 9} ${y - 22} L${x + 9} ${y - 10} L${x + 15} ${y - 10} L${x} ${y} L${x - 15} ${y - 10} L${x - 9} ${y - 10} Z` : `M${x - 22} ${y - 7} L${x - 10} ${y - 7} L${x - 10} ${y - 13} L${x} ${y} L${x - 10} ${y + 13} L${x - 10} ${y + 7} L${x - 22} ${y + 7} Z`;
  return svg('path', { d, fill: '#1565c0', stroke: '#ffffff', 'stroke-width': 2, class: 'sf-pointer', 'data-pointer': '1', transform: `translate(${x} ${y}) scale(1.35) translate(${-x} ${-y})` });
}
/** A Malay word drawn on the picture (feedback only). */
/** Bold Malay word; shrinks to fit `maxW` (about 0.6 em a letter) so a long name stays in its box. */
const fitSize = (text: string, size: number, maxW: number): number => Math.min(size, Math.floor(maxW / (text.length * 0.6)));
const word = (x: number, y: number, text: string, cls = 'sf-word', maxW = Infinity): G => svg('text', { x, y, class: cls, 'text-anchor': 'middle', fill: '#0d47a1', 'font-size': fitSize(text, 16, maxW), 'font-weight': 700 }, text);
/** A small name in the interface language (the colour-blind labels). */
const nameLabel = (x: number, y: number, text: string, maxW = Infinity): G => svg('text', { x, y, class: 'sf-name', 'text-anchor': 'middle', fill: '#4a4a4a', 'font-size': fitSize(text, 12, maxW) }, text);
const tag = (x: number, y: number, text: string): G => g({ class: 'sf-tag' },
  svg('line', { x1: x, y1: y - 14, x2: x + 8, y2: y - 2, stroke: INK, 'stroke-width': 1.5 }),
  shape('rect', { x: x - 2, y: y - 2, width: 10 + text.length * 7.4, height: 22, rx: 5 }, '#fff8c5'),
  svg('text', { x: x + 3 + (text.length * 7.4) / 2, y: y + 14, class: 'sf-price', 'text-anchor': 'middle', fill: INK, 'font-size': 13, 'font-weight': 700 }, text),
);
function swatch(x: number, y: number, size: number, colour: string): G {
  return shape('rect', { x, y, width: size, height: size, rx: 8, class: 'sf-swatch', 'data-colour': colour }, colourOf(colour).hex);
}
function tick(x: number, y: number): G {
  return g({ class: 'sf-tick', 'data-tick': '1' }, shape('circle', { cx: x, cy: y, r: 13 }, '#2e7d32'), svg('path', { d: `M${x - 6} ${y} l4 5 l9 -10`, stroke: '#fff', 'stroke-width': 3.5, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
}
const fmtMoney = (n: number) => `RM ${n.toLocaleString('en-US')}`;

// ---------------------------------------------------------------- the pictures

export interface PicOpts {
  /** An answer option (drawn smaller). */
  small?: boolean;
  /** Colour names under swatches, in the interface language (the «Show names» toggle; always on in the explorer and the card). */
  names?: boolean;
  /** The Malay words on the picture (feedback, the explorer and the Read-first card): both words of a pair. */
  words?: boolean;
}

function frame(w: number, hgt: number, s: SifatShown, o: PicOpts, aria: string): SVGElement {
  const box = svg('svg', { viewBox: `0 0 ${w} ${hgt}`, class: 'sf-pic' + (o.small ? ' sf-pic-small' : ''), role: 'img', 'data-kind': s.kind, 'data-shown': JSON.stringify(s), style: `max-width: ${Math.round(w * (o.small ? 0.75 : 1.5))}px` });
  box.setAttribute('aria-label', aria);
  box.append(svg('rect', { x: 1, y: 1, width: w - 2, height: hgt - 2, rx: 12, fill: CARD, stroke: '#d7cfbf', 'stroke-width': 2, class: 'sf-card' }));
  return box;
}

/** A thing in its colour, with a swatch beside it when the colour is the point. */
function objPicture(s: Extract<SifatShown, { kind: 'obj' }>, o: PicOpts): SVGElement {
  const w = s.swatch ? 180 : 130;
  const box = frame(w, 140, s, o, s.swatch ? `${thingName(s.noun)} · ${colourName(s.colour)}` : thingName(s.noun));
  box.append(place(thing(s.noun, s.colour), 65, o.words && !s.swatch ? 112 : 122, 1));
  if (s.swatch) {
    box.append(swatch(128, 34, 40, s.colour));
    if (namesOn(o.names)) box.append(nameLabel(148, 92, colourName(s.colour), 62));
    if (o.words) box.append(word(148, 112, colourOf(s.colour).ms, 'sf-word', 62));
  } else if (o.words) box.append(word(65, 132, nounOf(s.noun).ms));
  return box;
}

function swatchPicture(s: Extract<SifatShown, { kind: 'swatch' }>, o: PicOpts): SVGElement {
  const box = frame(130, 140, s, o, colourName(s.colour));
  box.append(swatch(25, 18, 80, s.colour));
  if (namesOn(o.names)) box.append(nameLabel(65, 116, colourName(s.colour), 120));
  if (o.words) box.append(word(65, 134, colourOf(s.colour).ms, 'sf-word', 120));
  return box;
}

/** Two of a thing side by side on one baseline and one scale; the big one (pole 0) on the left, the arrow on «ini». */
function pairPicture(s: Extract<SifatShown, { kind: 'pair' }>, o: PicOpts): SVGElement {
  const P = pairOf(s.pair);
  const W = 260;
  const H = o.words ? 178 : 160;
  const box = frame(W, H, s, o, `${thingName(P.subj === 'pronoun' && (s.noun === 'kotak' || s.noun === 'jalan') ? 'rumah' : s.noun)}`);
  const base = 140;
  const xs = [75, 190];
  const words = (y = base + 26) => (o.words ? [word(xs[0], y, P.poles[0].ms), word(xs[1], y, P.poles[1].ms)] : []);
  const side = (pole: 0 | 1) => (pole === 0 ? s.big : ((1 - s.big) as 0 | 1));
  // Each side's x: side 0 left. `s.big` says which side has pole 0 (always 0 in the drill, kept for symmetry).
  const xOfPole = (pole: 0 | 1) => xs[side(pole)];
  const markX = xs[s.mark];
  let markTop = 30;
  switch (P.pic) {
    case 'scale': {
      box.append(place(thing(s.noun), xOfPole(0), base, 1), place(thing(s.noun), xOfPole(1), base, 0.5));
      markTop = s.mark === side(0) ? base - 100 - 6 : base - 50 - 6;
      break;
    }
    case 'tags': {
      const [hi, lo] = P.prices![s.noun];
      box.append(place(thing(s.noun), xOfPole(0) - 22, base, 0.66), place(thing(s.noun), xOfPole(1) - 22, base, 0.66));
      box.append(tag(xOfPole(0) - 4, base - 88, fmtMoney(hi)), tag(xOfPole(1) - 4, base - 88, fmtMoney(lo)));
      box.setAttribute('aria-label', `${thingName(s.noun)}: ${fmtMoney(hi)}, ${fmtMoney(lo)}`);
      markTop = base - 108;
      break;
    }
    case 'people': {
      if (s.noun === 'lelaki' || s.noun === 'perempuan') {
        // Level 2: a tall and a short person of the same kind, in different shirts.
        box.append(place(person({ sex: s.noun, h: 100, shirt: colourOf('biru').hex }), xOfPole(0), base, 1), place(person({ sex: s.noun, h: 66, shirt: colourOf('hijau').hex }), xOfPole(1), base, 1));
        markTop = s.mark === side(0) ? base - 100 - 6 : base - 66 - 6;
        break;
      }
      box.append(place(orang(100, '#1e88e5'), xOfPole(0), base, 1), place(orang(60, '#43a047'), xOfPole(1), base, 1));
      markTop = s.mark === side(0) ? base - 100 - 6 : base - 60 - 6;
      break;
    }
    case 'age':
    case 'build': {
      // Level 2: two people of the same height, one older (grey hair, a walking stick) and one younger, or one plump and one thin.
      const sex = s.noun as Sex;
      const look = (pole: 0 | 1) => (P.pic === 'age' ? { age: pole === 0 ? ('tua' as const) : ('muda' as const) } : { build: pole === 0 ? ('gemuk' as const) : ('kurus' as const) });
      box.append(place(person({ sex, h: 96, shirt: colourOf('ungu').hex, ...look(0) }), xOfPole(0), base, 1), place(person({ sex, h: 96, shirt: colourOf('kuning').hex, ...look(1) }), xOfPole(1), base, 1));
      markTop = base - 96 - 6;
      break;
    }
    case 'books': {
      // Level 2: two books of one size, standing, a thick one and a thin one; the thickness is the block of pages.
      const depth = [30, 6];
      for (const pole of [0, 1] as const) box.append(place(buku(colourOf(pole === 0 ? 'biru' : 'merah').hex, depth[pole]), xOfPole(pole), base, 1));
      markTop = base - 92;
      break;
    }
    case 'building': {
      const M = P.measure!;
      const [hi, lo] = M.values[s.noun];
      const k = 7;
      box.append(place(building(colourOf('putih').hex, hi * k, 3), xOfPole(0), base, 1), place(building(colourOf('putih').hex, lo * k, 1), xOfPole(1), base, 1));
      box.append(svg('text', { x: xOfPole(0) - 34, y: base - hi * k / 2, 'text-anchor': 'end', class: 'sf-measure', fill: INK, 'font-size': 12, 'font-weight': 700 }, `${hi} ${M.sym}`), svg('text', { x: xOfPole(1) - 34, y: base - lo * k / 2, 'text-anchor': 'end', class: 'sf-measure', fill: INK, 'font-size': 12, 'font-weight': 700 }, `${lo} ${M.sym}`));
      box.setAttribute('aria-label', `${thingName('rumah')}: ${hi} ${M.sym}, ${lo} ${M.sym}`);
      markTop = (s.mark === side(0) ? base - hi * k : base - lo * k) - 24;
      break;
    }
    case 'slices': {
      // Two slices of bread (roti) seen from a corner: the same face, one thick and one thin; the thickness is the crust along the edge.
      const depth = SLICE_DEPTH;
      for (const pole of [0, 1] as const) box.append(g({ transform: `translate(${xOfPole(pole) - (SLICE_W + depth[pole]) / 2} ${base - SLICE_H})` }, slice(depth[pole])));
      markTop = base - SLICE_H - depth[s.mark === side(0) ? 0 : 1] * SLICE_RISE - 8;
      break;
    }
    case 'fill': {
      const amounts = [1, 0.18];
      for (const pole of [0, 1] as const) box.append(place(thing(s.noun, undefined, { amount: amounts[pole] }), xOfPole(pole), base, 1));
      markTop = base - 106;
      break;
    }
    case 'balance': {
      const M = P.measure!;
      const [hi, lo] = M.values[s.noun];
      // Beam tilted down on the heavy side: the pans hang from its ends.
      const cx = 130;
      const tilt = 16;
      const heavyX = xOfPole(0);
      const ends = [xs[0], xs[1]].map((x) => ({ x, y: 54 + (x === heavyX ? tilt : -tilt) }));
      box.append(
        shape('path', { d: `M${cx - 22} ${base} L${cx + 22} ${base} L${cx} 56 Z` }, '#90a4ae'),
        svg('line', { x1: ends[0].x, y1: ends[0].y, x2: ends[1].x, y2: ends[1].y, stroke: INK, 'stroke-width': 6, 'stroke-linecap': 'round' }),
        shape('circle', { cx, cy: 54, r: 6 }, '#607d8b'),
      );
      for (const e of ends) {
        const pole = e.x === heavyX ? 0 : 1;
        const panY = e.y + 46;
        box.append(
          svg('line', { x1: e.x, y1: e.y, x2: e.x - 30, y2: panY, stroke: INK, 'stroke-width': 1.5 }),
          svg('line', { x1: e.x, y1: e.y, x2: e.x + 30, y2: panY, stroke: INK, 'stroke-width': 1.5 }),
          shape('path', { d: `M${e.x - 36} ${panY} L${e.x + 36} ${panY} C${e.x + 30} ${panY + 10} ${e.x - 30} ${panY + 10} ${e.x - 36} ${panY} Z` }, '#b0bec5'),
          place(kotak(), e.x, panY, 0.42),
          svg('text', { x: e.x, y: panY - 10, class: 'sf-measure sf-on-box', 'text-anchor': 'middle', fill: INK, 'font-size': 11, 'font-weight': 700 }, `${pole === 0 ? hi : lo} ${M.sym}`),
        );
      }
      const marked = ends[s.mark];
      markTop = marked.y + 46 - 50;
      box.setAttribute('aria-label', `${hi} ${M.sym}, ${lo} ${M.sym}`);
      break;
    }
    case 'roads': {
      const M = P.measure!;
      const [hi, lo] = M.values[s.noun];
      const k = 7;
      box.append(svg('rect', { x: 4, y: 26, width: W - 8, height: base - 26, rx: 8, fill: '#c5e1a5' }));
      for (const pole of [0, 1] as const) {
        const x = xOfPole(pole);
        const wd = (pole === 0 ? hi : lo) * k;
        box.append(g({},
          shape('rect', { x: x - wd / 2, y: 26, width: wd, height: base - 26 }, '#757575'),
          pole === 0 ? svg('line', { x1: x, y1: 32, x2: x, y2: base - 4, stroke: '#ffffff', 'stroke-width': 3, 'stroke-dasharray': '10 8' }) : null,
          svg('text', { x, y: base + 16, class: 'sf-measure', 'text-anchor': 'middle', fill: INK, 'font-size': 12, 'font-weight': 700 }, `${pole === 0 ? hi : lo} ${M.sym}`),
        ));
      }
      box.setAttribute('aria-label', `${hi} ${M.sym}, ${lo} ${M.sym}`);
      markTop = 22;
      if (o.words) box.append(...words(base + 34));
      box.append(pointer(markX, markTop));
      return box;
    }
    case 'ruler': {
      const M = P.measure!;
      const [hi, lo] = M.values[s.noun];
      const x0 = 40;
      const k = 200 / 45;
      const rows = [44, 92];
      // Ruler under both, ticks every 5 cm, numbers every 10.
      const ry = 118;
      box.append(shape('rect', { x: x0 - 6, y: ry, width: 45 * k + 12, height: 22, rx: 3 }, '#ffe082'));
      for (let cm = 0; cm <= 45; cm += 5) {
        box.append(svg('line', { x1: x0 + cm * k, y1: ry, x2: x0 + cm * k, y2: ry + (cm % 10 === 0 ? 10 : 6), stroke: INK, 'stroke-width': 1.5 }));
        if (cm % 10 === 0) box.append(svg('text', { x: x0 + cm * k, y: ry + 20, class: 'sf-tickno', 'text-anchor': 'middle', fill: INK, 'font-size': 9 }, String(cm)));
      }
      for (const pole of [0, 1] as const) {
        const len = (pole === 0 ? hi : lo) * k;
        const y = rows[side(pole)];
        const item = s.noun === 'pen'
          ? g({}, shape('rect', { x: x0, y: y - 2, width: len - 10, height: 14, rx: 4 }, '#eceff1'), shape('rect', { x: x0, y: y - 2, width: len * 0.35, height: 14, rx: 4 }, colourOf(pole === 0 ? 'biru' : 'merah').hex), shape('path', { d: `M${x0 + len - 10} ${y - 2} L${x0 + len} ${y + 5} L${x0 + len - 10} ${y + 12} Z` }, '#b0bec5'))
          : s.noun === 'pisang'
          ? shape('path', { d: `M${x0} ${y} C${x0 + len * 0.2} ${y + 22} ${x0 + len * 0.8} ${y + 22} ${x0 + len} ${y} C${x0 + len * 0.8} ${y + 10} ${x0 + len * 0.2} ${y + 10} ${x0} ${y} Z` }, colourOf('kuning').hex)
          : shape('rect', { x: x0, y: y - 6, width: len, height: 24, rx: 11 }, BREAD);
        box.append(g({},
          svg('line', { x1: x0, y1: y - 12, x2: x0, y2: ry, stroke: '#9e9e9e', 'stroke-width': 1, 'stroke-dasharray': '3 3' }),
          svg('line', { x1: x0 + len, y1: y - 12, x2: x0 + len, y2: ry, stroke: '#9e9e9e', 'stroke-width': 1, 'stroke-dasharray': '3 3' }),
          item,
          o.words ? word(x0 + len + 30, y + 12, P.poles[pole].ms) : null,
        ));
      }
      box.setAttribute('aria-label', `${thingName(s.noun)}: ${hi} ${M.sym}, ${lo} ${M.sym}`);
      box.append(pointer(x0 - 8, rows[s.mark] + 6, 'right'));
      return box;
    }
  }
  box.append(...words(), pointer(markX, markTop));
  return box;
}

/** A thermometer: high and red for hot, low and blue for cold. */
function thermometer(x: number, y: number, t: Temp): G {
  const hot = t === 'panas';
  const level = hot ? 0.85 : 0.2;
  const colour = hot ? '#e53935' : '#1e88e5';
  return g({ class: 'sf-thermo', 'data-t': t },
    shape('rect', { x: x - 8, y, width: 16, height: 80, rx: 8 }, '#ffffff'),
    svg('rect', { x: x - 3.5, y: y + 6 + 68 * (1 - level), width: 7, height: 68 * level + 4, fill: colour }),
    shape('circle', { cx: x, cy: y + 88, r: 13 }, colour),
    ...[0.25, 0.5, 0.75].map((f) => svg('line', { x1: x + 8, y1: y + 6 + 68 * f, x2: x + 14, y2: y + 6 + 68 * f, stroke: INK, 'stroke-width': 1.5 })),
  );
}
function sun(): G {
  return g({}, ...Array.from({ length: 8 }, (_, i) => svg('line', { x1: 50, y1: 14, x2: 50, y2: 26, stroke: '#f9a825', 'stroke-width': 5, 'stroke-linecap': 'round', transform: `rotate(${i * 45} 50 56)` })), shape('circle', { cx: 50, cy: 56, r: 24 }, '#fdd835'));
}
function rainCloud(): G {
  return g({},
    shape('path', { d: 'M22 62 C8 62 8 40 24 40 C26 24 50 20 56 34 C64 26 84 30 82 46 C96 48 94 64 80 64 Z' }, '#b0bec5'),
    ...[[30, 74], [50, 78], [70, 74], [40, 90], [60, 92]].map(([x, y]) => svg('line', { x1: x, y1: y, x2: x - 5, y2: y + 10, stroke: '#1e88e5', 'stroke-width': 4, 'stroke-linecap': 'round' })),
  );
}
function tempPicture(s: Extract<SifatShown, { kind: 'temp' }>, o: PicOpts): SVGElement {
  const box = frame(190, o.words ? 158 : 140, s, o, `${thingName(s.noun)} · ${getLang() === 'ja' ? TEMPS[s.t].ja.attr : TEMPS[s.t].en}`);
  const el = s.noun === 'hari' ? (s.t === 'panas' ? sun() : rainCloud()) : thing(s.noun, undefined, { t: s.t });
  box.append(place(el, 72, 128, 1), thermometer(156, 24, s.t));
  if (o.words) box.append(word(95, 150, TEMPS[s.t].ms));
  return box;
}

/** The cue drawn beside a food for its taste. */
function cue(c: string): G {
  switch (c) {
    case 'sugar': return g({}, ...[[30, 56], [52, 56], [41, 36]].map(([x, y]) => shape('rect', { x, y, width: 20, height: 20, rx: 2 }, '#ffffff')));
    case 'nosugar': return g({}, shape('rect', { x: 38, y: 42, width: 24, height: 24, rx: 2 }, '#ffffff'), shape('circle', { cx: 50, cy: 54, r: 30 }, 'none'), svg('line', { x1: 29, y1: 75, x2: 71, y2: 33, stroke: '#d32f2f', 'stroke-width': 6, 'stroke-linecap': 'round' }), svg('circle', { cx: 50, cy: 54, r: 30, fill: 'none', stroke: '#d32f2f', 'stroke-width': 5 }));
    case 'salt': return g({}, shape('path', { d: 'M34 90 L34 44 C34 30 66 30 66 44 L66 90 Z' }, '#ffffff'), shape('path', { d: 'M34 44 C34 26 66 26 66 44 Z' }, '#9e9e9e'), ...[[44, 36], [50, 33], [56, 36]].map(([x, y]) => svg('circle', { cx: x, cy: y, r: 1.8, fill: INK })), ...[[24, 22], [30, 14], [20, 10]].map(([x, y]) => svg('rect', { x, y, width: 3.5, height: 3.5, fill: '#ffffff', stroke: '#9e9e9e', 'stroke-width': 1 })));
    case 'lemon': return g({}, shape('path', { d: 'M12 56 C20 32 80 32 88 56 C80 80 20 80 12 56 Z' }, '#fff176'), svg('circle', { cx: 50, cy: 56, r: 3, fill: '#c0ca33' }));
    case 'chilli': return g({}, shape('path', { d: 'M24 34 C40 40 70 56 86 90 C60 78 30 60 24 34 Z' }, '#d32f2f'), shape('path', { d: 'M16 26 C20 22 28 26 26 36 C20 36 16 32 16 26 Z' }, '#2e7d32'));
    case 'gourd': return g({}, shape('path', { d: 'M14 70 C14 52 70 34 88 40 C92 46 86 56 62 70 C42 82 14 84 14 70 Z' }, '#558b2f'), ...[[30, 66], [44, 60], [58, 54], [72, 48], [38, 74], [54, 66]].map(([x, y]) => svg('circle', { cx: x, cy: y, r: 3, fill: '#8bc34a' })));
    default: return g({});
  }
}
function tastePicture(s: Extract<SifatShown, { kind: 'taste' }>, o: PicOpts): SVGElement {
  const T = tasteOf(s.taste);
  const box = frame(220, o.words ? 158 : 140, s, o, `${thingName(s.food)} · ${getLang() === 'ja' ? T.ja : T.en}`);
  box.append(place(thing(s.food), 70, 126, 1));
  box.append(svg('text', { x: 128, y: 82, class: 'sf-plus', 'text-anchor': 'middle', fill: '#9e9e9e', 'font-size': 24 }, '+'));
  box.append(svg('circle', { cx: 176, cy: 70, r: 42, fill: '#f5f5f5', stroke: '#d7cfbf', 'stroke-width': 2 }), g({ 'data-cue': T.cue }, place(cue(T.cue), 176, 118, 0.86)));
  if (o.words) box.append(word(176, 150, T.ms));
  return box;
}

/** A face with a body cue for each feeling. */
function face(f: string): G {
  const k: G[] = [];
  const arm = (d: string) => svg('path', { d, stroke: SKIN, 'stroke-width': 9, fill: 'none', 'stroke-linecap': 'round' });
  const body = shape('path', { d: 'M24 130 C24 98 36 90 65 90 C94 90 106 98 106 130 Z' }, '#26a69a');
  const head = shape('circle', { cx: 65, cy: 54, r: 32 }, f === 'sakit' ? '#e6c9a0' : SKIN);
  const eye = (x: number, kind: 'dot' | 'closed' | 'wide' | 'half' | 'happy') => {
    if (kind === 'dot') return svg('circle', { cx: x, cy: 50, r: 3.5, fill: INK });
    if (kind === 'wide') return g({}, shape('circle', { cx: x, cy: 50, r: 7 }, '#ffffff'), svg('circle', { cx: x, cy: 50, r: 2.5, fill: INK }));
    if (kind === 'half') return g({}, svg('line', { x1: x - 6, y1: 50, x2: x + 6, y2: 50, stroke: INK, 'stroke-width': 3 }), svg('path', { d: `M${x - 6} 50 a6 4 0 0 0 12 0`, fill: INK }));
    if (kind === 'happy') return svg('path', { d: `M${x - 6} 52 q6 -8 12 0`, stroke: INK, 'stroke-width': 3, fill: 'none', 'stroke-linecap': 'round' });
    return svg('path', { d: `M${x - 6} 50 q6 6 12 0`, stroke: INK, 'stroke-width': 3, fill: 'none', 'stroke-linecap': 'round' });
  };
  const mouth = (d: string, fill = 'none') => svg('path', { d, stroke: INK, 'stroke-width': 3, fill, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  const brows = (l: string, r: string) => g({}, svg('path', { d: l, stroke: INK, 'stroke-width': 3.5, fill: 'none', 'stroke-linecap': 'round' }), svg('path', { d: r, stroke: INK, 'stroke-width': 3.5, fill: 'none', 'stroke-linecap': 'round' }));
  const sweat = (x: number, y: number) => shape('path', { d: `M${x} ${y} q-5 9 0 12 q5 -3 0 -12 Z` }, '#81d4fa');
  switch (f) {
    case 'gembira':
      k.push(arm('M30 100 L12 62'), arm('M100 100 L118 62'), body, head, eye(53, 'happy'), eye(77, 'happy'), mouth('M50 64 Q65 82 80 64 Z', '#ffffff'));
      break;
    case 'sedih':
      k.push(body, head, eye(53, 'dot'), eye(77, 'dot'), brows('M46 42 l12 -4', 'M84 42 l-12 -4'), mouth('M52 74 Q65 64 78 74'), shape('path', { d: 'M52 56 q-4 8 0 11 q4 -3 0 -11 Z' }, '#4fc3f7'));
      break;
    case 'marah':
      k.push(arm('M30 104 L22 120'), arm('M100 104 L108 120'), body, shape('circle', { cx: 65, cy: 54, r: 32 }, '#ef9a9a'), eye(53, 'dot'), eye(77, 'dot'), brows('M45 38 l13 7', 'M85 38 l-13 7'), mouth('M52 74 Q65 66 78 74'),
        ...[[24, 20], [106, 20]].map(([x, y]) => svg('path', { d: `M${x} ${y + 10} q-4 -6 0 -10 q4 -4 0 -10`, stroke: '#9e9e9e', 'stroke-width': 3, fill: 'none' })));
      break;
    case 'takut':
      k.push(body, head, arm('M34 100 L44 66'), arm('M96 100 L86 66'), eye(53, 'wide'), eye(77, 'wide'), brows('M45 38 l12 -5', 'M85 38 l-12 -5'), mouth('M58 72 a7 8 0 1 0 14 0 a7 8 0 1 0 -14 0', '#5d4037'),
        ...[14, 112].map((x) => svg('path', { d: `M${x} 40 l4 6 l-4 6 l4 6`, stroke: INK, 'stroke-width': 2.5, fill: 'none' })));
      break;
    case 'penat': {
      // Tired: shoulders slumped low, head dropped and tilted, heavy half-closed eyes with bags under them, a wide yawn and «zzz».
      // (No sweat drops: bosan has the clock and the propped chin, sakit the thermometer and the ice pack.)
      const bag = (x: number) => svg('path', { d: `M${x - 6} 59 q6 4 12 0`, stroke: '#9c6b3a', 'stroke-width': 2.2, fill: 'none', 'stroke-linecap': 'round' });
      const z = (x: number, y: number, size: number, t: string) => svg('text', { x, y, class: 'sf-zzz', fill: '#5c6bc0', 'font-size': size, 'font-weight': 800, 'font-style': 'italic' }, t);
      k.push(
        shape('path', { d: 'M18 130 C20 112 40 104 65 104 C90 104 110 112 112 130 Z' }, '#26a69a'),
        svg('rect', { x: 56, y: 88, width: 18, height: 20, fill: SKIN }),
        g({ transform: 'translate(0 9) rotate(-9 65 54)' },
          head,
          eye(53, 'half'), eye(77, 'half'), bag(53), bag(77),
          brows('M45 44 q8 -1 15 3', 'M85 44 q-8 -1 -15 3'),
          svg('path', { d: 'M57 67 a8 11 0 1 0 16 0 a8 11 0 1 0 -16 0 Z', fill: '#5d4037', stroke: INK, 'stroke-width': 3, 'stroke-linejoin': 'round' }),
          svg('path', { d: 'M60 80 q5 -6 10 0 q-5 4 -10 0 Z', fill: '#e57373' }),
        ),
        z(98, 36, 19, 'Z'), z(110, 24, 15, 'z'), z(119, 13, 12, 'z'));
      break;
    }
    case 'lapar':
      k.push(body, head, eye(53, 'dot'), eye(77, 'dot'), mouth('M56 68 a9 8 0 1 0 18 0 Z', '#5d4037'), shape('path', { d: 'M74 76 q2 8 0 10 q-3 -2 0 -10 Z' }, '#81d4fa'),
        place(bowl(), 108, 128, 0.34), svg('path', { d: 'M54 112 q11 -10 22 0', stroke: '#ffffff', 'stroke-width': 3, fill: 'none' }), svg('path', { d: 'M56 118 q9 -8 18 0', stroke: '#ffffff', 'stroke-width': 3, fill: 'none' }));
      break;
    case 'kenyang':
      k.push(shape('path', { d: 'M14 130 C10 92 36 86 65 86 C94 86 120 92 116 130 Z' }, '#26a69a'), arm('M30 106 C46 120 60 118 66 112'), head, eye(53, 'happy'), eye(77, 'happy'), mouth('M56 68 Q65 76 74 68'));
      break;
    case 'dahaga':
      k.push(body, head, eye(53, 'half'), eye(77, 'half'), mouth('M56 68 Q65 74 74 68'), shape('path', { d: 'M62 70 q3 12 8 0 Z' }, '#e57373'), sweat(32, 30),
        g({ transform: 'translate(92 78) scale(0.4)' }, glass('#ffffff', { level: 0.05 })));
      break;
    case 'bosan':
      k.push(body, arm('M96 104 C100 92 92 84 84 82'), head, eye(53, 'half'), eye(77, 'half'), mouth('M56 70 L74 70'), shape('circle', { cx: 112, cy: 26, r: 14 }, '#ffffff'), svg('line', { x1: 112, y1: 26, x2: 112, y2: 17, stroke: INK, 'stroke-width': 2 }), svg('line', { x1: 112, y1: 26, x2: 119, y2: 26, stroke: INK, 'stroke-width': 2 }));
      break;
    case 'risau':
      k.push(body, arm('M38 104 C50 96 60 96 64 100'), arm('M92 104 C80 96 70 96 66 100'), head, eye(53, 'dot'), eye(77, 'dot'), brows('M46 40 l12 -6', 'M84 40 l-12 -6'), mouth('M54 72 q4 -4 8 0 q4 4 8 0 q4 -4 8 0'), sweat(96, 30));
      break;
    case 'sakit':
      k.push(body, head, eye(53, 'half'), eye(77, 'half'), mouth('M56 72 Q65 68 74 72'), svg('circle', { cx: 46, cy: 64, r: 6, fill: '#ef9a9a', opacity: 0.7 }), svg('circle', { cx: 84, cy: 64, r: 6, fill: '#ef9a9a', opacity: 0.7 }),
        svg('line', { x1: 70, y1: 72, x2: 94, y2: 84, stroke: '#ffffff', 'stroke-width': 5, 'stroke-linecap': 'round' }), svg('circle', { cx: 94, cy: 84, r: 4, fill: '#e53935' }),
        shape('rect', { x: 44, y: 20, width: 42, height: 12, rx: 5 }, '#bbdefb'));
      break;
  }
  return g({ 'data-feel': f }, ...k);
}
function facePicture(s: Extract<SifatShown, { kind: 'face' }>, o: PicOpts): SVGElement {
  const F = feelOf(s.feel);
  // «Dia rasa …»: the same face with the blue arrow on it (the one meant), a little lower to make room.
  const dia = s.who === 'dia';
  const extra = dia ? 24 : 0;
  const box = frame(130, (o.words ? 156 : 136) + extra, s, o, `${getLang() === 'ja' ? F.ja : F.en}${dia ? (getLang() === 'ja' ? ' · あの人' : ' · he or she') : ''}`);
  box.append(g({ transform: `translate(0 ${4 + extra})` }, face(s.feel)));
  if (dia) box.append(pointer(65, 48));
  if (o.words) box.append(word(65, 150 + extra, F.ms));
  return box;
}

/** Two kinds of a thing, the one chosen ticked. */
function choicePicture(s: Extract<SifatShown, { kind: 'choice' }>, o: PicOpts): SVGElement {
  const W = 250;
  const box = frame(W, o.words ? 170 : 150, s, o, `${thingName(s.noun)}: ${s.opts.map((a) => (attrKind(a) === 'colour' ? colourName(a) : a)).join(' / ')}`);
  const xs = [70, 180];
  const base = 132;
  s.opts.forEach((a, i) => {
    const k = attrKind(a);
    const el = k === 'colour' ? thing(s.noun, a) : k === 'temp' ? thing(s.noun, undefined, { t: a as Temp }) : thing(s.noun);
    const scale = k === 'size' ? (a === 'besar' ? 1 : 0.55) : 0.9;
    box.append(place(el, xs[i], base, scale));
    if (k === 'colour' && namesOn(o.names)) box.append(nameLabel(xs[i], base + 14, colourName(a)));
    if (o.words) box.append(word(xs[i], base + (namesOn(o.names) && k === 'colour' ? 32 : 26), k === 'colour' ? colourOf(a).ms : a));
  });
  box.append(tick(xs[s.pick] + 42, 26));
  return box;
}

/** Chapter 6: two or three of a thing in a row, one ticked («Yang mana merah?» → «Yang merah.»). */
function whichPicture(s: Extract<SifatShown, { kind: 'which' }>, o: PicOpts): SVGElement {
  const n = s.items.length;
  const W = n === 3 ? 330 : 250;
  const box = frame(W, o.words ? 170 : 150, s, o, `${thingName(s.noun)}: ${s.items.map((a) => (attrKind(a) === 'colour' ? colourName(a) : a)).join(' / ')}`);
  const xs = n === 3 ? [60, 165, 270] : [70, 180];
  const base = 132;
  s.items.forEach((a, i) => {
    const k = attrKind(a);
    const el = k === 'colour' ? thing(s.noun, a) : k === 'temp' ? thing(s.noun, undefined, { t: a as Temp }) : thing(s.noun);
    const scale = k === 'size' ? (a === 'besar' ? 1 : 0.55) : n === 3 ? 0.78 : 0.9;
    box.append(g({ 'data-which': String(i) }, place(el, xs[i], base, scale)));
    if (k === 'colour' && namesOn(o.names)) box.append(nameLabel(xs[i], base + 14, colourName(a)));
    if (o.words) box.append(word(xs[i], base + (namesOn(o.names) && k === 'colour' ? 32 : 26), k === 'colour' ? colourOf(a).ms : a));
  });
  const sc = attrKind(s.items[s.pick]) === 'size' ? (s.items[s.pick] === 'besar' ? 1 : 0.55) : n === 3 ? 0.78 : 0.9;
  box.append(tick(xs[s.pick] + 42 * sc, base - 100 * sc - 4));
  return box;
}

// ---------------------------------------------------------------- Level 2 pictures

/** The hue of a shade («biru gelap», «biru muda»). */
const shadeHex = (base: string, tone: 'gelap' | 'muda'): string => SHADE_BASES[base][tone];
/** A shade's name in the interface language («dark blue», 濃い青). */
export const shadeName = (base: string, tone: 'gelap' | 'muda'): string => (getLang() === 'ja' ? TONES[tone].ja + colourName(base) : `${TONES[tone].en} ${colourName(base)}`);

/**
 * Level 2, chapter 8: two of a thing in two colours, the big (or dear) one on the left, the hand on one («Payung hitam ini besar.»).
 * A price pair shows both the same size with their tags.
 */
function comboPicture(s: Extract<SifatShown, { kind: 'combo' }>, o: PicOpts): SVGElement {
  const P = pairOf(s.pair);
  const W = 260;
  const H = o.words ? 186 : 162;
  const box = frame(W, H, s, o, `${thingName(s.noun)}: ${s.colours.map(colourName).join(', ')}`);
  const base = 140;
  const xs = [75, 190];
  let markTop: number;
  if (P.pic === 'tags') {
    const [hi, lo] = P.prices![s.noun];
    box.append(place(thing(s.noun, s.colours[0]), xs[0] - 18, base, 0.7), place(thing(s.noun, s.colours[1]), xs[1] - 18, base, 0.7));
    box.append(tag(xs[0] + 2, base - 92, fmtMoney(hi)), tag(xs[1] + 2, base - 92, fmtMoney(lo)));
    markTop = base - 112;
  } else {
    box.append(place(thing(s.noun, s.colours[0]), xs[0], base, 1), place(thing(s.noun, s.colours[1]), xs[1], base, 0.5));
    markTop = s.mark === 0 ? base - 106 : base - 56;
  }
  for (const i of [0, 1] as const) {
    if (namesOn(o.names)) box.append(nameLabel(xs[i], base + 14, colourName(s.colours[i]), 110));
    if (o.words) box.append(word(xs[i], base + (namesOn(o.names) ? 34 : 26), `${colourOf(s.colours[i]).ms} · ${P.poles[i].ms}`, 'sf-word', 120));
  }
  box.append(pointer(xs[s.mark] + (P.pic === 'tags' ? -18 : 0), markTop));
  return box;
}

/** Level 2, chapter 15: a dark and a light one of a thing, each with its swatch, the hand on one («Baju ini biru gelap.»). */
function shadePicture(s: Extract<SifatShown, { kind: 'shade' }>, o: PicOpts): SVGElement {
  const W = 260;
  const H = o.words ? 194 : 172;
  const tones = (side: 0 | 1): 'gelap' | 'muda' => (side === s.dark ? 'gelap' : 'muda');
  const box = frame(W, H, s, o, `${thingName(s.noun)}: ${shadeName(s.base, tones(0))}, ${shadeName(s.base, tones(1))}`);
  const base = 124;
  const xs = [75, 190];
  for (const i of [0, 1] as const) {
    const hex = shadeHex(s.base, tones(i));
    box.append(place(thing(s.noun, undefined, { hex }), xs[i], base, 0.84));
    box.append(shape('rect', { x: xs[i] - 16, y: base + 8, width: 32, height: 18, rx: 5, class: 'sf-swatch', 'data-colour': `${s.base}-${tones(i)}` }, hex));
    if (namesOn(o.names)) box.append(nameLabel(xs[i], base + 40, shadeName(s.base, tones(i)), 110));
    if (o.words) box.append(word(xs[i], base + (namesOn(o.names) ? 60 : 46), `${s.base} ${TONES[tones(i)].ms}`, 'sf-word', 120));
  }
  box.append(pointer(xs[s.mark], base - 90));
  return box;
}

/** Level 2, chapter 15: a person and what they wear («Dia memakai baju biru.»), the arrow on them («Dia»). */
function personPicture(s: Extract<SifatShown, { kind: 'person' }>, o: PicOpts): SVGElement {
  const W = 170;
  // The names line (colour-blind labels) and the words line each get their own row under the feet.
  const names = namesOn(o.names);
  const H = 196 + (names ? 14 : 0) + (o.words ? 20 : 0);
  const ja = getLang() === 'ja';
  const parts = [
    s.stripes ? (ja ? 'しま' : 'stripes') : colourName(s.shirt), colourName(s.shoes),
    ...(s.trousers ? [`${colourName(s.trousers)}${ja ? 'のズボン' : ' trousers'}`] : []),
    ...(s.hat ? [`${colourName(s.hat)}${ja ? 'の帽子' : ' hat'}`] : []),
    ...(s.glasses ? [ja ? 'めがね' : 'glasses'] : []),
    ...(s.hair ? [s.hair === 'panjang' ? (ja ? '長い髪' : 'long hair') : (ja ? '短い髪' : 'short hair')] : []),
  ];
  const box = frame(W, H, s, o, `${thingName(s.sex)}: ${parts.join(', ')}`);
  box.append(place(person({ sex: s.sex, h: 100, shirt: colourOf(s.shirt).hex, stripes: s.stripes, shoes: colourOf(s.shoes).hex, glasses: s.glasses, trousers: s.trousers ? colourOf(s.trousers).hex : undefined, hat: s.hat ? colourOf(s.hat).hex : undefined, hair: s.hair }), 85, 186, s.hat ? 1.48 : 1.6));
  box.append(pointer(85, s.hat ? 19 : 26));
  if (names) box.append(nameLabel(85, 204, parts.join(' · '), 160));
  if (o.words) {
    const said = [s.stripes ? 'baju berjalur' : `baju ${colourOf(s.shirt).ms}`, ...(s.trousers ? [`seluar ${colourOf(s.trousers).ms}`] : []), ...(s.hat ? [`topi ${colourOf(s.hat).ms}`] : []), ...(s.hair ? [`rambut ${s.hair}`] : [])];
    box.append(word(85, names ? 226 : 212, said.join(' · '), 'sf-word', 160));
  }
  return box;
}

/** Level 2, chapter 15: a lost thing on a lost-property card (a ticket with a question mark), in its colour with its feature. */
function lostPicture(s: Extract<SifatShown, { kind: 'lost' }>, o: PicOpts): SVGElement {
  const W = 220;
  const H = o.words ? 178 : 160;
  const box = frame(W, H, s, o, `${thingName(s.noun)} · ${colourName(s.colour)} · ${getLang() === 'ja' ? FEATURES[s.feature].ja : FEATURES[s.feature].en}`);
  box.append(svg('rect', { x: 10, y: 10, width: W - 20, height: 140, rx: 10, fill: '#fff8e1', stroke: '#c9a227', 'stroke-width': 2, 'stroke-dasharray': '6 4', class: 'sf-lost-card' }));
  box.append(g({ class: 'sf-lost-q' }, shape('circle', { cx: W - 34, cy: 36, r: 16 }, '#ffffff'), svg('text', { x: W - 34, y: 43, 'text-anchor': 'middle', fill: '#c62828', 'font-size': 22, 'font-weight': 800 }, '?')));
  box.append(place(thing(s.noun, s.colour, { feature: s.feature }), 88, 140, 1.05));
  box.append(swatch(W - 56, 70, 36, s.colour));
  if (namesOn(o.names)) box.append(nameLabel(W - 38, 124, colourName(s.colour), 60));
  if (o.words) box.append(word(W / 2, 170, `${colourOf(s.colour).ms} · ${FEATURES[s.feature].ms}`, 'sf-word', W - 20));
  return box;
}

/** How one side of a «yang» choice is drawn: a thing with a feature, size or colour, or a person with glasses, a height or an age. */
function pick2Item(noun: string, a: Attr2): { el: G; scale: number; top: number } {
  if (noun === 'lelaki' || noun === 'perempuan') {
    const look: PersonLook = { sex: noun, shirt: colourOf('biru').hex };
    if (a === 'cermin') look.glasses = true;
    if (a === 'tua') look.age = 'tua';
    const h = a === 'pendek' ? 66 : 96;
    return { el: person({ ...look, h }), scale: 1, top: 100 - h };
  }
  const colour = ['hitam', 'biru', 'coklat', 'merah'].includes(a) ? a : noun === 'beg' ? 'hitam' : 'coklat';
  const feature: Feature | undefined = a === 'zip' || a === 'poket' || a === 'tali' ? a : undefined;
  const scale = a === 'besar' ? 1 : a === 'kecil' ? 0.55 : 0.9;
  return { el: thing(noun, colour, { feature }), scale, top: feature === 'tali' ? 6 : 20 };
}
/** Level 2, chapter 15: two of a thing (or two people) that differ in one way, one ticked («Beg yang ada zip.»). */
function pick2Picture(s: Extract<SifatShown, { kind: 'pick2' }>, o: PicOpts): SVGElement {
  const W = 260;
  const words = s.items.map((a) => ATTR2[a].ms.replace(/^berwarna /, ''));
  // A long label («tidak memakai cermin mata») goes on two lines rather than shrinking past reading.
  const two = o.words && words.some((w) => w.length > 16);
  const H = o.words ? (two ? 202 : 186) : 166;
  const label = (a: Attr2) => (getLang() === 'ja' ? ATTR2[a].ja : ATTR2[a].en);
  const box = frame(W, H, s, o, `${thingName(s.noun)}: ${s.items.map(label).join(' / ')}`);
  const base = 144;
  const xs = [72, 188];
  const tops: number[] = [];
  s.items.forEach((a, i) => {
    const it = pick2Item(s.noun, a);
    box.append(g({ 'data-item': a }, place(it.el, xs[i], base, it.scale)));
    tops.push(base - (100 - it.top) * it.scale);
    if (!o.words) return;
    const w = words[i];
    if (w.length <= 16) box.append(word(xs[i], base + (two ? 24 : 26), w, 'sf-word', 116));
    else {
      const cut = w.lastIndexOf(' ', Math.ceil(w.length / 2) + 2);
      box.append(word(xs[i], base + 24, w.slice(0, cut), 'sf-word', 116), word(xs[i], base + 42, w.slice(cut + 1), 'sf-word', 116));
    }
  });
  box.append(tick(xs[s.pick] + 44, Math.max(24, tops[s.pick] - 2)));
  return box;
}

/** A question's picture, or an option's. */
export function sifatPicture(s: SifatShown, o: PicOpts = {}): SVGElement {
  switch (s.kind) {
    case 'obj': return objPicture(s, o);
    case 'swatch': return swatchPicture(s, o);
    case 'pair': return pairPicture(s, o);
    case 'temp': return tempPicture(s, o);
    case 'taste': return tastePicture(s, o);
    case 'face': return facePicture(s, o);
    case 'choice': return choicePicture(s, o);
    case 'which': return whichPicture(s, o);
    case 'combo': return comboPicture(s, o);
    case 'shade': return shadePicture(s, o);
    case 'person': return personPicture(s, o);
    case 'lost': return lostPicture(s, o);
    case 'pick2': return pick2Picture(s, o);
    case 'ms': {
      const box = svg('svg', { viewBox: '0 0 10 10', class: 'sf-pic' });
      return box;
    }
  }
}

// ---------------------------------------------------------------- A·B·C (sifat-abc.ts): a row of two or three things

/**
 * Two or three of a thing in a row on one baseline, each in its colour: apples drawn to scale, houses at their height in metres,
 * clocks with a price tag. Like every picture here it never shows the Malay answer: `words` (feedback and the card) writes the
 * colour under each thing; `names` adds the colour name in the interface language.
 */
export function abcPicture(s: AbcShown, o: PicOpts = {}): SVGElement {
  const S = abcSet(s.set);
  const n = s.items.length;
  const W = n === 2 ? 260 : 340;
  const H = o.words || namesOn(o.names) ? 186 : 166;
  const box = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'sf-pic sf-abc' + (o.small ? ' sf-pic-small' : ''), role: 'img', 'data-kind': 'row', 'data-shown': JSON.stringify(s), style: `max-width: ${Math.round(W * (o.small ? 0.75 : 1.5))}px` });
  box.append(svg('rect', { x: 1, y: 1, width: W - 2, height: H - 2, rx: 12, fill: CARD, stroke: '#d7cfbf', 'stroke-width': 2, class: 'sf-card' }));
  const base = 148;
  const step = W / n;
  const aria: string[] = [];
  s.items.forEach((k, i) => {
    const col = S.colours[k];
    const cx = step * i + step / 2;
    const v = s.values[i];
    if (S.draw === 'scale') {
      const scale = [0.45, 0.72, 1][S.values.indexOf(v)] ?? 1;
      box.append(place(thing(S.id, col.id), cx, base, scale));
      aria.push(`${colourName(col.id)} ${thingName(S.id)} ${'●'.repeat(S.values.indexOf(v) + 1)}`);
    } else if (S.draw === 'building') {
      const k2 = 9;
      box.append(place(building(colourOf(col.id).hex, v * k2, Math.max(1, Math.round(v / 4))), cx, base, 0.9));
      box.append(svg('text', { x: cx, y: base - v * k2 * 0.9 - 24, 'text-anchor': 'middle', class: 'sf-measure', fill: INK, 'font-size': 12, 'font-weight': 700 }, `${v} m`));
      aria.push(`${colourName(col.id)} ${thingName(S.id)} ${v} m`);
    } else {
      box.append(place(thing(S.id, col.id), cx - 10, base, 0.62));
      box.append(tag(cx - 4, base - 92, fmtMoney(v)));
      aria.push(`${colourName(col.id)} ${thingName(S.id)} ${fmtMoney(v)}`);
    }
    if (o.words) box.append(word(cx, base + 22, col.ms, 'sf-word', step - 8));
    else if (namesOn(o.names)) box.append(nameLabel(cx, base + 20, colourName(col.id), step - 8));
  });
  box.setAttribute('aria-label', aria.join(', '));
  return box;
}
