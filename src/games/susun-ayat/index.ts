// Susun Ayat: order word tiles into a frame sentence (L3, deliberate study).
import { content, support } from '../../core/content';
import { course } from '../../core/course';
import { getLang, t } from '../../core/i18n';
import { isJapanese, jaBuilt, jaTiles } from '../../core/ja';
import type { Step } from '../../core/session';
import { speak } from '../../core/tts';
import { add, button, h, shuffle } from '../../core/ui';
import { audioButtons } from '../../views/widgets';
import type { Game, GameContext, StepResult } from '../game';
import { logMistake } from '../../core/mistakes';
import { pickVariant } from '../../core/susun';
import { actionLine } from '../../views/action';

type SusunStep = Extract<Step, { kind: 'susun' }>;

export function tiles(sentence: string): string[] {
  return isJapanese(sentence) ? jaTiles(sentence) : sentence.split(/\s+/).filter(Boolean);
}

/** Shuffle, but never hand back the sentence already in order. */
export function scramble(words: string[]): string[] {
  if (words.length < 2) return words.slice();
  for (let i = 0; i < 10; i++) {
    const s = shuffle(words);
    if (s.join(' ') !== words.join(' ')) return s;
  }
  return words.slice().reverse();
}

/** The bank: the sentence's tiles plus any decoys (⚡ frames), shuffled, never in sentence order. */
export function bankTiles(example: string, decoys: string[] = []): string[] {
  const words = tiles(example);
  if (!decoys.length) return scramble(words);
  for (let i = 0; i < 10; i++) {
    const s = shuffle([...words, ...decoys]);
    if (s.filter((w) => !decoys.includes(w)).join(' ') !== words.join(' ') || i === 9) return s;
  }
  return [...words, ...decoys];
}

/** Right when the built tiles are the sentence: a decoy left in, or a tile left out, is not. */
export function isBuilt(built: string[], example: string): boolean {
  return isJapanese(example) ? jaBuilt(built, example) : built.join(' ') === tiles(example).join(' ');
}

function run(step: SusunStep, ctx: GameContext): Promise<StepResult> {
  const frame = content.frames.get(step.frameId)!;
  const lang = getLang();
  // A Kelas frame shows one of its sentences each run (content/susun/alternatives.json), so repeats are not memorised.
  const pick = pickVariant(frame);
  const sentence = pick.ms;
  const words = tiles(sentence);
  const decoys = frame.decoys ?? [];
  const bank = bankTiles(sentence, decoys).map((w, i) => ({ w, key: i }));
  const built: typeof bank = [];
  return new Promise((resolve) => {
    let done = false;
    const answerRow = h('div', { class: 'tiles tiles-answer', role: 'group', 'aria-label': t('tiles.answer') });
    const bankRow = h('div', { class: 'tiles tiles-bank' });
    const result = h('div', { class: 'answer', 'aria-live': 'polite' });
    const check = button(t('game.susun.check'), () => finish(isBuilt(built.map((b) => b.w), sentence)), 'btn btn-primary btn-wide susun-check');
    const clear = button(t('game.susun.clear'), () => {
      bank.push(...built.splice(0));
      draw();
    }, 'btn btn-ghost');
    const draw = () => {
      answerRow.replaceChildren(
        ...built.map((b) => {
          const el = h('button', { class: 'tile tile-on', type: 'button', lang: course }, b.w);
          el.addEventListener('click', () => {
            if (done) return;
            built.splice(built.indexOf(b), 1);
            bank.push(b);
            draw();
          });
          return el;
        }),
      );
      bankRow.replaceChildren(
        ...bank.map((b) => {
          const el = h('button', { class: 'tile', type: 'button', lang: course }, b.w);
          el.addEventListener('click', () => {
            if (done) return;
            bank.splice(bank.indexOf(b), 1);
            built.push(b);
            draw();
          });
          return el;
        }),
      );
      // With decoys the bank is never empty: the sentence is ready to check once it has as many tiles as the answer.
      check.disabled = decoys.length ? built.length !== words.length : bank.length > 0;
    };
    const finish = (correct: boolean) => {
      if (done) return;
      done = true;
      const badge = ctx.answered(correct);
      if (!correct) {
        const words = built.map((b) => b.w);
        logMistake({ id: frame.id, game: 'susun', answer: words.length ? words.join(' ') : null, right: sentence, decoys: words.filter((w) => decoys.includes(w)) });
      }
      controls.remove();
      void speak(sentence);
      add(result, 
        h('p', { class: correct ? 'feedback ok' : 'feedback neutral' }, correct ? t('sess.correct') : t('sess.again_later'), badge),
        h('p', { class: 'sentence', lang: course }, sentence),
        audioButtons(sentence),
        h('p', { class: 'frame-pattern' }, `${t('game.susun.frame')}: `, h('span', { lang: course }, frame.frame)),
        decoys.length ? h('p', { class: 'muted small' }, t('stretch.decoy_was'), ' ', h('b', { lang: course }, decoys.join(', '))) : null,
        ctx.footer({ kind: 'frame', id: frame.id, text: sentence, chapter: frame.chapter }, () => resolve({ outcome: correct ? 'correct' : 'wrong' })),
      );
    };
    const controls = h('div', { class: 'stack' }, h('div', { class: 'row' }, clear, check), ctx.dontKnow(() => finish(false)));
    const meaning = support(pick, lang);
    add(ctx.body, 
      actionLine('build', t('game.susun.prompt'), { button: 'game.susun.check' }),
      decoys.length ? h('p', { class: 'stretch-note' }, '⚡ ', t('stretch.decoy')) : null,
      h('div', { class: 'prompt-gloss' }, meaning),
      answerRow,
      bankRow,
      controls,
      result,
    );
    draw();
  });
}

export const susunAyat: Game<SusunStep> = { id: 'susun', run };
