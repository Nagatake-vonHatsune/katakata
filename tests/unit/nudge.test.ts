// The action line and the gentle nudge (src/views/action.ts, src/core/nudge.ts): when a tip is due, where it goes, and that
// every kind of action has its line in the three interface languages.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { NUDGE, nudgeDue, nudgePlace, nudgeWait } from '../../src/core/nudge';
import { ACTION_ICON, actionFor, bare } from '../../src/views/action';

const dict = (l: string) => JSON.parse(readFileSync(new URL(`../../i18n/${l}.json`, import.meta.url), 'utf8')) as Record<string, string>;

describe('nudge timing', () => {
  it('waits 20 seconds, longer for a long text, never more than a minute', () => {
    expect(nudgeWait(0)).toBe(20_000);
    expect(nudgeWait(NUDGE.free)).toBe(20_000);
    expect(nudgeWait(NUDGE.free + 100)).toBe(30_000);
    expect(nudgeWait(5000)).toBe(60_000);
  });
  it('is due only after the wait, and never in the rest after a tip', () => {
    expect(nudgeDue(19_999, 0, 0, 0)).toBe(false);
    expect(nudgeDue(20_000, 0, 0, 0)).toBe(true);
    expect(nudgeDue(20_000, 0, 0, NUDGE.free + 50)).toBe(false);
    expect(nudgeDue(100_000, 0, 120_000, 0)).toBe(false);
    expect(nudgeDue(120_000, 0, 120_000, 0)).toBe(true);
  });
  it('rests longer after a tip the student closed', () => {
    expect(NUDGE.closedRest).toBeGreaterThan(NUDGE.rest);
    expect(NUDGE.rest).toBeGreaterThanOrEqual(120_000);
  });
});

describe('where the tip goes', () => {
  it('under the target, above it, or at the bottom', () => {
    expect(nudgePlace({ top: 200, bottom: 400 }, 60, 800)).toEqual({ top: 412, side: 'below' });
    expect(nudgePlace({ top: 500, bottom: 780 }, 60, 800)).toEqual({ top: 428, side: 'above' });
    expect(nudgePlace({ top: 20, bottom: 790 }, 60, 800)).toEqual({ top: 732, side: 'bottom' });
    // The next question is still further down the page.
    expect(nudgePlace({ top: 1200, bottom: 1300 }, 60, 800).side).toBe('bottom');
  });
});

describe('action lines', () => {
  it('has a line for every kind, in English, Japanese and Malay', () => {
    const keys = [...Object.keys(ACTION_ICON).map((k) => `action.${k}`), 'action.class.pick', 'action.class.build', ...['pick', 'pic', 'gap', 'dk', 'reply', 'build', 'build_more', 'build_check', 'listen', 'read', 'next', 'close'].map((k) => `nudge.${k}`)];
    const en = dict('en');
    for (const l of ['en', 'ja', 'ms']) {
      const d = dict(l);
      for (const k of keys) {
        expect(d[k], `${l} ${k}`).toBeTruthy();
        expect(d[k].includes('{btn}'), `${l} ${k} names the button`).toBe(en[k].includes('{btn}'));
      }
    }
  });
  it('names the kind from the question', () => {
    expect(actionFor('build')).toBe('build');
    expect(actionFor('pick', true)).toBe('pic');
    expect(actionFor('read')).toBe('sentence');
    expect(actionFor('read', false, false)).toBe('pick');
    expect(actionFor('gap')).toBe('gap');
    expect(actionFor('fix')).toBe('fix');
    expect(actionFor('reply')).toBe('reply');
  });
  it('names a button without its icons', () => {
    expect(bare('🔊 Listen')).toBe('Listen');
    expect(bare('Next ›')).toBe('Next');
    expect(bare('次へ ›')).toBe('次へ');
    expect(bare("I don't know")).toBe("I don't know");
  });
});
