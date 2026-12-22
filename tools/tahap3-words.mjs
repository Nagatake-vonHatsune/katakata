// Tahap 3 word check (tests/unit/tahap3.test.ts and scratch checks): every word in a Tahap 3 Malay string is a live ledger form,
// a proper noun, a number, or a standard affixed form of a live one-word ledger root, built with the Imbuhan rules
// (src/core/imbuhan.ts: meN-/peN- sound changes, ber- spellings) and the affixes Lanjutan · Imbuhan teaches (di-, ter-, ke-…-an,
// per-…-an, -kan, -i, -an, -nya, -lah, -kah, se-). Multi-word ledger forms («terima kasih», «tarikh akhir») are matched first.
// Tahap 3 comes after Lanjutan, so a learner there knows how affixes build words; the words a unit teaches (its cards) must be
// ledger rows of their own.
import fs from 'node:fs';
import { loadTabs } from './ledger/multilingual.mjs';

const VOWEL = /^[aeiou]/;
function nasal(root, P) {
  if (root === 'cas') return P + 'nge' + root;
  if (/^ny|^[lmnrwy]/.test(root)) return P + root;
  if (/^[bv]/.test(root)) return P + 'm' + root;
  if (/^[pf]/.test(root)) return P + 'm' + root.slice(1);
  if (/^[cdjz]/.test(root)) return P + 'n' + root;
  if (/^t/.test(root)) return P + 'n' + root.slice(1);
  if (/^s/.test(root)) return P + 'ny' + root.slice(1);
  if (/^k/.test(root)) return P + 'ng' + root.slice(1);
  if (VOWEL.test(root) || /^[gh]/.test(root)) return P + 'ng' + root;
  return P + root;
}
function berOf(root) {
  if (root === 'ajar') return 'belajar';
  if (root.startsWith('r') || root.startsWith('kerja')) return 'be' + root;
  return 'ber' + root;
}

const live = (s) => s !== 'Retired';
export const ledgerForms = (cell) =>
  [cell.trim(), ...cell.split('/').map((a) => a.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim())].map((x) => x.toLowerCase()).filter(Boolean);

export function wordIndex() {
  const tabs = loadTabs();
  const rows = tabs.ledger.rows.filter((r) => live(r['Review status']));
  const forms = new Map();
  for (const r of rows) for (const f of ledgerForms(r.Malay)) if (!forms.has(f)) forms.set(f, r);
  const names = new Set(
    JSON.parse(fs.readFileSync(new URL('../content/rules/malay-proper-nouns.json', import.meta.url), 'utf8')).names.map((s) => s.toLowerCase()),
  );
  const derived = new Set();
  for (const f of forms.keys()) {
    if (f.includes(' ')) continue;
    const r = f;
    const bases = [r, nasal(r, 'me'), nasal(r, 'pe'), 'di' + r, 'ter' + r, berOf(r), 'memper' + r, 'diper' + r, 'per' + r, 'se' + r, 'ke' + r];
    for (const b of bases) for (const s of ['', 'kan', 'i', 'an']) derived.add(b + s);
    derived.add('ke' + r + 'an');
    derived.add('per' + r + 'an');
    derived.add('ber' + r + 'an');
    derived.add('berke' + r + 'an');
  }
  return { tabs, rows, forms, names, derived };
}

/** The words of a Malay string the index does not account for. */
export function unknownWords(text, idx, extraNames = []) {
  const names = new Set([...idx.names, ...extraNames.map((s) => s.toLowerCase())]);
  const isForm = (w) => idx.forms.has(w) || idx.derived.has(w);
  const known2 = (w) => isForm(w) || (w.includes('-') && w.split('-')[0] === w.split('-')[1] && isForm(w.split('-')[0]));
  const known = (w) => {
    if (/^[\d.,:]+$/.test(w) || names.has(w) || isForm(w)) return true;
    const bare = w.replace(/(nya|lah|kah|pun)$/, '');
    if (bare !== w && isForm(bare)) return true;
    const [a, b] = w.split('-');
    if (b !== undefined && (a === b || a === b.replace(/(nya|an|kan)$/, '')) && (isForm(a) || isForm(w.replace(/-[^-]*$/, '')))) return true;
    if (b !== undefined && /^(ber|di|ter)/.test(w) && known2(w.replace(/^(ber|di|ter)/, ''))) return true;
    if (b !== undefined && isForm(a.replace(/^(ber|ter|di|meng|mem|men|meny|me)/, '')) && a.endsWith(b.replace(/(nya|an|kan)$/, ''))) return true;
    return false;
  };
  const toks = text.toLowerCase().replace(/\{[\w.]+\}/g, ' ').replace(/[.,!?«»"():;“”…/]/g, ' ').split(/\s+/).filter(Boolean);
  const out = [];
  let i = 0;
  while (i < toks.length) {
    let m = 0;
    for (let n = 4; n >= 2; n--) {
      const s = toks.slice(i, i + n).join(' ');
      if (i + n <= toks.length && (idx.forms.has(s) || names.has(s))) { m = n; break; }
    }
    if (m) { i += m; continue; }
    if (!known(toks[i])) out.push(toks[i]);
    i++;
  }
  return out;
}
