// Sudah & Selalu: the drawn pieces (the timeline with its marks, the week strip with ticks) and the two charts
// (Timeline, Frequency scale). Plain SVG and DOM, offline; colours come from the theme variables, so every palette and
// dark mode work. The picture never shows the Malay answer: labels are in the interface language (English for a Malay
// interface, as in Nombor & Masa).
import { getLang, t } from '../core/i18n';
import { activity, countPhrase, LADDER, rungOf, WEEK_TICKS, WHEN, type DayPart, type KalaShown, type Mark, type When, type When2 } from '../core/kala';
import { formatTime } from '../core/nombor';
import { h } from '../core/ui';
import { clockFace, PART_ICON, svg, weekStrip } from './nombor-charts';

const NOW_X = 150;
const AXIS_Y = 62;
/** Where each day sits on the line (today is the "now" line). */
const DAY_X: Record<number, number> = { [-1]: 72, 0: NOW_X, 1: 214, 2: 254, 7: 298 };
/** «pagi tadi» (Level 2): earlier today, between yesterday and now. */
const TADI_X = 116;
const dayX = (w: When2) => (w === 'pagi tadi' ? TADI_X : DAY_X[WHEN[w].day]);
const whenLabel = (w: When2) => (w === 'pagi tadi' ? t('kala.day.tadi') : dayLabel(WHEN[w].day));

/** The x of a mark (for the activity icon above it). */
function markX(mark: Mark, when?: When2): number {
  switch (mark) {
    case 'done': return 96;
    case 'notyet': return 206;
    case 'now': return NOW_X;
    case 'still': return 108;
    case 'future': return dayX(when ?? 'esok');
    case 'ever': return 46;
    case 'never': return 80;
    case 'just': return 128;
    case 'day':
    case 'dayno': return dayX(when ?? 'hari ini');
  }
}

/** Labels for the day ticks in the interface language. */
const dayLabel = (d: number) => t(`kala.day.${d}`);

/**
 * The timeline: past ← now → future, the action as a mark, its icon above. Day ticks (yesterday … next week) show when the
 * mark is a day or a future day. `small` draws an answer option.
 */
export function timeline(mark: Mark, act: string, when?: When2, small = false): SVGElement {
  const days = mark === 'day' || mark === 'dayno' || mark === 'future' || (mark === 'now' && when === 'sekarang');
  const box = svg('svg', { viewBox: '0 0 320 104', class: 'kala-line' + (small ? ' kala-line-small' : ''), role: 'img', 'data-mark': mark, ...(when ? { 'data-when': when } : {}) });
  box.setAttribute('aria-label', `${t('kala.mark.' + mark)}${when ? ' · ' + whenLabel(when) : ''}`);
  // Axis with an arrow to the future.
  box.append(svg('line', { x1: 10, y1: AXIS_Y, x2: 304, y2: AXIS_Y, class: 'kala-axis' }), svg('path', { d: `M304 ${AXIS_Y - 6} L314 ${AXIS_Y} L304 ${AXIS_Y + 6} Z`, class: 'kala-arrow' }));
  if (days) {
    for (const d of [-1, 0, 1, 2, 7]) {
      box.append(svg('line', { x1: DAY_X[d], y1: AXIS_Y - 5, x2: DAY_X[d], y2: AXIS_Y + 5, class: 'kala-tick' }));
      if (!small || d === 0) box.append(svg('text', { x: DAY_X[d], y: AXIS_Y + 22, class: 'kala-day-label', 'text-anchor': 'middle' }, dayLabel(d)));
    }
    if (!small) box.append(svg('text', { x: (DAY_X[2] + DAY_X[7]) / 2, y: AXIS_Y - 8, class: 'kala-gap', 'text-anchor': 'middle' }, '…'));
    if (when === 'pagi tadi') {
      // Level 2: this morning, a tick between yesterday and now with its own label (above the axis, clear of «today»).
      box.append(svg('line', { x1: TADI_X, y1: AXIS_Y - 5, x2: TADI_X, y2: AXIS_Y + 5, class: 'kala-tick' }), svg('text', { x: TADI_X, y: AXIS_Y + 38, class: 'kala-day-label kala-day-tadi', 'text-anchor': 'middle' }, t('kala.day.tadi')));
    }
  } else {
    box.append(svg('text', { x: 12, y: AXIS_Y + 22, class: 'kala-end-label' }, t('kala.past')), svg('text', { x: 308, y: AXIS_Y + 22, class: 'kala-end-label', 'text-anchor': 'end' }, t('kala.future')));
  }
  // Now: a line across the axis.
  box.append(svg('line', { x1: NOW_X, y1: AXIS_Y - 22, x2: NOW_X, y2: AXIS_Y + 10, class: 'kala-now' }));
  if (!days) box.append(svg('text', { x: NOW_X, y: AXIS_Y + 22, class: 'kala-now-label', 'text-anchor': 'middle' }, t('kala.now')));
  const x = markX(mark, when);
  const tick = (cx: number, r = 11) => [svg('circle', { cx, cy: AXIS_Y, r, class: 'kala-done' }), svg('path', { d: `M${cx - 5} ${AXIS_Y} l4 4 l7 -8`, class: 'kala-check' })];
  switch (mark) {
    case 'done': box.append(svg('line', { x1: 40, y1: AXIS_Y, x2: 96, y2: AXIS_Y, class: 'kala-span-faint' }), ...tick(x)); break;
    case 'just': box.append(...tick(x)); break;
    case 'ever': box.append(...tick(x, 9), svg('text', { x: x, y: AXIS_Y + 26, class: 'kala-count-label', 'text-anchor': 'middle' }, '1×')); break;
    case 'notyet':
      box.append(svg('circle', { cx: x, cy: AXIS_Y, r: 11, class: 'kala-open' }), svg('text', { x, y: AXIS_Y + 5, class: 'kala-glyph', 'text-anchor': 'middle' }, '?'));
      break;
    case 'never':
      box.append(svg('line', { x1: 14, y1: AXIS_Y, x2: NOW_X - 6, y2: AXIS_Y, class: 'kala-span-empty' }), svg('circle', { cx: x, cy: AXIS_Y, r: 11, class: 'kala-none' }), svg('path', { d: `M${x - 5} ${AXIS_Y - 5} l10 10 M${x + 5} ${AXIS_Y - 5} l-10 10`, class: 'kala-cross' }), svg('text', { x, y: AXIS_Y + 26, class: 'kala-count-label', 'text-anchor': 'middle' }, '0×'));
      break;
    case 'now':
      box.append(svg('circle', { cx: NOW_X, cy: AXIS_Y, r: 16, class: 'kala-pulse' }), svg('circle', { cx: NOW_X, cy: AXIS_Y, r: 11, class: 'kala-on' }), svg('path', { d: `M${NOW_X - 3} ${AXIS_Y - 5} l7 5 l-7 5 Z`, class: 'kala-play-glyph' }));
      break;
    case 'still':
      box.append(svg('line', { x1: 54, y1: AXIS_Y, x2: NOW_X, y2: AXIS_Y, class: 'kala-span' }), svg('line', { x1: NOW_X, y1: AXIS_Y, x2: NOW_X + 26, y2: AXIS_Y, class: 'kala-span-dash' }), svg('circle', { cx: 54, cy: AXIS_Y, r: 6, class: 'kala-on' }), svg('circle', { cx: NOW_X, cy: AXIS_Y, r: 11, class: 'kala-on' }), svg('path', { d: `M${NOW_X - 3} ${AXIS_Y - 5} l7 5 l-7 5 Z`, class: 'kala-play-glyph' }));
      break;
    case 'future': box.append(svg('circle', { cx: x, cy: AXIS_Y, r: 11, class: 'kala-on' })); break;
    case 'day': box.append(svg('rect', { x: x - 22, y: AXIS_Y - 14, width: 44, height: 28, rx: 8, class: 'kala-band' }), svg('circle', { cx: x, cy: AXIS_Y, r: 6, class: 'kala-on' })); break;
    case 'dayno':
      // English side («I didn't … yesterday.»): the day, with the action crossed out.
      box.append(svg('rect', { x: x - 22, y: AXIS_Y - 14, width: 44, height: 28, rx: 8, class: 'kala-band' }), svg('circle', { cx: x, cy: AXIS_Y, r: 11, class: 'kala-none' }), svg('path', { d: `M${x - 5} ${AXIS_Y - 5} l10 10 M${x + 5} ${AXIS_Y - 5} l-10 10`, class: 'kala-cross' }));
      break;
  }
  // The action's icon above its mark (the "now" marker for «sekarang» sits on the now line).
  const iconX = mark === 'still' ? 100 : x;
  box.append(svg('text', { x: Math.min(300, Math.max(18, iconX)), y: AXIS_Y - 26, class: 'kala-icon', 'text-anchor': 'middle' }, activity(act).icon));
  return box;
}

/** The week with the days ticked for a count, the action's icon and the count in digits (never the Malay). */
export function weekPicture(count: number, act: string, small = false, onPick?: (d: number) => void, ticks?: ReadonlySet<number>, names = !small): HTMLElement {
  const on = ticks ?? new Set(WEEK_TICKS[count]);
  return h(
    'div',
    { class: 'kala-week' + (small ? ' kala-week-small' : ''), 'data-count': String(on.size), role: onPick ? null : 'img', 'aria-label': onPick ? null : t('kala.count', { n: on.size }) },
    h('div', { class: 'kala-week-head' }, h('span', { class: 'kala-icon-big', 'aria-hidden': 'true' }, activity(act).icon), h('span', { class: 'kala-week-count' }, t('kala.count', { n: on.size }))),
    weekStrip(null, null, onPick, names, on),
  );
}

/**
 * The percentage ladder (Sam, 4 Dec 2026): five rungs, selalu at the top, tidak pernah at the bottom, every share approximate
 * and never graded. `on` lights one rung (the week strip's word). «jarang» carries an English and Japanese explanation only.
 * The ladder is not computed from the strip, and no "X/7 = Y%" figure is ever shown.
 */
export function ladder(on: string | null = null): HTMLElement {
  return h(
    'ol',
    { class: 'kala-ladder', 'aria-label': t('kala.ladder') },
    LADDER.map((r) =>
      h(
        'li',
        { class: 'kala-rung' + (on === r.word ? ' on' : ''), 'data-word': r.word, 'aria-current': on === r.word ? 'true' : null },
        h('div', { class: 'kala-rung-main' }, h('b', { lang: 'ms' }, r.word), h('span', { class: 'kala-rung-pct' }, r.pct)),
        h('div', { class: 'kala-rung-sub small muted' }, h('span', { lang: 'ja' }, r.ja), ' · ', r.en),
        r.explain ? h('div', { class: 'kala-rung-explain small' }, r.explain.en, ' · ', h('span', { lang: 'ja' }, r.explain.ja)) : null,
      ),
    ),
  );
}

/**
 * The week strip with the ladder beside it: tap days, and the rung of the matching word lights up. With `onChange` the caller
 * redraws (the explorer); without it the board redraws itself (the chart).
 */
export function freqBoard(act: string, start: ReadonlySet<number>, onChange?: (ticks: Set<number>) => void, small = false): HTMLElement {
  const box = h('div', { class: 'kala-freq' + (small ? ' kala-freq-small' : ''), 'data-count': String(start.size) });
  const draw = (ticks: ReadonlySet<number>) => {
    box.setAttribute('data-count', String(ticks.size));
    box.replaceChildren(
      weekPicture(ticks.size, act, small, (d) => {
        const next = new Set(ticks);
        if (next.has(d)) next.delete(d);
        else next.add(d);
        if (onChange) onChange(next);
        else draw(next);
      }, ticks, false),
      ladder(rungOf(ticks.size)),
    );
  };
  draw(start);
  return box;
}

/** A question's picture, or an option's. */
export function shownPicture(s: KalaShown, small: boolean): HTMLElement | SVGElement {
  if (s.kind === 'line') return timeline(s.mark, s.act, s.when, small);
  if (s.kind === 'week') return weekPicture(s.count, s.act, small);
  if (s.kind === 'daily') return dailyPicture(s.dp, s.hour, s.act, small);
  return h('span', { lang: 'ms' }, s.text);
}

/**
 * Level 2's «Setiap pagi … pukul …» picture: every day (the week strip all ticked, small), the part of the day as its sky icon,
 * and a clock at the hour with the time in digits (never the Malay words).
 */
export function dailyPicture(dp: DayPart, hour: number, act: string, small = false): HTMLElement {
  const h24 = dp === 'pagi' ? hour % 12 : (hour % 12) + 12;
  const label = `${t('kala.daily.' + dp)} · ${formatTime(h24, 0, getLang())}`;
  return h(
    'div',
    { class: 'kala-daily' + (small ? ' kala-daily-small' : ''), 'data-dp': dp, 'data-hour': String(hour), role: 'img', 'aria-label': label },
    h('div', { class: 'kala-week-head' }, h('span', { class: 'kala-icon-big', 'aria-hidden': 'true' }, activity(act).icon), h('span', { class: 'kala-daily-sky', 'aria-hidden': 'true' }, PART_ICON[dp]), h('span', { class: 'kala-week-count' }, label)),
    h('div', { class: 'kala-daily-row' }, small ? null : weekStrip(null, null, undefined, false, new Set([0, 1, 2, 3, 4, 5, 6])), clockFace(h24, 0, small ? 56 : 96).el),
  );
}

// ---------------------------------------------------------------- charts

const meaning = (en: string, ja: string) => (getLang() === 'ja' ? ja : en);

function row(pic: HTMLElement | SVGElement | null, ms: string, gloss: string, extra?: string): HTMLElement {
  return h('div', { class: 'kala-chart-row' }, pic ? h('div', { class: 'kala-chart-pic' }, pic) : null, h('div', null, h('b', { lang: 'ms' }, ms), h('br'), h('span', { class: 'small muted' }, gloss), extra ? h('div', { class: 'small kala-spoken' }, extra) : null));
}

export type KalaChart = 'timeline' | 'freq';

/** Level 2's rows on a chart (chapters 9 to 11): «pagi tadi» on the timeline, «Setiap pagi … pukul …» on the frequency chart. */
function level2Sec(id: KalaChart): HTMLElement {
  return h(
    'section',
    { class: 'nm-chart-sec kala-chart-l2' },
    h('h4', null, t('kala.chart.l2')),
    id === 'timeline'
      ? [
          row(timeline('day', 'bersenam', 'pagi tadi', true), 'pagi tadi', meaning('this morning (earlier today)', '今朝（今日のもっと早い時間）')),
          h('p', { class: 'small' }, t('kala.chart.tadi')),
          h('p', { class: 'small' }, t('kala.chart.affix')),
        ]
      : [
          row(dailyPicture('pagi', 7, 'bersarapan', true), 'setiap pagi … pukul tujuh', meaning('every morning at 7', '毎朝7時に')),
          h('p', { class: 'small' }, t('kala.chart.harian')),
        ],
  );
}

export function chartContent(id: KalaChart, l2 = false): HTMLElement {
  const box = chartContent1(id);
  if (l2) box.append(level2Sec(id));
  return box;
}

function chartContent1(id: KalaChart): HTMLElement {
  if (id === 'timeline') {
    const act = 'makan';
    return h(
      'div',
      { class: 'nm-chart kala-chart', 'data-chart': 'timeline' },
      h('section', { class: 'nm-chart-sec' },
        h('h4', null, t('kala.chart.timeline')),
        h('p', { class: 'small' }, t('kala.chart.no_change')),
        row(timeline('ever', 'golf', undefined, true), 'pernah', meaning('have done it before (at least once)', '〜したことがある')),
        row(timeline('never', 'golf', undefined, true), 'belum pernah · tidak pernah', meaning('have never done it (belum: not so far)', '〜したことがない（belum は「まだ」）')),
        row(timeline('done', act, undefined, true), 'sudah', meaning('already done', 'もう〜した'), t('kala.chart.dah')),
        row(timeline('just', act, undefined, true), 'baru', meaning('just done', '〜したばかり')),
        row(timeline('still', act, undefined, true), 'masih', meaning('still going on', 'まだ〜している')),
        row(timeline('now', act, undefined, true), 'sedang', meaning('going on now', '今〜している'), t('kala.chart.tengah')),
        row(timeline('notyet', act, undefined, true), 'belum', meaning('not yet (but expected)', 'まだ〜していない')),
        row(timeline('future', act, 'esok', true), 'akan', meaning('will (a future time word often comes with it)', '〜する（未来）')),
      ),
      h('section', { class: 'nm-chart-sec' },
        h('h4', null, t('kala.chart.when')),
        h('div', { class: 'nm-rel' }, (['semalam', 'hari ini', 'sekarang', 'esok', 'lusa', 'minggu depan'] as When[]).map((w) => h('span', { class: 'nm-rel-cell' }, h('b', { lang: 'ms' }, w), h('span', { class: 'small muted' }, meaning(WHEN[w].en, WHEN[w].ja))))),
        h('p', { class: 'small' }, t('kala.chart.order')),
      ),
    );
  }
  const exact: Array<[number, string]> = [[7, countPhrase(7).text], [3, `${countPhrase(3).text}`], [2, countPhrase(2).text], [1, `${countPhrase(1).text} · ${countPhrase(1).also}`], [0, 'tidak pernah']];
  return h(
    'div',
    { class: 'nm-chart kala-chart', 'data-chart': 'freq' },
    h('section', { class: 'nm-chart-sec' },
      h('h4', null, t('kala.chart.exact')),
      ...exact.map(([n, ms]) => row(weekPicture(n, 'golf', true), ms, t('kala.count', { n }))),
      h('p', { class: 'small' }, t('kala.chart.kali')),
    ),
    h('section', { class: 'nm-chart-sec' },
      h('h4', null, t('kala.chart.approx')),
      h('p', { class: 'small' }, t('kala.approx_note')),
      freqBoard('golf', new Set([1, 3, 5]), undefined, true),
      h('p', { class: 'small muted' }, t('kala.ladder_note')),
      h('p', { class: 'small' }, t('kala.chart.position')),
      h('p', { class: 'small kala-kerap-note' }, h('b', { lang: 'ms' }, 'kerap'), ' · ', t('kala.chart.kerap')),
    ),
  );
}
