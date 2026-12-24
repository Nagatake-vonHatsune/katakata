// The Guru area (teacher mode only; Sam, 30 Nov 2026): each chapter's classroom material from Cikgu Sensai, now kept in
// Kata-Kata (content/guru/<lang>/cNN.json). Route #/guru (the chapter list) and #/guru/N[/section]. Every chapter is open
// whatever the learner on this device has done, and this screen never reads or writes learner data: it uses only the
// bundled content, the Guru data, the teacher-mode setting and the interface language (no state, no IndexedDB).
// Works on a phone held upright and on a TV or projector (teacher-mode type scale); keys and a presenter clicker:
// → / Space / PageDown next item, ← / PageUp previous item (moving on to the next or previous section at the ends),
// R shows or hides the answers, H switches the teacher text between English and Japanese.
import { content } from '../core/content';
import { getLang, t } from '../core/i18n';
import { keyAction } from '../core/keys';
import {
  chapterPrintKinds,
  chapterPrintSpec,
  defaultPrintKind,
  guruSequence,
  parseStagePrint,
  stagePrintKinds,
  stagePrintSpec,
  type PrintKind,
  type PrintSpec,
  type StagePrintKind,
  loadGuruIndex,
  loadChapter,
  loadStage,
  type GuruChapterRef,
  type GuruStageRef,
  type GuruRefStop,
  pick,
  runs,
  sectionOfComponent,
  sectionsOf,
  stageSectionsOf,
  type GLine,
  type GSheet,
  type GStageItem,
  type GStagePaper,
  type GText,
  type GuruChapter,
  type GuruSection,
  type GuruStage,
  type StageSection,
} from '../core/guru';
import { hasCourseGuru } from '../core/course-guru';
import { teacher } from '../core/teacher';
import { button, h, mount } from '../core/ui';

export interface GuruNav {
  go(route: string): void;
}

/** The router hook of the screen being drawn: plan steps of a review chapter lead to the stage entry. */
let navRef: GuruNav | null = null;

type ReadLang = 'en' | 'ja';
/** View settings for this visit only (never saved): answers shown, and the teacher-text language. */
const view: { answers: boolean; lang: ReadLang | null; focus: number } = { answers: false, lang: null, focus: -1 };
const readLang = (): ReadLang => view.lang ?? (getLang() === 'ja' ? 'ja' : 'en');

// ---------------------------------------------------------------- small builders

/** Prose with «Malay» and ‹mention› spans marked for screen readers and styling. */
function prose(s: string | undefined, tag: 'p' | 'span' | 'div' | 'li' = 'span', cls = ''): HTMLElement {
  return h(
    tag,
    cls ? { class: cls } : null,
    runs(s ?? '').map((r) => (r.ms === 'target' ? h('span', { lang: 'ms', class: 'gm' }, r.text) : r.ms === 'mention' ? h('i', { lang: 'ms', class: 'gm-mention' }, r.text) : r.text)),
  );
}
const txt = (x: GText | undefined, tag: 'p' | 'span' | 'div' | 'li' = 'p', cls = '') => prose(pick(x, readLang()), tag, cls);
const ms = (s: string, cls = 'gm') => h('span', { lang: 'ms', class: cls }, s);

function keyBox(lines: Array<HTMLElement | null>): HTMLElement | null {
  const kids = lines.filter(Boolean);
  if (!kids.length) return null;
  return h('div', { class: 'guru-key', hidden: !view.answers }, h('p', { class: 'guru-key-head' }, '🔑 ', t('guru.key')), kids);
}
/** An answer shown inline after its item, hidden with the answers. */
const answer = (s: string | undefined) => (s ? h('span', { class: 'guru-ans', hidden: !view.answers }, ' → ', prose(s)) : null);

function blockLabel(b: string | undefined): string {
  if (!b) return '';
  if (b === 'Fast') return t('guru.sec.fast');
  if (b === 'P') return t('guru.block_skills');
  if (b === 'W') return t('guru.block_writing');
  if (b === 'R') return t('guru.block_review');
  return t('guru.block', { b });
}

/** A component card: title, block and minutes, the learner explainer, then its body and its key. */
function item(id: string, title: GText, meta: { unit?: string; block?: string; minutes?: number; explain?: GText }, body: Array<HTMLElement | null>, key: Array<HTMLElement | null> = []): HTMLElement {
  return h(
    'article',
    { class: 'guru-item card-box', id: `g-${id}`, 'data-id': id, tabindex: '-1' },
    h(
      'header',
      { class: 'guru-item-head' },
      h('h3', null, pick(title, readLang())),
      h('span', { class: 'guru-meta' }, [meta.unit ? t('guru.unit', { u: meta.unit }) : '', meta.block ? blockLabel(meta.block) : '', meta.minutes ? t('guru.min', { n: meta.minutes }) : ''].filter(Boolean).join(' · ')),
    ),
    meta.explain ? txt(meta.explain, 'p', 'guru-explain') : null,
    body,
    keyBox(key),
  );
}

const keyLines = (k: GText[] | undefined) => (k ?? []).map((x) => txt(x, 'p'));

function lines(ls: GLine[], cls = 'guru-lines'): HTMLElement {
  return h(
    'ol',
    { class: cls },
    ls.map((l) => ('cue' in l ? h('li', { class: 'guru-cue' }, pick(l.cue, readLang())) : h('li', null, h('b', { class: 'guru-sp' }, l.speaker, ': '), ms(l.ms)))),
  );
}

function sheet(s: GSheet, titleKey?: string): HTMLElement {
  const label = titleKey ? t(titleKey) : '';
  const own = label && label !== titleKey ? { en: label, ja: label } : s.title;
  return item(
    s.id,
    own,
    s,
    [s.goal ? h('p', { class: 'guru-goal' }, '🎯 ', txt(s.goal, 'span')) : null, s.frames?.length ? h('p', { class: 'muted small guru-sheet-frames' }, t('guru.stage_frames', { f: s.frames.join(', ') })) : null, ...s.sections.map((sec) => h('section', { class: 'guru-sub' }, h('h4', null, pick(sec.heading, readLang())), sec.lines.map((l) => txt(l, 'p'))))],
    keyLines(s.key),
  );
}

function sub(title: string, ...kids: Array<HTMLElement | null | HTMLElement[]>): HTMLElement {
  return h('section', { class: 'guru-sub' }, h('h4', null, title), kids);
}

// ---------------------------------------------------------------- sections

function planSection(g: GuruChapter, go: (s: GuruSection, id?: string) => void): HTMLElement[] {
  const out: HTMLElement[] = [];
  if (g.plan.before_after?.length) out.push(item('plan-around', { en: t('guru.before_after') }, {}, [h('ul', null, g.plan.before_after.map((x) => txt(x, 'li')))]));
  if (g.opener) out.push(sheet(g.opener));
  for (const b of g.plan.blocks) {
    out.push(
      item(`block-${b.unit ? b.unit.toLowerCase() + '-' : ''}${b.id.toLowerCase()}`, { en: `${blockLabel(b.id)} · ${pick(b.title, readLang())}` }, { unit: b.unit, minutes: b.minutes }, [
        h('p', { class: 'guru-goal' }, '🎯 ', txt(b.goal, 'span')),
        h(
          'table',
          { class: 'guru-steps' },
          h(
            'tbody',
            null,
            b.steps.map((s) => {
              const target = s.ref ? sectionOfComponent(g, s.ref) : null;
              return h(
                'tr',
                null,
                h('th', { scope: 'row' }, `${s.from}–${s.to}`),
                h('td', null, txt(s.do, 'span'), target ? h('button', { class: 'guru-ref', type: 'button', onclick: () => go(target, s.ref) }, ' → ', t(`guru.sec.${target}`)) : null,
                  s.stage && s.stage_section
                    ? h('button', { class: 'guru-ref guru-ref-stage', type: 'button', 'data-stage': s.stage, onclick: () => navRef?.go(`guru/${s.stage}/${s.stage_section}`) }, ' → ', t(`guru.stage_btn.${s.stage_section}`))
                    : null),
              );
            }),
          ),
        ),
      ]),
    );
  }
  if (g.plan.listen_for?.length || g.plan.key?.length)
    out.push(item('plan-notes', { en: t('guru.listen_for') }, {}, [h('ul', null, (g.plan.listen_for ?? []).map((x) => txt(x, 'li'))), ...keyLines(g.plan.key).map((p) => h('div', { class: 'muted small' }, p))]));
  return out;
}

function grammarSection(g: GuruChapter): HTMLElement[] {
  if (!g.grammar) return [];
  const label = new Map(g.grammar.points.map((p) => [p.id, p.label]));
  const out = [
    item(g.grammar.id, g.grammar.title, g.grammar, [h('ul', { class: 'guru-points' }, g.grammar.points.map((p) => h('li', null, h('code', null, p.id.slice(-3)), ' ', txt(p.label, 'span'), p.drills?.map((d) => h('a', { class: 'guru-drill', href: d.route, 'data-route': d.route, title: d.label.ms }, '▶ ', t('guru.drill'), ': ', prose(pick(d.label, readLang()), 'span'))))))], keyLines(g.grammar.key)),
  ];
  const seenInUnit = new Map<string, number>();
  g.grammar.notes.forEach((n) => {
    const fs = (n.frames ?? []).map((id) => content.frames.get(id)).filter((f): f is NonNullable<typeof f> => !!f);
    const no = (seenInUnit.get(n.unit ?? '') ?? 0) + 1;
    seenInUnit.set(n.unit ?? '', no);
    const pts = n.points?.map((p) => pick(label.get(p), readLang())).join(' · ');
    out.push(
      item(n.id, { en: `${t('guru.pattern', { n: no })} · ${n.frames?.join(', ') ?? n.points?.map((p) => p.slice(-3)).join(', ') ?? ''}` }, { unit: n.unit }, [
        ...fs.map((f) => h('p', { class: 'guru-frame' }, ms(f.frame, 'gm guru-frame-ms'), h('br'), ms(f.example), h('span', { class: 'muted' }, ' · ', readLang() === 'ja' ? f.meaning_ja ?? f.meaning_en : f.meaning_en))),
        h('table', { class: 'guru-qa' }, h('tbody', null, n.qa.map((x) => h('tr', null, h('th', null, 'A'), h('td', null, ms(x.a)), h('th', null, 'B'), h('td', null, ms(x.b)))))),
        txt(n.note, 'p'),
        n.contrast ? h('p', { class: 'guru-contrast' }, '🇯🇵 ', txt(n.contrast, 'span')) : null,
        pts ? h('p', { class: 'muted small' }, pts) : null,
      ]),
    );
  });
  return out;
}

function wordsSection(g: GuruChapter): HTMLElement[] {
  const e = g.examples;
  if (!e) return [];
  return [
    item(
      e.id,
      e.title,
      e,
      e.groups.map((grp) =>
        sub(
          pick(grp.title, readLang()),
          h(
            'ul',
            { class: 'guru-words' },
            grp.items.map((x) => {
              const c = content.cards.get(x.card);
              return h(
                'li',
                null,
                h('b', { lang: 'ms' }, c?.term ?? x.card),
                ' — ',
                c ? (readLang() === 'ja' ? c.gloss_ja : c.gloss_en) : '',
                x.label ? h('span', { class: 'muted' }, ' (', txt(x.label, 'span'), ')') : null,
                h('br'),
                h('span', { class: 'guru-eg' }, ms(x.ms)),
              );
            }),
          ),
        ),
      ),
      keyLines(e.key),
    ),
  ];
}

function drillsSection(g: GuruChapter): HTMLElement[] {
  return (g.drills ?? []).map((d) =>
    item(
      d.id,
      d.title,
      d,
      [
        ...d.parts.map((p) =>
          sub(
            pick(p.heading, readLang()),
            (p.setup ?? []).map((s) => prose(s, 'p', 'guru-setup')),
            h('ol', { class: 'guru-items' }, p.items.map((x) => h('li', null, x.cue ? h('span', { class: 'guru-item-cue' }, prose(x.cue), h('br')) : null, prose(x.prompt), answer(x.answer)))),
          ),
        ),
        d.then ? txt(d.then, 'p', 'guru-then') : null,
      ],
      keyLines(d.key),
    ),
  );
}

function conversationSection(g: GuruChapter): HTMLElement[] {
  return (g.conversations ?? []).flatMap((c) => {
    const title = pick(c.title, readLang());
    return [
      item(c.id, c.title, c, [c.setting ? txt(c.setting, 'p', 'guru-setting') : null, sub(t('guru.model'), lines(c.model))]),
      item(`${c.id}-gapped`, { en: `${title} · ${t('guru.gapped')}` }, {}, [lines(c.gapped)], [h('ol', { class: 'guru-gapkey' }, c.gap_key.map((x) => h('li', null, ms(x))))]),
      item(`${c.id}-changed`, { en: `${title} · ${t('guru.changed')}` }, {}, [txt(c.changed.setting, 'p', 'guru-setting'), lines(c.changed.lines), c.changed.then ? txt(c.changed.then, 'p', 'guru-then') : null], keyLines(c.key)),
    ];
  });
}

function qaList(qs: Array<{ q: string; a: string }>): HTMLElement {
  return h('ol', { class: 'guru-items' }, qs.map((x) => h('li', null, prose(x.q), answer(x.a))));
}

function listeningSection(g: GuruChapter): HTMLElement[] {
  return (g.listening ?? []).map((x) =>
    item(
      x.id,
      x.title,
      x,
      [
        x.before?.length ? sub(t('guru.before_listening'), x.before.map((b) => txt(b, 'p'))) : null,
        sub(t('guru.while_listening'), qaList(x.questions)),
        x.after?.length ? sub(t('guru.after_listening'), x.after.map((b) => txt(b, 'p'))) : null,
        h('details', { class: 'guru-script' }, h('summary', null, '📜 ', t('guru.script')), x.read ? txt(x.read, 'p', 'muted small') : null, lines(x.script)),
      ],
      keyLines(x.key),
    ),
  );
}

function readingSection(g: GuruChapter): HTMLElement[] {
  const writeList = (ts: Array<{ task: GText; lines?: number; model: string }>) =>
    h('ol', { class: 'guru-items' }, ts.map((w) => h('li', { 'data-lines': String(w.lines ?? 2) }, txt(w.task, 'span'), h('span', { class: 'guru-ans', hidden: !view.answers }, ' → ', ms(w.model)))));
  return [
    ...(g.reading ?? []).map((r) =>
      item(
        r.id,
        r.title,
        r,
        [
          h('div', { class: 'guru-passage' }, r.text.map((l) => h('p', null, l.label ? h('span', { class: 'guru-label' }, l.label, ' · ') : null, ms(l.ms)))),
          sub(t('guru.questions'), qaList(r.questions)),
          r.write?.length ? sub(t('guru.write'), writeList(r.write)) : null,
          r.check ? txt(r.check, 'p', 'muted small') : null,
        ],
        keyLines(r.key),
      ),
    ),
    ...g.writing.map((w) =>
      item(w.id, w.title, w, [w.goal ? h('p', { class: 'guru-goal' }, '🎯 ', txt(w.goal, 'span')) : null, ...(w.sections ?? []).map((s) => sub(pick(s.heading, readLang()), s.lines.map((l) => txt(l, 'p')))), sub(t('guru.write'), writeList(w.tasks)), w.check ? txt(w.check, 'p', 'muted small') : null], keyLines(w.key)),
    ),
  ];
}

function tasksSection(g: GuruChapter): HTMLElement[] {
  return g.tasks.map((x) =>
    item(
      x.id,
      x.title,
      x,
      [
        h('div', { class: 'guru-roles' }, x.cards.map((c) => h('div', { class: 'guru-role' }, h('h4', null, pick(c.role, readLang())), txt(c.brief, 'p')))),
        x.change ? sub(t('guru.change'), txt(x.change, 'p')) : null,
        sub(t('guru.criteria'), h('ul', { class: 'guru-check' }, x.criteria.map((c) => txt(c, 'li')))),
      ],
      [...(x.sample ?? []).map((s) => prose(s, 'p')), ...keyLines(x.key)],
    ),
  );
}

function cultureSection(g: GuruChapter): HTMLElement[] {
  return g.culture.map((x) =>
    item(
      x.id,
      x.title,
      x,
      [
        ...((readLang() === 'ja' && x.ja?.length ? x.ja : x.en).map((p) => prose(p, 'p'))),
        x.prompt ? h('p', { class: 'guru-then' }, '💬 ', txt(x.prompt, 'span')) : null,
        sub(
          t('guru.sources'),
          h('ul', { class: 'small' }, x.sources.map((s) => h('li', null, pick(s.name, readLang()), s.cards?.length ? `: ${s.cards.join(', ')}` : '', s.ledger?.length ? `: ${s.ledger.join(', ')}` : '', s.where ? ` (${s.where})` : ''))),
          x.source_note ? txt(x.source_note, 'p', 'muted small') : null,
        ),
      ],
      keyLines(x.key),
    ),
  );
}

/** A review chapter's Kata-Kata review pack: the chapter's frames, its scenario and its Sedia Kelas review cards (always current, from the bundled packs). */
function reviewPack(g: GuruChapter): HTMLElement {
  const rp = g.review_pack!;
  const ch = content.chapters.find((c) => c.chapter === g.chapter);
  const lang = readLang();
  const frames = rp.frames.map((id) => content.frames.get(id)).filter((f): f is NonNullable<typeof f> => !!f);
  const cards = rp.cards.map((id) => content.cards.get(id)).filter((c): c is NonNullable<typeof c> => !!c);
  return item('review-pack', { en: t('guru.review_pack') }, {}, [
    sub(
      t('guru.review_pack_frames'),
      ...frames.map((f) => h('p', { class: 'guru-frame' }, h('code', null, f.id.slice(3)), ' ', ms(f.frame, 'gm guru-frame-ms'), h('br'), ms(f.example), h('span', { class: 'muted' }, ' · ', lang === 'ja' ? f.meaning_ja ?? f.meaning_en : f.meaning_en))),
    ),
    ch ? h('p', { class: 'muted small' }, t('guru.review_pack_lines', { title: (lang === 'ja' ? ch.scenario.title_ja : ch.scenario.title_en) ?? '', n: rp.lines.length })) : null,
    sub(
      t('guru.review_pack_cards', { n: cards.length }),
      h('ul', { class: 'guru-words' }, cards.map((c) => h('li', null, h('b', { lang: 'ms' }, c.term), ' — ', lang === 'ja' ? c.gloss_ja : c.gloss_en))),
    ),
  ]);
}

function testSection(g: GuruChapter): HTMLElement[] {
  const groups: Array<[string, string[]]> = [
    ['listening', ['listening']],
    ['words', ['words', 'grammar']],
    ['reading', ['reading']],
    ['writing', ['writing']],
    ['speaking', ['speaking']],
  ];
  return [
    ...(g.review_pack ? [reviewPack(g)] : []),
    ...g.review.map((x) => sheet(x)),
    ...(g.tests ?? []).map((tst) => item(
      tst.id,
      tst.title,
      tst,
      [
        ...groups.map(([label, types]) => {
          const its = tst.items.filter((x) => types.includes(x.sub_type));
          if (!its.length) return null;
          return sub(
            t(`guru.test.${label}`),
            label === 'reading' && tst.reading_text ? h('div', { class: 'guru-passage' }, tst.reading_text.map((l) => h('p', null, l.label ? h('span', { class: 'guru-label' }, l.label, ' · ') : null, ms(l.ms)))) : null,
            h(
              'ol',
              { class: 'guru-items guru-test' },
              its.map((x) =>
                h(
                  'li',
                  { 'data-item': x.id },
                  h('b', null, x.id, '. '),
                  prose(x.prompt),
                  x.read ? h('span', { class: 'guru-ans', hidden: !view.answers }, h('br'), '🗣 ', t('guru.teacher_reads'), ': ', ms(x.read)) : null,
                  answer(x.answer),
                ),
              ),
            ),
          );
        }),
        tst.self_check?.length ? sub(t('guru.self_check'), h('ul', { class: 'guru-check' }, tst.self_check.map((x) => txt(x, 'li')))) : null,
      ],
      keyLines(tst.key),
    )),
  ];
}

function fastSection(g: GuruChapter): HTMLElement[] {
  const f = g.fast!;
  return [
    item(f.id, f.title, f, [
      h('ul', null, f.goals.map((x) => txt(x, 'li'))),
      sub(
        t('guru.core'),
        h('p', { class: 'guru-core' }, f.core.map((id, i) => [i ? ' · ' : '', h('span', { lang: 'ms', class: 'gm' }, content.cards.get(id)?.term ?? id)])),
        f.core_note ? txt(f.core_note, 'p', 'muted small') : null,
      ),
      sub(
        t('guru.patterns'),
        h('ol', null, f.patterns.map((p) => h('li', null, (p.frames ?? []).map((id, i) => [i ? ' · ' : '', ms(content.frames.get(id)?.frame ?? id, 'gm guru-frame-ms')]), p.frames?.length ? h('br') : null, p.examples.map((x, i) => [i ? ' / ' : '', ms(x)])))),
        f.remember ? txt(f.remember, 'p') : null,
      ),
      f.model ? sub(t('guru.model'), lines(f.model)) : null,
      f.task?.length ? sub(t('guru.task'), f.task.map((x) => txt(x, 'p'))) : null,
      f.self_check?.length ? sub(t('guru.self_check'), h('ol', { class: 'guru-items' }, f.self_check.map((x) => h('li', null, prose(x.prompt), answer(x.answer))))) : null,
      f.guide?.length ? sub(t('guru.guide'), h('ul', null, f.guide.map((x) => txt(x, 'li')))) : null,
      sub(t('guru.session'), h('table', { class: 'guru-steps' }, h('tbody', null, f.steps.map((s) => h('tr', null, h('th', { scope: 'row' }, `${s.from}–${s.to}`), h('td', null, txt(s.do, 'span'))))))),
    ], keyLines(f.key)),
  ];
}

// ---------------------------------------------------------------- the Kata-Kata links (always current, from the bundled packs)

function linksBox(n: number): HTMLElement | null {
  const ch = content.chapters.find((c) => c.chapter === n);
  if (!ch) return null;
  const scene = ch.sedia_kelas.scene ? content.scenes.find((s) => s.id === ch.sedia_kelas.scene) : undefined;
  const x = content.stretch.find((p) => p.chapter === n);
  const lang = readLang();
  return h(
    'ul',
    { class: 'guru-links small' },
    h('li', null, t('guru.link_sedia', { n: ch.sedia_kelas.cards.length, f: ch.sedia_kelas.frames.join(', ') })),
    h('li', null, t('guru.link_deck', { n: ch.cards.length, f: ch.frames.length })),
    ch.scenario.lines.length ? h('li', null, t('guru.link_dialogue', { title: (lang === 'ja' ? ch.scenario.title_ja : ch.scenario.title_en) ?? '', n: ch.scenario.lines.length })) : null,
    scene ? h('li', null, t('guru.link_scene', { name: lang === 'ja' ? scene.title.ja ?? scene.title.en ?? scene.title.ms : scene.title.en ?? scene.title.ms })) : null,
    x?.cards.length ? h('li', null, t('guru.link_stretch', { n: x.cards.length })) : null,
  );
}

// ---------------------------------------------------------------- screens

function header(title: string, back: () => void, extra: Array<HTMLElement | null> = []): HTMLElement {
  return h(
    'header',
    { class: 'topbar guru-top' },
    h('button', { class: 'icon-btn', type: 'button', 'aria-label': t('common.back'), onclick: back }, '‹'),
    h('h1', { class: 'topbar-title' }, title),
    extra,
  );
}

/** The 先生モード strip is fixed and its height depends on the width (it wraps on a phone): Guru's padding and sticky tabs follow it. */
function measureStrip(): void {
  const strip = document.getElementById('teacher-strip');
  if (strip) document.documentElement.style.setProperty('--guru-strip', `${strip.offsetHeight}px`);
}

function listScreen(root: HTMLElement, nav: GuruNav, guru: GuruChapterRef[], stages: GuruStageRef[]): void {
  const have = new Map(guru.map((g) => [g.chapter, g]));
  const lang = getLang();
  mount(
    root,
    h(
      'div',
      { class: 'screen guru guru-list-screen' },
      header('📘 ' + t('guru.title'), () => nav.go('')),
      h('p', { class: 'guru-intro' }, t('guru.list_body')),
      h(
        'ul',
        { class: 'list guru-chapters' },
        content.chapters.flatMap((ch) => {
          // A Malay chapter from 19 on has its page in the course format (src/views/course-guru.ts).
          const g = have.get(ch.chapter) ?? (hasCourseGuru(ch.chapter) || undefined);
          return [
            h(
              'li',
              null,
              h(
                'button',
                { class: 'guru-chapter' + (g ? '' : ' empty'), type: 'button', disabled: !g, 'data-chapter': String(ch.chapter), onclick: () => nav.go(`guru/${ch.chapter}`) },
                h('b', { class: 'ln-num' }, String(ch.chapter)),
                ' ',
                h('span', { lang: 'ms' }, ch.title.ms),
                h('span', { class: 'muted small' }, ' · ', lang === 'ja' ? ch.title.ja ?? ch.title.en : ch.title.en),
                g ? null : h('span', { class: 'muted small guru-not-yet' }, ' · ', t('guru.not_yet')),
              ),
            ),
            // a stage's review, test and record are listed right after its last chapter
            ...stages
              .filter((st) => st.after_chapter === ch.chapter)
              .map((st) =>
                h(
                  'li',
                  { class: 'guru-stage-row' },
                  h(
                    'button',
                    { class: 'guru-stage', type: 'button', 'data-stage': String(st.stage), onclick: () => nav.go(`guru/${st.id}`) },
                    h('b', { class: 'ln-num' }, '📋'),
                    ' ',
                    h('span', null, pick(st.title, lang === 'ja' ? 'ja' : 'en')),
                    h('span', { class: 'muted small' }, ' · ', t('guru.stage_after', { n: st.after_chapter })),
                  ),
                ),
              ),
          ];
        }),
      ),
    ),
  );
  measureStrip();
}

const RENDER: Record<GuruSection, (g: GuruChapter, go: (s: GuruSection, id?: string) => void) => HTMLElement[]> = {
  plan: planSection,
  grammar: grammarSection,
  words: wordsSection,
  drills: drillsSection,
  conversation: conversationSection,
  listening: listeningSection,
  reading: readingSection,
  tasks: tasksSection,
  culture: cultureSection,
  test: testSection,
  skills: (g) => g.skills.map((s) => sheet(s, `guru.skills.${s.id}`)),
  fast: fastSection,
};

const stopRoute = (x: GuruRefStop) => (x.kind === 'chapter' ? `guru/${x.chapter.chapter}` : `guru/${x.stage.id}`);
const stopLabel = (x: GuruRefStop) => (x.kind === 'chapter' ? t('common.chapter', { n: x.chapter.chapter }) : t('guru.stage_label', { n: x.stage.stage }));

function footer(nav: GuruNav, seq: GuruRefStop[], at: (x: GuruRefStop) => boolean): HTMLElement {
  const idx = seq.findIndex(at);
  const prev = seq[idx - 1];
  const next = seq[idx + 1];
  return h(
    'div',
    { class: 'row guru-foot' },
    prev ? button(`‹ ${stopLabel(prev)}`, () => nav.go(stopRoute(prev)), 'btn btn-ghost') : null,
    h('span', { class: 'strip-gap' }),
    next ? button(`${stopLabel(next)} ›`, () => nav.go(stopRoute(next)), 'btn btn-ghost') : null,
  );
}

function chapterScreen(root: HTMLElement, nav: GuruNav, seq: GuruRefStop[], g: GuruChapter, section: GuruSection, focusId?: string): void {
  const secs = sectionsOf(g);
  const ch = content.chapters.find((c) => c.chapter === g.chapter);
  const go = (s: GuruSection, id?: string) => {
    if (view.focus !== -2) view.focus = -1;
    nav.go(`guru/${g.chapter}/${s}${id ? '/' + id : ''}`);
  };
  const lang = readLang();
  const answersBtn = button(view.answers ? t('guru.answers_hide') : t('guru.answers_show'), () => toggleAnswers(), 'btn guru-answers' + (view.answers ? ' on' : ''));
  answersBtn.setAttribute('aria-pressed', String(view.answers));
  const langBtn = button(lang === 'ja' ? 'EN' : '日本語', () => toggleLang(), 'btn guru-lang');
  langBtn.setAttribute('aria-label', `${langBtn.textContent} · ${t('guru.reading_lang')}`);
  const body = RENDER[section](g, go);
  mount(
    root,
    h(
      'div',
      { class: 'screen guru guru-page', 'data-chapter': String(g.chapter), 'data-section': section },
      header(`📘 ${t('common.chapter', { n: g.chapter })} · ${ch?.title.ms ?? ''}`, () => nav.go('guru'), [printBtn(nav, `guru/${g.chapter}/print/${defaultPrintKind(section)}`, `guru/${g.chapter}/${section}`), langBtn]),
      h(
        'section',
        { class: 'guru-intro card-box' },
        h('p', { class: 'guru-goal' }, '🎯 ', txt(g.goal, 'span')),
        g.scene ? txt(g.scene, 'p', 'small') : null,
        linksBox(g.chapter),
        h(
          'p',
          { class: 'muted small guru-source' },
          t('guru.source', { commit: g.source.commit }),
          g.ja_review === 'pending' ? h('span', { class: 'guru-ja-draft' }, ' · ', t('guru.ja_draft')) : null,
        ),
      ),
      h(
        'nav',
        { class: 'guru-tabs', 'aria-label': t('guru.title') },
        h(
          'div',
          { class: 'seg guru-seg', role: 'tablist' },
          secs.map((s) =>
            h(
              'button',
              { class: 'seg-btn' + (s === section ? ' on' : ''), type: 'button', role: 'tab', 'aria-selected': String(s === section), 'data-sec': s, onclick: () => go(s) },
              t(`guru.sec.${s}`),
            ),
          ),
        ),
        answersBtn,
      ),
      h('div', { class: 'guru-body', role: 'tabpanel', 'aria-label': t(`guru.sec.${section}`) }, h('h2', { class: 'visually-hidden' }, t(`guru.sec.${section}`)), body),
      footer(nav, seq, (x) => x.kind === 'chapter' && x.chapter.chapter === g.chapter),
      h('p', { class: 'muted small guru-keys' }, '⌨️ ', t('guru.keys')),
    ),
  );
  // The 先生モード strip is fixed and its height depends on the width (it wraps on a phone): the sticky tabs sit right under it.
  measureStrip();
  root.querySelector('.guru-tabs .seg-btn.on')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  window.scrollTo(0, 0);
  if (focusId) {
    const items = [...root.querySelectorAll<HTMLElement>('.guru-item')];
    const i = items.findIndex((el) => el.dataset.id === focusId);
    if (i >= 0) setFocus(i);
  } else if (view.focus === -2) {
    // Came back from the next section with ←: start at its last item.
    setFocus(root.querySelectorAll('.guru-item').length - 1);
  }
}

function setFocus(i: number): void {
  const items = [...document.querySelectorAll<HTMLElement>('.guru-page .guru-item')];
  if (!items.length) return;
  view.focus = Math.max(0, Math.min(items.length - 1, i));
  items.forEach((el, j) => el.classList.toggle('guru-focus', j === view.focus));
  const el = items[view.focus];
  el.focus({ preventScroll: true });
  el.scrollIntoView({ block: 'start', behavior: 'auto' });
}

function toggleAnswers(): void {
  view.answers = !view.answers;
  document.querySelectorAll<HTMLElement>('.guru-page .guru-key, .guru-page .guru-ans').forEach((el) => (el.hidden = !view.answers));
  const b = document.querySelector<HTMLButtonElement>('.guru-answers');
  if (b) {
    b.textContent = view.answers ? t('guru.answers_hide') : t('guru.answers_show');
    b.classList.toggle('on', view.answers);
    b.setAttribute('aria-pressed', String(view.answers));
  }
}

let redraw: (() => void) | null = null;
function toggleLang(): void {
  view.lang = readLang() === 'ja' ? 'en' : 'ja';
  redraw?.();
}


// ---------------------------------------------------------------- stage entries (Stage 1 after chapter 9)

const SUBTYPE_ICON: Record<GStagePaper['sub_type'], string> = { listening: '🎧', reading: '📖', writing: '✍️', speaking: '🗣' };

function stageItemRow(it: GStageItem, c: GuruStage): HTMLElement {
  const kind = c.test.compulsory_kinds?.find((k) => k.kind === it.compulsory);
  const compulsory = it.compulsory
    ? h('span', { class: 'guru-flag' }, ' ', kind ? t(`guru.stage_compulsory_${kind.kind}`, { n: kind.chapter }) : t('guru.stage_compulsory_item', { n: c.test.compulsory_chapter ?? '' }))
    : null;
  return h(
    'li',
    { 'data-item': it.id },
    h('b', null, it.id, '. '),
    it.title ? txt(it.title, 'span') : txt(it.prompt, 'span'),
    ' ',
    h('span', { class: 'guru-marks' }, t('guru.stage_marks_n', { n: it.marks })),
    compulsory,
    it.tasks?.length ? h('ol', { class: 'guru-items guru-card-tasks' }, it.tasks.map((x) => txt(x, 'li'))) : null,
    h(
      'div',
      { class: 'guru-ans', hidden: !view.answers },
      it.examiner?.length ? h('div', { class: 'guru-examiner' }, h('b', null, '🗣 ', t('guru.stage_examiner'), ': '), it.examiner.map((x) => prose(x, 'p'))) : null,
      h('p', null, h('b', null, '→ '), prose(it.answer)),
      h('p', { class: 'muted small' }, t('guru.stage_chapters', { c: it.chapters.join(', ') }), it.frames?.length ? ' · ' + t('guru.stage_frames', { f: it.frames.map((f) => f.slice(3)).join(' ') }) : ''),
    ),
  );
}

function paperCard(p: GStagePaper, versionId: string, c: GuruStage): HTMLElement {
  const lang = readLang();
  return item(
    `${versionId.toLowerCase()}-${p.sub_type}`,
    { en: `${SUBTYPE_ICON[p.sub_type]} ${t('guru.stage_version', { v: versionId })} · ${t(`guru.stage_paper.${p.sub_type}`)}` },
    { minutes: p.minutes, explain: p.explain },
    [
      h('p', { class: 'guru-goal' }, '🎯 ', txt(p.goal, 'span')),
      ...p.instructions.map((x) => txt(x, 'p', 'muted small')),
      ...p.parts.map((part) =>
        sub(
          pick(part.title, lang),
          part.context ? txt(part.context, 'p') : null,
          part.lines?.length ? h('div', { class: 'guru-passage' }, part.lines.map((l) => prose(l, 'p'))) : null,
          h('ol', { class: 'guru-items guru-test' }, part.items.map((x) => stageItemRow(x, c))),
        ),
      ),
    ],
    keyLines(p.key),
  );
}

function stageTestSection(c: GuruStage): HTMLElement[] {
  const T = c.test;
  const out: HTMLElement[] = [
    item('test-overview', T.title, {}, [
      h('p', null, t('guru.stage_marks_line', { section: T.marks.section, total: T.marks.total })),
      h('p', { class: 'guru-passmark' }, '🎯 ', t('guru.stage_pass', { total: T.pass.total, of: T.marks.total, section: T.pass.section, marks: T.marks.section })),
      txt(T.pass.status, 'p', 'muted small'),
      T.compulsory_kinds
        ? h('p', { class: 'muted small' }, t('guru.stage_compulsory_kinds', { a: T.compulsory_kinds[0].chapter, b: T.compulsory_kinds[1]?.chapter ?? '' }))
        : h('p', { class: 'muted small' }, t('guru.stage_compulsory', { n: T.compulsory_chapter ?? '' })),
      h('p', { class: 'muted small' }, t('guru.stage_versions')),
    ]),
  ];
  for (const v of T.versions) for (const p of v.papers) out.push(paperCard(p, v.id, c));
  return out;
}

function stageScriptsSection(c: GuruStage): HTMLElement[] {
  const T = c.test;
  const out: HTMLElement[] = [];
  if (T.scripts_note?.length) out.push(item('scripts-note', { en: t('guru.stage_scripts_head') }, {}, T.scripts_note.map((x) => txt(x, 'p'))));
  for (const v of T.versions)
    for (const p of v.papers.filter((x) => x.sub_type === 'listening'))
      out.push(
        item(`scripts-${v.id.toLowerCase()}`, { en: `📜 ${t('guru.stage_version', { v: v.id })} · ${t('guru.stage_paper.listening')}` }, { minutes: p.minutes }, [
          ...p.parts.map((part) => sub(pick(part.title, readLang()), part.context ? txt(part.context, 'p', 'muted small') : null, part.script ? lines(part.script) : null)),
        ]),
      );
  return out;
}

function stageRecordSection(c: GuruStage): HTMLElement[] {
  const r = c.record;
  const T = c.test;
  return [
    item('record', r.title, {}, [
      h(
        'dl',
        { class: 'guru-record' },
        h('dt', null, t('guru.stage_rec_cefr')),
        h('dd', null, r.cefr),
        h('dt', null, t('guru.stage_rec_chapters')),
        h('dd', null, r.chapters.join(', ')),
        h('dt', null, t('guru.stage_rec_label')),
        h('dd', null, r.completion.label),
        h('dt', null, t('guru.stage_rec_rule')),
        h('dd', null, txt(r.completion.rule, 'span')),
        h('dt', null, t('guru.stage_rec_pass')),
        h('dd', null, t('guru.stage_pass', { total: T.pass.total, of: T.marks.total, section: T.pass.section, marks: T.marks.section }), ' ', txt(T.pass.status, 'span')),
        h('dt', null, t('guru.stage_rec_learner')),
        h('dd', null, txt(r.learner_records, 'span')),
        h('dt', null, t('guru.stage_rec_status')),
        h('dd', null, r.review_status),
      ),
      r.completion.note ? txt(r.completion.note, 'p', 'muted small') : null,
    ]),
  ];
}

const STAGE_RENDER: Record<StageSection, (c: GuruStage) => HTMLElement[]> = {
  review: (c) => (c.review ? [sheet(c.review)] : []),
  test: stageTestSection,
  scripts: stageScriptsSection,
  sheet: (c) => [sheet(c.sheet)],
  record: stageRecordSection,
};

function stageScreen(root: HTMLElement, nav: GuruNav, seq: GuruRefStop[], c: GuruStage, section: StageSection, focusId?: string): void {
  const secs = stageSectionsOf(c);
  const go = (sec: StageSection, id?: string) => {
    if (view.focus !== -2) view.focus = -1;
    nav.go(`guru/${c.id}/${sec}${id ? '/' + id : ''}`);
  };
  const lang = readLang();
  const answersBtn = button(view.answers ? t('guru.answers_hide') : t('guru.answers_show'), () => toggleAnswers(), 'btn guru-answers' + (view.answers ? ' on' : ''));
  answersBtn.setAttribute('aria-pressed', String(view.answers));
  const langBtn = button(lang === 'ja' ? 'EN' : '日本語', () => toggleLang(), 'btn guru-lang');
  langBtn.setAttribute('aria-label', `${langBtn.textContent} · ${t('guru.reading_lang')}`);
  mount(
    root,
    h(
      'div',
      { class: 'screen guru guru-page guru-stage-page', 'data-stage': String(c.stage), 'data-section': section },
      header(`📋 ${pick(c.title, lang)}`, () => nav.go('guru'), [printBtn(nav, `guru/${c.id}/print/${section === 'scripts' ? 'scripts' : section === 'review' ? 'review' : 'test'}`, `guru/${c.id}/${section}`), langBtn]),
      h(
        'section',
        { class: 'guru-intro card-box' },
        h('p', { class: 'guru-goal' }, '🎯 ', txt(c.goal, 'span')),
        h(
          'p',
          { class: 'muted small' },
          c.review_chapter
            ? t('guru.stage_covers_review_chapter', { a: c.chapters[0], b: c.chapters[c.chapters.length - 2] ?? c.chapters[0], r: c.review_chapter.chapter })
            : t('guru.stage_covers', { a: c.chapters[0], b: c.chapters[c.chapters.length - 1] }),
        ),
        c.review_chapter
          ? h('p', null, button(t('guru.stage_review_link', { n: c.review_chapter.chapter }), () => nav.go(`guru/${c.review_chapter?.chapter}/test`), 'btn btn-ghost guru-review-link'))
          : null,
        h(
          'p',
          { class: 'muted small guru-source' },
          t('guru.source', { commit: c.source.commit }),
          c.ja_review === 'pending' ? h('span', { class: 'guru-ja-draft' }, ' · ', t('guru.ja_draft')) : null,
        ),
      ),
      h(
        'nav',
        { class: 'guru-tabs', 'aria-label': t('guru.title') },
        h(
          'div',
          { class: 'seg guru-seg', role: 'tablist' },
          secs.map((x) =>
            h('button', { class: 'seg-btn' + (x === section ? ' on' : ''), type: 'button', role: 'tab', 'aria-selected': String(x === section), 'data-sec': x, onclick: () => go(x) }, t(`guru.stage_sec.${x}`, { cefr: c.test.cefr })),
          ),
        ),
        answersBtn,
      ),
      h('div', { class: 'guru-body', role: 'tabpanel', 'aria-label': t(`guru.stage_sec.${section}`, { cefr: c.test.cefr }) }, h('h2', { class: 'visually-hidden' }, t(`guru.stage_sec.${section}`, { cefr: c.test.cefr })), STAGE_RENDER[section](c)),
      footer(nav, seq, (x) => x.kind === 'stage' && x.stage.id === c.id),
      h('p', { class: 'muted small guru-keys' }, '⌨️ ', t('guru.keys')),
    ),
  );
  measureStrip();
  root.querySelector('.guru-tabs .seg-btn.on')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  window.scrollTo(0, 0);
  if (focusId) {
    const items = [...root.querySelectorAll<HTMLElement>('.guru-item')];
    const i = items.findIndex((el) => el.dataset.id === focusId);
    if (i >= 0) setFocus(i);
  } else if (view.focus === -2) {
    setFocus(root.querySelectorAll('.guru-item').length - 1);
  }
}

// ---------------------------------------------------------------- print export (Sam, 11 Dec 2026)
// #/guru/N/print/<kind> and #/guru/stageN/print/<kind>[-a|-b]: a paper-like preview of one printout and a Print button that
// opens the browser's own print sheet (A4 portrait; on a phone the same sheet saves a PDF). Nothing is fetched or saved: the
// printout is the screen's own renderers with the answers set for the kind, then tidied for paper (learner copies lose every
// answer, key, script, teacher note and link; teacher copies print the answers and the scripts open).

/** Where the print screen's back button returns to (the section the Print button was pressed on). */
let printBack: string | null = null;

function printBtn(nav: GuruNav, route: string, from: string): HTMLElement {
  const b = button('🖨', () => {
    printBack = from;
    nav.go(route);
  }, 'btn guru-print-btn');
  b.setAttribute('aria-label', t('guru.print'));
  b.title = t('guru.print');
  return b;
}

/** Render with the answers set for this printout (the renderers read `view.answers`), then restore the screen's own setting. */
function withAnswers<T>(on: boolean, f: () => T): T {
  const keep = view.answers;
  view.answers = on;
  try {
    return f();
  } finally {
    view.answers = keep;
  }
}

/** Blank writing lines for a learner copy. */
export const blankLines = (n: number) => h('div', { class: 'gp-lines', 'aria-hidden': 'true' }, Array.from({ length: n }, () => h('span', { class: 'gp-line' })));

/** Make rendered Guru items fit for paper. */
function tidyForPaper(doc: HTMLElement, spec: PrintSpec<unknown>): void {
  doc.querySelectorAll('a.guru-drill').forEach((el) => el.remove());
  doc.querySelectorAll('button').forEach((b) => b.replaceWith(h('span', { class: 'gp-ref' }, b.textContent ?? '')));
  doc.querySelectorAll<HTMLElement>('.guru-item').forEach((el) => {
    el.removeAttribute('tabindex');
    el.removeAttribute('id');
  });
  if (spec.learner) {
    doc.querySelectorAll('.guru-key, .guru-ans, .guru-script, .guru-meta, [hidden]').forEach((el) => el.remove());
    // a short line after each test question, the asked number of lines under a writing task
    doc.querySelectorAll('.guru-test > li').forEach((li) => li.append(blankLines(li.querySelector('.guru-card-tasks') ? 0 : 1)));
    doc.querySelectorAll<HTMLElement>('li[data-lines]').forEach((li) => li.append(blankLines(Math.max(1, Math.min(8, Number(li.dataset.lines) || 2)))));
  } else {
    doc.querySelectorAll<HTMLElement>('[hidden]').forEach((el) => (el.hidden = false));
    doc.querySelectorAll('details.guru-script').forEach((d) => {
      if (!spec.scripts) return d.remove();
      const summary = d.querySelector('summary');
      const div = h('div', { class: 'guru-script gp-script' }, h('h4', null, summary?.textContent ?? t('guru.script')));
      [...d.childNodes].filter((n) => n !== summary).forEach((n) => div.append(n));
      d.replaceWith(div);
    });
  }
}

/** The grammar section of a chapter for a lesson booklet (src/views/booklet.ts): the same items as the screen, answers shown on a
 *  teacher copy, tidied for paper (no drill links or buttons). */
export function grammarForPaper(g: GuruChapter, answers: boolean): HTMLElement[] {
  const spec: PrintSpec<unknown> = { sections: [], learner: !answers, answers, scripts: false };
  const box = h('div', null, withAnswers(answers, () => grammarSection(g)));
  tidyForPaper(box, spec);
  return [...box.children] as HTMLElement[];
}

function printHead(title: string, sub: string, spec: PrintSpec<unknown>, note: HTMLElement | null): HTMLElement {
  return h(
    'header',
    { class: 'gp-head' },
    h('p', { class: 'gp-brand' }, 'Kata-Kata · ', t(spec.learner ? 'guru.print_learner_copy' : 'guru.print_teacher_copy')),
    h('h1', { class: 'gp-title' }, title),
    h('p', { class: 'gp-sub' }, sub),
    spec.learner
      ? h(
          'div',
          { class: 'gp-name' },
          ['guru.print_name', 'guru.print_class', 'guru.print_date'].map((k) => h('span', { class: 'gp-field' }, t(k), h('span', { class: 'gp-fill' }))),
        )
      : note,
  );
}

function printControls<K extends string>(kinds: readonly K[], at: K, label: (k: K) => string, goKind: (k: K) => void, extra: HTMLElement | null): HTMLElement {
  return h(
    'section',
    { class: 'guru-print-controls card-box' },
    h(
      'div',
      { class: 'seg guru-seg gp-kinds', role: 'radiogroup', 'aria-label': t('guru.print_what') },
      kinds.map((k) =>
        h('button', { class: 'seg-btn' + (k === at ? ' on' : ''), type: 'button', role: 'radio', 'aria-checked': String(k === at), 'data-kind': k, onclick: () => goKind(k) }, label(k)),
      ),
    ),
    extra,
    h('p', { class: 'muted small gp-hint' }, t(`guru.print_hint.${at}`)),
    h('div', { class: 'row gp-go' }, button(t('guru.print_go'), () => window.print(), 'btn btn-primary gp-print'), h('span', { class: 'muted small' }, t('guru.print_help'))),
  );
}

function printFrame(root: HTMLElement, nav: GuruNav, back: string, title: string, controls: HTMLElement, doc: HTMLElement): void {
  const lang = readLang();
  const langBtn = button(lang === 'ja' ? 'EN' : '日本語', () => toggleLang(), 'btn guru-lang');
  langBtn.setAttribute('aria-label', `${langBtn.textContent} · ${t('guru.reading_lang')}`);
  mount(
    root,
    h(
      'div',
      { class: 'screen guru guru-print-screen' },
      h('div', { class: 'guru-print-bar' }, header(`🖨 ${title}`, () => nav.go(printBack && (printBack === back || printBack.startsWith(back + '/')) ? printBack : back), [langBtn]), controls),
      doc,
    ),
  );
  measureStrip();
  window.scrollTo(0, 0);
}

const sectionHead = (label: string, i: number, newPage: boolean) => h('h2', { class: 'gp-sec-title' + (i > 0 && newPage ? ' gp-newpage' : '') }, label);

function chapterPrintScreen(root: HTMLElement, nav: GuruNav, g: GuruChapter, kind: PrintKind): void {
  const spec = chapterPrintSpec(g, kind);
  const ch = content.chapters.find((c) => c.chapter === g.chapter);
  const where = `${t('common.chapter', { n: g.chapter })} · ${ch?.title.ms ?? ''}`;
  const noop = () => undefined;
  const body = withAnswers(spec.answers, () =>
    spec.sections.flatMap((s, i) => [
      // a test paper and the plan start on their own page in the full copy; the rest runs on
      sectionHead(t(`guru.sec.${s}`), i, kind === 'all' && (s === 'test' || s === 'culture')),
      ...RENDER[s](g, noop),
    ]),
  );
  const doc = h(
    'article',
    { class: 'guru-print-doc', 'data-kind': kind, 'data-chapter': String(g.chapter), lang: readLang() },
    printHead(where, t(`guru.print_kind.${kind}`), spec, kind === 'plan' || kind === 'all' ? h('div', { class: 'gp-links' }, h('p', { class: 'guru-goal' }, '🎯 ', txt(g.goal, 'span')), linksBox(g.chapter)) : null),
    body,
    h('footer', { class: 'gp-foot muted small' }, where, ' · ', t(`guru.print_kind.${kind}`), !spec.learner && g.ja_review === 'pending' ? ` · ${t('guru.ja_draft')}` : ''),
  );
  tidyForPaper(doc, spec);
  printFrame(
    root,
    nav,
    `guru/${g.chapter}`,
    t('guru.print_title', { where: t('common.chapter', { n: g.chapter }) }),
    printControls(chapterPrintKinds(g), kind, (k) => t(`guru.print_kind.${k}`), (k) => nav.go(`guru/${g.chapter}/print/${k}`), null),
    doc,
  );
}

function stagePrintScreen(root: HTMLElement, nav: GuruNav, c: GuruStage, kind: StagePrintKind, version: string | null): void {
  const spec = stagePrintSpec(c, kind);
  const where = pick(c.title, readLang());
  const versions = c.test.versions.map((v) => v.id);
  const byVersion = kind === 'test' || kind === 'key' || kind === 'scripts';
  const route = (k: StagePrintKind, v: string | null) => `guru/${c.id}/print/${k}${v ? '-' + v.toLowerCase() : ''}`;
  const body = withAnswers(spec.answers, () =>
    spec.sections.flatMap((s, i) => {
      let items = STAGE_RENDER[s](c);
      // one version only: drop the other version's papers and scripts; a learner paper leaves out the overview (pass marks)
      if (byVersion && version) items = items.filter((el) => !/^(?:scripts-)?([a-z])(?:-|$)/.test(el.dataset.id ?? '') || el.dataset.id?.replace(/^scripts-/, '').startsWith(version.toLowerCase()));
      if (spec.learner) items = items.filter((el) => el.dataset.id !== 'test-overview');
      // every test paper starts on a new page
      if (s === 'test') items.forEach((el) => /^[a-z]-/.test(el.dataset.id ?? '') && el.classList.add('gp-paper'));
      return [sectionHead(t(`guru.stage_sec.${s}`, { cefr: c.test.cefr }), i, kind === 'all'), ...items];
    }),
  );
  const sub = `${t(`guru.print_kind.${kind}`)}${byVersion ? ' · ' + (version ? t('guru.stage_version', { v: version }) : t('guru.print_both')) : ''}`;
  const doc = h(
    'article',
    { class: 'guru-print-doc', 'data-kind': kind, 'data-stage': String(c.stage), 'data-version': version ?? 'both', lang: readLang() },
    printHead(where, sub, spec, h('p', { class: 'guru-goal' }, '🎯 ', txt(c.goal, 'span'))),
    body,
    h('footer', { class: 'gp-foot muted small' }, where, ' · ', sub, !spec.learner && c.ja_review === 'pending' ? ` · ${t('guru.ja_draft')}` : ''),
  );
  tidyForPaper(doc, spec);
  const vSeg =
    byVersion && versions.length > 1
      ? h(
          'div',
          { class: 'seg guru-seg gp-versions', role: 'radiogroup', 'aria-label': t('guru.print_version') },
          [null, ...versions].map((v) =>
            h(
              'button',
              { class: 'seg-btn' + (v === version ? ' on' : ''), type: 'button', role: 'radio', 'aria-checked': String(v === version), 'data-version': v ?? 'both', onclick: () => nav.go(route(kind, v)) },
              v ? t('guru.stage_version', { v }) : t('guru.print_both'),
            ),
          ),
        )
      : null;
  printFrame(
    root,
    nav,
    `guru/${c.id}`,
    t('guru.print_title', { where: t('guru.stage_label', { n: c.stage }) }),
    printControls(stagePrintKinds(c), kind, (k) => t(`guru.print_kind.${k}`), (k) => nav.go(route(k, k === 'test' || k === 'key' || k === 'scripts' ? version : null)), vSeg),
    doc,
  );
}

/** Keys and a presenter clicker on the Guru chapter screen (installed once; acts only while a Guru page is shown). */
function onKey(e: KeyboardEvent): void {
  const page = document.querySelector<HTMLElement>('.guru-page');
  if (!page || !teacher.on || document.querySelector('.sheet-backdrop')) return;
  const a = keyAction(e);
  if (!a) return;
  const items = page.querySelectorAll('.guru-item').length;
  const tabs = [...page.querySelectorAll<HTMLButtonElement>('.guru-tabs [data-sec]')];
  const at = tabs.findIndex((b) => b.classList.contains('on'));
  if (a.kind === 'next') {
    e.preventDefault();
    if (view.focus < items - 1) setFocus(view.focus + 1);
    else if (at < tabs.length - 1) tabs[at + 1].click();
  } else if (a.kind === 'back') {
    e.preventDefault();
    if (view.focus > 0) setFocus(view.focus - 1);
    else if (at > 0) {
      view.focus = -2;
      const prevTab = tabs[at - 1];
      prevTab.click();
    }
  } else if (a.kind === 'reveal') {
    e.preventDefault();
    toggleAnswers();
  } else if (a.kind === 'translations') {
    e.preventDefault();
    toggleLang();
  }
}
let installed = false;

/** #/guru, #/guru/N[/section[/component]] and #/guru/stageN[/section[/component]]. Teacher mode only: otherwise it goes Home. */
export function renderGuru(root: HTMLElement, nav: GuruNav, arg?: string, section?: string, focusId?: string): void {
  if (!teacher.on) return nav.go('');
  navRef = nav;
  if (!installed) {
    document.addEventListener('keydown', onKey);
    installed = true;
  }
  mount(root, h('div', { class: 'screen guru' }, h('p', { class: 'muted' }, t('guru.loading'))));
  const hash = location.hash;
  void loadGuruIndex().then(async ({ chapters, stages }) => {
    if (location.hash !== hash) return;
    const seq = guruSequence(chapters, stages);
    // only the file the screen shows is fetched (its own chunk); the list needs the index alone
    const stage = arg && /^stage\d+$/.test(arg) ? await loadStage(arg) : undefined;
    const chap = arg && !/^stage\d+$/.test(arg) && chapters.some((c) => c.chapter === Number(arg)) ? await loadChapter(Number(arg)) : undefined;
    if (location.hash !== hash) return;
    const draw = () => {
      if (!arg) return listScreen(root, nav, chapters, stages);
      if (/^stage\d+$/.test(arg)) {
        const st = stage;
        if (!st) return nav.go('guru');
        if (section === 'print') {
          const p = parseStagePrint(focusId, st) ?? { kind: stagePrintKinds(st)[0] ?? 'all', version: null };
          return stagePrintScreen(root, nav, st, p.kind, p.version);
        }
        const secs = stageSectionsOf(st);
        const sec = secs.includes(section as StageSection) ? (section as StageSection) : secs[0];
        if (view.focus !== -2) view.focus = -1;
        return stageScreen(root, nav, seq, st, sec, focusId);
      }
      const g = chap;
      if (!g) return nav.go('guru');
      if (section === 'print') {
        const kinds = chapterPrintKinds(g);
        const k = kinds.includes(focusId as PrintKind) ? (focusId as PrintKind) : kinds[0] ?? 'all';
        return chapterPrintScreen(root, nav, g, k);
      }
      const secs = sectionsOf(g);
      const s = secs.includes(section as GuruSection) ? (section as GuruSection) : secs[0];
      if (view.focus !== -2) view.focus = -1;
      chapterScreen(root, nav, seq, g, s, focusId);
    };
    redraw = () => {
      const keep = view.focus;
      draw();
      if (keep >= 0) setFocus(keep);
    };
    draw();
  });
}
