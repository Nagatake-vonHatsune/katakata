// The first visit on screen (src/core/firstvisit.ts): the card with something to try for fun, and «How Kata-Kata works».
import { storiesFor } from '../core/cerita';
import { content, support } from '../core/content';
import { course } from '../core/course';
import { funPick, tasteOf, TASTES, type FunPick } from '../core/firstvisit';
import { getLang, t } from '../core/i18n';
import { button, h, sheet } from '../core/ui';
import { hasWebs } from './jaring-game';
import { hasShop } from './kedai';

/** Everything short that this course has. The Japanese course leaves its shop out: yen prices are no first step in Japanese. */
export function funPicks(): FunPick[] {
  const story = storiesFor()[0];
  const out: FunPick[] = TASTES.filter((x) => tasteOf(x.id)).map((x) => ({ id: x.id, kind: 'taste', route: `cuba/${x.id}` }));
  if (course === 'en' && hasShop()) out.push({ id: 'shop', kind: 'shop', route: 'kedai' });
  if (story) out.push({ id: 'story', kind: 'story', route: `cerita/${story.id}` });
  if (course !== 'ms' && hasWebs()) out.push({ id: 'web', kind: 'web', route: 'jaring/main' });
  return out;
}

/** How many times «Something else» was pressed since the app was opened. */
let turned = 0;
export const suggested = (): FunPick | null => funPick(funPicks(), turned);
export function another(): FunPick | null {
  turned++;
  return suggested();
}

function about(p: FunPick): { icon: string; title: string | HTMLElement; sub: string } {
  if (p.kind === 'taste') {
    const x = tasteOf(p.id)!;
    const s = content.scenes.find((y) => y.id === x.scene)!;
    return { icon: x.icon, title: support(s.title, getLang()) || s.title.ms, sub: t('first.taste_sub') };
  }
  if (p.kind === 'story') {
    const s = storiesFor()[0];
    return { icon: s.emoji, title: h('span', { lang: course }, s.title.text), sub: t('first.story_sub') };
  }
  if (p.kind === 'shop') return { icon: '🏪', title: t('kedai.title'), sub: t('kedai.about') };
  return { icon: '🕸️', title: t('jaring.game'), sub: t('jaring.game_lead') };
}

/** «Just for fun»: one suggestion, and a button for another. */
export function funCard(go: (route: string) => void): HTMLElement | null {
  if (!suggested()) return null;
  const box = h('section', { class: 'fun-card', 'aria-label': t('first.fun_card') });
  const draw = () => {
    const p = suggested()!;
    const a = about(p);
    box.dataset.pick = p.id;
    box.replaceChildren(
      h('p', { class: 'eyebrow' }, '🎲 ' + t('first.fun_card')),
      h(
        'button',
        { class: 'fun-go', type: 'button', onclick: () => go(p.route) },
        h('span', { class: 'fun-icon', 'aria-hidden': 'true' }, a.icon),
        h('span', { class: 'fun-text' }, h('b', null, a.title), h('span', { class: 'muted small' }, a.sub)),
        h('span', { class: 'fun-arrow', 'aria-hidden': 'true' }, '›'),
      ),
    );
    if (funPicks().length > 1)
      box.append(
        button(
          '🔀 ' + t('first.another'),
          () => {
            another();
            draw();
            box.querySelector<HTMLElement>('.fun-another')?.focus();
          },
          'btn btn-small btn-ghost fun-another',
        ),
      );
  };
  draw();
  return box;
}

/** «How Kata-Kata works»: the page that used to close onboarding, open from Home at any time. */
export function helpButton(): HTMLButtonElement {
  return button(
    '❓ ' + t('first.help'),
    () =>
      void sheet(
        (close) => [
          h('h2', { class: 'h3' }, t('onb.how_title')),
          h('ul', { class: 'how-list' }, ['onb.how_1', 'onb.how_2', 'onb.how_3', 'onb.how_5', 'onb.how_4'].map((k) => h('li', null, t(k)))),
          button(t('common.close'), () => close(), 'btn btn-primary btn-wide'),
        ],
        { label: t('first.help') },
      ),
    'btn btn-ghost btn-wide home-help',
  );
}
