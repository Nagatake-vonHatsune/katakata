// Stage-aware Malay checks: affix gates, whole words, look-alike roots, register pairs, particles, disallowed forms.
//
// Kata-Kata owns this checker and its rules (Sam, 30 Nov 2026). It began as a JavaScript port of Cikgu Sensai's
// `language_checks.py` Checker (rules commit 7e436f3); Cikgu Sensai is frozen and its Python checker is retired,
// so this file is the only checker.
//
// The rules are data, edited here: content/rules/stage-rules.json (rules), stage-rules-fixtures.json (the cases
// tests/unit/stage-rules.test.ts runs), malay-roots.json (Sam's look-alike roots, equal to
// lookalike_roots.sam_local) and malay-proper-nouns.json. content/rules/SOURCE.json records the origin. A rule
// change needs Sam's approval and a fixture; never edit a rule to make content pass.
// `ruleProblems()` below keeps the rule data consistent with the ledger (npm run content:check, unit tests).
//
// Data it reads:
// - the ledger is Kata-Kata's snapshot (content/ledger/malay-ledger.csv);
// - the "pinned chapter files" are Kata-Kata's own Kelas packs (content/ms/kelas/cNN.json);
// - there is no mentions file (Kata-Kata has no ‹…› mention spans); callers may pass one.

import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));

const PROPER = new Set('a b c d emi farah osaka jepun pj shah alam kl sentral seni aki mei qr rm am pm'.split(' '));
// Token that stands for a capitalised place name made with «Pasar» (Pasar Seni); never vocabulary. The lower-case common nouns «pasar»,
// «pasar raya» and «pasar malam» are ordinary words that need ledger rows (Sam, 17 Nov 2026; the Python pasar_names).
const NAME = '\0name';
const NUMBERS = new Set('sifar kosong satu dua tiga empat lima enam tujuh lapan sembilan sepuluh sebelas belas puluh ratus ribu juta'.split(' '));
const CHUNK_TAGS = new Set(['chunk', 'chunk*', 'lex']);
const TAG_FAMILY = { 'ber-': 'ber-', 'meN-': 'meN-', '-kan': '-kan', '-i': '-i', 'ter-': 'ter-', 'di-': 'di-' };
const PLACE_NOTE = /(?:moved from|reviewed in|reused|was|waits for)\s+Ch\s*\d+/gi;
const UNPREFIX = [
  ['menge', ['']], ['meny', ['s']], ['meng', ['', 'k']], ['mem', ['', 'p']], ['men', ['', 't']], ['me', ['']],
  ['di', ['']], ['ber', ['']], ['be', ['']], ['ter', ['']],
];

export function tokens(s) {
  return (s ?? '').toLowerCase().match(/[a-z]+(?:[-'][a-z]+)*/g) ?? [];
}
export const norm = (s) => tokens(s).join(' ');
/** Indexes of the tokens of a capitalised «Pasar …» place name: «Pasar» with a capital followed by one or more capitalised words. */
export function pasarNames(text) {
  const raw = (text ?? '').match(/[A-Za-z]+(?:[-'][A-Za-z]+)*/g) ?? [];
  const low = tokens(text);
  const out = new Set();
  if (raw.length !== low.length) return out;
  const cap = (w) => w[0] !== w[0].toLowerCase();
  for (let i = 0; i < raw.length - 1; ) {
    if (low[i] === 'pasar' && cap(raw[i]) && cap(raw[i + 1])) {
      let j = i + 1;
      while (j < raw.length && cap(raw[j])) j++;
      for (let k = i; k < j; k++) out.add(k);
      i = j;
    } else i++;
  }
  return out;
}
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const wordRe = (phrase) => new RegExp(`(?<!\\w)${esc(phrase)}(?!\\w)`);
const key = (unit, check, term) => [unit, check, term].join('|');

/** Chapter from the ledger place column only; notes and retired rows never place a row. */
export function placedChapter(place) {
  if (place.trim().toLowerCase().startsWith('retired')) return null;
  const found = [...place.replace(PLACE_NOTE, '').matchAll(/Ch\s*(\d+)/g)].map((m) => Number(m[1]));
  return found.length ? Math.min(...found) : null;
}

/**
 * True when the chapter that places the row is written «ChN (extension)» (a core «ChN» at the same chapter wins).
 * Rules commit fc7dec4 (stage-rules.json, format.extension_rows); the Python is_extension_place.
 */
export function isExtensionPlace(place) {
  if (place.trim().toLowerCase().startsWith('retired')) return false;
  const found = [...place.replace(PLACE_NOTE, '').matchAll(/Ch\s*(\d+)(\s*\(extension\))?/gi)].map((m) => [Number(m[1]), Boolean(m[2])]);
  if (!found.length) return false;
  found.sort((a, b) => a[0] - b[0] || Number(a[1]) - Number(b[1]));
  return found[0][1];
}

/** Minimal RFC 4180 CSV reader (quoted fields, doubled quotes, CRLF). Returns objects keyed by the header. */
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(field); field = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(field); rows.push(row); row = []; field = '';
    } else field += ch;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  const [header, ...body] = rows.filter((r) => r.length > 1 || r[0]);
  return body.map((r) => Object.fromEntries(header.map((h, i) => [h, r[i] ?? ''])));
}

export function loadRules(dir = join(ROOT, 'content', 'rules')) {
  return {
    rules: readJson(join(dir, 'stage-rules.json')),
    names: readJson(join(dir, 'malay-proper-nouns.json')).names,
  };
}

export function loadLedger(file = join(ROOT, 'content', 'ledger', 'malay-ledger.csv')) {
  return parseCsv(readFileSync(file, 'utf8'));
}

/** Kata-Kata's Kelas packs, as {chapter, cards}. */
export function loadKelas(dir = join(ROOT, 'content', 'ms', 'kelas')) {
  return readdirSync(dir)
    .filter((f) => /^c\d\d\.json$/.test(f))
    .sort()
    .map((f) => ({ chapter: Number(f.slice(1, 3)), cards: readJson(join(dir, f)).cards }));
}

export class Checker {
  /**
   * extension (rules commit fc7dec4, format.extension_rows): false (default) is the core view, where a «ChN (extension)» row counts as
   * no row; true is the shared extension view (every extension row placed at its chapter), as Cikgu Sensai's Checker(extension=True);
   * a number N is Kata-Kata's own view for the ⚡ stage of chapter N: only «ChN (extension)» rows are placed, every other chapter's
   * extension rows count as no row (design note section 5: a ⚡ pack uses its own extension words only).
   * extraRows: ledger-shaped rows added for one fixture case only (the fixtures' ledger_rows key).
   * @param {{rules?: any, names?: string[], ledger?: any[], kelas?: {chapter:number,cards:any[]}[], mentions?: Record<string,string>, extension?: boolean|number, extraRows?: any[]}} [opts]
   */
  constructor(opts = {}) {
    const loaded = opts.rules ? { rules: opts.rules, names: opts.names ?? [] } : loadRules();
    const rules = loaded.rules;
    const baseLedger = opts.ledger ?? loadLedger();
    const kelas = opts.kelas ?? loadKelas();
    this.extension = opts.extension ?? false;
    this._extra = opts.extraRows ?? [];
    this._opts = { rules, names: loaded.names, ledger: baseLedger, kelas };
    /** @type {Map<string, Checker>} */
    this._views = new Map();
    const blank = Object.fromEntries(Object.keys(baseLedger[0] ?? {}).map((k) => [k, '']));
    const ledger = [...baseLedger, ...this._extra.map((r) => ({ ...blank, 'Review status': 'Draft', 'Affix tag': 'root', ...r }))];
    /** @type {Map<string, any[]>} */
    this.entries = new Map();
    /** @type {Map<string, any[]>} */
    this.cards = new Map();
    /** @type {Array<[string, number]>} */
    this.chunks = [];
    const push = (m, k, v) => (m.has(k) ? m.get(k).push(v) : m.set(k, [v]));
    for (const r of ledger) {
      const row = { ...r, _chapter: placedChapter(r['Kata-Kata place']), _extension: isExtensionPlace(r['Kata-Kata place']) };
      // Core view: an extension row gets no chapter (so the rows-with-no-chapter rule applies unchanged). Kata-Kata's ⚡ view for
      // chapter N keeps only that chapter's extension rows.
      if (row._extension && (this.extension === false || (typeof this.extension === 'number' && row._chapter !== this.extension))) row._chapter = null;
      for (const form of row.Malay.replace(/\([^)]*\)/g, '').split('/')) if (norm(form)) push(this.entries, norm(form), row);
    }
    for (const { chapter, cards } of kelas) {
      for (const c of cards) {
        for (const v of c.term.split(' / ')) {
          push(this.cards, norm(v), c);
          if (CHUNK_TAGS.has(c.affix_tag) || c.recognise_only) this.chunks.push([norm(v), chapter]);
        }
      }
    }
    const ledgerChunks = new Set();
    for (const [t, rows] of this.entries)
      for (const r of rows)
        if (CHUNK_TAGS.has(r['Affix tag']) && r._chapter !== null && r['Review status'] !== 'Retired') ledgerChunks.add(`${r._chapter}\u0000${t}`);
    for (const k of ledgerChunks) {
      const [ch, t] = k.split('\u0000');
      this.chunks.push([t, Number(ch)]);
    }
    this.gates = Object.fromEntries(rules.affix_gates.map((g) => [g.family, g.chapter]));
    this.disallowed = { ...rules.disallowed_forms };
    this.pairs = rules.register_pairs.map((p) => [p.spoken, p.standard, p.from_chapter, p.except ?? []]);
    this.particles = rules.particles.map((p) => p.form);
    this.notParticle = new Set(rules.particles.flatMap((p) => p.not_particle ?? []));
    this.wholeWords = rules.whole_words.map((w) => [w.form, w.chapter]);
    this.superlatives = new Set(rules.ter_superlatives);
    // Productive se- and ter- senses and the chapter Guru first teaches each (stage-rules.json, affix_senses); chapter null = not taught.
    this.senseList = rules.affix_senses ?? [];
    this.timeBases = new Set(this.senseList.find((x) => x.sense === 'se- + time noun')?.bases ?? []);
    const look = rules.lookalike_roots;
    this.roots = new Set([...look.kata_kata_allow_list.split(/\s+/).filter(Boolean), ...look.sam_local]);
    this.mentions = Object.fromEntries(Object.entries(opts.mentions ?? {}).map(([k, v]) => [norm(k), v]));
    this.proper = new Set([...PROPER, NAME, ...loaded.names.flatMap((n) => tokens(n))]);
    this.maxlen = Math.max(...[...this.entries.keys()].map((t) => t.split(' ').length));
    // Rows and chapters (Cikgu Sensai step 6c-1, rules commit 909596e): only a form with at least one row that has a chapter can be a
    // whole word, a root or a base. A live row with no chapter (a Jambatan row) is no root; in a unit with a chapter it counts as no row.
    this.placed = new Set([...this.entries].filter(([, rows]) => rows.some((r) => r._chapter !== null)).map(([t]) => t));
    this.known = new Set([...this.placed, ...this.cards.keys(), ...this.roots]);
    // The bare and di- forms of a taught meN- verb (stage-rules.json, object_voice; Sam, 29 Dec 2026): bare form -> its meN- rows' [term, chapter].
    this.voiceFrom = rules.object_voice?.from_chapter ?? Infinity;
    this.voice = new Map();
    for (const [t, rows] of this.entries)
      for (const r of rows) {
        const bare = r._chapter !== null && r['Review status'] !== 'Retired' ? this.bareForm(t, r) : null;
        if (bare) this.voice.set(bare, [...(this.voice.get(bare) ?? []), [t, r._chapter]]);
      }
  }

  /**
   * The bare form of a meN- verb's ledger row: the verb without its prefix, with its -kan or -i («menyelesaikan» -> «selesaikan», «menulis» -> «tulis»,
   * «memperbaharui» -> «perbaharui»). Read from the row's own root, so a spelling that could come from two roots is never guessed. Null for any other row.
   * A two-word verb changes in its first word only: «mengitar semula» -> «kitar semula» (Sam, 29 Dec 2026: «Yes, keep it in step»).
   */
  bareForm(term, row) {
    const [verb, ...rest] = term.split(' ');
    if (rest.length) {
      if (rest.length > 1 || !/^(chunk|meN-)/.test(row['Affix tag']) || !/verb/.test(row.POS ?? '')) return null;
      const bare = this.bareForm(verb, { ...row, 'Affix tag': 'meN-' });
      return bare && `${bare} ${rest[0]}`;
    }
    if (!/^meN-(\s|$)/.test(row['Affix tag'])) return null;
    const root = norm(row['Root (KD4)'] ?? '');
    if (root.length < 3) return null;
    const cut = [...this.bases(term)].filter((b) => b !== term);
    if (root.startsWith('f') && term.startsWith('mem')) cut.push(`f${term.slice(3)}`); // memahami (faham) -> fahami
    return cut.find((b) => b.startsWith(root)) ?? cut.find((b) => b.startsWith(`per${root}`)) ?? null;
  }

  /** The meN- verb whose bare form this is, when the verb is placed at or before the chapter and the chapter teaches the pattern; else null. */
  voiceBase(w, ch) {
    return ch >= this.voiceFrom ? (this.voice.get(w)?.find(([, at]) => at <= ch)?.[0] ?? null) : null;
  }

  /** The two-word meN- verb that «dikitar semula» or «kitar semula» is a form of, when it has no usable row of its own; else null. */
  voicePhrase(term, ch) {
    if (ch === null || !/^[^ ]+ [^ ]+$/.test(term) || this.placedBy(term, ch)) return null;
    return this.voiceBase(term, ch) ?? (term.startsWith('di') ? this.voiceBase(term.slice(2), ch) : null);
  }

  /**
   * The checker view for one segment: the extension view for extension content (segment key `extension`: true, or a chapter number
   * for Kata-Kata's own-chapter view), the core view otherwise. Views share the caller's mentions.
   */
  view(segment, fallback = false) {
    const ext = segment.extension ?? fallback;
    if (!ext || ext === this.extension) return this;
    const k = String(ext);
    if (!this._views.has(k)) this._views.set(k, new Checker({ ...this._opts, extension: ext, extraRows: this._extra }));
    const v = this._views.get(k);
    v.mentions = this.mentions;
    return v;
  }

  /** A live row with no chapter (Jambatan or bridge-batch row). Retired rows are not live. */
  static unplaced(row) { return row._chapter === null && row['Review status'] !== 'Retired'; }
  /** Ledger rows that count for a term in a unit: in a unit with a chapter an unplaced live row is no row at all. */
  rowsFor(term, ch) {
    const rows = this.rowsOf(term);
    return ch === null ? rows : rows.filter((r) => !Checker.unplaced(r));
  }

  rowsOf(t) { return this.entries.get(t) ?? []; }
  cardsOf(t) { return this.cards.get(t) ?? []; }

  compositional(term, parts) {
    return this.rowsOf(term).every((r) => r._chapter === null) && parts.every((t) => this.entries.has(t));
  }
  knownBy(term, ch) { return this.rowsOf(term).some((r) => r._chapter !== null && r._chapter <= ch); }
  isAdj(t) { return this.cardsOf(t).some((c) => c.pos === 'adj'); }
  isVerb(t) { return this.cardsOf(t).some((c) => c.pos === 'v'); }

  /** True when the form has a live ledger row of its own with a chapter in this view (an extension row counts only in an extension view). */
  ownRow(w) { return this.rowsOf(w).some((r) => r._chapter !== null && r['Review status'] !== 'Retired'); }
  /** A counter (penjodoh bilangan): a Kelas card or a ledger row of that part of speech. */
  isCounter(t) {
    return this.cardsOf(t).some((c) => c.pos === 'counter') ||
      this.rowsOf(t).some((r) => r._chapter !== null && ['counter', 'classifier'].includes(r.POS));
  }
  /** The chapter Guru first teaches a se- / ter- sense; null when it teaches none (whole words only). */
  senseFrom(sense) {
    const e = this.senseList.find((x) => x.sense === sense);
    return e && typeof e.chapter === 'number' ? e.chapter : null;
  }

  /**
   * A form read as se- or ter- + a known base (Sam, 9 Dec 2026, Journal 340; refined 10 Dec, Journal 342): which sense it would be and the chapter
   * Guru first teaches that sense (`from`; null = not taught, so only a ledger row of its own, at its own chapter, can make the form legal).
   * The caller decides whether the form's own row has been reached (`derivation` stops at a row placed at or before the chapter; the affix check
   * below skips a form with any row). A ter- + verb form is the accident family, gated in `families()`, not here.
   * @returns {{sense: string, base: string, from: number|null}|null}
   */
  affixSense(w) {
    if (w.startsWith('se') && w.length > 3) {
      const base = w.slice(2);
      if (!this.isBase(base)) return null;
      if (this.isCounter(base)) return { sense: 'se- counter', base, from: this.senseFrom('se- counter') };
      if (this.timeBases.has(base)) return { sense: 'se- + time noun', base, from: this.senseFrom('se- + time noun') };
      if (this.isAdj(base)) return { sense: 'se- equative', base, from: this.senseFrom('se- equative') };
      return { sense: 'se- + other word', base, from: null };
    }
    if (w.startsWith('ter') && w.length > 5) {
      const base = w.slice(3);
      if (this.superlatives.has(w)) return { sense: 'ter- superlative (listed)', base, from: this.gates['ter- superlative'] };
      if (this.isBase(base) && this.isAdj(base)) return { sense: 'ter- superlative', base, from: this.senseFrom('ter- superlative') };
    }
    return null;
  }

  /** Productive Stage 1 forms only after their rule; the root is checked separately. Returns [base, rule] or null. */
  derivation(w, ch) {
    if (ch === null) return null;
    // Whole word from its own row's chapter (Rule 1: biasanya, akhirnya, terlalu are never split once their row is reached). Before that chapter a form
    // with a row of its own passes only if it splits into an affix sense already taught plus a root already placed (Sam, 10 Dec 2026, Journal 342):
    // disemak (practice-pool row, Ch18) is di- (chapter 9) + semak in chapter 11, but semasa (Ch14) is not se- + masa in chapter 13, because Guru
    // teaches no se- + time noun. se- and ter- go through the affix_senses table below; every other affix through its gate in affix_gates.
    if (this.placedBy(w, ch)) return null;
    // Full reduplication X-X (kesan-kesan, buku-buku) is read as placed where X is placed; a form with a ledger row of its own
    // (kanak-kanak, malam-malam, pagi-pagi, sama-sama) keeps that row and chapter: its own row always wins (Sam, 17 Nov 2026).
    const rd = /^([a-z]+)-([a-z]+)$/.exec(w);
    if (rd && rd[1] === rd[2] && !this.entries.has(w) && this.placed.has(rd[1])) return [rd[1], 'reduplication'];
    const g = this.gates;
    if (w.startsWith('ke') && NUMBERS.has(w.slice(2)) && ch >= g['ke- ordinal']) return [w.slice(2), 'ke- ordinal'];
    if (w.endsWith('nya') && w.length > 4 && ch >= g['-nya'] && (this.placed.has(w.slice(0, -3)) || this.cards.has(w.slice(0, -3)) || (w === 'ceritanya' && !this.entries.has('cerita'))))
      return [w.slice(0, -3), '-nya'];
    if (w.endsWith('kah') && w.length > 4 && ch >= g['-kah'] && (this.placed.has(w.slice(0, -3)) || !this.entries.has(w.slice(0, -3)))) return [w.slice(0, -3), '-kah'];
    // Written particle «lah» joins the word (takpelah, like bolehkah). Kata-Kata addition (13 Nov 2026, Sam), not in
    // Cikgu Sensai's checker: it reads «Xlah» as X + lah once the particle's own ledger row is placed, when X is a known
    // form and the whole word is not a ledger word or a listed non-particle (adalah, masalah).
    if (w.endsWith('lah') && w.length > 5 && this.placedBy('lah', ch) && !this.placed.has(w) && !this.notParticle.has(w) && this.known.has(w.slice(0, -3)))
      return [w.slice(0, -3), '-lah'];
    // se- and ter- forms with no row of their own pass only from the chapter where Guru teaches that sense (affixSense); the base is checked separately.
    if (w.startsWith('se') && w.length > 3) {
      const sn = this.affixSense(w);
      if (sn && sn.from !== null && ch >= sn.from) return [sn.base, `${sn.sense}; base chapter checked separately`];
    }
    if (w.startsWith('di') && ch >= g['di-'] && this.knownBy(w.slice(2), ch)) return [w.slice(2), 'di- passive'];
    if (w.startsWith('ter')) {
      const sn = this.affixSense(w);
      if (sn && sn.from !== null && ch >= sn.from && this.knownBy(sn.base, ch)) return [sn.base, 'ter- superlative'];
    }
    if (w.endsWith('an') && ch >= g['-an'] && this.knownBy(w.slice(0, -2), ch) && this.isVerb(w.slice(0, -2))) return [w.slice(0, -2), '-an nominalisation'];
    // From chapter 19 the di- form and the bare form of a taught meN- verb need no row of their own (stage-rules.json, object_voice; Sam, 29 Dec 2026):
    // «diselesaikan» and «yang kami selesaikan» are read as «menyelesaikan», placed where that verb is placed.
    const bare = this.voiceBase(w, ch);
    if (bare) return [bare, 'bare form of a meN- verb'];
    const di = w.startsWith('di') ? this.voiceBase(w.slice(2), ch) : null;
    if (di) return [di, 'di- form of a meN- verb'];
    return null;
  }

  /** Chapter 6 superlative: a listed whole word, or ter- + an adjective with no ledger row of its own. */
  superlative(w) {
    if (this.superlatives.has(w)) return true;
    return w.startsWith('ter') && !this.placed.has(w) && this.isAdj(w.slice(3));
  }

  bases(w) {
    const out = new Set([w]);
    for (const [p, adds] of UNPREFIX) if (w.startsWith(p) && w.length - p.length >= 3) for (const a of adds) out.add(a + w.slice(p.length));
    return out;
  }
  isBase(b) { return b.length >= 3 && this.known.has(b); }

  /** Families read from spelling alone (stage-rules.json, format.shape_tests). */
  shapeFamilies(w) {
    const f = new Set();
    if (w.startsWith('ber') || /^be[kl]/.test(w)) f.add('ber-');
    if (/^me[^aeiou\W]/.test(w)) f.add('meN-');
    if (w.endsWith('kan') && w.length > 5 && [...this.bases(w.slice(0, -3))].some((b) => this.isBase(b))) f.add('-kan');
    if (w.endsWith('i') && w.length > 4 && /^(me|di)/.test(w) &&
        [...this.bases(w)].some((b) => b !== w && b.endsWith('i') && this.isBase(b.slice(0, -1)))) f.add('-i');
    if (w.startsWith('ter') && w.length > 5 && this.isBase(w.slice(3))) f.add('ter-');
    return f;
  }

  /** Gated Stage 2 families of one word (stage-rules.json, format.family_resolution). */
  families(w, ch) {
    if (this.roots.has(w) || this.wholeWords.some(([form, first]) => form === w && (ch === null || ch >= first))) return new Set();
    const tags = this.rowsOf(w).filter((r) => r._chapter !== null).flatMap((r) => r['Affix tag'].split(/\s+/).filter(Boolean));
    const fam = tags.some((t) => t !== 'root') ? new Set(tags.filter((t) => t in TAG_FAMILY).map((t) => TAG_FAMILY[t])) : this.shapeFamilies(w);
    if (fam.has('ter-')) {
      fam.delete('ter-');
      if (!this.superlative(w)) fam.add('ter- accident');
    }
    return fam;
  }

  placedBy(w, ch) {
    return this.rowsOf(w).some((r) => r._chapter !== null && r._chapter <= ch && r['Review status'] !== 'Retired');
  }

  /**
   * Check segments in order, as one unit sequence.
   * Segment: {unit, chapter (number or null), source, text, source_text?, kind ('vocabulary'|'model'|'mention'|'test'), field? ('prompt'|'answer_key'), extension? (true or a chapter: extension content)}
   * extension: the default for segments with no `extension` key (core content when false).
   * @returns {{violations: Record<string, any>, ledger_gaps: Record<string, any>, derivations: any[]}}
   */
  inspect(segments, extension = false) {
    const violations = {};
    const gaps = {};
    const derived = new Map();
    const seenStandard = new Set();
    const labelled = new Set();
    const add = (dst, s, check, term, reason) => {
      const k = key(s.unit, check, term);
      const e = (dst[k] ??= { unit: s.unit, check, term, reasons: [], evidence: [] });
      if (!e.reasons.includes(reason)) e.reasons.push(reason);
      if (!e.evidence.some((x) => x.source === s.source && x.text === s.text)) e.evidence.push({ source: s.source, text: s.text });
    };
    for (const s of segments) {
      const ck = this.view(s, extension);
      const g = ck.gates;
      const text = norm(s.text);
      const ts = tokens(s.text);
      // The same tokens with a capitalised «Pasar …» place name replaced by NAME (a name is not vocabulary).
      const names = pasarNames(s.text);
      const tl = ts.map((w, i) => (names.has(i) ? NAME : w));
      const ch = s.chapter ?? null;
      const seq = ch === null ? s.unit : 'stage';
      const kind = s.kind ?? 'model';
      const sourceText = s.source_text ?? s.text;
      // Disallowed (Indonesian) forms, as whole words and inside hyphenated words.
      const parts = new Set([...ts, ...ts.flatMap((t) => t.split('-'))]);
      const note = kind === 'mention' && (ck.mentions[text] ?? '').toLowerCase().includes('do not use');
      for (const [bad, good] of Object.entries(ck.disallowed))
        // A form of two words («tanda tangan») is matched as the two words in that order, as in Cikgu Sensai's checker.
        if ((parts.has(bad) || (bad.includes(' ') && new RegExp(`(?<![\\w-])${esc(bad)}(?![\\w-])`).test(text))) && !note)
          add(violations, s, 'malaysian-form', bad, `Disallowed (Indonesian) form; use ${good}`);
      if (kind === 'mention') continue;
      for (const [spoken, standard, first, except] of ck.pairs) {
        if (ch !== null && ch < first) continue;
        // A phrase listed in the pair's except (the title «mak cik» for «mak») is not the spoken form.
        const own = except.reduce((t, phrase) => t.replace(new RegExp(wordRe(phrase).source, 'g'), ' '), text);
        if (wordRe(spoken).test(own)) {
          if (!seenStandard.has(`${seq}|${standard}`)) add(violations, s, 'register', spoken, `Standard ${standard} has no earlier target-language teaching occurrence.`);
          if (!labelled.has(`${seq}|${spoken}`) && !/\bspoken\b/i.test(sourceText)) add(violations, s, 'register', spoken, 'Spoken form lacks an explicit spoken label in prior teaching.');
        }
      }
      // R4: «lah» and «kan» are recognition and optional production; no answer key may require them.
      if (kind === 'test' && s.field === 'answer_key') {
        for (const w of ts)
          for (const particle of ck.particles)
            if (w === particle || (particle === 'lah' && w.endsWith('lah') && !ck.placed.has(w) && !ck.notParticle.has(w) && ck.known.has(w.slice(0, -3))))
              add(violations, s, 'register', particle, `Particle «${particle}» is optional production (R4); a test answer key must not require it.`);
      }
      // A phrase exemption is scoped to its chapter and to this segment: it never exempts its words elsewhere.
      const exempt = new Set();
      for (const [phrase, first] of [...ck.chunks, ...ck.wholeWords])
        if (ch !== null && first <= ch && wordRe(phrase).test(text)) for (const t of tokens(phrase)) exempt.add(t);
      // The two words of «dikitar semula» are read together, as «mengitar semula» (object_voice), so neither is checked alone.
      for (let j = 0; j + 1 < tl.length; j++) if (ck.voicePhrase(`${tl[j]} ${tl[j + 1]}`, ch)) exempt.add(tl[j]).add(tl[j + 1]);
      for (const w of new Set(tl)) {
        if (ck.proper.has(w)) continue;
        if (ch !== null && !exempt.has(w)) {
          const early = [];
          if (ch < g['ke- ordinal'] && w.startsWith('ke') && NUMBERS.has(w.slice(2))) early.push(`ke- ordinal before chapter ${g['ke- ordinal']}`);
          if (ch < g['-nya'] && w.endsWith('nya') && (ck.placed.has(w.slice(0, -3)) || (w === 'ceritanya' && !ck.entries.has('cerita')))) early.push(`-nya before chapter ${g['-nya']}`);
          if (ch < g['-kah'] && w.endsWith('kah') && ck.placed.has(w.slice(0, -3))) early.push(`-kah before chapter ${g['-kah']}`);
          if (ch < g['di-'] && w.startsWith('di') && ck.placed.has(w.slice(2)) && ck.isVerb(w.slice(2))) early.push(`di- passive before chapter ${g['di-']}`);
          if (ch < g['ter- superlative'] && w.startsWith('ter') && ck.isAdj(w.slice(3))) early.push(`ter- superlative before chapter ${g['ter- superlative']}`);
          for (const reason of early) add(violations, s, 'affix', w, reason);
        }
        // se- / ter- with no row of its own: only from the chapter Guru teaches that sense (Sam, 9 Dec 2026, Journal 340).
        // A form with a row of its own (at a later chapter) is checked as a ledger finding unless `derivation` reads it as a taught sense plus a placed root.
        if (ch !== null && !exempt.has(w) && !ck.ownRow(w)) {
          const sn = ck.affixSense(w);
          if (sn && (sn.from === null || ch < sn.from))
            add(violations, s, 'affix', w,
              sn.from === null
                ? `${sn.sense} form (${sn.base}): Guru teaches no such pattern, only whole words, so it needs a ledger row of its own.`
                : `${sn.sense} form (${sn.base}) before chapter ${sn.from}, where Guru teaches it; it has no ledger row of its own.`);
        }
        const derivedForm = ck.derivation(w, ch);
        const affixBase = derivedForm ? derivedForm[0] : w;
        if (!ck.roots.has(affixBase) && !exempt.has(affixBase)) {
          if (ch !== null && ch < g['ber-'] && (affixBase.startsWith('ber') || /^be[kl]/.test(affixBase)))
            add(violations, s, 'affix', w, `ber-/be- shaped form before chapter ${g['ber-']}; no taught chunk or root exemption.`);
          if (ch !== null && ch < g['meN-'] && /^me[^aeiou\W]/.test(affixBase))
            add(violations, s, 'affix', w, `me- shaped form before chapter ${g['meN-']}; no taught chunk or root exemption.`);
        }
        // Stage-aware rule: every gate of the word's families is open, and the form's own ledger row
        // (or, for a Stage 1 derivation, its base's row) is placed at or before this chapter.
        if (ch !== null && !exempt.has(w) && !exempt.has(affixBase)) {
          const fam = [...ck.families(affixBase, ch)].sort();
          for (const f of fam) if (ch < g[f]) add(violations, s, 'affix', w, `${f} form before chapter ${g[f]}.`);
          if (fam.length && fam.every((f) => ch >= g[f]) && !(ck.placedBy(w, ch) || (derivedForm && ck.placedBy(affixBase, ch))))
            add(violations, s, 'affix', w, `${fam.join('/')} form has no ledger row placed at or before chapter ${ch}.`);
        }
      }
      // Ledger coverage and placement, longest ledger phrase first.
      let i = 0;
      while (i < tl.length) {
        if (ck.proper.has(tl[i])) { i++; continue; }
        let matched = null;
        for (let size = Math.min(ck.maxlen, tl.length - i); size > 0; size--) {
          const term = tl.slice(i, i + size).join(' ');
          const whole = size === 2 ? ck.voicePhrase(term, ch) : null;
          if (whole) { matched = [whole, size]; break; }
          // An unplaced multi-word row (a Hanashishou phrase such as «encik pula») is no entry in a unit with a chapter (rule 2): its words are checked one by one.
          if (ck.entries.has(term) && size > 1 && (ck.compositional(term, tl.slice(i, i + size)) || !ck.rowsFor(term, ch).length)) continue;
          if (ck.entries.has(term)) { matched = [term, size]; break; }
        }
        let [term, size] = matched ?? [tl[i], 1];
        const deriv = size === 1 ? ck.derivation(term, ch) : null;
        if (deriv) {
          const [base, rule] = deriv;
          const d = { unit: s.unit, term, base, rule };
          derived.set(JSON.stringify(d), d);
          term = base;
        }
        const rows = ck.rowsFor(term, ch);
        if (!rows.length) add(gaps, s, 'ledger gap', term, 'No exact ledger entry for this term/base; not a lesson violation.');
        else if (ch !== null) {
          const taught = rows.map((r) => r._chapter).filter((c) => c !== null);
          if (!taught.length) add(violations, s, 'ledger', term, 'Ledger entry exists but has no chapter assignment.');
          else if (Math.min(...taught) > ch) add(violations, s, 'ledger', term, `First assigned chapter ${Math.min(...taught)}; used in chapter ${ch}.`);
        }
        i += size;
      }
      // Only vocabulary and model teaching counts as teaching, never a rubric or a task.
      if (kind === 'vocabulary' || kind === 'model') {
        for (const [spoken, standard] of ck.pairs) {
          if (wordRe(standard).test(text)) seenStandard.add(`${seq}|${standard}`);
          if (wordRe(spoken).test(text) && /\bspoken\b/i.test(sourceText)) labelled.add(`${seq}|${spoken}`);
        }
      }
    }
    return { violations, ledger_gaps: gaps, derivations: [...derived.values()] };
  }
}

/**
 * Run one shared fixture case (content/rules/stage-rules-fixtures.json) the way Cikgu Sensai's
 * tests/test_stage_rules.py does. Returns the whole result ({violations, ledger_gaps, derivations}).
 */
export function runFixtureCase(checker, c) {
  // Optional (extension rows, rules fc7dec4): ledger_rows are added to the ledger for this case only.
  if (c.ledger_rows?.length) checker = new Checker({ ...checker._opts, extension: checker.extension, extraRows: c.ledger_rows });
  const saved = checker.mentions;
  const mentions = { ...saved };
  const segments = c.segments.map((s, i) => {
    const ch = s.chapter;
    const kind = s.kind ?? 'model';
    if (kind === 'mention') mentions[norm(s.text)] = s.mention_source;
    return {
      unit: s.unit ?? `fixture-c${String(ch).padStart(2, '0')}`,
      chapter: ch,
      source: kind === 'test' ? `test:${c.id}-${i}|${s.field}` : `fixture|${i}`,
      field: s.field,
      text: s.text,
      source_text: s.source_text ?? s.text,
      kind,
      extension: s.extension ?? false,
    };
  });
  checker.mentions = mentions;
  try {
    return checker.inspect(segments);
  } finally {
    checker.mentions = saved;
  }
}

/** True when a case's result matches its expectation, including the optional expect_gaps / expect_no_gaps (terms that must / must not be ledger gaps). */
export function fixtureAgrees(c, result) {
  const v = Object.values(result.violations);
  const gaps = new Set(Object.values(result.ledger_gaps).map((e) => e.term));
  const ok = c.expect === 'pass' ? v.length === 0 : v.some((e) => e.check === c.check);
  return ok && (c.expect_gaps ?? []).every((t) => gaps.has(t)) && !(c.expect_no_gaps ?? []).some((t) => gaps.has(t));
}

/**
 * Consistency of the rule data with the ledger (ported from Cikgu Sensai's test_whole_words_match_the_ledger and
 * test_local_roots_are_shared; run by `npm run content:check` and tests/unit/stage-rules.test.ts). Returns problem strings; empty = consistent.
 * - Every whole word is the first ledger row of its form, and that row's chapter (from the place column) is the whole word's chapter.
 * - Every ter_superlatives form is either a chapter 6 whole word, or has no live ledger row, or only live rows placed at chapter 6 as
 *   «Ch6 (extension)» (terbaru L-1779 and tertinggi L-1780: Sam's ⚡ 6 words, read as ter- + baru / tinggi in core content).
 *   Rows placed anywhere else, or at core chapter 6 without a whole_words entry, are a rule/ledger mismatch.
 * - malay-roots.json equals lookalike_roots.sam_local.
 * @param {{rules?: any, roots?: string[], ledger?: any[], checker?: Checker}} [opts]
 */
export function ruleProblems(opts = {}) {
  const rules = opts.rules ?? loadRules().rules;
  const ledger = opts.ledger ?? loadLedger();
  const checker = opts.checker ?? new Checker({ rules, ledger });
  const roots = opts.roots ?? readJson(join(ROOT, 'content', 'rules', 'malay-roots.json')).roots;
  const byId = new Map(ledger.map((r) => [r.ID, r]));
  const problems = [];
  for (const w of rules.whole_words) {
    const row = byId.get(w.ledger_id);
    if (!row) { problems.push(`whole word «${w.form}»: ledger ${w.ledger_id} does not exist`); continue; }
    const first = checker.rowsOf(w.form)[0];
    if (first?.ID !== w.ledger_id) problems.push(`whole word «${w.form}»: its first ledger row is ${first?.ID ?? 'none'}, not ${w.ledger_id}`);
    const chapter = placedChapter(row['Kata-Kata place']);
    if (chapter !== w.chapter) problems.push(`whole word «${w.form}»: ${w.ledger_id} is placed at chapter ${chapter ?? 'none'} («${row['Kata-Kata place']}»), the rule says ${w.chapter}`);
  }
  const six = new Set(rules.whole_words.filter((w) => w.chapter === 6).map((w) => w.form));
  for (const form of rules.ter_superlatives) {
    if (six.has(form)) continue;
    for (const r of checker.rowsOf(form).filter((x) => x['Review status'] !== 'Retired'))
      if (placedChapter(r['Kata-Kata place']) !== 6 || !isExtensionPlace(r['Kata-Kata place']))
        problems.push(`ter- superlative «${form}»: ledger ${r.ID} is placed «${r['Kata-Kata place']}»; a superlative with its own row must be a chapter 6 whole word or a «Ch6 (extension)» row`);
  }
  // The se- / ter- senses (Sam, 9 Dec 2026): every sense has a chapter 1 to 18 or null (not taught), and the accident sense matches its gate.
  const senses = rules.affix_senses ?? [];
  for (const need of ['se- counter', 'se- equative', 'se- + time noun', 'ter- superlative', 'ter- accident'])
    if (!senses.some((x) => x.sense === need)) problems.push(`affix_senses: no entry for «${need}»`);
  for (const x of senses)
    if (x.chapter !== null && !(Number.isInteger(x.chapter) && x.chapter >= 1 && x.chapter <= 18)) problems.push(`affix_senses «${x.sense}»: chapter ${x.chapter} is not 1 to 18 or null`);
  const acc = senses.find((x) => x.sense === 'ter- accident');
  const gate = rules.affix_gates.find((x) => x.family === 'ter- accident');
  if (acc && gate && acc.chapter !== gate.chapter) problems.push(`affix_senses «ter- accident» chapter ${acc.chapter} is not the ter- accident gate (${gate.chapter})`);
  for (const old of ['se- comparison', 'se- + classifier'])
    if (rules.affix_gates.some((x) => x.family === old)) problems.push(`affix_gates still has «${old}»; affix_senses replaced it`);
  const sam = [...rules.lookalike_roots.sam_local].sort();
  const file = [...roots].sort();
  if (JSON.stringify(sam) !== JSON.stringify(file))
    problems.push(`malay-roots.json (${file.join(' ')}) is not equal to lookalike_roots.sam_local (${sam.join(' ')})`);
  return problems;
}
