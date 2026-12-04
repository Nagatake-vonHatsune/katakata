// Lebih & Paling: the drawn pieces (bars with their values, the gauge with its limit line) and the two charts (Comparing,
// Very and too). Plain SVG and DOM, offline; colours come from the theme variables, so every palette and dark mode work.
// A picture never shows the Malay answer: values are numbers and symbols, labels are letters, names, or days in the
// interface language (as in Sudah & Selalu).
import { getLang, t } from '../core/i18n';
import {
  claimMeaning, claimReading, degreeItem, formatValue, GAUGE_LIMIT, item, levelOf, SCENES,
  type BandingShown, type Claim, type DegreeId, type Level, type SceneId,
} from '../core/banding';
import { h } from '../core/ui';
import { svg } from './nombor-charts';

/** The icon under each bar: what the letters stand for. */
export const ITEM_ICON: Record<SceneId, string> = { sewa: '🏢', saiz: '🚪', tinggi: '🧍', suhu: '🌡️', nilai: '☕', ramai: '🚉' };
/** A face per gauge zone: «kurang» (not very), «sangat» (very), «terlalu» (too: past the line). */
const FACE: Record<Level, string> = { kurang: '😐', sangat: '😮', terlalu: '😣' };

/** The label under a bar: the letter or name, or the day in the interface language (yesterday, today, tomorrow). */
export function itemLabel(sc: SceneId, id: string): string {
  const it = item(sc, id);
  return it.day !== undefined ? t(`kala.day.${it.day}`) : it.label;
}

const W = 78;
const BASE = 124;
const TOP = 30;

/** Bars of one scene: the value above each bar, the label and icon under it. `small` draws an answer option. */
export function bars(sc: SceneId, items: string[], values: number[], small = false): SVGElement {
  const S = SCENES[sc];
  const width = items.length * W + 12;
  const box = svg('svg', {
    viewBox: `0 0 ${width} 160`, class: 'bd-bars' + (small ? ' bd-bars-small' : ''), role: 'img',
    'data-scene': sc, 'data-items': items.join(' '), 'data-values': values.join(' '),
    // The same size per bar whatever the count, so two bars are not drawn twice as large as four.
    style: `max-width: ${Math.round(width * (small ? 0.62 : 1.12))}px`,
  });
  box.setAttribute('aria-label', items.map((id, i) => t('banding.bar', { item: itemLabel(sc, id), value: formatValue(S.unit, values[i]) })).join(', '));
  box.append(svg('line', { x1: 4, y1: BASE, x2: width - 4, y2: BASE, class: 'bd-base' }));
  items.forEach((id, i) => {
    const x = 6 + i * W + 12;
    const bw = W - 24;
    const f = S.max === S.min ? 1 : (values[i] - S.min) / (S.max - S.min);
    const hgt = 10 + f * (BASE - TOP - 18);
    box.append(
      svg('rect', { x, y: BASE - hgt, width: bw, height: hgt, rx: 6, class: 'bd-bar', 'data-item': id }),
      svg('text', { x: x + bw / 2, y: BASE - hgt - 6, class: 'bd-value', 'text-anchor': 'middle' }, formatValue(S.unit, values[i])),
      svg('text', { x: x + bw / 2, y: BASE + 17, class: 'bd-icon', 'text-anchor': 'middle' }, ITEM_ICON[sc]),
      svg('text', { x: x + bw / 2, y: BASE + 33, class: 'bd-label', 'text-anchor': 'middle' }, itemLabel(sc, id)),
    );
  });
  return box;
}

const G0 = 70;
const G1 = 300;
const gx = (v: number) => G0 + ((G1 - G0) * v) / 100;

/** One thing on a gauge from «not very» to «too»: the dashed line is the limit (past it is «terlalu»). */
export function gauge(id: DegreeId, value: number, small = false): SVGElement {
  const d = degreeItem(id);
  const level = levelOf(value);
  const box = svg('svg', { viewBox: '0 0 320 92', class: 'bd-gauge' + (small ? ' bd-gauge-small' : ''), role: 'img', 'data-item': id, 'data-value': String(value), 'data-level': level });
  box.setAttribute('aria-label', `${d.icon} ${d.adjIcon} ${t('banding.gauge_aria', { n: value })}`);
  box.append(
    svg('text', { x: 22, y: 58, class: 'bd-g-icon', 'text-anchor': 'middle' }, d.icon),
    svg('text', { x: 50, y: 58, class: 'bd-g-adj', 'text-anchor': 'middle' }, d.adjIcon),
    svg('rect', { x: G0, y: 46, width: gx(40) - G0, height: 16, rx: 8, class: 'bd-zone bd-zone-low' }),
    svg('rect', { x: gx(40), y: 46, width: gx(GAUGE_LIMIT) - gx(40), height: 16, class: 'bd-zone bd-zone-mid' }),
    svg('rect', { x: gx(GAUGE_LIMIT), y: 46, width: G1 - gx(GAUGE_LIMIT), height: 16, rx: 8, class: 'bd-zone bd-zone-over' }),
    svg('line', { x1: gx(GAUGE_LIMIT), y1: 36, x2: gx(GAUGE_LIMIT), y2: 72, class: 'bd-limit' }),
    svg('path', { d: `M${gx(value) - 8} 38 L${gx(value) + 8} 38 L${gx(value)} 48 Z`, class: 'bd-marker' }),
    svg('text', { x: Math.min(G1 - 8, Math.max(G0 + 8, gx(value))), y: 28, class: 'bd-face', 'text-anchor': 'middle' }, FACE[level]),
    svg('text', { x: G0, y: 84, class: 'bd-end', 'text-anchor': 'start' }, '−'),
    svg('text', { x: G1, y: 84, class: 'bd-end', 'text-anchor': 'end' }, '+'),
  );
  return box;
}

/** A question's picture, or an option's. */
export function shownPicture(s: BandingShown, small: boolean): HTMLElement | SVGElement {
  if (s.kind === 'bars') return bars(s.scene, s.items, s.values, small);
  if (s.kind === 'gauge') return gauge(s.item, s.value, small);
  return h('span', { lang: 'ms' }, s.text);
}

// ---------------------------------------------------------------- charts

const meaning = (m: { en: string; ja: string }) => (getLang() === 'ja' ? m.ja : m.en);

function row(pic: HTMLElement | SVGElement, c: Claim): HTMLElement {
  const r = claimReading(c);
  return h(
    'div',
    { class: 'kala-chart-row bd-chart-row' },
    h('div', { class: 'kala-chart-pic bd-chart-pic' }, pic),
    h(
      'div',
      null,
      h('b', { lang: 'ms' }, r.text),
      r.variants.map((v) => h('div', { class: 'small kala-spoken' }, t('nm.label.' + v.label), ': ', h('span', { lang: 'ms' }, v.text))),
      h('div', { class: 'small muted' }, meaning(claimMeaning(c))),
    ),
  );
}

export type BandingChart = 'compare' | 'degree';

export function chartContent(id: BandingChart): HTMLElement {
  if (id === 'compare') {
    const two = () => bars('sewa', ['kondo-A', 'kondo-B'], [2500, 1800], true);
    return h(
      'div',
      { class: 'nm-chart kala-chart bd-chart', 'data-chart': 'compare' },
      h('section', { class: 'nm-chart-sec' },
        h('h4', null, t('banding.chart.compare')),
        h('p', { class: 'small' }, t('banding.chart.no_change')),
        row(two(), { rel: 'more', scene: 'sewa', x: 'kondo-A', y: 'kondo-B', adj: 'mahal' }),
        row(two(), { rel: 'more', scene: 'sewa', x: 'kondo-B', y: 'kondo-A', adj: 'murah' }),
        row(two(), { rel: 'less', scene: 'sewa', x: 'kondo-B', y: 'kondo-A', adj: 'mahal' }),
        row(bars('tinggi', ['tanaka', 'meiling'], [172, 172], true), { rel: 'equal', scene: 'tinggi', x: 'meiling', y: 'tanaka', adj: 'tinggi' }),
        row(bars('sewa', ['kondo-A', 'kondo-B', 'kondo-C', 'kondo-D'], [2500, 1800, 1400, 2500], true), { rel: 'most', scene: 'sewa', x: 'kondo-C', adj: 'murah' }),
        row(bars('saiz', ['bilik-A', 'bilik-B', 'bilik-C'], [12, 26, 18], true), { rel: 'most', scene: 'saiz', x: 'bilik-B', adj: 'besar' }),
        h('p', { class: 'small' }, t('banding.chart.daripada')),
        h('p', { class: 'small' }, t('banding.chart.whole')),
      ),
      h('section', { class: 'nm-chart-sec' }, h('h4', null, '👉 Yang mana?'), h('p', { class: 'small' }, t('banding.chart.mana'))),
    );
  }
  return h(
    'div',
    { class: 'nm-chart kala-chart bd-chart', 'data-chart': 'degree' },
    h('section', { class: 'nm-chart-sec' },
      h('h4', null, t('banding.chart.degree')),
      row(gauge('kopi', 25, true), { rel: 'degree', item: 'kopi', level: 'kurang' }),
      row(gauge('kopi', 60, true), { rel: 'degree', item: 'kopi', level: 'sangat' }),
      row(gauge('mi', 92, true), { rel: 'degree', item: 'mi', level: 'terlalu' }),
      h('p', { class: 'small' }, t('banding.chart.sekali')),
      h('p', { class: 'small' }, t('banding.chart.terlalu')),
    ),
  );
}
