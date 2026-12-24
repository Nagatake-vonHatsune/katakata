// The gentle nudge (Sam, 22 Dec 2026): when a student has paused for a long time, the next step gets a soft outline and a
// short tip. Once in a while, never in the way: one tip, then a rest. It is the same file in Kata-Kata (src/core/nudge.ts)
// and Hanashishou (src/nudge/nudge.ts); each app passes its own `step()`, which finds what to point at. Change both together.
//
// Timing: 20 seconds with no tap, key or scroll, plus a tenth of a second for each character on the question past the first
// 120 (so a long reading gets longer), 60 seconds at most. After a tip, 2 minutes with none; after the student closes one with
// ✕ or Escape, 10 minutes with none. The clock starts again while the device is speaking, a dialog is open or the page is hidden.
// It never points at the right answer, only at where to act.

export const NUDGE = { base: 20_000, perChar: 100, free: 120, max: 60_000, rest: 120_000, closedRest: 600_000 } as const;

/** How long to wait before a tip, for a question with this much text to read. */
export function nudgeWait(chars: number): number {
  return Math.min(NUDGE.max, NUDGE.base + Math.max(0, chars - NUDGE.free) * NUDGE.perChar);
}

/** Is it time for a tip? `activeAt`: the last tap, key or scroll; `quietUntil`: no tip before this moment. */
export function nudgeDue(now: number, activeAt: number, quietUntil: number, chars: number): boolean {
  return now >= quietUntil && now - activeAt >= nudgeWait(chars);
}

/** Where a tip of this height goes: under the target, above it, or at the bottom of the screen when neither fits. */
export function nudgePlace(target: { top: number; bottom: number }, tip: number, viewport: number, gap = 12, edge = 8): { top: number; side: 'below' | 'above' | 'bottom' } {
  if (target.bottom + gap + tip <= viewport - edge && target.bottom >= 0) return { top: target.bottom + gap, side: 'below' };
  if (target.top - gap - tip >= edge && target.top <= viewport) return { top: target.top - gap - tip, side: 'above' };
  return { top: viewport - edge - tip, side: 'bottom' };
}

export interface NudgeStep {
  /** What to outline: the options, the tiles, the Next button. */
  els: HTMLElement[];
  /** The tip, one short sentence. */
  text: string;
  /** Characters on the question: more to read, a longer wait. */
  chars: number;
  /** Parts the tip must not cover besides `els` (a "I don't know" button). */
  clear?: HTMLElement[];
  /** 'top': the tip goes under the header, where it covers nothing the student needs (scenes). */
  at?: 'top';
}

export interface NudgeOptions {
  /** What the student should do next on this screen, or null when there is nothing to point at. */
  step(): NudgeStep | null;
  /** True where there are no tips: switched off in settings, a timed test, a class run. */
  off(): boolean;
  /** The label of the ✕ button. */
  closeLabel(): string;
}

/** Shown on the page: laid out, and not inside something hidden. */
export function onScreen(el: Element | null | undefined): el is HTMLElement {
  return !!el && el.isConnected && (el as HTMLElement).getClientRects().length > 0;
}

/** Start watching. Call once; returns a function that stops it. */
export function startNudge(o: NudgeOptions): () => void {
  let activeAt = Date.now();
  let quietUntil = 0;
  let shown: NudgeStep | null = null;

  const tip = document.createElement('div');
  tip.className = 'nudge-tip';
  tip.setAttribute('role', 'region');
  tip.setAttribute('aria-labelledby', 'nudge-text');
  tip.hidden = true;
  const words = document.createElement('span');
  words.className = 'nudge-text';
  words.id = 'nudge-text';
  words.setAttribute('aria-hidden', 'true'); // read out once by the live region below
  const x = document.createElement('button');
  x.type = 'button';
  x.className = 'nudge-close';
  x.textContent = '✕';
  tip.append(words, x);
  // The live region stays in the page, so a screen reader hears the tip when its text changes. Focus never moves.
  const live = document.createElement('div');
  live.className = 'nudge-live';
  live.setAttribute('role', 'status');
  document.body.append(live, tip);

  const place = () => {
    if (!shown) return;
    const vh = window.innerHeight;
    if (shown.at === 'top') {
      tip.dataset.side = 'top';
      tip.style.top = '';
      return;
    }
    const boxes = [...shown.els, ...(shown.clear ?? [])].filter(onScreen).map((e) => e.getBoundingClientRect());
    const p = nudgePlace({ top: Math.min(...boxes.map((b) => b.top)), bottom: Math.max(...boxes.map((b) => b.bottom)) }, tip.offsetHeight, vh);
    tip.dataset.side = p.side;
    tip.style.top = `${Math.round(p.top)}px`;
  };
  const close = (rest: number) => {
    if (!shown) return;
    for (const e of shown.els) e.classList.remove('nudge-target');
    shown = null;
    tip.hidden = true;
    live.textContent = '';
    activeAt = Date.now();
    quietUntil = activeAt + rest;
  };
  const show = (s: NudgeStep) => {
    shown = s;
    for (const e of s.els) e.classList.add('nudge-target');
    words.textContent = `💡 ${s.text}`;
    x.setAttribute('aria-label', o.closeLabel());
    live.textContent = s.text;
    tip.hidden = false;
    place();
  };

  const speaking = () => typeof speechSynthesis !== 'undefined' && speechSynthesis.speaking;
  const dialog = () => onScreen(document.querySelector('[aria-modal="true"]'));
  const tick = () => {
    const now = Date.now();
    if (shown) {
      // The question changed under the tip (a clock ran out, another screen opened): take it away.
      if (o.off() || !shown.els.every(onScreen)) close(NUDGE.rest);
      return;
    }
    if (document.hidden || speaking() || dialog() || o.off()) return void (activeAt = now);
    if (!nudgeDue(now, activeAt, quietUntil, 0)) return;
    const s = o.step();
    if (s && s.els.length && nudgeDue(now, activeAt, quietUntil, s.chars)) show(s);
  };

  const onPointer = (e: Event) => {
    if (e.target instanceof Node && tip.contains(e.target)) return;
    activeAt = Date.now();
    close(NUDGE.rest);
  };
  const onKey = (e: KeyboardEvent) => {
    activeAt = Date.now();
    if (e.key === 'Escape') close(NUDGE.closedRest);
    // Tab and Shift walk to the outlined step (or to ✕): the tip stays.
    else if (e.key !== 'Tab' && e.key !== 'Shift' && document.activeElement !== x) close(NUDGE.rest);
  };
  const onScroll = () => {
    activeAt = Date.now();
    place();
  };
  x.addEventListener('click', () => close(NUDGE.closedRest));
  document.addEventListener('pointerdown', onPointer, true);
  document.addEventListener('keydown', onKey, true);
  document.addEventListener('input', onScroll, true);
  window.addEventListener('scroll', onScroll, { capture: true, passive: true });
  window.addEventListener('resize', place);
  const id = setInterval(tick, 1000);
  return () => {
    clearInterval(id);
    close(0);
    document.removeEventListener('pointerdown', onPointer, true);
    document.removeEventListener('keydown', onKey, true);
    document.removeEventListener('input', onScroll, true);
    window.removeEventListener('scroll', onScroll, true);
    window.removeEventListener('resize', place);
    tip.remove();
    live.remove();
  };
}
