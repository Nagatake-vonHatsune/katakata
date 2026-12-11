// Sebab & Kalau: the drawn pieces (a strip of numbered steps, a reason and what it led to, a thing with one 👍 and one 👎,
// a route, a condition fork) and the two charts (Order: sebelum, selepas, kemudian; Joining: sebab, tetapi, kalau).
// Plain DOM, offline; colours come from the theme variables. A picture never shows the Malay answer and carries no English:
// steps are icons with circled numbers, prices are numbers. The interface language is only in the aria-label, for screen readers.
import { getLang, t } from '../core/i18n';
import {
  actOf, claimMeaning, claimReading, outcomeOf, propOf, reasonOf, ruleOf, stepOf, thingOf, PLACES,
  type Claim, type SambungPart, type SambungShown,
} from '../core/sambung';
import { claimMeaning2, claimReading2, purposeOf, type Claim2 } from '../core/sambung2';
import { h } from '../core/ui';

const NUM = ['①', '②', '③', '④'];
const ja = () => getLang() === 'ja';
const say = (en: string, jaText: string) => (ja() ? jaText : en);

function icon(text: string, not = false, cls = ''): HTMLElement {
  return h('span', { class: 'sb-icon' + (not ? ' sb-not' : '') + cls, 'aria-hidden': 'true' }, text);
}
const arrow = (text = '→') => h('span', { class: 'sb-arrow', 'aria-hidden': 'true' }, text);

/** Steps in order: ① 🍽️ → ② 😴 (→ ③ …). */
function strip(acts: string[], small: boolean): HTMLElement {
  const label = acts.map((id, i) => `${i + 1}. ${say(actOf(id).en.base, actOf(id).ja.pre)}`).join(', ');
  const box = h('div', { class: 'sb-pic sb-strip' + (small ? ' sb-small' : ''), role: 'img', 'aria-label': label, 'data-acts': acts.join(' ') });
  acts.forEach((id, i) => {
    if (i) box.append(arrow());
    box.append(h('span', { class: 'sb-step' }, h('span', { class: 'sb-num', 'aria-hidden': 'true' }, NUM[i]), icon(actOf(id).icon)));
  });
  return box;
}

/** A route: ① ⬆️ → ② ➡️🚦 (→ 🏁 the place). */
function route(steps: string[], place: string | undefined, small: boolean): HTMLElement {
  const P = place ? PLACES.find((p) => p.id === place) : undefined;
  const label = [...steps.map((id, i) => `${i + 1}. ${stepOf(id).en}`), ...(P ? [say(P.en, P.ja)] : [])].join(', ');
  const box = h('div', { class: 'sb-pic sb-route' + (small ? ' sb-small' : ''), role: 'img', 'aria-label': label, 'data-steps': steps.join(' ') });
  steps.forEach((id, i) => {
    const S = stepOf(id);
    if (i) box.append(arrow());
    box.append(h('span', { class: 'sb-step' }, h('span', { class: 'sb-num', 'aria-hidden': 'true' }, NUM[i]), icon(S.arrow), S.at ? icon(S.at, false, ' sb-at') : null));
  });
  if (P) box.append(arrow(), h('span', { class: 'sb-step sb-goal' }, icon('🏁'), icon(P.icon)));
  return box;
}

/** A reason and what it led to: 😫 ⇒ 😴. */
function cause(reason: string, out: string, small: boolean): HTMLElement {
  const R = reasonOf(reason);
  const O = outcomeOf(out);
  return h(
    'div',
    { class: 'sb-pic sb-cause' + (small ? ' sb-small' : ''), role: 'img', 'aria-label': `${say(R.en, R.ja.replace(/ので$/, ''))} ⇒ ${say(O.en.i, O.ja)}`, 'data-reason': reason, 'data-out': out },
    h('span', { class: 'sb-step sb-reason' }, icon('💡'), icon(R.icon)),
    arrow('⇒'),
    h('span', { class: 'sb-step' }, icon(O.icon, O.not)),
  );
}

/** A thing with two points: 🍜 · 👍 😋 · 👎 🌶️ (prices as numbers). */
function evaluation(thing: string, props: [string, string], small: boolean): HTMLElement {
  const T = thingOf(thing);
  const point = (id: string) => {
    const p = propOf(id);
    const shown = p.dim === 'harga' ? `RM ${T.price[id as 'murah' | 'mahal']}` : p.icon;
    return h('span', { class: 'sb-point ' + (p.pol > 0 ? 'sb-good' : 'sb-bad'), 'data-prop': id }, icon(p.pol > 0 ? '👍' : '👎', false, ' sb-mark'), icon(shown, false, p.dim === 'harga' ? ' sb-price' : ''));
  };
  const label = `${say(T.en, T.ja.replace(/は$/, ''))}: ${props.map((id) => `${propOf(id).pol > 0 ? '+' : '−'} ${say(propOf(id).en, propOf(id).ja.desu.replace(/です$/, ''))}`).join(', ')}`;
  return h('div', { class: 'sb-pic sb-eval' + (small ? ' sb-small' : ''), role: 'img', 'aria-label': label, 'data-thing': thing, 'data-props': props.join(' ') }, icon(T.icon, false, ' sb-thing'), point(props[0]), point(props[1]));
}

/** A condition fork: each condition leads to its outcome (the true picture maps the first to the first). */
function fork(rule: string, map: [number, number], small: boolean, hi?: number): HTMLElement {
  const R = ruleOf(rule);
  const label = R.conds.map((c, i) => `${say(c.en, c.ja)} → ${say(R.outs[map[i]].en, R.outs[map[i]].ja)}`).join('; ');
  return h(
    'div',
    { class: 'sb-pic sb-fork' + (small ? ' sb-small' : ''), role: 'img', 'aria-label': label, 'data-rule': rule, 'data-map': map.join(' ') },
    icon(R.icon, false, ' sb-root'),
    h(
      'div',
      { class: 'sb-branches' },
      R.conds.map((c, i) => {
        const o = R.outs[map[i]];
        return h('div', { class: 'sb-branch' + (hi === i ? ' on' : ''), 'data-branch': String(i) }, icon('↳', false, ' sb-fork-arm'), icon(c.icon, false, ' sb-cond'), arrow(), icon(o.icon, !!o.not));
      }),
    ),
  );
}

/** Level 2: two things at the same time («sambil»): 🍽️ + 📰 side by side under one ⏱️, no numbers. */
function both(acts: [string, string], small: boolean): HTMLElement {
  const label = `${acts.map((id) => say(actOf(id).en.base, actOf(id).ja.pre)).join(' + ')} (${say('at the same time', '同時に')})`;
  return h(
    'div',
    { class: 'sb-pic sb-both' + (small ? ' sb-small' : ''), role: 'img', 'aria-label': label, 'data-acts': acts.join(' ') },
    icon('⏱️', false, ' sb-same'),
    h('span', { class: 'sb-step sb-together' }, icon(actOf(acts[0]).icon), icon('+', false, ' sb-plus'), icon(actOf(acts[1]).icon)),
  );
}

/** Level 2: something done, and the goal it is done for («supaya»): 🚕 ⇒ 🎯 ⏰❗ (the goal crossed out when it is a «tidak»). */
function purpose(id: string, small: boolean): HTMLElement {
  const P = purposeOf(id);
  return h(
    'div',
    { class: 'sb-pic sb-purpose' + (small ? ' sb-small' : ''), role: 'img', 'aria-label': `${say(P.act.en.base, P.act.ja.masu)} ⇒ ${say(P.goal.en.i, P.goal.ja)}`, 'data-purpose': id },
    h('span', { class: 'sb-step' }, icon(P.act.icon)),
    arrow('⇒'),
    h('span', { class: 'sb-step sb-goal-for' }, icon('🎯'), icon(P.goal.icon, P.goal.not)),
  );
}

/** A question's picture, or an option's. `hi` marks a fork's branch (the explorer). */
export function shownPicture(s: SambungShown, small: boolean, hi?: number): HTMLElement {
  switch (s.kind) {
    case 'seq': return strip(s.acts, small);
    case 'route': return route(s.steps, s.place, small);
    case 'cause': return cause(s.reason, s.out, small);
    case 'eval': return evaluation(s.thing, s.props, small);
    case 'fork': return fork(s.rule, s.map, small, hi);
    case 'both': return both(s.acts, small);
    case 'purpose': return purpose(s.id, small);
    case 'ms': return h('span', { lang: 'ms' }, s.text);
  }
}

// ---------------------------------------------------------------- charts

export type SambungChart = 'order' | 'join';
export const PART_CHART: Record<SambungPart, SambungChart> = { sebelum: 'order', kemudian: 'order', sebab: 'join', tetapi: 'join', kalau: 'join' };

const meaning = (m: { en: string; ja: string }) => (ja() ? m.ja : m.en);

function row(pic: HTMLElement, c: Claim, part: SambungPart): HTMLElement {
  const r = claimReading(c, part);
  return h(
    'div',
    { class: 'kala-chart-row sb-chart-row' },
    h('div', { class: 'kala-chart-pic sb-chart-pic' }, pic),
    h(
      'div',
      null,
      h('b', { lang: 'ms' }, r.text),
      r.variants.map((v) => h('div', { class: 'small kala-spoken' }, t('nm.label.' + v.label), ': ', h('span', { lang: 'ms' }, v.text))),
      h('div', { class: 'small muted' }, meaning(claimMeaning(c))),
    ),
  );
}

/** A Level 2 row: the picture, the sentence with its labelled wordings, and what it means. */
function row2(pic: HTMLElement, c: Claim2): HTMLElement {
  const r = claimReading2(c);
  return h(
    'div',
    { class: 'kala-chart-row sb-chart-row' },
    h('div', { class: 'kala-chart-pic sb-chart-pic' }, pic),
    h(
      'div',
      null,
      h('b', { lang: 'ms' }, r.text),
      r.variants.map((v) => h('div', { class: 'small kala-spoken' }, t('nm.label.' + v.label), ': ', h('span', { lang: 'ms' }, v.text))),
      h('div', { class: 'small muted' }, meaning(claimMeaning2(c))),
    ),
  );
}

/** Level 2's rows on a chart (chapter 14): «sambil» and «Mula-mula … akhirnya» on Order; «jadi», «supaya», «walaupun», «jika» on Joining. */
function level2Sec(id: SambungChart): HTMLElement {
  const sec = (title: string, key: string, ...rows: HTMLElement[]) => h('section', { class: 'nm-chart-sec sb-chart-l2' }, h('h4', null, title), h('p', { class: 'small' }, t(key)), rows);
  return h(
    'div',
    { class: 'sb-chart-l2-box' },
    h('h4', { class: 'sb-chart-l2-title' }, t('sambung2.chart.l2')),
    id === 'order'
      ? [
          sec('⏱️ sambil', 'sambung2.chart.sambil', row2(both(['makan', 'baca'], true), { rel: 'while', subj: 'dia', a: 'makan', b: 'baca' }), row2(strip(['makan', 'baca'], true), { rel: 'order', subj: 'dia', a: 'makan', b: 'baca', form: 'kemudian' })),
          sec('①②③ mula-mula · kemudian · akhirnya', 'sambung2.chart.seq3', row2(strip(['bangun', 'mandi', 'makan'], true), { rel: 'seq3', subj: 'saya', acts: ['bangun', 'mandi', 'makan'] })),
        ]
      : [
          sec('💡 jadi · oleh itu', 'sambung2.chart.jadi', row2(cause('lambat', 'teksi', true), { rel: 'cause', subj: 'saya', reason: 'lambat', out: 'teksi', form: 'jadi' })),
          sec('🎯 supaya', 'sambung2.chart.supaya', row2(purpose('awal', true), { rel: 'purpose', subj: 'saya', id: 'awal' }), row2(purpose('teksi', true), { rel: 'purpose', subj: 'saya', id: 'teksi' })),
          sec('👍 walaupun · namun', 'sambung2.chart.walaupun', row2(evaluation('mi', ['sedap', 'pedas'], true), { rel: 'contrast', thing: 'mi', x: 'pedas', y: 'sedap', form: 'walaupun' })),
          sec('🔀 jika', 'sambung2.chart.jika', row2(fork('penat', [0, 1], true, 0), { rel: 'cond', rule: 'penat', c: 0, o: 0, form: 'jika' })),
        ],
  );
}

/** A chart; with `l2`, Level 2's rows after Level 1's. */
export function chartContent(id: SambungChart, l2 = false): HTMLElement {
  const box = chartContent1(id);
  if (l2) box.append(level2Sec(id));
  return box;
}

function chartContent1(id: SambungChart): HTMLElement {
  if (id === 'order') {
    const day = strip(['makan', 'tidur'], true);
    return h(
      'div',
      { class: 'nm-chart kala-chart sb-chart', 'data-chart': 'order' },
      h('section', { class: 'nm-chart-sec' },
        h('h4', null, '⏮️ sebelum · selepas'),
        h('p', { class: 'small' }, t('sambung.chart.sebelum')),
        row(day, { rel: 'order', subj: 'saya', a: 'makan', b: 'tidur', form: 'sebelum' }, 'sebelum'),
        row(strip(['makan', 'tidur'], true), { rel: 'order', subj: 'saya', a: 'makan', b: 'tidur', form: 'selepas' }, 'sebelum'),
        row(strip(['mandi', 'tidur'], true), { rel: 'order', subj: 'saya', a: 'mandi', b: 'tidur', form: 'sebelum-front' }, 'sebelum'),
        row(strip(['mesyuarat', 'makan'], true), { rel: 'order', subj: 'saya', a: 'mesyuarat', b: 'makan', form: 'selepas-front' }, 'sebelum'),
        h('p', { class: 'small' }, t('sambung.chart.noun')),
      ),
      h('section', { class: 'nm-chart-sec' },
        h('h4', null, '➡️ kemudian'),
        h('p', { class: 'small' }, t('sambung.chart.kemudian')),
        row(route(['terus', 'kanan-lampu'], undefined, true), { rel: 'route', a: 'terus', b: 'kanan-lampu' }, 'kemudian'),
        row(strip(['keretaapi', 'kaki'], true), { rel: 'order', subj: 'saya', a: 'keretaapi', b: 'kaki', form: 'kemudian' }, 'kemudian'),
      ),
    );
  }
  return h(
    'div',
    { class: 'nm-chart kala-chart sb-chart', 'data-chart': 'join' },
    h('section', { class: 'nm-chart-sec' },
      h('h4', null, '💡 sebab · kerana'),
      h('p', { class: 'small' }, t('sambung.chart.sebab')),
      row(cause('penat', 'tidur', true), { rel: 'cause', subj: 'saya', reason: 'penat', out: 'tidur', form: 'sebab' }, 'sebab'),
      row(cause('kenyang', 'tidakmakan', true), { rel: 'cause', subj: 'dia', reason: 'kenyang', out: 'tidakmakan', form: 'kerana' }, 'sebab'),
    ),
    h('section', { class: 'nm-chart-sec' },
      h('h4', null, '👍 tetapi'),
      h('p', { class: 'small' }, t('sambung.chart.tetapi')),
      row(evaluation('mi', ['sedap', 'pedas'], true), { rel: 'contrast', thing: 'mi', x: 'sedap', y: 'pedas' }, 'tetapi'),
      row(evaluation('kopi', ['mahal', 'sedap'], true), { rel: 'contrast', thing: 'kopi', x: 'mahal', y: 'sedap' }, 'tetapi'),
    ),
    h('section', { class: 'nm-chart-sec' },
      h('h4', null, '🔀 kalau'),
      h('p', { class: 'small' }, t('sambung.chart.kalau')),
      row(fork('jarak', [0, 1], true, 0), { rel: 'cond', rule: 'jarak', c: 0, o: 0, form: 'front' }, 'kalau'),
      row(fork('sesak', [0, 1], true, 1), { rel: 'cond', rule: 'sesak', c: 1, o: 1, form: 'back' }, 'kalau'),
    ),
  );
}
