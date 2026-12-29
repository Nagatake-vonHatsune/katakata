// Reading Japanese for the course checks (tools/course-check.mjs). Japanese has no spaces between words and its own endings, so the
// words gate of a Japanese course reads each phrase (the content writes a space between phrases) piece by piece: words the course has
// taught (cards, their forms, the endings of content/rules/ja.json), names, figures, then particles and です. A phrase that can't be
// read that way holds something the learner has not met.
// Marks in the content: {漢字|かんじ} a reading, ‿ a tile cut (src/core/ja.ts). A word counts as known only with its own reading.
const RUBY = /\{([^{}|]+)\|([^{}|]+)\}/g;
export const CUT = '‿';
export const plainJa = (s) => s.replace(RUBY, '$1').replaceAll(CUT, '');
export const kanaJa = (s) => s.replace(RUBY, '$2').replaceAll(CUT, '');
/** As a rule reads it: no readings, cuts or spaces. */
export const bareJa = (s) => plainJa(s).replace(/\s+/g, '');
/** Kanji written with no reading. */
export const bareKanji = (s) => (s.replace(RUBY, '').match(/\p{Script=Han}/gu) ?? []).filter((c) => c !== '々');

const PUNCT = /^[。、？！「」（）〜…：]$/;
const REF = /^\{[a-z]+(?:\.\d+)?\}$/;

const DIGIT = ['ゼロ', 'いち', 'に', 'さん', 'よん', 'ご', 'ろく', 'なな', 'はち', 'きゅう'];
/** A number in kana, 0 to 99,999. */
export function numberKana(n) {
  if (n < 10) return DIGIT[n];
  const part = (d, unit, odd = {}) => (d ? odd[d] ?? (d === 1 ? '' : DIGIT[d]) + unit : '');
  const man = Math.floor(n / 10000);
  return (
    (man ? numberKana(man) + 'まん' : '') +
    part(Math.floor(n / 1000) % 10, 'せん', { 3: 'さんぜん', 8: 'はっせん' }) +
    part(Math.floor(n / 100) % 10, 'ひゃく', { 3: 'さんびゃく', 6: 'ろっぴゃく', 8: 'はっぴゃく' }) +
    part(Math.floor(n / 10) % 10, 'じゅう') +
    (n % 10 ? DIGIT[n % 10] : '')
  );
}
/** A number written in kanji, to 9,999: 二十四 is 24. */
export function kanjiNumber(s) {
  let sum = 0, d = 0;
  for (const ch of s) {
    const i = '一二三四五六七八九'.indexOf(ch);
    if (i >= 0) d = i + 1;
    else [sum, d] = [sum + (d || 1) * { 十: 10, 百: 100, 千: 1000 }[ch], 0];
  }
  return sum + d;
}
/** Numbers in kanji put next to their counter with the wrong sound: {一|いち}{週間|しゅうかん} for いっしゅうかん, {三|さん}{人|ひと} for さんにん. */
export function wrongCounts(text, counters) {
  // 何 before a counter is なん: 何人 なんにん, 何度 なんど, 何時間 なんじかん; so it is in 何でも and 何だ.
  const what = [...text.matchAll(/\{何\|なに\}\{([^{}|]+)\|[^{}]+\}|\{何\|なん\}\{人\|ひと\}|\{何時\|なんじ\}\{間\|あいだ\}|\{何\|なに\}(?:でも|だ)/g)].filter((m) => !m[1] || counters[m[1]]).map((m) => m[0]);
  const found = text.matchAll(/((?:\{[一二三四五六七八九十百千]+\|[^{}]+\})+)(\{[^{}|]+\|[^{}]+\}|か\{(?:月|所)\|[^{}]+\})/g);
  return [...what, ...[...found].filter((m) => {
    const c = plainJa(m[2]), by = counters[c];
    if (!by || c === '度' || c === '日' || ['ひとり', 'ふたり'].includes(kanaJa(m[0]))) return false;
    if (c === '分' && /^‿?の/.test(text.slice(m.index + m[0].length))) return false; // 三分の一, a third
    return kanaJa(m[0]) !== counterKana(kanjiNumber(plainJa(m[1])), by);
  }).map((m) => m[0])];
}
/** A number with a counter in kana: 3分 さんぷん, 20歳 はたち, 14時 じゅうよじ. */
export function counterKana(n, c) {
  if (c.odd[n]) return c.odd[n];
  const last = n % 10;
  if (last && c.odd[last] && n > 10 && !(c.kana === 'にん' && last < 3)) return numberKana(n - last) + c.odd[last];
  if (!last && c.odd[10] && n % 100) return numberKana(n).replace(/じゅう$/, c.odd[10]);
  const tail = c.odd[10]?.match(/^じゅっ([かきくけこぱぴぷぺぽカキクケコ].*)/)?.[1]; // 200軒 にひゃっけん, 100本 ひゃっぽん
  if (tail && n % 1000 && !(n % 100)) return numberKana(n).replace(/く$/, 'っ') + tail;
  return numberKana(n) + c.kana;
}
/** [[ and ]] (a gap on paper), an old cut and the seam between two parts of a drill sentence: read over, kept in place. */
const SEAM = '\u0001';
const units = (s) => s.match(/\{[^{}|]+\|[^{}|]+\}|\{[a-z]+(?:\.\d+)?\}|\[\[|\]\]|[\s\S]/g) ?? [];
const through = (u) => u === '[[' || u === ']]' || u === CUT || u === SEAM;

/** The rows a verb of the first group (読みます) moves through: ない, dictionary form, ば and potential, volitional, then て. */
const GODAN = {
  い: ['わ', 'う', 'え', 'お', 'って'], き: ['か', 'く', 'け', 'こ', 'いて'], ぎ: ['が', 'ぐ', 'げ', 'ご', 'いで'], し: ['さ', 'す', 'せ', 'そ', 'して'],
  ち: ['た', 'つ', 'て', 'と', 'って'], に: ['な', 'ぬ', 'ね', 'の', 'んで'], び: ['ば', 'ぶ', 'べ', 'ぼ', 'んで'], み: ['ま', 'む', 'め', 'も', 'んで'],
  り: ['ら', 'る', 'れ', 'ろ', 'って'],
};
const E_ROW = /[えけげせぜてでねへべぺめれ]$/;
/** A verb's class from its ます form: «kuru», «suru», «ichidan» (食べます; the ones in い are listed in the rules) or «godan». */
export function verbClass(masu, rules) {
  const stem = masu.slice(0, -2);
  if (/\{来\|き\}$/.test(stem)) return 'kuru';
  if ((rules.ichidan ?? []).includes(masu)) return 'ichidan';
  if ((rules.suru ?? []).includes(masu)) return 'suru';
  if (stem === 'し' || (stem.endsWith('し') && /(?:\p{Script=Han}{2,}\|[^{}|]+\}|\p{Script=Katakana}|ー)し$/u.test(stem))) return 'suru';
  return E_ROW.test(kanaJa(stem)) ? 'ichidan' : 'godan';
}
/** The plain and joining forms of a verb, by name (content/rules/ja.json `verb_forms` says from which chapter each is open):
 *  {食|た}べます → te 食べて, ta 食べた, dict 食べる, nai 食べない … A potential or passive bends on like 食べます. */
export function verbForms(masu, rules) {
  const kind = verbClass(masu, rules);
  const stem = masu.slice(0, -2);
  let a, dict, e, o, te, ta;
  if (kind === 'godan') {
    const base = stem.slice(0, -1);
    const row = GODAN[stem.at(-1)];
    if (!row) return {};
    [a, dict, e, o] = row.slice(0, 4).map((x) => base + x);
    te = base + (/\{行\|い\}$/.test(base) ? 'って' : row[4]);
    ta = te.replace(/て$/, 'た').replace(/で$/, 'だ');
  } else if (kind === 'kuru') {
    const pre = stem.replace(/\{来\|き\}$/, '');
    [a, dict, e, o, te, ta] = [pre + '{来|こ}', pre + '{来|く}る', pre + '{来|く}れ', pre + '{来|こ}よ', stem + 'て', stem + 'た'];
  } else if (kind === 'suru') {
    const pre = stem.slice(0, -1);
    [a, dict, e, o, te, ta] = [stem, pre + 'する', pre + 'すれ', stem + 'よ', stem + 'て', stem + 'た'];
  } else [a, dict, e, o, te, ta] = [stem, stem + 'る', stem + 'れ', stem + 'よ', stem + 'て', stem + 'た'];
  const polite = (b) => ['ます', 'ません', 'ました', 'ませんでした', 'る', 'ない', 'なかった', 'て', 'た', 'たら', 'たり'].map((x) => b + x);
  /** The rest of what a verb in る can do, for a passive, a can form and a causative from chapter 19 on. */
  const further = (b) => ['', 'れば', 'なければ', 'なくて', 'ないで', 'なかったら', 'ず', 'ずに', 'ながら', 'そう', 'たい', 'たく', 'ましょう', 'よう', 'やすい', 'にくい'].map((x) => b + x);
  const like = (b) => ['い', 'く', 'くて', 'かった', 'ければ', 'そう', 'くない', 'さ'].map((x) => b + x); // 食べやすい bends like 高い
  const pre = stem.slice(0, -1);
  const potential = { godan: e, ichidan: stem + 'られ', suru: pre + 'でき', kuru: a + 'られ' }[kind];
  const passive = { godan: a + 'れ', ichidan: stem + 'られ', suru: pre + 'され', kuru: a + 'られ' }[kind];
  const none = stem === 'あり'; // «not there» is ない
  const nai = none ? '' : a;
  const makes = { godan: a + 'せ', ichidan: stem + 'させ', suru: pre + 'させ', kuru: a + 'させ' }[kind];
  const made = [makes + 'られ', ...(kind === 'godan' && !a.endsWith('さ') ? [a + 'され'] : [])]; // 待たせられ, 待たされ
  const chau = te.replace(/て$/, 'ちゃ').replace(/で$/, 'じゃ');
  const toku = te.replace(/て$/, 'と').replace(/で$/, 'ど');
  return {
    te: [te],
    ta: [ta],
    dict: [dict],
    nai: [nai + 'ない', nai + 'ないで'],
    naku: [nai + 'なくて', nai + 'なければ'],
    nakatta: [nai + 'なかった', nai + 'なかったら'],
    sugi: polite(stem + 'すぎ'),
    tara: [ta + 'ら'],
    sou: [stem + 'そう'],
    purpose: none || stem === 'し' || stem === 'い' ? [] : [stem],
    nagara: [stem + 'ながら'],
    tari: [ta + 'り'],
    passive: none ? [] : polite(passive),
    potential: none ? [] : polite(potential),
    volitional: none ? [] : [o + 'う'],
    ba: [e + 'ば'],
    // From chapter 19 on (29 Dec 2026): the forms the reading of N3 and N2 texts needs.
    noun: kind === 'suru' && /\p{Script=Han}|\p{Script=Katakana}/u.test(pre) ? [pre] : [], // 準備します → 準備
    easy: ['やす', 'にく'].flatMap((x) => like(stem + x)),
    zu: [(kind === 'suru' ? pre + 'せ' : nai) + 'ず', (kind === 'suru' ? pre + 'せ' : nai) + 'ずに', nai + 'なく', nai + 'なさそう'],
    further: none ? [] : [passive, potential].flatMap(further),
    causative: none ? [] : [...polite(makes), ...further(makes)],
    made: none ? [] : made.flatMap((x) => [...polite(x), ...further(x)]),
    command: none ? [] : [{ godan: e, ichidan: stem + 'ろ', suru: pre + 'しろ', kuru: a + 'い' }[kind], stem + 'なさい'],
    tagaru: none ? [] : ['たがります', 'たがりません', 'たがりました', 'たがる', 'たがって', 'たがった', 'たがらない', 'たがらなく'].map((x) => stem + x),
    casual: [te + 'る', te + 'た', te + 'ない', ...['', 'う', 'った', 'って', 'います', 'いました'].map((x) => chau + x), toku + 'く', toku + 'いて', nai + 'なきゃ'],
    prohibit: none ? [] : [dict + 'な'],
    join: [stem], // 調査し、 あり、
    neba: none ? [] : [(kind === 'suru' ? pre + 'せ' : a) + 'ねば'],
    zaru: none ? [] : [(kind === 'suru' ? pre + 'せ' : a) + 'ざる'],
    formal: [stem + 'まして', stem + 'ましたら', stem + 'ますれば'],
  };
}

/** The forms of a card's word: the card's text, the forms on the card, the endings its word class takes. Each with its first chapter. */
export function cardForms(c, chapter, rules) {
  const out = [];
  const add = (f, from) => out.push([f, Math.max(chapter, from)]);
  const word = c.text.replace(/〜/g, '').trim();
  for (const w of [word, ...(c.forms ?? [])]) add(w, chapter);
  for (const e of rules.endings) if (e.pos.includes(c.pos) && word.endsWith(e.off) && !(e.not ?? []).includes(word)) for (const a of e.add) add(word.slice(0, word.length - e.off.length) + a, e.from);
  if (c.pos === 'verb' && word.endsWith('ます') && rules.verb_forms) {
    const forms = verbForms(word, rules);
    for (const v of rules.verb_forms) for (const f of forms[v.form] ?? []) add(f, v.from);
  }
  for (const i of rules.irregular) for (const f of i.forms[word] ?? []) add(f, i.from);
  return out;
}

export class JaGate {
  constructor(rules, packs) {
    this.rules = rules;
    /** piece → {from, tail}: tail pieces (particles, です) follow a word; add-ons (さん, 円, 時) join it. */
    this.pieces = new Map();
    const put = (f, from, kind) => {
      const k = `${kind}|${f}`;
      if (!(this.pieces.get(k)?.from <= from)) this.pieces.set(k, { f: units(f), from, kind });
    };
    for (const n of rules.names) put(n, 1, 'word');
    for (const p of packs)
      for (const c of p.cards) {
        const kind = rules.tails.includes(c.pos) ? 'tail' : rules.addons.includes(c.pos) ? 'addon' : rules.prefixes.includes(c.pos) ? 'prefix' : 'word';
        for (const [f, from] of cardForms(c, p.chapter, rules)) for (const part of f.split(/\s+/)) put(part, from, kind);
      }
    this.list = [...this.pieces.values()].sort((a, b) => b.f.length - a.f.length);
    /** The same list by first unit, so a phrase is tried only against pieces that can begin it. */
    this.starts = new Map();
    for (const p of this.list) this.starts.set(p.f[0], [...(this.starts.get(p.f[0]) ?? []), p]);
  }
  key(w) {
    return w;
  }
  /** A figure with its reading: {20|にじゅう}, {7時|しちじ}, a number in kanji with its counter ({一週間|いっしゅうかん}), or a telephone number read figure by figure. Its first chapter, or null. */
  figure(u) {
    const k = /^\{([一二三四五六七八九十百千]+)([^|]+)\|([^{}]+)\}$/.exec(u);
    const by = k && this.rules.counters[k[2]];
    if (by) return k[3] === counterKana(kanjiNumber(k[1]), by) ? by.from : null;
    const m = /^\{([0-9][0-9,-]*)([^|0-9]*)\|([^{}]+)\}$/.exec(u);
    if (!m) return null;
    const n = Number(m[1].replace(/[,-]/g, ''));
    if (!m[2]) return m[3] === numberKana(n) || m[3].replace(/[ の]/g, '') === [...m[1]].map((d) => DIGIT[d] ?? '').join('') ? 3 : null;
    const c = this.rules.counters[m[2]];
    return c && m[3] === counterKana(n, c) ? c.from : null;
  }
  tokens(text) {
    return this.read(text, 99).flatMap((p) => p.pieces.map((x) => x.text));
  }
  known(w, chapter) {
    return this.unknown(w, chapter).length === 0;
  }
  /** Each phrase of a text: its units, and the pieces it reads as (null when it can't be read). */
  read(text, chapter) {
    const all = units(text);
    const phrases = [];
    let now = [];
    const end = () => {
      if (now.length) phrases.push(now);
      now = [];
    };
    all.forEach((u, i) => {
      if (/^\s$/.test(u)) end();
      else if (PUNCT.test(u)) end();
      else if (!through(u)) now.push({ u, i });
    });
    end();
    return phrases.map((ph) => ({ text: ph.map((x) => x.u).join(''), at: ph.map((x) => x.i), pieces: this.parse(ph.map((x) => x.u), chapter) ?? [] }));
  }
  /** The fewest pieces that make a phrase: (prefix) word (add-ons) … then tails. */
  parse(us, chapter) {
    const memo = new Map();
    const go = (at, state) => {
      if (at === us.length) return state === 'open' ? null : [];
      const k = at + state;
      if (memo.has(k)) return memo.get(k);
      let best = null;
      const take = (len, kind) => {
        const next = kind === 'prefix' ? 'open' : kind === 'tail' ? 'tail' : 'word';
        const rest = go(at + len, next);
        if (rest && (!best || rest.length + 1 < best.length)) best = [{ text: us.slice(at, at + len).join(''), kind, at }, ...rest];
      };
      if (state !== 'tail' && (REF.test(us[at]) || (this.figure(us[at]) ?? 99) <= Math.min(chapter, 98))) take(1, 'word');
      for (const p of this.starts.get(us[at]) ?? []) {
        if (p.from > chapter || (p.kind === 'tail' && state === 'open') || (p.kind === 'addon' && state !== 'word' && state !== 'start') || (state === 'tail' && p.kind !== 'tail')) continue;
        if (p.f.every((x, j) => us[at + j] === x)) take(p.f.length, p.kind);
      }
      memo.set(k, best);
      return best;
    };
    // A phrase may be a particle on its own only when it is named («は», in a drill's gap or a note).
    // So may a prefix, on the card that teaches it (お, ご).
    const alone = (this.starts.get(us[0]) ?? []).find((p) => p.kind === 'prefix' && p.from <= chapter && p.f.length === us.length && p.f.every((x, j) => us[j] === x));
    return go(0, 'start') ?? (alone ? [{ text: us.join(''), kind: 'prefix', at: 0 }] : null);
  }
  unknown(text, chapter) {
    return this.read(text, chapter)
      .filter((p) => !p.pieces.length)
      .map((p) => p.text);
  }
  /** The text with a tile cut before the first particle or です of every phrase (and no other cut). */
  cut(text) {
    const all = units(text);
    const before = new Set();
    for (const p of this.read(text, 99)) {
      const t = p.pieces.find((x) => x.kind === 'tail');
      if (t && t.at > 0) before.add(p.at[t.at]);
    }
    let out = '';
    all.forEach((u, i) => {
      if (u === CUT) return;
      if (before.has(i)) {
        // The cut goes before any gap bracket or seam that opens here.
        const open = /(?:\[\[|\u0001)+$/.exec(out);
        out = open ? out.slice(0, open.index) + CUT + open[0] : out + CUT;
      }
      out += u;
    });
    return out;
  }
  /** The same for a sentence in parts (a drill's [before, answer, after]). */
  cutParts(parts) {
    return this.cut(parts.join(SEAM)).split(SEAM);
  }
}
