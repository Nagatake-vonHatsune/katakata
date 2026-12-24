// Concept ladders check (content/concepts/concepts.json), run inside `npm run content:check` and by tests/unit/concepts.test.ts.
//
// 1. The file passes content/schema/concepts.schema.json (a rung is a list of pointers or exactly ["GAP"]; never empty).
// 2. Every pointer resolves:
//    - Kata-Kata: `f:cNN-fNN` against the frames of the live Kelas packs (ms-cNN-fNN), `f:xNN-fNN` against a ⚡ pack's frames,
//      `g:cNN-gNN` against the Guru chapter files' grammar points (ms-cNN-gNN), `xNN` against a live ⚡ pack, `#/route` against
//      the router in src/main.ts (and the Nombor & Masa parts in src/core/nombor.ts, the Sudah & Selalu parts in src/core/kala.ts, the Lebih & Paling parts in src/core/banding.ts, the Sebab & Kalau parts in src/core/sambung.ts, the Warna & Saiz parts in src/core/sifat.ts). `..` ranges resolve member by member.
//      (the resolver itself is src/core/pointers.mjs, shared with the #/konsep screens).
//    - Hanashishou: against content/concepts/hanashishou-index.json, pinned to one Hanashishou commit (tools/hanashishou-index.mjs).
// 3. Kata-Kata pointers sit on ms rungs only, but for Tenses & Frequency (kala/en) and the English and Japanese courses (en/… and ja/…, each on its own language's rungs); a Focus pack on the rungs of the language it practises; lesson, talk and email only on en rungs; every English rung has a level_check.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv from 'ajv';
import { expandRange, LEVELS, resolvePointer } from '../src/core/pointers.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
export const CONCEPTS_PATH = join(ROOT, 'content', 'concepts', 'concepts.json');
export const INDEX_PATH = join(ROOT, 'content', 'concepts', 'hanashishou-index.json');
// The pointer grammar, parser and resolver are one pure module shared with the #/konsep screens (src/core/pointers.mjs); re-exported here for the tests.
export { expandRange, resolvePointer };

const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));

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
  // Malay only) optionally one of its parts (src/core/banding.ts), `sambung/ms` (Sebab & Kalau, Malay only) optionally one
  // of its parts (src/core/sambung.ts), `sifat/ms` (Warna & Saiz, Malay only) optionally one of its parts (src/core/sifat.ts), `silap/ms` (Jangan Silap!, Malay only) optionally one of its packs (src/core/silap.ts), and `lanjut/simpulan`, `lanjut/imbuhan` or `lanjut/majmuk` (Lanjutan, Malay only) optionally one of its sets or parts (src/core/simpulan.ts, src/core/imbuhan.ts, src/core/majmuk.ts).
  const main = readFileSync(join(root, 'src', 'main.ts'), 'utf8');
  const top = new Set([...main.matchAll(/case '([a-z][a-z0-9]*)':/g)].map((m) => m[1]));
  const partsSrc = readFileSync(join(root, 'src', 'core', 'nombor.ts'), 'utf8').match(/export const PARTS: PartId\[\] = \[([^\]]*)\]/);
  const nomborParts = new Set(partsSrc ? [...partsSrc[1].matchAll(/'([a-z]+)'/g)].map((m) => m[1]) : []);
  const kalaSrc = readFileSync(join(root, 'src', 'core', 'kala.ts'), 'utf8').match(/export const KALA_PARTS: KalaPart\[\] = \[([^\]]*)\]/);
  const kalaParts = new Set(kalaSrc ? [...kalaSrc[1].matchAll(/'([a-z]+)'/g)].map((m) => m[1]) : []);
  // Tenses & Frequency (kala/en/<part>, English, on en rungs): the parts in EN_PARTS of src/core/kala-en.ts.
  const kalaEnSrc = readFileSync(join(root, 'src', 'core', 'kala-en.ts'), 'utf8').match(/export const EN_PARTS: EnPart\[\] = \[([^\]]*)\]/);
  const kalaEnParts = new Set(kalaEnSrc ? [...kalaEnSrc[1].matchAll(/'([a-z]+)'/g)].map((m) => m[1]) : []);
  const chapters = new Set(packs.filter((p) => p.kind === 'kelas' && p.status === 'live').map((p) => p.chapter));
  // The English and Japanese courses (en/sedia/<chapter>, en/latihan/<cNN>[/<step>]): their live chapters and the steps of their live drills.
  const courseOf = (lang, dir) => {
    const at = join(root, 'content', lang, dir);
    return existsSync(at) ? readdirSync(at).filter((n) => /^c\d\d\.json$/.test(n)).map((n) => readJson(join(at, n))).filter((x) => x.status === 'live') : [];
  };
  const chaptersOf = (lang) => new Set(courseOf(lang, 'kelas').map((x) => x.chapter));
  const drillsOf = (lang) => new Map(courseOf(lang, 'latihan').map((x) => [x.id, new Set(x.steps.map((s) => s.id))]));
  const [enChapters, jaChapters] = ['en', 'ja'].map(chaptersOf);
  const [enDrills, jaDrills] = ['en', 'ja'].map(drillsOf);
  const bandingSrc = readFileSync(join(root, 'src', 'core', 'banding.ts'), 'utf8').match(/export const BANDING_PARTS: BandingPart\[\] = \[([^\]]*)\]/);
  const bandingParts = new Set(bandingSrc ? [...bandingSrc[1].matchAll(/'([a-z]+)'/g)].map((m) => m[1]) : []);
  const sambungSrc = readFileSync(join(root, 'src', 'core', 'sambung.ts'), 'utf8').match(/export const SAMBUNG_PARTS: SambungPart\[\] = \[([^\]]*)\]/);
  const sambungParts = new Set(sambungSrc ? [...sambungSrc[1].matchAll(/'([a-z]+)'/g)].map((m) => m[1]) : []);
  const sifatSrc = readFileSync(join(root, 'src', 'core', 'sifat.ts'), 'utf8').match(/export const SIFAT_PARTS: SifatPart\[\] = \[([^\]]*)\]/);
  const sifatParts = new Set(sifatSrc ? [...sifatSrc[1].matchAll(/'([a-z]+)'/g)].map((m) => m[1]) : []);
  // Jangan Silap! (silap/ms[/<pack>]): the packs in SILAP_PACKS of src/core/silap.ts.
  const silapSrc = readFileSync(join(root, 'src', 'core', 'silap.ts'), 'utf8').match(/export const SILAP_PACKS: SilapPackId\[\] = \[([^\]]*)\]/);
  const silapPacks = new Set(silapSrc ? [...silapSrc[1].matchAll(/'([a-z]+)'/g)].map((m) => m[1]) : []);
  // Lanjutan (lanjut/simpulan[/<set>], lanjut/imbuhan[/<part>]): SIMPULAN_SETS of src/core/simpulan.ts, IMB_PARTS of src/core/imbuhan.ts.
  const simpSrc = readFileSync(join(root, 'src', 'core', 'simpulan.ts'), 'utf8').match(/export const SIMPULAN_SETS: SimpulanSet\[\] = \[([^\]]*)\]/);
  const simpulanSets = new Set(simpSrc ? [...simpSrc[1].matchAll(/'([a-z]+)'/g)].map((m) => m[1]) : []);
  const imbSrc = readFileSync(join(root, 'src', 'core', 'imbuhan.ts'), 'utf8').match(/export const IMB_PARTS: ImbPart\[\] = \[([^\]]*)\]/);
  const imbuhanParts = new Set(imbSrc ? [...imbSrc[1].matchAll(/'([A-Za-z]+)'/g)].map((m) => m[1]) : []);
  // Kata Majmuk (lanjut/majmuk/<set>): MAJMUK_SETS of src/core/majmuk.ts.
  const majSrc = readFileSync(join(root, 'src', 'core', 'majmuk.ts'), 'utf8').match(/export const MAJMUK_SETS: MajmukSet\[\] = \[([^\]]*)\]/);
  const majmukSets = new Set(majSrc ? [...majSrc[1].matchAll(/'([a-z]+)'/g)].map((m) => m[1]) : []);
  // Tahap 3 (tahap3/<unit>[/<part>]): the unit numbers of content/tahap3/b*.json.
  const t3Dir = join(root, 'content', 'tahap3');
  const tahap3Units = new Set(readdirSync(t3Dir).filter((n) => /^b\d\d\.json$/.test(n)).map((n) => String(readJson(join(t3Dir, n)).unit)));
  // Level 2 pages (<drill>/ms/<part>/2: Warna & Saiz, Sudah & Selalu): the parts in each drill's L2_PART_CHAPTER, each with the
  // chapter its Level 2 opens at.
  const l2Of = (file) => {
    const src = readFileSync(join(root, 'src', 'core', file), 'utf8').match(/export const L2_PART_CHAPTER[^=]*= \{([^}]*)\}/);
    return new Map(src ? [...src[1].matchAll(/([a-z]+): (\d+)/g)].map((m) => [m[1], Number(m[2])]) : []);
  };
  const sifatL2Parts = l2Of('sifat.ts');
  const kalaL2Parts = l2Of('kala.ts');
  const sambungL2Parts = l2Of('sambung2.ts');
  const bandingL2Parts = l2Of('banding2.ts');
  return { enChapters, enDrills, jaChapters, jaDrills, frames, stretch, points, top, nomborParts, kalaParts, kalaEnParts, bandingParts, sambungParts, sifatParts, sifatL2Parts, kalaL2Parts, sambungL2Parts, bandingL2Parts, silapPacks, simpulanSets, imbuhanParts, majmukSets, tahap3Units, chapters };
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
    // English levels come from Hanashishou's bands and are unchecked against the English Grammar Profile; Japanese ones against the JF Standard: say so on every rung.
    for (const [lang, name] of [['en', 'English'], ['ja', 'Japanese']]) if (c.langs.includes(lang) !== !!c.level_check?.[lang]) errors.push(`${c.id}: every ${name} rung needs a level_check, and only those`);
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
