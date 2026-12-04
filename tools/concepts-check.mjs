// Concept ladders check (content/concepts/concepts.json), run inside `npm run content:check` and by tests/unit/concepts.test.ts.
//
// 1. The file passes content/schema/concepts.schema.json (a rung is a list of pointers or exactly ["GAP"]; never empty).
// 2. Every pointer resolves:
//    - Kata-Kata: `f:cNN-fNN` against the frames of the live Kelas packs (ms-cNN-fNN), `f:xNN-fNN` against a ⚡ pack's frames,
//      `g:cNN-gNN` against the Guru chapter files' grammar points (ms-cNN-gNN), `xNN` against a live ⚡ pack, `#/route` against
//      the router in src/main.ts (and the Nombor & Masa parts in src/core/nombor.ts, the Sudah & Selalu parts in src/core/kala.ts, the Lebih & Paling parts in src/core/banding.ts, the Sebab & Kalau parts in src/core/sambung.ts). `..` ranges resolve member by member.
//    - Hanashishou: against content/concepts/hanashishou-index.json, pinned to one Hanashishou commit (tools/hanashishou-index.mjs).
// 3. Kata-Kata pointers sit on ms rungs only; focus, lesson, talk and email only on en rungs; every English rung has a level_check.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv from 'ajv';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
export const CONCEPTS_PATH = join(ROOT, 'content', 'concepts', 'concepts.json');
export const INDEX_PATH = join(ROOT, 'content', 'concepts', 'hanashishou-index.json');
const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1'];

const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
const pad = (n) => String(n).padStart(2, '0');

/** What Kata-Kata has live: frame ids, ⚡ stage ids, Guru point ids, routes. `packs` are the parsed content packs. */
export function loadKataKata(packs, root = ROOT) {
  const frames = new Set();
  const stretch = new Set();
  for (const p of packs) {
    if (p.status !== 'live') continue;
    if (p.kind === 'stretch') stretch.add(p.id);
    if (p.kind === 'kelas' || p.kind === 'stretch') for (const f of p.frames ?? []) frames.add(f.id);
  }
  const points = new Set();
  const guruDir = join(root, 'content', 'guru', 'ms');
  for (const name of readdirSync(guruDir).filter((n) => /^c\d\d\.json$/.test(n))) {
    const g = readJson(join(guruDir, name));
    if (g.status !== 'live') continue;
    for (const pt of g.grammar?.points ?? []) points.add(pt.id);
  }
  // Routes: the cases of the router in src/main.ts; `nombor` also takes one of its parts, `sedia/N` a chapter with a Kelas pack,
  // `kala/ms` (Sudah & Selalu, Malay only) optionally one of its parts (src/core/kala.ts), `banding/ms` (Lebih & Paling,
  // Malay only) optionally one of its parts (src/core/banding.ts), and `sambung/ms` (Sebab & Kalau, Malay only) optionally one
  // of its parts (src/core/sambung.ts).
  const main = readFileSync(join(root, 'src', 'main.ts'), 'utf8');
  const top = new Set([...main.matchAll(/case '([a-z]+)':/g)].map((m) => m[1]));
  const partsSrc = readFileSync(join(root, 'src', 'core', 'nombor.ts'), 'utf8').match(/export const PARTS: PartId\[\] = \[([^\]]*)\]/);
  const nomborParts = new Set(partsSrc ? [...partsSrc[1].matchAll(/'([a-z]+)'/g)].map((m) => m[1]) : []);
  const kalaSrc = readFileSync(join(root, 'src', 'core', 'kala.ts'), 'utf8').match(/export const KALA_PARTS: KalaPart\[\] = \[([^\]]*)\]/);
  const kalaParts = new Set(kalaSrc ? [...kalaSrc[1].matchAll(/'([a-z]+)'/g)].map((m) => m[1]) : []);
  const chapters = new Set(packs.filter((p) => p.kind === 'kelas' && p.status === 'live').map((p) => p.chapter));
  const bandingSrc = readFileSync(join(root, 'src', 'core', 'banding.ts'), 'utf8').match(/export const BANDING_PARTS: BandingPart\[\] = \[([^\]]*)\]/);
  const bandingParts = new Set(bandingSrc ? [...bandingSrc[1].matchAll(/'([a-z]+)'/g)].map((m) => m[1]) : []);
  const sambungSrc = readFileSync(join(root, 'src', 'core', 'sambung.ts'), 'utf8').match(/export const SAMBUNG_PARTS: SambungPart\[\] = \[([^\]]*)\]/);
  const sambungParts = new Set(sambungSrc ? [...sambungSrc[1].matchAll(/'([a-z]+)'/g)].map((m) => m[1]) : []);
  return { frames, stretch, points, top, nomborParts, kalaParts, bandingParts, sambungParts, chapters };
}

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
  return { kind, ids };
}

/** One pointer on a rung of language `lang`; returns a list of problems (empty when it resolves). */
export function resolvePointer(ptr, lang, kk, hs) {
  const bad = (why) => [`${ptr}: ${why}`];
  const onlyMs = () => (lang === 'ms' ? [] : bad('Kata-Kata pointers belong on ms rungs'));
  const onlyEn = () => (lang === 'en' ? [] : bad('Focus, lesson, talk and email pointers belong on en rungs (Hanashishou Focus and Lesson mode are English only)'));
  let m;

  if (ptr.startsWith('#/')) {
    const [route, arg, sub] = ptr.slice(2).split('/');
    const wrong = onlyMs();
    if (wrong.length) return wrong;
    if (!kk.top.has(route)) return bad(`no route "${route}" in src/main.ts`);
    if (route === 'nombor' && !(arg && kk.nomborParts.has(arg) && !sub)) return bad(`Nombor & Masa has no part "${arg}"`);
    if (route === 'sedia' && !(arg && kk.chapters.has(Number(arg)))) return bad(`no live Kelas chapter ${arg}`);
    if (route === 'kala' && !(arg === 'ms' && (!sub || kk.kalaParts.has(sub)))) return bad(`Sudah & Selalu has no page "${[arg, sub].filter(Boolean).join('/')}" (kala/ms or kala/ms/<part>)`);
    if (route === 'banding' && !(arg === 'ms' && (!sub || kk.bandingParts.has(sub)))) return bad(`Lebih & Paling has no page "${[arg, sub].filter(Boolean).join('/')}" (banding/ms or banding/ms/<part>)`);
    if (route === 'sambung' && !(arg === 'ms' && (!sub || kk.sambungParts.has(sub)))) return bad(`Sebab & Kalau has no page "${[arg, sub].filter(Boolean).join('/')}" (sambung/ms or sambung/ms/<part>)`);
    return [];
  }
  if (/^[fg]:/.test(ptr)) {
    const wrong = onlyMs();
    if (wrong.length) return wrong;
    const r = expandRange(ptr);
    if (!r) return bad('not a frame or Guru point id (expected f:cNN-fNN, g:cNN-gNN or a range such as f:cNN-f03..06)');
    const set = r.kind === 'f' ? kk.frames : kk.points;
    const missing = r.ids.filter((id) => !set.has(id));
    return missing.length ? bad(`no live ${r.kind === 'f' ? 'frame' : 'Guru point'} ${missing.join(', ')}`) : [];
  }
  if ((m = /^x(\d\d)$/.exec(ptr))) {
    const wrong = onlyMs();
    if (wrong.length) return wrong;
    return kk.stretch.has(`x${m[1]}`) ? [] : bad('no live ⚡ stage');
  }
  if ((m = /^focus:([a-z]+)(?:\/([a-z_]+))?(?:@([1-4]))?$/.exec(ptr))) {
    const wrong = onlyEn();
    if (wrong.length) return wrong;
    const [, pack, topic, band] = m;
    const f = hs.focus[pack];
    if (!f) return bad(`Hanashishou has no Focus pack "${pack}"`);
    let bands = f.bands;
    if (topic) {
      if (!f.topics[topic]) return bad(`Focus pack ${pack} has no topic "${topic}"`);
      bands = f.topics[topic];
    }
    return band && !bands.includes(Number(band)) ? bad(`no band ${band} item in ${pack}${topic ? '/' + topic : ''} (bands: ${bands.join(', ')})`) : [];
  }
  if ((m = /^lesson:([a-z-]+)(?:@([1-4]))?$/.exec(ptr))) {
    const wrong = onlyEn();
    if (wrong.length) return wrong;
    const bands = hs.lessons[m[1]];
    if (!bands) return bad('no such lesson in the pinned Hanashishou');
    return m[2] && !bands.includes(Number(m[2])) ? bad(`lesson ${m[1]} has no band ${m[2]} step (bands: ${bands.join(', ')})`) : [];
  }
  if ((m = /^(talk|email):([a-z-]+)(?:@([1-4]))?$/.exec(ptr))) {
    const wrong = onlyEn();
    if (wrong.length) return wrong;
    const band = (m[1] === 'talk' ? hs.talk : hs.emails)[m[2]];
    if (band === undefined) return bad(`no such ${m[1]} item in the pinned Hanashishou`);
    return m[3] && Number(m[3]) !== band ? bad(`${m[1]} ${m[2]} is band ${band}, not ${m[3]}`) : [];
  }
  if ((m = /^ep:([a-z-]+)\/([a-z_]+)$/.exec(ptr))) {
    const ep = hs.episodes[m[1]]?.[m[2]];
    if (!ep) return bad('no such episode in the pinned Hanashishou');
    return lang === 'ms' && ep.ms_chapter === null ? bad('the episode has no Malay course chapter') : [];
  }
  if ((m = /^fw:([a-z_]+)$/.exec(ptr))) return hs.frameworks.includes(m[1]) ? [] : bad('no such framework in the pinned Hanashishou');
  if ((m = /^lf:([a-z_]+|\*)(?:@([1-4]))?$/.exec(ptr))) {
    const feats = hs.ladder_features[lang];
    if (m[1] === '*') {
      if (!m[2]) return bad('lf:* needs a band (lf:*@N)');
      return Object.values(feats).some((bands) => bands[m[2]]) ? [] : bad(`no ${lang} ladder rung at band ${m[2]}`);
    }
    const bands = feats[m[1]];
    if (!bands) return bad(`no ${lang} ladder feature "${m[1]}" in the pinned Hanashishou`);
    return m[2] && !bands[m[2]] ? bad(`${lang} feature ${m[1]} has no band ${m[2]} rung (bands: ${Object.keys(bands).join(', ')})`) : [];
  }
  return bad('unknown pointer shape');
}

/** Every problem in concepts.json (and its Hanashishou index) as a list of strings; `packs` are the parsed content packs. */
export function checkConcepts(packs, root = ROOT) {
  const errors = [];
  const file = 'content/concepts/concepts.json';
  let doc, hs;
  try {
    doc = readJson(join(root, 'content', 'concepts', 'concepts.json'));
    hs = readJson(join(root, 'content', 'concepts', 'hanashishou-index.json'));
  } catch (e) {
    return [`${file}: cannot read concepts.json or hanashishou-index.json (${e.message})`];
  }
  const validate = new Ajv({ allErrors: true }).compile(readJson(join(root, 'content', 'schema', 'concepts.schema.json')));
  if (!validate(doc)) return validate.errors.map((e) => `${file}: schema ${e.instancePath || '/'} ${e.message}`);

  if (hs.schema !== 'katakata.hanashishou-index/1') errors.push('hanashishou-index.json: unknown schema');
  if (!/^[0-9a-f]{40}$/.test(hs.commit ?? '') || hs.source !== `hanashishou@${hs.commit}`) errors.push('hanashishou-index.json: the pin must be the full commit (source "hanashishou@<40 hex>")');

  const kk = loadKataKata(packs, root);
  const ids = new Set();
  for (const c of doc.concepts) {
    if (ids.has(c.id)) errors.push(`${file}: duplicate concept ${c.id}`);
    ids.add(c.id);
    for (const lang of Object.keys(c.rungs)) if (!c.langs.includes(lang)) errors.push(`${c.id}: rungs.${lang} but langs is ${c.langs.join(', ')}`);
    for (const lang of c.langs) {
      if (!c.rungs[lang]) {
        errors.push(`${c.id}: langs lists ${lang} but there is no rungs.${lang}`);
        continue;
      }
      for (const lv of LEVELS) {
        const rung = c.rungs[lang][lv];
        if (rung.includes('GAP') && rung.length > 1) errors.push(`${c.id} ${lang} ${lv}: GAP must stand alone (a rung with pointers is not a gap; say the gap in notes)`);
        for (const ptr of rung) {
          if (ptr === 'GAP') continue;
          for (const p of resolvePointer(ptr, lang, kk, hs)) errors.push(`${c.id} ${lang} ${lv}: ${p}`);
        }
      }
    }
    // English levels come from Hanashishou's bands and are unchecked against the English Grammar Profile: say so on every rung.
    if (c.langs.includes('en') && !c.level_check?.en) errors.push(`${c.id}: every English rung needs a level_check`);
    if (!c.langs.includes('en') && c.level_check) errors.push(`${c.id}: level_check without English rungs`);
  }
  return errors;
}

/** Pointer and GAP counts per concept and language (for the PR report and the docs); a range counts once. */
export function conceptStats(doc) {
  return doc.concepts.map((c) => ({
    id: c.id,
    langs: Object.fromEntries(
      c.langs.map((lang) => {
        const rungs = LEVELS.map((lv) => c.rungs[lang][lv]);
        const gaps = rungs.filter((r) => r.length === 1 && r[0] === 'GAP').length;
        const pointers = rungs.filter((r) => !(r.length === 1 && r[0] === 'GAP')).reduce((n, r) => n + r.length, 0);
        return [lang, { pointers, gaps }];
      }),
    ),
  }));
}
