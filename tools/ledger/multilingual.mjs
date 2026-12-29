// The multilingual ledger tabs (Senses, English, Japanese, Links, Languages) as snapshots in content/ledger/,
// beside the Malay ledger (malay-ledger.csv). Design: the ledger sheet's design note v2.
//
// A word (L-, E- or J- row) joins a meaning (S- row) only through a Links row of type «sense». Two words share a
// meaning when both link to the same sense with fit «exact». A sense marked Merged stands for the sense in «Merged into».
//
// linkProblems() is the links check run by `npm run content:check` (tools/ledger-links-check.mjs).
// sharedMeanings() builds content/ledger/shared-meanings.json, the index the app reads to show the shared meanings
// on word cards (`npm run ledger:shared` writes it; the check fails when it is out of date).
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseCsv } from '../review-fixes.mjs';

export const ROOT = fileURLToPath(new URL('../..', import.meta.url));
export const SHARED_FILE = join(ROOT, 'content', 'ledger', 'shared-meanings.json');

export const HEADERS = {
  ledger: ['ID', 'Malay', 'Meaning (EN)', 'Meaning (JA)', 'POS', 'Affix tag', 'Root (KD4)', 'KD4 check', 'KD4 ref (PDF page)', 'Kata-Kata (card IDs)', 'Kata-Kata place', 'Hanashishou (pack · band)', 'In both', 'Hanashishou meaning (if different)', 'Origin', 'Review status', 'Action (open)', "Sam's notes", 'Last changed', 'Changed by'],
  senses: ['ID', 'Gloss (EN)', 'Gloss (JA)', 'Word class', 'Concepts', 'Domain', 'Distinction', 'JA review', 'Status', 'Merged into', 'Origin', "Sam's notes", 'Last changed', 'Changed by'],
  english: ['ID', 'English', 'POS', 'Guideword', 'Meaning (EN)', 'Meaning (JA)', 'Variety', 'EVP level', 'TSL', 'TOEIC topic', 'EVP checked', 'Hanashishou (pack · band)', 'Kata-Kata (card IDs)', 'Kata-Kata place', 'Origin', 'Review status', 'Action (open)', "Sam's notes", 'Last changed', 'Changed by'],
  japanese: ['ID', 'Japanese', 'Reading', 'POS', 'Register', 'Loan', 'Level (approx)', 'Level source', 'Hanashishou (pack · band)', 'Origin', 'ja_review', 'Status', 'Action (open)', "Sam's notes", 'Last changed', 'Changed by', 'Meaning (EN)', 'Meaning (MS)', 'Kata-Kata (card IDs)', 'Kata-Kata place'],
  links: ['ID', 'From ID', 'From form', 'Type', 'Fit / subtype', 'To ID', 'To form', 'Trap form', 'Correct ID', 'Note (EN)', 'Note (JA)', 'Evidence', 'Status', 'JA review', 'Last changed', 'Changed by'],
  languages: ['Code', 'Tab', 'ID prefix', 'Standard', 'Level source', 'Dictionary of record', 'Reviewer', 'Snapshot file'],
};

const FILES = { ledger: 'malay-ledger.csv', senses: 'senses.csv', english: 'english.csv', japanese: 'japanese.csv', links: 'links.csv', languages: 'languages.csv' };

/** Link types and the fits or subtypes each takes (design note v2). */
export const LINK_TYPES = {
  sense: ['exact', 'narrower', 'broader', 'overlap'],
  register: ['spoken', 'written', 'formal', 'casual'],
  variant: ['spelling', 'regional'],
  false_friend: ['katakana', 'calque', 'wasei', 'loan', 'local'],
};
const ROW_STATUS = new Set(['Draft', 'Reviewed', 'Retired']);
const SENSE_STATUS = new Set(['Draft', 'Reviewed', 'Merged', 'Retired']);

/** Every tab as {header, rows (objects keyed by header)}. */
export function loadTabs(root = ROOT) {
  const tabs = {};
  for (const [k, f] of Object.entries(FILES)) {
    const [header, ...body] = parseCsv(readFileSync(join(root, 'content', 'ledger', f), 'utf8'));
    tabs[k] = { header, rows: body.filter((r) => r.some((c) => c.trim())).map((r) => Object.fromEntries(header.map((h, i) => [h, r[i] ?? '']))) };
  }
  return tabs;
}

const live = (status) => status !== 'Retired';
/** The forms a word cell stands for: the whole cell and each «/» alternative, without «(…)» notes. */
const forms = (cell) => [cell.trim(), ...cell.split('/').map((a) => a.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim()).filter(Boolean)];
const wordForm = { L: 'Malay', E: 'English', J: 'Japanese' };
const wordTab = { L: 'ledger', E: 'english', J: 'japanese' };
const wordStatus = { L: 'Review status', E: 'Review status', J: 'Status' };

/** The checks on the tabs and their links. Returns a list of problems (empty when all is well). */
export function linkProblems(tabs) {
  const out = [];
  const byId = {};
  for (const [k, want] of Object.entries(HEADERS)) {
    const got = tabs[k].header;
    if (got.length !== want.length || got.some((h, i) => h !== want[i])) out.push(`${FILES[k]}: the header is not the ${k} header`);
    const ids = new Map();
    for (const r of tabs[k].rows) {
      const id = r[want[0]];
      if (ids.has(id)) out.push(`${FILES[k]}: ${id} twice`);
      ids.set(id, r);
    }
    byId[k] = ids;
  }
  const prefix = { senses: 'S-', english: 'E-', japanese: 'J-', links: 'R-' };
  for (const [k, p] of Object.entries(prefix))
    for (const id of byId[k].keys()) if (!new RegExp(`^${p}\\d{4,}$`).test(id)) out.push(`${FILES[k]}: «${id}» is not a ${p}#### ID`);
  for (const s of tabs.senses.rows) {
    if (!SENSE_STATUS.has(s.Status)) out.push(`senses.csv: ${s.ID} has Status «${s.Status}»`);
    if (s.Status === 'Merged') {
      const to = byId.senses.get(s['Merged into']);
      const end = resolveSense(byId.senses, s.ID);
      if (!to) out.push(`senses.csv: ${s.ID} is Merged into «${s['Merged into']}», which is not a sense`);
      else if (!end) out.push(`senses.csv: ${s.ID} is Merged into ${to.ID}, which leads to no live sense`);
    } else if (s['Merged into']) out.push(`senses.csv: ${s.ID} names «Merged into» but is ${s.Status}`);
    if (live(s.Status) && s.Status !== 'Merged' && !s['Gloss (EN)'].trim()) out.push(`senses.csv: ${s.ID} has no English gloss`);
  }
  for (const k of ['english', 'japanese']) for (const r of tabs[k].rows) if (!ROW_STATUS.has(r[k === 'english' ? 'Review status' : 'Status'])) out.push(`${FILES[k]}: ${r.ID} has an unknown status`);
  const word = (id) => {
    const t = wordTab[id?.[0]];
    return t && /^[LEJ]-\d{4,}$/.test(id) ? byId[t].get(id) : undefined;
  };
  const sensesOf = new Map();
  for (const l of tabs.links.rows) {
    const where = `links.csv: ${l.ID}`;
    if (!ROW_STATUS.has(l.Status)) out.push(`${where} has Status «${l.Status}»`);
    const fits = LINK_TYPES[l.Type];
    if (!fits) {
      out.push(`${where} has Type «${l.Type}»`);
      continue;
    }
    if (!fits.includes(l['Fit / subtype'])) out.push(`${where} is ${l.Type} with «${l['Fit / subtype']}»`);
    const from = word(l['From ID']);
    if (!from) out.push(`${where} is from «${l['From ID']}», which is no word row`);
    else if (l['From form'] && !forms(from[wordForm[l['From ID'][0]]]).includes(l['From form'])) out.push(`${where}: From form «${l['From form']}» is not ${l['From ID']} «${from[wordForm[l['From ID'][0]]]}»`);
    if (l.Type === 'sense') {
      const s = byId.senses.get(l['To ID']);
      if (!s) out.push(`${where} is a sense link to «${l['To ID']}», which is not a sense`);
      else if (live(l.Status) && s.Status === 'Retired') out.push(`${where} is live but its sense ${s.ID} is Retired`);
      if (from && live(l.Status)) {
        if (!live(from[wordStatus[l['From ID'][0]]])) out.push(`${where} is live but ${l['From ID']} is Retired`);
        sensesOf.set(l['From ID'], (sensesOf.get(l['From ID']) ?? 0) + 1);
      }
    } else {
      const to = word(l['To ID']);
      if (l['To ID'] && !to) out.push(`${where} is to «${l['To ID']}», which is no word row`);
      if (l['Correct ID'] && !word(l['Correct ID'])) out.push(`${where} names Correct ID «${l['Correct ID']}», which is no word row`);
      if (l.Type === 'false_friend' && !l['Trap form'].trim()) out.push(`${where} is a false friend with no Trap form`);
    }
  }
  for (const k of ['english', 'japanese'])
    for (const r of tabs[k].rows) if (live(r[k === 'english' ? 'Review status' : 'Status']) && !sensesOf.has(r.ID)) out.push(`${FILES[k]}: ${r.ID} «${r[k === 'english' ? 'English' : 'Japanese']}» has no live sense link`);
  for (const r of tabs.ledger.rows) if (live(r['Review status']) && !sensesOf.has(r.ID)) out.push(`malay-ledger.csv: ${r.ID} «${r.Malay}» has no live sense link`);
  return out;
}

/** The sense a link points at, after any merge. */
function resolveSense(byId, id) {
  let s = byId.get(id);
  for (let i = 0; s && s.Status === 'Merged' && i < 5; i++) s = byId.get(s['Merged into']);
  return s && s.Status !== 'Retired' && s.Status !== 'Merged' ? s : undefined;
}

/**
 * The index the app reads (content/ledger/shared-meanings.json):
 *   cards:  card ID → the senses of its ledger row(s), in link order;
 *   senses: sense ID → {en, ja: the shared gloss; words: {en: [...], ja: [...]}, the English and Japanese words that share it
 *           (sense link «exact» on both sides)}.
 * Only senses of live Kata-Kata cards are kept, so the bundle stays small. A word that only a Kata-Kata course teaches (an English
 * or Japanese row whose Origin is that course) is left out of `words`: those are the beginner words the gloss already says.
 */
export function sharedMeanings(tabs, liveCardIds) {
  const senses = new Map(tabs.senses.rows.map((s) => [s.ID, s]));
  const rows = { L: new Map(tabs.ledger.rows.map((r) => [r.ID, r])), E: new Map(tabs.english.rows.map((r) => [r.ID, r])), J: new Map(tabs.japanese.rows.map((r) => [r.ID, r])) };
  const of = new Map(); // word ID → [{s, exact}]
  const exactWords = new Map(); // sense ID → {L: [], E: [], J: []}
  for (const l of tabs.links.rows) {
    if (l.Type !== 'sense' || !live(l.Status)) continue;
    const s = resolveSense(senses, l['To ID']);
    const w = rows[l['From ID'][0]]?.get(l['From ID']);
    if (!s || !w || !live(w[wordStatus[l['From ID'][0]]])) continue;
    const list = of.get(l['From ID']) ?? [];
    if (!list.some((x) => x.s === s.ID)) list.push({ s: s.ID, exact: l['Fit / subtype'] === 'exact' });
    of.set(l['From ID'], list);
    if (l['Fit / subtype'] === 'exact' && !/^Kata-Kata (?:English|Japanese) course/.test(w.Origin)) {
      const e = exactWords.get(s.ID) ?? { L: [], E: [], J: [] };
      const form = w[wordForm[l['From ID'][0]]].trim();
      if (!e[l['From ID'][0]].includes(form)) e[l['From ID'][0]].push(form);
      exactWords.set(s.ID, e);
    }
  }
  const cards = {};
  const used = new Set();
  for (const r of tabs.ledger.rows) {
    if (!live(r['Review status'])) continue;
    for (const id of r['Kata-Kata (card IDs)'].split(/[,;\s]+/).filter(Boolean)) {
      if (liveCardIds && !liveCardIds.has(id)) continue;
      const list = cards[id] ?? [];
      for (const x of of.get(r.ID) ?? []) {
        if (list.includes(x.s)) continue;
        list.push(x.s);
        used.add(x.s);
      }
      if (list.length) cards[id] = list;
    }
  }
  const out = { cards: {}, senses: {} };
  for (const id of Object.keys(cards).sort()) out.cards[id] = cards[id];
  for (const id of [...used].sort()) {
    const s = senses.get(id);
    const e = exactWords.get(id) ?? { E: [], J: [] };
    out.senses[id] = { en: s['Gloss (EN)'].trim(), ja: s['Gloss (JA)'].trim(), words: { en: e.E, ja: e.J } };
  }
  return out;
}

/** The cards of every live pack under content/ms. */
function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith('.json') ? [p] : [];
  });
}

export function liveCards(root = ROOT) {
  const cards = [];
  for (const f of walk(join(root, 'content', 'ms'))) {
    const p = JSON.parse(readFileSync(f, 'utf8'));
    if (p.status === 'live') cards.push(...(p.cards ?? []));
  }
  return cards;
}
/**
 * The ledger is the one word reference for both apps (Sam, 11 Dec 2026): a card's gloss comes from its ledger row. Each language
 * must be the row's whole Meaning, one of its «; » («；») parts, or the gloss of one of the row's senses (a card that teaches one
 * sense of a word with several, as «sekali» once / very). A card listed on several rows passes when one of them fits.
 * The English course's cards are checked the same way against the English tab (`tab` = 'english').
 */
export function cardGlossProblems(tabs, cards, tab = 'ledger') {
  const senses = new Map(tabs.senses.rows.map((s) => [s.ID, s]));
  const senseOf = new Map(); // row ID → senses
  for (const l of tabs.links.rows) {
    if (l.Type !== 'sense' || !live(l.Status) || wordTab[l['From ID'][0]] !== tab) continue;
    const s = resolveSense(senses, l['To ID']);
    if (s) senseOf.set(l['From ID'], [...(senseOf.get(l['From ID']) ?? []), s]);
  }
  const rowsOf = new Map(); // card ID → its rows on the tab (the Malay ledger, or the tab of another course's language)
  for (const r of tabs[tab].rows) {
    if (!live(r[tab === 'japanese' ? 'Status' : 'Review status'])) continue;
    for (const id of r['Kata-Kata (card IDs)'].split(/[,;\s]+/).filter(Boolean)) rowsOf.set(id, [...(rowsOf.get(id) ?? []), r]);
  }
  const allowed = (r, lang) => {
    if (lang === 'ms') return new Set([r['Meaning (MS)'].trim(), ...r['Meaning (MS)'].split(/;\s+/).map((x) => x.trim())]);
    const whole = r[lang === 'en' ? 'Meaning (EN)' : 'Meaning (JA)'].trim();
    const parts = whole.split(lang === 'en' ? /;\s+/ : /；/).map((x) => x.trim());
    const glosses = (senseOf.get(r.ID) ?? []).map((s) => s[lang === 'en' ? 'Gloss (EN)' : 'Gloss (JA)'].trim());
    return new Set([whole, ...parts, ...glosses]);
  };
  const out = [];
  for (const c of cards) {
    const rows = rowsOf.get(c.id);
    if (!rows) continue;
    // The Japanese tab says what a word means in English and in Malay; a Japanese card's own Japanese is a cue, not a meaning.
    for (const lang of tab === 'japanese' ? ['en', 'ms'] : ['en', 'ja']) {
      const g = (c[`gloss_${lang}`] ?? '').trim();
      if (!rows.some((r) => allowed(r, lang).has(g)))
        out.push(`${c.id} gloss_${lang} «${g}» is not in its ledger row (${rows.map((r) => `${r.ID} «${r[lang === 'en' ? 'Meaning (EN)' : 'Meaning (JA)']}»`).join(', ')})`);
    }
  }
  return out;
}

export function sharedJson(index) {
  return JSON.stringify(index, null, 1) + '\n';
}
