// «Read first»: a small reference card shown on a drill part before Play (pattern · what it is for · an example with its
// picture). Generic, so any drill can use it: the drill passes rows built from the same data its questions come from, and
// the card cannot drift from the items. The example's meaning shows in English and Japanese side by side; Japanese stays a
// draft (a «draft» chip) until a native speaker has read it.
import { getLang, t } from '../core/i18n';
import type { Reading } from '../core/nombor';
import { speak } from '../core/tts';
import { button, h } from '../core/ui';

export interface ReadFirstItem {
  /** The pattern, in Malay; `[slot]` marks a slot, shown as a chip in the interface language. */
  form: string;
  /** What the pattern is for, in the interface language. */
  use: string;
  /** The example sentence (its labelled variants are shown under it). */
  example: Reading;
  meaning: { en: string; ja: string };
  /** The picture of the example. */
  picture?: Element | null;
  /** A wrong word order, shown crossed out. */
  wrong?: string;
  /** A small chip on the row (a chapter label such as «Bab 6»). */
  chip?: string;
  /** A second half shown beside this one («rasa» for a taste against «rasa» for a feeling); `heading` names the pair. */
  versus?: ReadFirstItem;
  heading?: string;
}

export interface ReadFirstOptions {
  title?: string;
  items: ReadFirstItem[];
  /** A note under the table (interface language). */
  note?: string | null;
  /** Japanese has not been reviewed yet: show a «draft» chip beside it. */
  jaPending?: boolean;
  /** Start open (the default) or folded. */
  open?: boolean;
  /** Interface-language names of the slots (`[thing]` → "thing"). */
  slot?: (id: string) => string;
  /** An extra class for the drill's own styling and tests. */
  cls?: string;
}

const canSpeak = () => typeof speechSynthesis !== 'undefined';

/** The pattern, with its slots as chips. */
function formEl(form: string, slot: (id: string) => string): HTMLElement {
  const parts = form.split(/(\[\w+\])/).filter(Boolean);
  return h('span', { class: 'rf-form', lang: 'ms' }, parts.map((p) => {
    const m = p.match(/^\[(\w+)\]$/);
    return m ? h('span', { class: 'rf-slot', lang: getLang() }, slot(m[1])) : p;
  }));
}

export function readFirstCard(o: ReadFirstOptions): HTMLElement {
  const slot = o.slot ?? ((id: string) => id);
  /** The picture and the text of one row (or of one half of a «versus» row). */
  const body = (it: ReadFirstItem): Array<HTMLElement | null> => [
    it.picture ? h('div', { class: 'rf-pic' }, it.picture) : null,
    h(
      'div',
      { class: 'rf-text' },
      h('div', { class: 'rf-head' }, formEl(it.form, slot), h('span', { class: 'rf-use small' }, ' · ', it.use), it.chip ? h('span', { class: 'kala-chip rf-chip', lang: 'ms' }, it.chip) : null),
      h(
        'div',
        { class: 'rf-example' },
        h('b', { lang: 'ms' }, it.example.text),
        canSpeak() ? button('🔊', () => void speak(it.example.text), 'btn btn-audio btn-small rf-listen') : null,
        it.example.variants.length ? h('span', { class: 'small muted rf-variants' }, it.example.variants.map((v) => h('span', null, ' · ', t('nm.label.' + v.label), ': ', h('span', { lang: 'ms' }, v.text)))) : null,
      ),
      it.wrong ? h('div', { class: 'rf-wrong small' }, h('span', { 'aria-hidden': 'true' }, '✗ '), h('s', { lang: 'ms' }, it.wrong)) : null,
      h(
        'div',
        { class: 'rf-meaning small muted' },
        h('span', { lang: 'en' }, it.meaning.en),
        h('span', { class: 'rf-ja', lang: 'ja' }, ' · ', it.meaning.ja, o.jaPending ? h('span', { class: 'kala-chip rf-draft' }, t('rf.draft')) : null),
      ),
    ),
  ];
  const rows = o.items.map((it) =>
    it.versus
      ? h(
          'li',
          { class: 'rf-row rf-versus' },
          it.heading ? h('div', { class: 'rf-heading' }, it.heading) : null,
          h('div', { class: 'rf-halves' }, h('div', { class: 'rf-half' }, body(it)), h('span', { class: 'rf-vs', 'aria-hidden': 'true' }, 'vs'), h('div', { class: 'rf-half' }, body(it.versus))),
        )
      : h('li', { class: 'rf-row' }, body(it)),
  );
  const box = h(
    'details',
    { class: 'card-box readfirst' + (o.cls ? ' ' + o.cls : '') },
    h('summary', { class: 'rf-summary' }, '📖 ', o.title ?? t('rf.title')),
    h('ul', { class: 'rf-list' }, rows),
    o.note ? h('p', { class: 'small kala-note rf-note' }, o.note) : null,
  ) as HTMLDetailsElement;
  box.open = o.open ?? true;
  return box;
}
