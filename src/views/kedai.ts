/** Kedai Tanaka (#/kedai; src/core/kedai.ts): five things to buy. Pick the counter, hear the price, put the money down. Practice only. */
import { content, gloss } from '../core/content';
import { course } from '../core/course';
import { getLang, t } from '../core/i18n';
import { kanaOf } from '../core/ja';
import { webCard } from '../core/jaring';
import { change, isNote, moneyLabel, purseOf, shopFor, showMoney, visit, type KedaiShop, type Purchase } from '../core/kedai';
import { speak, stopSpeech } from '../core/tts';
import { classAnswer } from '../core/classlog';
import { button, h, mount, progressBar } from '../core/ui';
import { actionLine } from './action';
import { againClass, homeButton, nextCard, passOn } from './next';
import { topBar } from './widgets';

type Go = (r: string) => void;

export const hasShop = (): boolean => !!shopFor();

export function renderKedai(root: HTMLElement, go: Go): void {
  stopSpeech();
  const shop = shopFor();
  if (!shop) return go('main');
  mount(
    root,
    h(
      'div',
      { class: 'screen kedai' },
      topBar('🏪 ' + t('kedai.title'), () => go('main')),
      h('p', { class: 'lead' }, t('kedai.lead')),
      h('p', { class: 'kedai-awning', 'aria-hidden': 'true' }, shop.items.slice(0, 12).map((i) => i.pic).join(' ')),
      h('p', { class: 'small muted' }, t('kedai.from', { n: shop.chapter })),
      button('🛒 ' + t('kedai.start'), () => play(root, go), 'btn btn-primary btn-wide btn-big kedai-start'),
      h('p', { class: 'small muted' }, t('bacaan.practice_only')),
    ),
  );
}

/** What a counter is for, from its own card. */
function counterNote(shop: KedaiShop, p: Purchase, k: number): string {
  const own = shop.cards?.[p.counters[k]];
  const c = own ? content.cards.get(own) : webCard(p.options[k], content.cards.values());
  return c ? gloss(c, getLang()) : '';
}

function play(root: HTMLElement, go: Go): void {
  const shop = shopFor()!;
  const list = visit(shop);
  let i = 0;
  let counters = 0;
  let paid = 0;

  const step = (): void => {
    if (i >= list.length) return done();
    const p = list[i];
    const stage = h('div', { class: 'stack kedai-stage' });
    mount(
      root,
      h(
        'div',
        { class: 'screen kedai kedai-play', 'data-n': String(i + 1) },
        topBar('🏪 ' + t('kedai.title'), () => (stopSpeech(), go('kedai')), h('span', { class: 'pill' }, `${i + 1} / ${list.length}`)),
        progressBar(i, list.length, t('kedai.title')),
        h('div', { class: 'kedai-goods', role: 'img', 'aria-label': `${p.n} × ${p.item.word}` }, Array.from({ length: p.n }, () => h('span', { class: 'kedai-thing' }, p.item.pic, p.item.badge ? h('span', { class: 'kedai-badge' }, p.item.badge) : null))),
        stage,
      ),
    );
    ask(p, stage);
  };

  /** Step 1: the counter. */
  const ask = (p: Purchase, stage: HTMLElement): void => {
    let first = true;
    const note = h('div', { 'aria-live': 'polite', class: 'kedai-note' });
    const order = h('p', { class: 'kedai-order', lang: course }, p.gap[0], h('span', { class: 'kedai-gap' }, '＿＿'), p.gap[1]);
    const opts = p.options.map((o, k) =>
      h(
        'button',
        {
          class: 'opt',
          type: 'button',
          lang: course,
          'data-right': String(k === p.answer),
          onclick: (e: Event) => {
            const b = e.currentTarget as HTMLButtonElement;
            if (k !== p.answer) {
              if (first) classAnswer({ id: `kedai:${p.order}`, ok: false, text: p.order, answer: o });
              first = false;
              b.disabled = true;
              b.classList.add('opt-chosen');
              const what = counterNote(shop, p, k);
              note.replaceChildren(h('p', { class: 'feedback neutral' }, t('kedai.try_again')), ...(what ? [h('p', { class: 'small' }, h('b', { lang: course }, o), ' · ', what)] : []));
              return;
            }
            if (first) {
              counters++;
              classAnswer({ id: `kedai:${p.order}`, ok: true, text: p.order });
            }
            opts.forEach((x) => (x.disabled = true));
            b.classList.add('opt-correct');
            order.replaceChildren(p.order);
            void speak(p.order);
            note.replaceChildren(h('p', { class: 'feedback ok' }, t('sess.correct')));
            const next = button(t('kedai.to_pay') + ' ›', () => pay(p, stage), 'btn btn-primary btn-wide kedai-next');
            note.append(next);
            next.focus({ preventScroll: true });
          },
        },
        o,
      ),
    ) as HTMLButtonElement[];
    stage.replaceChildren(actionLine('gap', t('kedai.q_counter')), order, h('div', { class: 'options' }, opts), note);
  };

  /** Step 2: the money. The figure stays out of sight until it is paid, or asked for. */
  const pay = (p: Purchase, stage: HTMLElement): void => {
    let first = true;
    const tray: number[] = [];
    const box = h('div', { class: 'kedai-tray', role: 'group', 'aria-label': t('kedai.tray') });
    const sum = h('p', { class: 'kedai-sum', 'aria-live': 'polite' });
    const note = h('div', { 'aria-live': 'polite', class: 'kedai-note' });
    const total = () => tray.reduce((a, b) => a + b, 0);
    const money = (v: number, onclick: () => void, label: string) =>
      h('button', { class: `kedai-money ${isNote(v, shop) ? 'is-note' : 'is-coin'} ${shop.money === 'yen' ? 'y' : 'm'}${v}`, type: 'button', 'data-v': String(v), 'aria-label': label, onclick }, moneyLabel(v, shop));
    const draw = () => {
      box.replaceChildren(...(tray.length ? tray.map((v, k) => money(v, () => (tray.splice(k, 1), draw()), t('kedai.take_back', { m: moneyLabel(v, shop) }))) : [h('span', { class: 'muted small' }, t('kedai.tray_empty'))]));
      sum.textContent = t('kedai.sum', { m: showMoney(total(), shop) });
    };
    const purse = h('div', { class: 'kedai-purse', role: 'group', 'aria-label': t('kedai.purse') }, purseOf(shop).map((v) => money(v, () => tray.length < 18 && (tray.push(v), tray.sort((a, b) => b - a), draw()), moneyLabel(v, shop))));
    const check = button(t('kedai.pay'), () => {
      if (total() !== p.cents) {
        first = false;
        void speak(p.price);
        note.replaceChildren(h('p', { class: 'feedback neutral' }, t(total() < p.cents ? 'kedai.too_little' : 'kedai.too_much')));
        return;
      }
      if (first) paid++;
      finish();
    }, 'btn btn-primary btn-wide kedai-pay');
    const help = button(t('kedai.show'), () => {
      first = false;
      tray.splice(0, tray.length, ...change(p.cents, purseOf(shop)));
      draw();
      note.replaceChildren(h('p', null, h('b', null, showMoney(p.cents, shop)), ' = ', h('span', { lang: course }, p.money)));
    }, 'btn btn-ghost kedai-help');
    const finish = () => {
      stage.querySelectorAll<HTMLButtonElement>('.kedai-money, .kedai-pay, .kedai-help').forEach((b) => (b.disabled = true));
      void speak(shop.say.thanks);
      const next = button(t('common.next') + ' ›', () => (i++, step()), 'btn btn-primary btn-wide kedai-next');
      note.replaceChildren(h('p', { class: 'feedback ok' }, '🙏 ', h('span', { lang: course }, shop.say.thanks)), h('p', null, h('b', null, showMoney(p.cents, shop)), ' = ', h('span', { lang: course }, p.money)), next);
      next.focus({ preventScroll: true });
      next.scrollIntoView({ block: 'nearest' });
    };
    draw();
    stage.replaceChildren(
      actionLine('listen', t('kedai.q_pay'), { text: t('kedai.a_pay', { btn: t('kedai.pay') }) }),
      h('div', { class: 'kedai-price' }, h('button', { class: 'icon-btn', type: 'button', 'aria-label': t('bacaan.play_line'), onclick: () => void speak(p.price) }, '🔊'), h('p', { class: 'kedai-order', lang: course }, shop.money === 'yen' ? kanaOf(p.price) : p.price)),
      box,
      sum,
      purse,
      h('div', { class: 'stack' }, check, help),
      note,
    );
    void speak(p.price);
    stage.querySelector('.ask')?.scrollIntoView({ block: 'nearest' });
  };

  const done = (): void => {
    const n = list.length;
    const good = passOn(paid + counters, n * 2);
    const onward = nextCard(go, { kind: 'kedai' }, { quiet: !good });
    mount(
      root,
      h(
        'div',
        { class: 'screen summary kedai kedai-end' },
        topBar('🏪 ' + t('kedai.title'), () => go('kedai')),
        h('p', { class: 'center kedai-awning', 'aria-hidden': 'true' }, list.map((p) => p.item.pic).join(' ')),
        h('p', { class: 'center' }, t('kedai.score_counter', { a: counters, b: n })),
        h('p', { class: 'center' }, t('kedai.score_money', { a: paid, b: n })),
        h(
          'section',
          { class: 'card-box' },
          h('h2', { class: 'h3' }, t('kedai.receipt')),
          h('ul', { class: 'word-list compact kedai-receipt' }, list.map((p) => h('li', null, h('span', { 'aria-hidden': 'true' }, p.item.pic + ' '), h('span', { lang: course }, p.order), ' ', h('b', null, showMoney(p.cents, shop))))),
        ),
        onward,
        h('div', { class: 'stack' }, button(t('kedai.again'), () => play(root, go), againClass(!onward || !good, 'kedai-again')), homeButton(go)),
        h('p', { class: 'small muted' }, t('bacaan.practice_only')),
      ),
    );
  };
  step();
}
