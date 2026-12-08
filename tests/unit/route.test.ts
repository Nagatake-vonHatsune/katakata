// First-run deep links (src/core/route.ts): the route onboarding opens when it ends.
import { describe, expect, it } from 'vitest';
import { deepLink } from '../../src/core/route';

describe('deepLink', () => {
  it('keeps the route a first-run link asked for, and Home for none', () => {
    expect(deepLink('#/banding/ms/paling')).toBe('banding/ms/paling');
    expect(deepLink('#/banding/ms/')).toBe('banding/ms');
    expect(deepLink('#/kala/ms')).toBe('kala/ms');
    expect(deepLink('#/sambung/ms/kalau')).toBe('sambung/ms/kalau');
    expect(deepLink('#/sifat/ms/warna')).toBe('sifat/ms/warna');
    expect(deepLink('#/guru/ms/6')).toBe('guru/ms/6');
    expect(deepLink('#/')).toBe('');
    expect(deepLink('')).toBe('');
  });
  it('sends «ulang» (a review session) to Home: a new learner has nothing to review', () => {
    expect(deepLink('#/ulang')).toBe('');
  });
});
