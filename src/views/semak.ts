// «Practise again» (#/semak; concept review, Sam 22 Dec 2026): the trainer ideas the learner missed. Each line opens its
// trainer part, which asks fresh questions on that idea (review.ts steers it away from the sentences that were missed). An
// idea is fixed after REVIEW_NEEDED right answers on other questions, then comes back for spaced checks days later
// (SPACING_DAYS), listed under «Coming back later» until each is due. Below it, what waits in Hanashishou (src/core/hslist.ts), so the
// learner has one list. Reads state only; the one thing written is taking Hanashishou's list off.
import { BANDING_PART_MS } from '../core/banding';
import { BANDING_PART_MS2 } from '../core/banding2';
import { t } from '../core/i18n';
import { EN_PART_TITLE } from '../core/kala-en';
import { KALA_PART_MS } from '../core/kala';
import { conceptDrill } from '../core/latihan';
import { daysUntil, dueConcepts, inCourse, SPACING_DAYS, upcomingConcepts } from '../core/review';
import { HS_REDO, hsIdeas, hsLabel, hsPractice } from '../core/hslist';
import { getLang } from '../core/i18n';
import { SAMBUNG_PART_MS } from '../core/sambung';
import { SAMBUNG_PART_MS2 } from '../core/sambung2';
import { SIFAT_PART_MS } from '../core/sifat';
import { conceptSilap, SILAP_PACK_ICON, SILAP_PACK_MS, type SilapPackId } from '../core/silap';
import { state, update } from '../core/state';
import { button, h, mount } from '../core/ui';
import { PART_MS as NOMBOR_PART_MS } from './nombor';
import { topBar } from './widgets';

const ICON: Record<string, string> = { kala: '⏳', banding: '⚖️', sambung: '🔗', sifat: '🎨', nombor: '🔢' };

/** The route of a concept's trainer part, or null for an ID this screen does not know. */
export function conceptRoute(concept: string): string | null {
  const [game, lvl, part] = concept.split(':');
  if (game === 'latihan') {
    const d = conceptDrill(concept);
    return d ? `${lvl}/latihan/${d.pack.id}/${d.step.id}` : null;
  }
  if (game === 'silap') {
    const st = conceptSilap(concept);
    return st ? `silap/ms/${st.pack}/${st.id}` : null;
  }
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
  const d = conceptDrill(concept);
  if (d) return `${d.pack.icon} ${d.pack.title.text} · ${d.step.text}`;
  const st = conceptSilap(concept);
  if (st) return `${SILAP_PACK_ICON[st.pack as SilapPackId]} ${SILAP_PACK_MS[st.pack as SilapPackId]} · ${st.ms}`;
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
  const due = dueConcepts().filter((c) => inCourse(c) && conceptRoute(c.concept));
  const later = upcomingConcepts().filter((c) => inCourse(c) && conceptRoute(c.concept));
  if (!due.length && !later.length) return h('p', { class: 'muted semak-none' }, t('semak.none'));
  return h(
    'div',
    { class: 'stack' },
    due.length
      ? h(
          'ul',
          { class: 'word-list semak-list' },
          due.map((c) =>
            h(
              'li',
              { class: 'semak-item', 'data-concept': c.concept },
              h(
                'div',
                { class: 'stack' },
                h('b', null, conceptLabel(c.concept)),
                h('span', { class: 'small muted' }, c.step ? t('semak.check', { k: c.step, n: SPACING_DAYS.length }) : t('semak.need', { n: c.need })),
              ),
              button(t('semak.practise') + ' ›', () => go(conceptRoute(c.concept)!), 'btn btn-small semak-go'),
            ),
          ),
        )
      : h('p', { class: 'muted semak-none-now' }, t('semak.none_now')),
    later.length
      ? h(
          'section',
          { class: 'semak-later' },
          h('h2', { class: 'h3' }, '🗓️ ', t('semak.later')),
          h(
            'ul',
            { class: 'word-list semak-later-list' },
            later.map((c) =>
              h(
                'li',
                { class: 'semak-item semak-upcoming', 'data-concept': c.concept },
                h('div', { class: 'stack' }, h('b', null, conceptLabel(c.concept)), h('span', { class: 'small muted' }, t(daysUntil(c.due) === 1 ? 'semak.tomorrow' : 'semak.in_days', { n: daysUntil(c.due), k: c.step ?? 1, total: SPACING_DAYS.length }))),
              ),
            ),
          ),
        )
      : null,
  );
}

/** What waits in Hanashishou, each with a round on its topic there; without a list yet, one line on how to bring it. */
function hsSection(again: () => void): HTMLElement {
  const list = state.hs;
  const ideas = hsIdeas(state);
  const out = (href: string, label: string, cls: string, aria?: string) => h('a', { class: cls, href, target: '_blank', rel: 'noopener', ...(aria ? { 'aria-label': aria } : {}) }, label + ' ↗');
  if (!list || (!ideas.length && !list.more)) return h('p', { class: 'muted small semak-hs-how' }, t('semak.hs_how'), ' ', out(HS_REDO, 'Hanashishou 話匠', ''));
  return h(
    'section',
    { class: 'card-box stack semak-hs' },
    h('h2', { class: 'h3' }, '🦁 ', t('semak.hs')),
    ideas.length
      ? h(
          'ul',
          { class: 'word-list semak-list' },
          ideas.map((x) =>
            h(
              'li',
              { class: 'semak-item', 'data-hs': x.id },
              h('div', { class: 'stack' }, h('b', null, hsLabel(x)), h('span', { class: 'small muted' }, t(`konsep.lang.${x.lang}`))),
              out(hsPractice(x), t('semak.practise'), 'btn btn-small link-btn semak-go', `${t('semak.practise')}: ${hsLabel(x)}`),
            ),
          ),
        )
      : null,
    list.more ? h('p', { class: 'small' }, t('semak.hs_more', { n: list.more }), ' ', out(HS_REDO, t('semak.hs_open'), '')) : null,
    h('p', { class: 'small muted' }, t('semak.hs_at', { date: new Date(list.at).toLocaleDateString(getLang()) })),
    button(t('semak.hs_off'), () => {
      update((s) => void delete s.hs);
      again();
    }, 'btn btn-ghost btn-small semak-hs-off'),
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
      hsSection(() => renderSemak(root, go)),
    ),
  );
}
