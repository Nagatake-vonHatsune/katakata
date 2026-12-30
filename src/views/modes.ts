// Sedia Kelas, Main (mini-games) and Jaring Kata screens.
import { firstStepsUrl, sceneUrl } from '../core/bridge';
import { content, frameMeaning, gloss, srsKey, support } from '../core/content';
import { course } from '../core/course';
import { getLang, t } from '../core/i18n';
import { kanaOf, plain } from '../core/ja';
import { passageFor } from '../core/bacaan';
import { hasWebs } from './jaring-game';
import { hasShop } from './kedai';
import { storyOfChapter } from '../core/cerita';
import { blockOf } from '../core/kaji';
import { drillPack } from '../core/latihan';
import { checkpoints, chapterProgress, dialogueKey, dialogueReplyIds, dialogueScore, isReady, sceneProgress, stretchPack, stretchSoon, stretchUnlocked } from '../core/progress';
import { buildCari, buildDialogue, buildKad, buildSedia, buildSusun, cariCards, type Session } from '../core/session';
import { isKnown } from '../core/srs';
import { state } from '../core/state';
import { button, h, mount, progressBar } from '../core/ui';
import { sessionMeta } from './session';
import { chips, editHook, topBar } from './widgets';
import { checkpointBar, flamesLine, stretchChip } from './stretch';
import { funCard } from './firstvisit';

export interface ModeNav {
  go(route: string): void;
  run(session: Session): void;
}

export function renderSediaList(root: HTMLElement, nav: ModeNav): void {
  const lang = getLang();
  mount(
    root,
    h(
      'div',
      { class: 'screen' },
      topBar(t('sedia.title'), () => nav.go('')),
      h('p', { class: 'lead' }, t('sedia.body')),
      h(
        'div',
        { class: 'list' },
        content.chapters.map((ch) => {
          // One row per chapter: the chapter button (title, the 🔥 checkpoint bar, the status line) and, once every 🔥 is lit,
          // the "N ⚡" chip as a second button beside it (one button cannot contain another).
          const chip = stretchChip(ch.chapter, nav);
          return h(
            'div',
            { class: 'sedia-row' + (chip ? ' has-chip' : '') },
            h(
              'button',
              { class: 'list-item', type: 'button', onclick: () => nav.go(`sedia/${ch.chapter}`) },
              h('span', { class: 'li-title' }, `${t('common.chapter', { n: ch.chapter })}  `, h('span', { lang: course }, ch.title.ms)),
              h('span', { class: 'muted small' }, support(ch.title, lang)),
              checkpointBar(ch.chapter),
              h('span', { class: 'small cp-status' }, flamesLine(ch.chapter)),
            ),
            chip,
          );
        }),
      ),
    ),
  );
}

export function renderSediaChapter(root: HTMLElement, chapter: number, nav: ModeNav): void {
  const ch = content.chapters.find((c) => c.chapter === chapter);
  if (!ch) return nav.go('sedia');
  const lang = getLang();
  const p = chapterProgress(chapter);
  const session = buildSedia(chapter);
  const scene = content.scenes.find((s) => s.id === ch.sedia_kelas.scene);
  const story = storyOfChapter(chapter);
  const block = blockOf(chapter);
  const frames = ch.sedia_kelas.frames.map((id) => ch.frames.find((f) => f.id === id)!);
  mount(
    root,
    h(
      'div',
      { class: 'screen' },
      topBar(t('common.chapter', { n: chapter }), () => nav.go('sedia')),
      h('h2', { lang: course }, ch.title.ms),
      support(ch.title, lang) ? h('p', { class: 'muted' }, support(ch.title, lang)) : null,
      ch.can ? h('p', { class: 'small chapter-can' }, '🎯 ', support(ch.can, lang)) : null,
      isReady(chapter) ? h('p', { class: 'ready-badge' }, '✅ ' + t('sedia.ready')) : null,
      checkpointBar(chapter),
      h('p', { class: 'small cp-status' }, flamesLine(chapter), ' · ', t('sedia.progress', { a: p.coreKnown, b: p.coreTotal })),
      button(`${p.coreKnown ? t('sedia.continue') : t('sedia.start')} · ${sessionMeta(session.steps)}`, () => nav.run(session), 'btn btn-primary btn-wide'),
      stretchPack(chapter)
        ? stretchUnlocked(chapter)
          ? h('div', { class: 'stretch-entry' }, stretchChip(chapter, nav), h('span', { class: 'small' }, t('stretch.tip')))
          : h('p', { class: 'muted small' }, t('stretch.locked'))
        : stretchSoon(chapter)
          ? h('div', { class: 'stretch-entry' }, stretchChip(chapter, nav))
          : null,
      dialogueSection(chapter, nav),
      // Every chapter has a short reading passage that doubles as listening and reading aloud (Sam, 12 Dec 2026).
      passageFor(chapter) ? button('📖 ' + t('bacaan.button'), () => nav.go(`bacaan/${chapter}`), 'btn btn-wide bacaan-btn') : null,
      // The chapter's story (src/core/cerita.ts): the same words again, in something to finish.
      story ? button(`${story.emoji} ${t('cerita.button')} · ${story.title.text}`, () => nav.go(`cerita/${story.id}`), 'btn btn-wide cerita-btn') : null,
      course === 'ms' && !drillPack(chapter) ? malayDrills(chapter, nav) : courseDrills(chapter, nav),
      // Its three chapters are finished: go over them together.
      block ? button('🏅 ' + t('kaji.chapter_btn', { a: block.chapters[0], b: block.chapters[block.chapters.length - 1] }), () => nav.go(`kaji/${block.id}`), 'btn btn-wide kaji-btn') : null,
      h('section', { class: 'card-box' }, h('h3', null, t('sedia.frames')), h('ul', { class: 'word-list' }, frames.map((f) => h('li', null, h('b', { lang: course }, f.frame), h('br'), course === 'ms' ? null : [h('span', { lang: course }, f.example), h('br')], h('span', { class: 'muted small' }, frameMeaning(f, lang)))))),
      scene
        ? h(
            'section',
            { class: 'card-box' },
            h('h3', null, t('sedia.scene', { name: `${scene.title.ms}` })),
            h('p', { class: 'muted small' }, lang === 'ja' ? scene.setting.ja ?? scene.setting.en ?? '' : scene.setting.en ?? ''),
          )
        : null,
      h(
        'section',
        { class: 'card-box' },
        h('h3', null, `${t('sedia.core')} (${ch.sedia_kelas.cards.length})`),
        h(
          'ul',
          { class: 'word-list compact' },
          ch.sedia_kelas.cards.map((id) => {
            const c = content.cards.get(id)!;
            const known = isKnown(state.srs[srsKey(id)]);
            return h('li', { class: known ? 'known' : '' }, known ? '✓ ' : '・', h('b', { lang: course }, c.term), ' — ', known ? gloss(c, lang) : '？');
          }),
        ),
      ),
    ),
  );
}

/** Another course's drills for a chapter: one button to its pack. */
function courseDrills(chapter: number, nav: ModeNav): Array<HTMLElement | null> {
  const p = drillPack(chapter);
  const more = course === 'ms' ? null : firstStepsUrl(chapter, course);
  const scene = course === 'ms' ? null : sceneUrl(chapter, course);
  return [
    p ? button(`🎯 ${t('mode.latihan')} · ${p.title.text}`, () => nav.go(`latihan/${p.id}`), 'btn btn-wide latihan-btn') : null,
    // The same subject by phrase, in Hanashishou's «First steps» (its return button comes back here).
    more ? h('a', { class: 'btn btn-wide link-btn first-steps-link', href: more, target: '_blank', rel: 'noopener' }, '💬 ' + t('sedia.first_steps') + ' ↗') : null,
    // From chapter 10 (elementary): a scene on the same subject, played at Hanashishou's easiest level.
    scene ? h('a', { class: 'btn btn-wide link-btn hs-scene-link', href: scene, target: '_blank', rel: 'noopener' }, '🎭 ' + t('sedia.hs_scene') + ' ↗') : null,
  ];
}

/** The Malay course's drills, each on the chapter that teaches its words. */
function malayDrills(chapter: number, nav: ModeNav): Array<HTMLElement | null> {
  return [
    // Chapter 4 teaches the aspect and frequency words: a way into the Sudah & Selalu drill (Sam, 3 Dec 2026).
    chapter === 4 ? button('⏳ ' + t('kala.drill_button'), () => nav.go('kala/ms'), 'btn btn-wide kala-drill-btn') : null,
    // Chapter 6 teaches comparison: a way into the Lebih & Paling drill.
    // Chapter 5 teaches adjectives (colours, sizes, taste, feelings): a way into the Warna & Saiz drill.
    chapter === 5 ? button('🎨 ' + t('sifat.drill_button'), () => nav.go('sifat/ms'), 'btn btn-wide sifat-drill-btn') : null,
    // Chapters 8 and 15 open Warna & Saiz Level 2 (Sam, 8 Dec 2026): things you buy and carry at 8; people, what they wear,
    // lost things, shades and «yang» + a clause at 15.
    chapter === 8 ? button('🎨 ' + t('sifat.drill_button2'), () => nav.go('sifat/ms/warna/2'), 'btn btn-wide sifat-drill-btn sifat-drill-btn2') : null,
    chapter === 15 ? button('🎨 ' + t('sifat.drill_button2'), () => nav.go('sifat/ms/yang/2'), 'btn btn-wide sifat-drill-btn sifat-drill-btn2') : null,
    // Chapters 9 to 11 open Sudah & Selalu Level 2: «di-» verbs and «pagi tadi» at 9, ber- verbs and «Setiap pagi … pukul …» at
    // 10, meN- verbs («Awak sedang menulis apa?») at 11.
    chapter === 9 ? button('⏳ ' + t('kala.drill_button2'), () => nav.go('kala/ms/sudah/2'), 'btn btn-wide kala-drill-btn kala-drill-btn2') : null,
    chapter === 10 ? button('⏳ ' + t('kala.drill_button2'), () => nav.go('kala/ms/kali/2'), 'btn btn-wide kala-drill-btn kala-drill-btn2') : null,
    chapter === 11 ? button('⏳ ' + t('kala.drill_button2'), () => nav.go('kala/ms/sedang/2'), 'btn btn-wide kala-drill-btn kala-drill-btn2') : null,
    chapter === 6 ? button('⚖️ ' + t('banding.drill_button'), () => nav.go('banding/ms'), 'btn btn-wide banding-drill-btn') : null,
    // Jangan Silap! (Malay trouble spots, Sam 12 Dec 2026): pronouns, word order, -nya and ada open at chapter 2; tidak / bukan
    // and Harganya at 3; the chapter 5 steps (rumah besar saya, yang merah, no word for 'is', ialah, adalah) at 5; counting words
    // and doubled words at 8 (the counter chapter); «di» as a word or the di- prefix at 9 (the passive chapter).
    chapter === 1 ? button('🛟 ' + t('silap.drill_button'), () => nav.go('silap/ms/salam'), 'btn btn-wide silap-drill-btn') : null,
    chapter === 2 ? button('🛟 ' + t('silap.drill_button'), () => nav.go('silap/ms'), 'btn btn-wide silap-drill-btn') : null,
    chapter === 3 ? button('🛟 ' + t('silap.drill_button'), () => nav.go('silap/ms/tidak'), 'btn btn-wide silap-drill-btn') : null,
    chapter === 5 ? button('🛟 ' + t('silap.drill_button'), () => nav.go('silap/ms/ada'), 'btn btn-wide silap-drill-btn') : null,
    chapter === 8 ? button('🛟 ' + t('silap.drill_button'), () => nav.go('silap/ms/bilangan'), 'btn btn-wide silap-drill-btn') : null,
    chapter === 9 ? button('🛟 ' + t('silap.drill_button'), () => nav.go('silap/ms/di'), 'btn btn-wide silap-drill-btn') : null,
    chapter === 13 ? button('🛟 ' + t('silap.drill_button'), () => nav.go('silap/ms/modal'), 'btn btn-wide silap-drill-btn') : null,
    chapter === 17 ? button('🛟 ' + t('silap.drill_button'), () => nav.go('silap/ms/cakap'), 'btn btn-wide silap-drill-btn') : null,
    // Chapter 7 completes the linking words (kemudian, kalau after sebelum / selepas in 4 and sebab / tetapi in 5): Sebab & Kalau.
    chapter === 7 ? button('🔗 ' + t('sambung.drill_button'), () => nav.go('sambung/ms'), 'btn btn-wide sambung-drill-btn') : null,
    // Chapter 14 opens Sebab & Kalau Level 2 (sambil, jadi, supaya, walaupun, mula-mula … akhirnya, jika).
    chapter === 14 ? button('🔗 ' + t('sambung2.drill_button'), () => nav.go('sambung/ms/sebab/2'), 'btn btn-wide sambung-drill-btn sambung-drill-btn2') : null,
    // Chapter 16 opens Lebih & Paling Level 2 (the two ter-, distance, age); the button opens the «ter» part, the chapter's point.
    chapter === 16 ? button('⚖️ ' + t('banding2.drill_button'), () => nav.go('banding/ms/ter/2'), 'btn btn-wide banding-drill-btn banding-drill-btn2') : null,
  ];
}

/** The chapter dialogue (the 🔥 dialogue checkpoint): hear each line and choose the reply; 60 % right first time lights it. */
function dialogueSection(chapter: number, nav: ModeNav): HTMLElement | null {
  const ids = dialogueReplyIds(chapter);
  if (!ids.length) return null;
  const cp = checkpoints(chapter).find((c) => c.kind === 'dialogue')!;
  const ch = content.chapters.find((c) => c.chapter === chapter)!;
  const lang = getLang();
  const title = support({ en: ch.scenario.title_en, ja: ch.scenario.title_ja, my: ch.scenario.title_my }, lang);
  return h(
    'section',
    { class: 'card-box dialogue-box' },
    h('h3', null, cp.lit ? '🔥 ' : '', t('dialogue.title'), title ? ` · ${title}` : ''),
    h('p', { class: 'small' }, t('dialogue.body')),
    h('p', { class: 'small dialogue-score' }, cp.lit ? '✅ ' + t('dialogue.done') + ' · ' : '', dialogueLine(chapter, ids.length)),
    button(t('dialogue.play'), () => nav.run(buildDialogue(chapter)), 'btn btn-wide'),
  );
}

function dialogueLine(chapter: number, total: number): string {
  const d = dialogueScore(dialogueKey(chapter), total);
  return d.plays ? t('dialogue.best_line', { a: d.best, b: d.total, n: d.needed }) : t('dialogue.need', { n: d.needed, b: d.total });
}

export function renderMain(root: HTMLElement, nav: ModeNav, sub?: string): void {
  const lang = getLang();
  if (sub === 'cari') {
    const scenes = content.scenes.filter((s) => cariCards(s.id).length >= 4);
    return mount(
      root,
      h(
        'div',
        { class: 'screen' },
        topBar(t('game.cari.name'), () => nav.go('main')),
        h('p', { class: 'lead' }, t('main.pick_scene')),
        h(
          'div',
          { class: 'list' },
          scenes.map((s) =>
            h(
              'button',
              { class: 'list-item', type: 'button', onclick: () => nav.run(buildCari(s.id)) },
              h('span', { class: 'li-title' }, cariCards(s.id).slice(0, 4).map((c) => c.image).join(' '), '  ', h('span', { lang: course }, s.title.ms)),
              h('span', { class: 'muted small' }, lang === 'ja' ? s.title.ja ?? s.title.en : s.title.en),
            ),
          ),
        ),
      ),
    );
  }
  if (sub === 'susun') {
    return mount(
      root,
      h(
        'div',
        { class: 'screen' },
        topBar(t('game.susun.name'), () => nav.go('main')),
        h('p', { class: 'lead' }, t('main.pick_chapter')),
        h(
          'div',
          { class: 'list' },
          content.chapters.map((ch) =>
            h(
              'button',
              { class: 'list-item', type: 'button', onclick: () => nav.run(buildSusun(ch.chapter)) },
              h('span', { class: 'li-title' }, `${t('common.chapter', { n: ch.chapter })}  `, h('span', { lang: course }, ch.title.ms)),
              h('span', { class: 'muted small' }, `${ch.frames.length} ${t('misc.patterns')}`),
            ),
          ),
        ),
      ),
    );
  }
  const hasWords = Object.keys(state.srs).length > 0;
  const game = (name: string, desc: string, onclick: () => void, disabled = false) =>
    h('button', { class: 'list-item', type: 'button', onclick, disabled }, h('span', { class: 'li-title' }, name), h('span', { class: 'muted small' }, desc));
  mount(
    root,
    h(
      'div',
      { class: 'screen' },
      topBar(t('main.title'), () => nav.go('')),
      funCard((r) => nav.go(r)),
      h(
        'div',
        { class: 'list' },
        game(t('game.kad.name'), hasWords ? t('game.kad.howto') : t('main.need_words'), () => nav.run(buildKad()), !hasWords),
        content.scenes.length ? game(t('game.cari.name'), t('game.cari.howto'), () => nav.go('main/cari')) : null,
        game(t('game.susun.name'), t('game.susun.howto'), () => nav.go('main/susun')),
        hasWebs() ? game('🕸️ ' + t('jaring.game'), t('jaring.game_lead'), () => nav.go('jaring/main')) : null,
        hasShop() ? game('🏪 ' + t('kedai.title'), t('kedai.about'), () => nav.go('kedai')) : null,
        game('🎙️ ' + t('cakap.title'), t('cakap.lead'), () => nav.go('cakap')),
      ),
    ),
  );
}

export function renderJaring(root: HTMLElement, nav: ModeNav): void {
  const lang = getLang();
  const search = h('input', { class: 'input', type: 'search', placeholder: t('jaring.search'), 'aria-label': t('jaring.search') }) as HTMLInputElement;
  const list = h('div', { class: 'jaring-list' });
  const groups = [
    ...content.chapters.map((ch) => ({ id: `kelas-${ch.id}`, title: `${t('common.chapter', { n: ch.chapter })} ${ch.title.ms}`, cards: ch.cards })),
    ...content.scenes.map((s) => ({ id: `dunia-${s.id}`, title: `${s.world.ms} · ${s.title.ms}`, cards: s.cards })),
  ];
  const met = groups.reduce((n, g) => n + g.cards.filter((c) => state.srs[srsKey(c.id)]).length, 0);
  const draw = () => {
    const q = search.value.trim().toLowerCase();
    list.replaceChildren(
      ...groups
        .map((g) => {
          const cards = g.cards.filter((c) => state.srs[srsKey(c.id)] && (!q || (plain(c.term) + ' ' + kanaOf(c.term)).toLowerCase().includes(q) || gloss(c, lang).toLowerCase().includes(q) || c.gloss_en.toLowerCase().includes(q)));
          if (!cards.length) return null;
          return h(
            'section',
            { class: 'card-box' },
            h('h2', { class: 'h3' }, g.title),
            cards.map((c) =>
              h(
                'div',
                { class: 'jaring-word' },
                h('button', { class: 'linklike', type: 'button', onclick: async () => { await editHook(c); draw(); } }, h('b', { lang: course }, c.term), ' — ', gloss(c, lang)),
                chips(c),
              ),
            ),
          );
        })
        .filter((x): x is HTMLElement => !!x),
    );
    if (!list.children.length) list.append(h('p', { class: 'muted' }, t('jaring.none')));
  };
  search.addEventListener('input', draw);
  mount(
    root,
    h(
      'div',
      { class: 'screen' },
      topBar(t('jaring.title'), () => nav.go('')),
      h('p', { class: 'lead' }, t('jaring.body')),
      h('p', { class: 'small' }, t('jaring.count', { n: met })),
      h(
        'div',
        { class: 'scene-progress' },
        content.scenes.map((s) => {
          const sp = sceneProgress(s.id);
          return h('div', { class: 'sp' }, h('span', { class: 'small' }, s.title.ms), progressBar(sp.known, sp.total, s.title.ms));
        }),
      ),
      hasWebs() ? button('🕸️ ' + t('jaring.game'), () => nav.go('jaring/main'), 'btn btn-primary btn-wide jaring-play-btn') : null,
      search,
      list,
    ),
  );
  draw();
}
