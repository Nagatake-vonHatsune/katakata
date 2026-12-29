// Latihan (src/core/latihan.ts): a course's own drills. A hub with a pack per chapter, a screen per pack, then the card, the round and
// the summary of Jangan Silap! (src/views/silap.ts). Packs open by chapter (a teacher's device sees all). A miss goes to concept
// review («Practise again»), as in the Malay trainers; while a class lesson is open nothing is written (AGENTS rule 9). Route #/<course>/latihan[/cNN[/<step>]].
import { course } from '../core/course';
import { getLang, t } from '../core/i18n';
import { drillItem, drillPack, drillPacks, drillSource, drillStep, drillSteps, type LPack, type LText } from '../core/latihan';
import { classOnlyAnswer } from '../core/classlog';
import { recordAnswer } from '../core/review';
import { stopSpeech } from '../core/tts';
import { h, mount } from '../core/ui';
import { lessonOpen } from './lesson';
import { renderStep, silapChapter, type SilapTrainer } from './silap';
import { topBar } from './widgets';

const tell = (x: LText): string => x[getLang()];
const byPack = (key: string): LPack => drillPacks().find((p) => `${p.lang}-${p.id}` === key)!;

/** The drills as the round, card and booklet screens want them. */
export const trainer = (): SilapTrainer => ({
  lang: course,
  base: 'latihan',
  key: 'latihan',
  icon: (k) => byPack(k).icon,
  packTitle: (k) => byPack(k).title.text,
  steps: (k) => drillSteps(byPack(k)),
  about: (s) => tell(drillSource(s).step.about),
  note: (s, n) => tell(drillSource(s).step.notes[n - 1]),
  slip: (s, note, w) => tell(drillSource(s).pack.slips[note]).replaceAll('{w}', w),
  itemOf: drillItem,
  answered: (s, it, ok, said) => {
    (lessonOpen() ? classOnlyAnswer : recordAnswer)(ok, { id: drillItem(s, it), game: 'latihan', answer: said, right: it.ms });
  },
});

const chapterChip = (n: number) => h('span', { class: 'kala-chip kala-chip-ch' }, '📘 ' + n);
const draftLine = () => (getLang() === 'ja' ? h('p', { class: 'small muted' }, t('abc.ja_draft')) : null);

/** `go` takes a route inside the course on screen; a pack is «c03» in the address and «en-c03» in the engine. */
export function renderLatihan(root: HTMLElement, go: (r: string) => void, pack?: string, step?: string): void {
  stopSpeech();
  const open = (r: string) => go(r.replace(`latihan/${course}-`, 'latihan/'));
  const ch = silapChapter();
  const p = pack ? drillPack(pack) : undefined;
  if (p && p.chapter <= ch) {
    const st = step ? drillStep(p, step) : undefined;
    if (st) return renderStep(root, open, st, trainer());
    return renderPack(root, open, p);
  }
  mount(
    root,
    h(
      'div',
      { class: 'screen nm kala sifat silap latihan' },
      topBar('🎯 ' + t('mode.latihan'), () => go('')),
      h('p', { class: 'lead' }, t('latihan.lead')),
      draftLine(),
      h(
        'div',
        { class: 'list' },
        drillPacks().map((x) => {
          const on = x.chapter <= ch;
          return h(
            'button',
            { class: 'list-item nm-part-item silap-pack-item' + (on ? '' : ' sifat-locked'), type: 'button', 'data-pack': x.id, disabled: !on, onclick: () => on && go(`latihan/${x.id}`) },
            h('span', { class: 'li-title' }, x.icon + ' ', h('span', { lang: course }, x.title.text), ' ', chapterChip(x.chapter)),
            h('span', { class: 'muted small' }, on ? tell(x.title.meaning) : t('sifat.locked', { n: x.chapter })),
          );
        }),
      ),
    ),
  );
}

function renderPack(root: HTMLElement, go: (r: string) => void, p: LPack): void {
  mount(
    root,
    h(
      'div',
      { class: 'screen nm kala sifat silap latihan', 'data-pack': p.id },
      topBar(`${p.icon} ${p.title.text}`, () => go('latihan')),
      h('p', { class: 'lead' }, tell(p.title.meaning)),
      draftLine(),
      h(
        'div',
        { class: 'list' },
        p.steps.map((s) =>
          h(
            'button',
            { class: 'list-item nm-part-item silap-step-item', type: 'button', 'data-step': s.id, onclick: () => go(`latihan/${p.id}/${s.id}`) },
            h('span', { class: 'li-title' }, h('b', null, s.id.toUpperCase() + '  '), h('span', { lang: course }, s.text)),
            h('span', { class: 'muted small' }, tell(s.about)),
          ),
        ),
      ),
    ),
  );
}
