// Concept pointers (content/concepts/concepts.json): the grammar, the parser and the resolver, in one pure module.
// No file, DOM or network access: the caller passes in what Kata-Kata has live (`kk`) and the pinned Hanashishou index (`hs`).
// Two callers share it so the grammar is written once:
//   - tools/concepts-check.mjs (inside `npm run content:check` and tests/unit/concepts.test.ts) resolves every pointer against the content;
//   - src/core/konsep.ts (the #/konsep screens) parses each pointer to say what it is and where it opens.
// It is plain ESM with JSDoc types, not TypeScript, so Node can import it from tools/ without a build step.

export const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1'];

/** The parts of a Tahap 3 unit page (#/tahap3/<unit>/<part>), as in src/views/tahap3.ts. */
export const TAHAP3_PARTS = ['kata', 'bacaan', 'laras'];

/** The drills with a Level 2 page (<route>/ms/<part>/2), by route. */
const L2_NAME = { sifat: 'Warna & Saiz', kala: 'Sudah & Selalu', sambung: 'Sebab & Kalau', banding: 'Lebih & Paling' };

const pad = (n) => String(n).padStart(2, '0');

/**
 * A parsed pointer. `frame` and `guru` cover a range (`f:c04-f03..f06` is chapter 4, from 3 to 6); `stage` is true for a ⚡ pack (`f:x04-f01`).
 * @typedef {{ kind: 'gap' }
 *   | { kind: 'route', route: string, arg?: string, sub?: string, extra: number }
 *   | { kind: 'frame' | 'guru', chapter: number, stage: boolean, from: number, to: number, ids: string[] }
 *   | { kind: 'stretch', chapter: number }
 *   | { kind: 'focus', pack: string, topic?: string, band?: number }
 *   | { kind: 'lesson', id: string, band?: number }
 *   | { kind: 'talk' | 'email', id: string, band?: number }
 *   | { kind: 'episode', pack: string, episode: string }
 *   | { kind: 'framework', id: string }
 *   | { kind: 'feature', id: string, band?: number }} Pointer
 */

/** Expand `f:c04-f03..f06` to its member ids; a plain pointer gives itself. Returns null when the shape is not a Kata-Kata id pointer. */
export function expandRange(ptr) {
  const m = /^([fg]):([cx])(\d\d)-([fg])(\d\d)(?:\.\.[fg]?(\d\d))?$/.exec(ptr);
  if (!m) return null;
  const [, kind, ch, nn, kind2, a, b] = m;
  if (kind !== kind2) return null;
  const from = Number(a);
  const to = b ? Number(b) : from;
  if (to < from) return null;
  const ids = [];
  for (let n = from; n <= to; n++) ids.push(`ms-${ch}${nn}-${kind}${pad(n)}`);
  return { kind, ids, chapter: Number(nn), stage: ch === 'x', from, to };
}

/**
 * What a pointer says it is, or null when it is not a pointer of any kind (the resolver then says so).
 * @param {string} ptr
 * @returns {Pointer | null}
 */
export function parsePointer(ptr) {
  let m;
  if (ptr === 'GAP') return { kind: 'gap' };
  if (ptr.startsWith('#/')) {
    const [route, arg, sub, ...rest] = ptr.slice(2).split('/');
    return { kind: 'route', route, arg, sub, extra: rest.length, rest };
  }
  if (/^[fg]:/.test(ptr)) {
    const r = expandRange(ptr);
    return r ? { kind: r.kind === 'f' ? 'frame' : 'guru', chapter: r.chapter, stage: r.stage, from: r.from, to: r.to, ids: r.ids } : null;
  }
  if ((m = /^x(\d\d)$/.exec(ptr))) return { kind: 'stretch', chapter: Number(m[1]) };
  if ((m = /^focus:([a-z]+(?:-[a-z]+)*)(?:\/([a-z_]+))?(?:@([1-4]))?$/.exec(ptr))) return { kind: 'focus', pack: m[1], ...(m[2] ? { topic: m[2] } : {}), ...(m[3] ? { band: Number(m[3]) } : {}) };
  if ((m = /^lesson:([a-z-]+)(?:@([1-4]))?$/.exec(ptr))) return { kind: 'lesson', id: m[1], ...(m[2] ? { band: Number(m[2]) } : {}) };
  if ((m = /^(talk|email):([a-z-]+)(?:@([1-4]))?$/.exec(ptr))) return { kind: m[1], id: m[2], ...(m[3] ? { band: Number(m[3]) } : {}) };
  if ((m = /^ep:([a-z-]+)\/([a-z_]+)$/.exec(ptr))) return { kind: 'episode', pack: m[1], episode: m[2] };
  if ((m = /^fw:([a-z_]+)$/.exec(ptr))) return { kind: 'framework', id: m[1] };
  if ((m = /^lf:([a-z_]+|\*)(?:@([1-4]))?$/.exec(ptr))) return { kind: 'feature', id: m[1], ...(m[2] ? { band: Number(m[2]) } : {}) };
  return null;
}

/**
 * One pointer on a rung of language `lang`; returns a list of problems (empty when it resolves).
 * `kk` is what Kata-Kata has live (frames, stretch, points, top, nomborParts, kalaParts, kalaEnParts, bandingParts, sambungParts, sifatParts, sifatL2Parts, kalaL2Parts, sambungL2Parts, bandingL2Parts, silapPacks, simpulanSets, imbuhanParts, majmukSets, tahap3Units, chapters; see `loadKataKata`
 * in tools/concepts-check.mjs); `hs` is the pinned Hanashishou index (content/concepts/hanashishou-index.json).
 */
export function resolvePointer(ptr, lang, kk, hs) {
  const bad = (why) => [`${ptr}: ${why}`];
  const onlyMs = () => (lang === 'ms' ? [] : bad('Kata-Kata pointers belong on ms rungs'));
  const onlyEn = () => (lang === 'en' ? [] : bad('lesson, talk and email pointers belong on en rungs (only Hanashishou\'s English ones are indexed)'));

  const p = parsePointer(ptr);
  if (!p) return /^[fg]:/.test(ptr) ? (onlyMs().length ? onlyMs() : bad('not a frame or Guru point id (expected f:cNN-fNN, g:cNN-gNN or a range such as f:cNN-f03..06)')) : bad('unknown pointer shape');
  switch (p.kind) {
    case 'gap':
      return [];
    case 'route': {
      const { route, arg, sub } = p;
      // A screen of the English or the Japanese course (`en/sedia/<chapter>`, `en/latihan/<pack>[/<step>]`), on that language's rungs
      // (Sam, 23 Dec 2026: «Yes, link them»; 24 Dec 2026: «Link them»).
      if (route === 'en' || route === 'ja') {
        const name = route === 'en' ? 'English' : 'Japanese';
        const chapters = kk[`${route}Chapters`];
        const drills = kk[`${route}Drills`];
        if (lang !== route) return bad(`the ${name} course belongs on ${route} rungs`);
        const step = p.rest?.[0];
        if (arg === 'sedia' && sub && chapters?.has(Number(sub)) && !p.extra) return [];
        if (arg === 'latihan' && drills?.has(sub) && p.extra <= 1 && (!step || drills.get(sub).has(step))) return [];
        return bad(`the ${name} course has no page "${[arg, sub, ...(p.rest ?? [])].filter(Boolean).join('/')}" (${route}/sedia/<chapter> or ${route}/latihan/<cNN>[/<step>])`);
      }
      // Tenses & Frequency (`kala/en`, the English side of Sudah & Selalu) belongs on en rungs; every other Kata-Kata route on ms rungs.
      const english = route === 'kala' && arg === 'en';
      const wrong = english ? (lang === 'en' ? [] : bad('Tenses & Frequency pointers (kala/en) belong on en rungs')) : onlyMs();
      if (wrong.length) return wrong;
      // Level 2 is one more segment: <route>/ms/<part>/2 for a drill in L2_NAME (Warna & Saiz, Sudah & Selalu, Sebab & Kalau, Lebih & Paling), for a
      // part that has one.
      const l2Parts = route in L2_NAME ? kk[`${route}L2Parts`] : undefined;
      const level2 = !!l2Parts && p.extra === 1 && p.rest[0] === '2';
      if (p.extra && !level2) return bad('too many segments in the route');
      if (level2 && !l2Parts.has(sub)) return bad(`${L2_NAME[route]} has no Level 2 of "${sub}" (${route}/ms/<part>/2 for ${[...l2Parts.keys()].join(', ')})`);
      if (!kk.top.has(route)) return bad(`no route "${route}" in src/main.ts`);
      if (route === 'nombor' && !(arg && kk.nomborParts.has(arg) && !sub)) return bad(`Nombor & Masa has no part "${arg}"`);
      if (route === 'sedia' && !(arg && kk.chapters.has(Number(arg)) && (!sub || sub === 'x'))) return bad(`no live Kelas chapter ${arg}${sub ? '/' + sub : ''}`);
      if (english && !(sub && kk.kalaEnParts?.has(sub) && !p.extra)) return bad(`Tenses & Frequency has no page "${[arg, sub].filter(Boolean).join('/')}" (kala/en/<part>)`);
      if (route === 'kala' && !english && !(arg === 'ms' && (!sub || kk.kalaParts.has(sub)))) return bad(`Sudah & Selalu has no page "${[arg, sub].filter(Boolean).join('/')}" (kala/ms, kala/ms/<part> or kala/en/<part>)`);
      // Lebih & Paling's «ter» part has only a Level 2 (banding/ms/ter/2).
      if (route === 'banding' && !(arg === 'ms' && (!sub || kk.bandingParts.has(sub) || level2))) return bad(`Lebih & Paling has no page "${[arg, sub].filter(Boolean).join('/')}" (banding/ms or banding/ms/<part>)`);
      if (route === 'sambung' && !(arg === 'ms' && (!sub || kk.sambungParts.has(sub)))) return bad(`Sebab & Kalau has no page "${[arg, sub].filter(Boolean).join('/')}" (sambung/ms or sambung/ms/<part>)`);
      // «abc» is the A·B·C comparison pack inside Warna & Saiz (sifat/ms/abc).
      if (route === 'sifat' && !(arg === 'ms' && (!sub || kk.sifatParts?.has(sub) || (sub === 'abc' && !level2)))) return bad(`Warna & Saiz has no page "${[arg, sub].filter(Boolean).join('/')}" (sifat/ms, sifat/ms/<part> or sifat/ms/abc)`);
      // Jangan Silap! (silap/ms[/<pack>]): the Malay trouble-spot trainers, one pack per slip.
      if (route === 'silap' && !(arg === 'ms' && (!sub || kk.silapPacks?.has(sub)) && !p.extra)) return bad(`Jangan Silap! has no page "${[arg, sub].filter(Boolean).join('/')}" (silap/ms or silap/ms/<pack>)`);
      // Lanjutan (lanjut/simpulan[/<set>], lanjut/imbuhan[/<part>], lanjut/majmuk[/<set>]): the advanced trainers; Malay only, like every route but kala/en.
      // Kata Majmuk added to the ladders on 23 Dec 2026 (Sam left the call to Claude: «2 is your call»).
      if (route === 'lanjut' && !(((arg === 'simpulan' && (!sub || kk.simpulanSets?.has(sub))) || (arg === 'imbuhan' && (!sub || kk.imbuhanParts?.has(sub))) || (arg === 'majmuk' && (!sub || kk.majmukSets?.has(sub)))) && !p.extra)) return bad(`Lanjutan has no page "${[arg, sub].filter(Boolean).join('/')}" (lanjut/simpulan[/<set>], lanjut/imbuhan[/<part>] or lanjut/majmuk[/<set>])`);
      // Tahap 3 (tahap3[/<unit>[/kata|bacaan|laras]]): the Stage 3 units after Lanjutan; Malay only, added with Sam's OK on 22 Dec 2026.
      if (route === 'tahap3' && !((!arg || kk.tahap3Units?.has(arg)) && (!sub || (arg && TAHAP3_PARTS.includes(sub))) && !p.extra)) return bad(`Tahap 3 has no page "${[arg, sub].filter(Boolean).join('/')}" (tahap3, tahap3/<unit> or tahap3/<unit>/${TAHAP3_PARTS.join('|')})`);
      return [];
    }
    case 'frame':
    case 'guru': {
      const wrong = onlyMs();
      if (wrong.length) return wrong;
      const set = p.kind === 'frame' ? kk.frames : kk.points;
      const missing = p.ids.filter((id) => !set.has(id));
      return missing.length ? bad(`no live ${p.kind === 'frame' ? 'frame' : 'Guru point'} ${missing.join(', ')}`) : [];
    }
    case 'stretch': {
      const wrong = onlyMs();
      if (wrong.length) return wrong;
      return kk.stretch.has(`x${pad(p.chapter)}`) ? [] : bad('no live ⚡ stage');
    }
    case 'focus': {
      const f = Object.hasOwn(hs.focus, p.pack) ? hs.focus[p.pack] : undefined;
      if (!f) return bad(`Hanashishou has no Focus pack "${p.pack}"`);
      // A pack practises one language (Malay and Japanese ones on the ladders: Sam, 24 Dec 2026, «Link them»).
      if (f.lang !== lang) return bad(`Focus pack ${p.pack} belongs on ${f.lang} rungs`);
      let bands = f.bands;
      if (p.topic) {
        if (!f.topics[p.topic]) return bad(`Focus pack ${p.pack} has no topic "${p.topic}"`);
        bands = f.topics[p.topic];
      }
      return p.band && !bands.includes(p.band) ? bad(`no band ${p.band} item in ${p.pack}${p.topic ? '/' + p.topic : ''} (bands: ${bands.join(', ')})`) : [];
    }
    case 'lesson': {
      const wrong = onlyEn();
      if (wrong.length) return wrong;
      const bands = hs.lessons[p.id];
      if (!bands) return bad('no such lesson in the pinned Hanashishou');
      return p.band && !bands.includes(p.band) ? bad(`lesson ${p.id} has no band ${p.band} step (bands: ${bands.join(', ')})`) : [];
    }
    case 'talk':
    case 'email': {
      const wrong = onlyEn();
      if (wrong.length) return wrong;
      const band = (p.kind === 'talk' ? hs.talk : hs.emails)[p.id];
      if (band === undefined) return bad(`no such ${p.kind} item in the pinned Hanashishou`);
      return p.band && p.band !== band ? bad(`${p.kind} ${p.id} is band ${band}, not ${p.band}`) : [];
    }
    case 'episode': {
      const ep = hs.episodes[p.pack]?.[p.episode];
      if (!ep) return bad('no such episode in the pinned Hanashishou');
      return lang === 'ms' && ep.ms_chapter === null ? bad('the episode has no Malay course chapter') : [];
    }
    case 'framework':
      return hs.frameworks.includes(p.id) ? [] : bad('no such framework in the pinned Hanashishou');
    case 'feature': {
      const feats = hs.ladder_features[lang];
      if (p.id === '*') {
        if (!p.band) return bad('lf:* needs a band (lf:*@N)');
        return Object.values(feats).some((bands) => bands[p.band]) ? [] : bad(`no ${lang} ladder rung at band ${p.band}`);
      }
      const bands = feats[p.id];
      if (!bands) return bad(`no ${lang} ladder feature "${p.id}" in the pinned Hanashishou`);
      return p.band && !bands[p.band] ? bad(`${lang} feature ${p.id} has no band ${p.band} rung (bands: ${Object.keys(bands).join(', ')})`) : [];
    }
    default:
      return bad('unknown pointer shape');
  }
}
