// Concept ladders (#/konsep and #/konsep/<id>): a page for one concept's ladder, rendered from content/concepts/concepts.json.
// One block per language (Malay, English, and Japanese while its course is open to the learner), rungs A1 to C1, each pointer a readable line; a link where it has a screen:
// Kata-Kata routes and chapters open inside the app, Hanashishou pointers open Hanashishou in a new tab (with the «← Kata-Kata» chip back here).
// Beside each Kata-Kata line that the learner has begun, how it is going (src/core/mastery.ts): strong, getting there, or practise again.
// The screens only read: they write nothing to learner data (no `update`, no `saveNow`).
import { HANASHISHOU_URL } from '../core/bridge';
import { getLang, t } from '../core/i18n';
import { conceptById, conceptIndex, conceptName, conceptPointers, conceptView, hubConcepts, type BlockView, type Hub, type LineView, type RungView } from '../core/konsep';
import { countStrong, pointerLevel } from '../core/mastery';
import { h, mount, progressBar } from '../core/ui';
import { ideaText, topBar } from './widgets';

/** A small «See the whole ladder» line for a drill hub: one link per concept whose ladder lists the drill. Null when none does. */
export function ladderLinks(hub: Hub): HTMLElement | null {
  const concepts = hubConcepts(hub);
  if (!concepts.length) return null;
  const ui = getLang();
  return h(
    'p',
    { class: 'small konsep-hub-link', 'data-hub': hub },
    '🪜 ',
    t('konsep.ladder_link'),
    ': ',
    concepts.flatMap((c, i) => [i ? ' · ' : null, h('a', { href: `#/konsep/${c.id}`, class: 'konsep-hub-a', 'data-concept': c.id }, conceptName(c, ui))]),
  );
}

// ---------------------------------------------------------------- index

export function renderKonsep(root: HTMLElement, go: (r: string) => void, id?: string): void {
  const concept = conceptById(id);
  if (id && !concept) history.replaceState(null, '', '#/konsep'); // an unknown id shows the list
  if (concept) return renderConcept(root, go, concept.id);
  const ui = getLang();
  mount(
    root,
    h(
      'div',
      { class: 'screen nm konsep' },
      topBar(t('konsep.title'), () => go('')),
      h('p', { class: 'lead' }, t('konsep.lead')),
      ui === 'ja' ? h('p', { class: 'muted small konsep-note' }, t('konsep.draft_note')) : null,
      ui === 'ms' ? h('p', { class: 'muted small konsep-note', lang: 'ms' }, t('konsep.names_en')) : null,
      h(
        'div',
        { class: 'list konsep-list' },
        conceptIndex(ui).map((c) =>
          h(
            'button',
            { class: 'list-item konsep-item', type: 'button', 'data-concept': c.id, onclick: () => go(`konsep/${c.id}`) },
            h('span', { class: 'li-title' }, h('span', { lang: ui }, c.name), c.draft ? h('span', { class: 'kala-chip konsep-draft' }, t('konsep.draft')) : null),
            h(
              'span',
              { class: 'muted small konsep-meta' },
              c.langs.map((l) => t(`konsep.lang.${l}`)).join(' · '),
              ' · ',
              t('konsep.practised', { a: c.practised, b: c.total }),
            ),
            strongNote(c.id),
          ),
        ),
      ),
    ),
  );
}

/** «✅ 3 of 12 are strong», for a concept the learner has begun. */
function strongNote(id: string): HTMLElement | null {
  const n = countStrong(conceptPointers(conceptById(id)!));
  return n.begun ? h('span', { class: 'small konsep-strong' }, '✅ ' + t('konsep.strong', { a: n.strong, b: n.total })) : null;
}

// ---------------------------------------------------------------- one concept

/** How a line is going, once it was begun. */
function levelChip(ptr: string): HTMLElement | null {
  const level = pointerLevel(ptr);
  return level && level !== 'new' ? h('span', { class: 'konsep-how small', 'data-how': level }, ideaText(level)) : null;
}

function lineEl(l: LineView): HTMLElement {
  const attrs = { 'data-ptr': l.ptr };
  if (l.app) return h('li', { ...attrs, class: 'konsep-line' }, h('a', { href: `#/${l.app}`, class: 'konsep-app-link', 'data-kind': 'app' }, l.label), ' ', levelChip(l.ptr));
  if (l.hs) {
    return h(
      'li',
      { ...attrs, class: 'konsep-line' },
      h('a', { href: l.hs, target: '_blank', rel: 'noopener', class: 'konsep-hs-link', 'data-kind': 'hs', title: t('konsep.opens_hs') }, l.label, ' ↗'),
    );
  }
  return h('li', { ...attrs, class: 'konsep-line konsep-text' }, l.label, l.note ? h('span', { class: 'muted small' }, ` (${l.note})`) : null);
}

function rungEl(r: RungView): HTMLElement {
  return h(
    'li',
    { class: 'konsep-rung', 'data-level': r.level, 'data-gap': r.gap ? 'yes' : 'no' },
    h('div', { class: 'konsep-level' }, r.level),
    h(
      'div',
      { class: 'konsep-rung-body' },
      r.gap ? h('p', { class: 'muted konsep-gap' }, t('konsep.gap')) : h('ul', { class: 'konsep-lines' }, r.lines.map(lineEl)),
      r.unverified ? h('span', { class: 'kala-chip konsep-unverified' }, t('konsep.unverified')) : null,
    ),
  );
}

function blockEl(b: BlockView): HTMLElement {
  const n = countStrong(b.rungs.flatMap((r) => r.lines.map((l) => l.ptr)));
  const line = t('konsep.strong', { a: n.strong, b: n.total });
  return h(
    'section',
    { class: 'card-box konsep-block', 'data-lang': b.lang },
    h('h2', { class: 'konsep-block-title' }, t(`konsep.lang.${b.lang}`)),
    n.begun ? h('div', { class: 'stack konsep-progress' }, h('p', { class: 'small' }, line), progressBar(n.strong, n.total, line)) : null,
    h('ol', { class: 'konsep-ladder' }, b.rungs.map(rungEl)),
  );
}

function renderConcept(root: HTMLElement, go: (r: string) => void, id: string): void {
  const ui = getLang();
  const view = conceptView(conceptById(id)!, ui, HANASHISHOU_URL);
  mount(
    root,
    h(
      'div',
      { class: 'screen nm konsep', 'data-concept': view.id },
      topBar(view.name, () => go('konsep')),
      view.draft ? h('p', { class: 'muted small konsep-note' }, h('span', { class: 'kala-chip konsep-draft' }, t('konsep.draft')), ' ', t('konsep.draft_note')) : null,
      view.blocks.map(blockEl),
    ),
  );
}
