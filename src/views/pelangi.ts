// Warna & Saiz · Pelangi: the rainbow colour slider (src/core/pelangi.ts). Another way into the colours beside the Warna part, which
// is unchanged: drag along the rainbow, or from light to dark, and the card under the rainbow takes the colour while its Malay
// name, a sentence and the meaning follow at once. Both sliders are native range inputs, so touch, mouse and keyboard (arrows,
// Page Up / Down, Home / End) all work, and a screen reader hears the Malay name as the slider's value. A row of buttons jumps to
// each colour. Route #/sifat/ms/pelangi. Exploring only: nothing is scored or saved.
import { getLang, t } from '../core/i18n';
import {
  ARC_IDS, HUES, PELANGI_COLOURS, PELANGI_JA_REVIEW, PELANGI_MS, PELANGI_TONE_CHAPTER, pointOf, POS_MAX, rainbowTrack, sayColour, SHADE_MAX, shadeTrack,
} from '../core/pelangi';
import { currentChapter } from '../core/progress';
import { isTeacherMode } from '../core/teacher';
import { speak, stopSpeech, voiceKind } from '../core/tts';
import { button, h, mount } from '../core/ui';
import { svg } from './nombor-charts';
import { thing } from './sifat-pictures';
import { topBar } from './widgets';

const canSpeak = () => typeof speechSynthesis !== 'undefined';
const meaningOf = (m: { en: string; ja: string }) => (getLang() === 'ja' ? m.ja : m.en);

/** «Say each name»: off by default, kept for the session. */
let sayNames = false;
/** How long the slider rests on a new colour before its name is said. */
const SAY_AFTER = 350;

/** The rainbow with the card under it; `set` moves the light to a band and paints the card. */
function rainbowPicture(jump: (id: string) => void): { el: SVGElement; set: (id: string, hex: string) => void } {
  const [cx, base] = [170, 172];
  const arc = (r: number) => `M${cx - r} ${base} A${r} ${r} 0 0 1 ${cx + r} ${base}`;
  const bands = ARC_IDS.map((id, i) => {
    const r = 150 - i * 10;
    const g = svg('g', { class: 'pl-band', 'data-band': id },
      svg('path', { d: arc(r), class: 'pl-band-edge', fill: 'none', stroke: '#2b2b2b', 'stroke-width': 19 }),
      svg('path', { d: arc(r), class: 'pl-band-fill', fill: 'none', stroke: HUES.find((x) => x.id === id)!.hex, 'stroke-width': 10.5 }));
    g.addEventListener('click', () => jump(id));
    return g;
  });
  const card = svg('g', { class: 'pl-card', transform: `translate(${cx - 48} ${base - 92}) scale(0.96)` });
  const el = svg('svg', { viewBox: '0 0 340 182', class: 'sf-pic pl-pic', 'aria-hidden': 'true' }, svg('rect', { x: 0, y: 0, width: 340, height: 182, rx: 14, fill: '#fffdf8' }), ...bands, card);
  return {
    el,
    set(id, hex) {
      const on = bands.find((b) => b.getAttribute('data-band') === id);
      el.classList.toggle('pl-lit', !!on);
      for (const b of bands) b.classList.toggle('on', b === on);
      // The lit band is drawn last, over its neighbours; without one, the bands keep their order.
      for (const b of on ? [on] : bands) card.before(b);
      card.replaceChildren(thing('kad', undefined, { hex }));
    },
  };
}

export function renderPelangi(root: HTMLElement, go: (r: string) => void): void {
  stopSpeech();
  const tones = isTeacherMode() || currentChapter() >= PELANGI_TONE_CHAPTER;
  let { pos, shade } = pointOf('merah');
  let named = '';
  let timer: ReturnType<typeof setTimeout> | undefined;

  const jump = (id: string) => {
    ({ pos, shade } = pointOf(id));
    draw();
  };
  const slider = (cls: string, labelKey: string, max: number, step: number, set: (v: number) => void) =>
    h('input', { type: 'range', min: '0', max: String(max), step: String(step), class: 'pl-slider ' + cls, 'aria-label': t(labelKey), oninput: (e: Event) => (set(Number((e.target as HTMLInputElement).value)), draw()) });
  const picture = rainbowPicture(jump);
  const hue = slider('pl-hue', 'pelangi.hue', POS_MAX, 2, (v) => (pos = v));
  const light = slider('pl-shade', 'pelangi.shade', SHADE_MAX, 2, (v) => (shade = v));
  hue.style.setProperty('--track', rainbowTrack());

  const name = h('b', { class: 'pl-name', lang: 'ms' });
  const also = h('p', { class: 'small muted pl-also' });
  const extra = h('span', { class: 'kala-chip pl-extra' }, t('pelangi.extra'));
  const meaning = h('p', { class: 'muted pl-meaning' });
  const sentence = h('span', { lang: 'ms' });
  const sentenceMeaning = h('span', { class: 'small muted' });
  const say = (text: () => string, cls: string) => (canSpeak() ? button(t('sess.listen'), () => void speak(text()), 'btn btn-audio btn-small nm-listen ' + cls) : null);
  const now = () => sayColour(pos, shade, tones);

  const chips = PELANGI_COLOURS.map((c) =>
    h(
      'button',
      { class: 'btn btn-small kala-chip-btn pl-jump', type: 'button', 'data-colour': c.id, onclick: () => jump(c.id) },
      h('span', { class: 'sf-dot', style: `background:${c.hex}`, 'aria-hidden': 'true' }),
      h('span', { lang: 'ms' }, c.ms),
      getLang() === 'ms' ? null : h('span', { class: 'small muted' }, ' ' + meaningOf(c)),
    ),
  );

  function draw(): void {
    const s = now();
    hue.value = String(pos);
    light.value = String(shade);
    light.style.setProperty('--track', shadeTrack(pos));
    for (const el of [hue, light]) el.setAttribute('aria-valuetext', s.ms);
    picture.set(s.colour.id, s.hex);
    name.textContent = s.ms;
    also.replaceChildren(...(s.also ? [t('nm.label.also'), ': ', h('span', { lang: 'ms' }, s.also)] : []));
    extra.hidden = !s.extra;
    meaning.textContent = '= ' + meaningOf(s);
    sentence.textContent = s.sentence.ms;
    sentenceMeaning.textContent = ' = ' + meaningOf(s.sentence);
    for (const c of chips) {
      const on = c.dataset.colour === s.colour.id;
      c.classList.toggle('on', on);
      c.setAttribute('aria-pressed', String(on));
    }
    if (named && s.ms !== named && sayNames) {
      clearTimeout(timer);
      timer = setTimeout(() => name.isConnected && void speak(now().ms), SAY_AFTER);
    }
    named = s.ms;
  }
  draw();

  const auto = h('input', { type: 'checkbox', class: 'pl-auto-box', checked: sayNames, onchange: (e: Event) => ((sayNames = (e.target as HTMLInputElement).checked), sayNames ? void speak(now().ms) : (clearTimeout(timer), stopSpeech())) });
  const note = h('p', { class: 'muted small nm-voice-note' });
  if (!canSpeak()) note.textContent = t('nm.no_voice');
  else void voiceKind().then((k) => k === 'none' && (note.textContent = t('nm.no_voice')));

  mount(
    root,
    h(
      'div',
      { class: 'screen nm kala sifat pelangi', 'data-tones': String(tones) },
      topBar(`🌈 ${PELANGI_MS}`, () => go('sifat/ms')),
      h('p', { class: 'lead' }, t('pelangi.lead')),
      getLang() === 'ja' && PELANGI_JA_REVIEW === 'pending' ? h('p', { class: 'small muted' }, t('abc.ja_draft')) : null,
      h(
        'section',
        { class: 'card-box stack pl-box' },
        picture.el,
        h('div', { class: 'pl-says' }, h('div', { class: 'pl-name-row' }, name, extra, say(() => now().ms, 'pl-say-name')), also, meaning),
        h('label', { class: 'pl-track' }, h('span', { class: 'small kala-pick-label' }, t('pelangi.hue')), hue),
        h('label', { class: 'pl-track' }, h('span', { class: 'small kala-pick-label' }, t('pelangi.shade')), light),
        h('p', { class: 'pl-sentence' }, sentence, ' ', say(() => now().sentence.ms, 'pl-say-sentence'), sentenceMeaning),
        canSpeak() ? h('label', { class: 'small pl-auto' }, auto, t('pelangi.say')) : null,
      ),
      h('section', { class: 'stack' }, h('h2', { class: 'pl-jump-title' }, t('pelangi.jump')), h('div', { class: 'row kala-chips pl-jumps' }, chips)),
      h('p', { class: 'small muted' }, t(tones ? 'pelangi.note15' : 'pelangi.note')),
      note,
      button('🎨 ' + t('pelangi.practise'), () => go('sifat/ms/warna'), 'btn btn-wide pl-practise'),
    ),
  );
}
