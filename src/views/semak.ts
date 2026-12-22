// «Practise again» (#/semak; concept review, Sam 22 Dec 2026): the trainer ideas the learner missed. Each line opens its
// trainer part, which asks fresh questions on that idea (review.ts steers it away from the sentences that were missed). An
// idea leaves the list after REVIEW_NEEDED right answers on other questions. Reads state only; writes nothing.
import { BANDING_PART_MS } from '../core/banding';
import { BANDING_PART_MS2 } from '../core/banding2';
import { t } from '../core/i18n';
import { EN_PART_TITLE } from '../core/kala-en';
import { KALA_PART_MS } from '../core/kala';
import { dueConcepts } from '../core/review';
import { SAMBUNG_PART_MS } from '../core/sambung';
import { SAMBUNG_PART_MS2 } from '../core/sambung2';
import { SIFAT_PART_MS } from '../core/sifat';
import { button, h, mount } from '../core/ui';
import { PART_MS as NOMBOR_PART_MS } from './nombor';
import { topBar } from './widgets';

const ICON: Record<string, string> = { kala: '⏳', banding: '⚖️', sambung: '🔗', sifat: '🎨', nombor: '🔢' };

/** The route of a concept's trainer part, or null for an ID this screen does not know. */
export function conceptRoute(concept: string): string | null {
  const [game, lvl, part] = concept.split(':');
  if (game === 'nombor') return lvl ? `nombor/${lvl}` : null;
  if (!part || !ICON[game]) return null;
  if (game === 'kala' && lvl === 'en') return `kala/en/${part}`;
  if (lvl === 'ms') return `${game}/ms/${part}`;
  if (lvl === 'ms2') return `${game}/ms/${part}/2`;
  return null;
}

/** A concept's name: the trainer, its part and, for Level 2, the level. */
export function conceptLabel(concept: string): string {
  const [game, lvl, part] = concept.split(':');
  const l2 = lvl === 'ms2';
  const name = (rec: Record<string, string>, key: string | undefined) => (key && rec[key]) || key || '';
  let drill = t('mode.' + game);
  let partName = part ?? '';
  if (game === 'kala' && lvl === 'en') [drill, partName] = [t('kala.en.title'), name(EN_PART_TITLE, part)];
  else if (game === 'kala') partName = name(KALA_PART_MS, part);
  else if (game === 'banding') partName = name(l2 ? BANDING_PART_MS2 : BANDING_PART_MS, part);
  else if (game === 'sambung') partName = name(l2 ? SAMBUNG_PART_MS2 : SAMBUNG_PART_MS, part);
  else if (game === 'sifat') partName = name(SIFAT_PART_MS, part);
  else if (game === 'nombor') partName = name(NOMBOR_PART_MS, lvl);
  return `${ICON[game] ?? '🔁'} ${drill} · ${partName}${l2 ? ' · ' + t('semak.level2') : ''}`;
}

/** The list itself (also used on the Records screen). */
export function semakList(go: (r: string) => void): HTMLElement {
  const due = dueConcepts().filter((c) => conceptRoute(c.concept));
  if (!due.length) return h('p', { class: 'muted semak-none' }, t('semak.none'));
  return h(
    'ul',
    { class: 'word-list semak-list' },
    due.map((c) =>
      h(
        'li',
        { class: 'semak-item', 'data-concept': c.concept },
        h('div', { class: 'stack' }, h('b', null, conceptLabel(c.concept)), h('span', { class: 'small muted' }, t('semak.need', { n: c.need }))),
        button(t('semak.practise') + ' ›', () => go(conceptRoute(c.concept)!), 'btn btn-small semak-go'),
      ),
    ),
  );
}

export function renderSemak(root: HTMLElement, go: (r: string) => void): void {
  mount(
    root,
    h(
      'div',
      { class: 'screen semak' },
      topBar('🔁 ' + t('semak.title'), () => go('')),
      h('p', { class: 'lead' }, t('semak.lead')),
      semakList(go),
    ),
  );
}
