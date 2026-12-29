// Japanese as a language to learn (the Japanese course, content/ja; Sam, 23 Dec 2026: «Proceed to address the gaps»). Its texts carry
// two marks that the other courses' texts never have:
//   {漢字|かんじ}  kanji with their reading, drawn as small kana over the kanji (ui.ts `append` draws them on every screen);
//   ‿            a tile cut inside a phrase, never shown: «わたし‿は マリア‿です。» shows as «わたしは マリアです。» and builds from
//                four tiles. The spaces between phrases are shown, as beginner books print them.
// Pure text work: no DOM, no state. Every function gives a text without marks back as it was.

export const CUT = '‿';
const RUBY = /\{([^{}|]+)\|([^{}|]+)\}/g;
const MARKS = /‿|\{[^{}|]+\|[^{}|]+\}/;
const PUNCT = /[。、？！?!.,「」]/g;

export const hasMarks = (s: string): boolean => MARKS.test(s);
/** Is this text Japanese (kana or kanji in it)? */
export const isJapanese = (s: string): boolean => /[\u3040-\u30ff\u4e00-\u9fff]/.test(s);

/** The text as it is read off the screen, kanji without their readings: for labels, files, search and comparing. */
export const plain = (s: string): string => (hasMarks(s) ? s.replace(RUBY, '$1').replaceAll(CUT, '') : s);
/** The text in kana: every kanji replaced by its reading. */
export const kanaOf = (s: string): string => s.replace(RUBY, '$2').replaceAll(CUT, '');

/** The pieces of a marked text, for drawing: plain text, or kanji with their reading. */
export function rubyParts(s: string): Array<string | { base: string; kana: string }> {
  const out: Array<string | { base: string; kana: string }> = [];
  let at = 0;
  for (const m of s.matchAll(RUBY)) {
    if (m.index > at) out.push(s.slice(at, m.index).replaceAll(CUT, ''));
    out.push({ base: m[1], kana: m[2] });
    at = m.index + m[0].length;
  }
  if (at < s.length) out.push(s.slice(at).replaceAll(CUT, ''));
  return out;
}

/** The tiles of a sentence: its phrases, cut once more at every ‿ and after a comma or full stop. Punctuation stays on its tile. */
export const jaTiles = (s: string): string[] => s.split(/[\s‿]+|(?<=[。、？！])/).filter(Boolean);

/** A sentence for comparing: kanji only, no spaces, cuts or punctuation. */
export const squash = (s: string): string => plain(s).replace(PUNCT, '').replace(/\s+/g, '');

// ---------------------------------------------------------------- word order

/** Words that say when, with no particle: they stand before or after the topic. */
const WHEN = new Set(['今日', '明日', '昨日', '今', '毎日', '毎朝', '毎晩', '毎週', '今週', '来週', '先週', '今月', '来月', '先月', '今年', '来年', '去年', '今朝', '今晩', '昨夜', 'あさって', '最近', '今度', 'いつも', 'ときどき', 'たいてい', 'よく', 'あした', 'きのう', 'きょう']);
/** Particles after which a phrase can change places with another. と and の lead on to the next phrase, so they stay with it. */
const FREE = new Set(['は', 'が', 'を', 'に', 'で', 'へ', 'から', 'まで', 'も']);

function permutations<T>(xs: T[]): T[][] {
  if (xs.length < 2) return [xs];
  return xs.flatMap((x, i) => permutations([...xs.slice(0, i), ...xs.slice(i + 1)]).map((p) => [x, ...p]));
}

/** A phrase that ends in a verb («作った», «食べて», «行く») and not in a particle; the adverbs that look like one are left out. */
const VERBISH = /(?:[るうくぐすつぬぶむたてで]|んだ|ない|ば)$/;
const NOT_VERB = new Set(['すぐ', 'まっすぐ', 'もうすぐ', 'よく', '早く', '近く', '全然', 'はじめて', '初めて', 'どうして', 'そう', 'どう']);
const verbish = (p: string): boolean => {
  const w = plain(p);
  return !p.includes(CUT) && VERBISH.test(w) && !NOT_VERB.has(w);
};

/** The orders of one clause that are just as right: the phrases before the last one change places, but a topic (は) never follows a が
 *  or を phrase, and a phrase that belongs to the next («わたしの», «大きい», «この») stays with it. A smaller clause inside the sentence
 *  («友だちが 作った ケーキを», «車を 運転する ことが», from chapter 10) keeps its own order and moves as one; only a topic before it is free. */
function clauseOrders(clause: string): string[] {
  let groups: Array<{ text: string; end: string }> = [];
  let inner = -1;
  let held: string[] = [];
  const phrases = clause.split(/\s+/).filter(Boolean);
  phrases.forEach((p, i) => {
    held.push(p);
    const tiles = p.split(CUT);
    const last = plain(tiles.at(-1)!);
    const when = held.length === 1 && WHEN.has(plain(p));
    const zuniwa = last === 'は' && /ずに$/.test(plain(tiles[0])); // 笑わずに‿は いられません: one thing, not a topic
    if (i === phrases.length - 1 || when || (tiles.length > 1 && FREE.has(last) && !zuniwa)) {
      const first = plain(tiles[0]);
      const joined = /[てで]$/.test(first) && (last === 'は' || last === 'も') && tiles.length === 2 && first.length > 1; // 入っては, 飲んでも
      const purpose = last === 'に' && /(?:[いきぎしちにびみりえけげせてねべめれ]|^見)$/.test(first) && /^[行来帰]/.test(plain(phrases[i + 1] ?? '')); // 迎えに 行きます
      const about = held.slice(0, -1).some((x) => verbish(x) || (groups.at(-1)?.end === 'が' && plain(x).endsWith('い'))); // ポケットが 多い かばんが
      if (i < phrases.length - 1 && (about || joined || purpose)) inner = groups.length;
      groups.push({ text: held.join(' '), end: when ? 'when' : last });
      held = [];
    }
  });
  if (inner > 0) {
    let from = 0;
    while (from < inner && groups[from].end === 'は') from++;
    groups = [...groups.slice(0, from), { text: groups.slice(from, inner + 1).map((g) => g.text).join(' '), end: groups[inner].end }, ...groups.slice(inner + 1)];
  }
  if (groups.length < 3 || groups.length > 6) return [clause];
  const last = groups.pop()!;
  return permutations(groups)
    .filter((p) => !p.some((g, i) => g.end === 'は' && p.slice(0, i).some((x) => x.end === 'が' || x.end === 'を')))
    .map((p) => [...p, last].map((g) => g.text).join(' '));
}

/** Every word order of a text that is as right as its own (its own among them). Clauses and sentences keep their places. */
export function jaOrders(s: string): string[] {
  const clauses = s.split(/(?<=[。、？！])\s*/).filter(Boolean);
  return clauses.map(clauseOrders).reduce<string[]>((all, orders) => all.flatMap((a) => orders.map((o) => (a ? a + ' ' + o : o))), ['']).slice(0, 200);
}

/** Do the tiles, in this order, make the sentence (or an order just as right)? */
export function jaBuilt(built: string[], sentence: string): boolean {
  const b = squash(built.join(''));
  return jaOrders(sentence).some((o) => squash(o) === b);
}

// ---------------------------------------------------------------- the voice

/** Kanji a device voice may read another way: these are spoken from their kana. */
const SAY_KANA = new Set(['何', '人', '四', '七', '九', '私', '明日', '家', '後', '一日', '日本', '方', '一人', '二人', '月', '年', '日', '回', '何月', '何日', '開', '空', '降', '止', '外', '昨夜']);
/** The days of the month as figures (5日 いつか) are spoken from their kana too. */
const DAY = /^\d+日$/;
export const jaSpeech = (s: string): string =>
  s
    .replace(RUBY, (_, base: string, kana: string) => (SAY_KANA.has(base) || DAY.test(base) ? kana : base))
    .replaceAll(CUT, '')
    .replace(/(?<=[^\x00-\x7f]) +(?=[^\x00-\x7f])/g, '');

// ---------------------------------------------------------------- romaji (Hepburn, long vowels with a line: Tōkyō)

const ROMAJI: Record<string, string> = {
  あ: 'a', い: 'i', う: 'u', え: 'e', お: 'o', か: 'ka', き: 'ki', く: 'ku', け: 'ke', こ: 'ko', が: 'ga', ぎ: 'gi', ぐ: 'gu', げ: 'ge', ご: 'go',
  さ: 'sa', し: 'shi', す: 'su', せ: 'se', そ: 'so', ざ: 'za', じ: 'ji', ず: 'zu', ぜ: 'ze', ぞ: 'zo', た: 'ta', ち: 'chi', つ: 'tsu', て: 'te', と: 'to',
  だ: 'da', ぢ: 'ji', づ: 'zu', で: 'de', ど: 'do', な: 'na', に: 'ni', ぬ: 'nu', ね: 'ne', の: 'no', は: 'ha', ひ: 'hi', ふ: 'fu', へ: 'he', ほ: 'ho',
  ば: 'ba', び: 'bi', ぶ: 'bu', べ: 'be', ぼ: 'bo', ぱ: 'pa', ぴ: 'pi', ぷ: 'pu', ぺ: 'pe', ぽ: 'po', ま: 'ma', み: 'mi', む: 'mu', め: 'me', も: 'mo',
  や: 'ya', ゆ: 'yu', よ: 'yo', ら: 'ra', り: 'ri', る: 'ru', れ: 're', ろ: 'ro', わ: 'wa', を: 'o', ん: 'n', ゔ: 'vu',
  ゃ: 'ya', ゅ: 'yu', ょ: 'yo', ぁ: 'a', ぃ: 'i', ぅ: 'u', ぇ: 'e', ぉ: 'o',
};
const LONG: Record<string, string> = { a: 'ā', i: 'ī', u: 'ū', e: 'ē', o: 'ō' };
/** Greetings that end in the particle は. */
const WA_WORDS = /^(こんにち|こんばん)は$/;

function wordRomaji(kana: string): string {
  if (kana === 'は') return 'wa';
  if (kana === 'へ') return 'e';
  const w = [...kana.replace(WA_WORDS, '$1わ')].map((c) => (c >= 'ァ' && c <= 'ヴ' ? String.fromCharCode(c.charCodeAt(0) - 0x60) : c));
  let out = '';
  let double = false;
  for (let i = 0; i < w.length; i++) {
    const c = w[i];
    if (c === 'っ') {
      double = true;
      continue;
    }
    if (c === 'ー') {
      out = out.replace(/[aiueo]$/, (v) => LONG[v]);
      continue;
    }
    let r = ROMAJI[c];
    if (r === undefined) {
      out += c;
      continue;
    }
    const small = w[i + 1];
    if (small && 'ゃゅょ'.includes(small) && r.length > 1 && r.endsWith('i')) {
      const v = ROMAJI[small];
      r = /^(shi|chi|ji)$/.test(r) ? r.slice(0, -1) + v[1] : r.slice(0, -1) + v;
      i++;
    } else if (small && 'ぁぃぅぇぉ'.includes(small)) {
      r = r === 'u' ? 'w' + ROMAJI[small] : r.slice(0, -1) + ROMAJI[small];
      i++;
    }
    if (double) {
      r = (r.startsWith('ch') ? 't' : r[0]) + r;
      double = false;
    }
    // «ん» before a vowel or y: kin'yōbi.
    if (c === 'ん' && w[i + 1] && /^[aiueoy]/.test(ROMAJI[w[i + 1]] ?? '')) r = "n'";
    const prev = out.at(-1);
    if ((c === 'う' && (prev === 'o' || prev === 'u')) || (c === 'あ' && prev === 'a') || (c === 'お' && prev === 'o')) {
      out = out.slice(0, -1) + LONG[prev!];
      continue;
    }
    out += r;
  }
  return out;
}

/** A word or sentence in romaji: «{水|みず}‿を» → «mizu o». */
export const romaji = (s: string): string =>
  s
    .replace(RUBY, '$2')
    .replace(/〜/g, '')
    .split(/[\s‿]+/)
    .filter(Boolean)
    .map((x) => x.replace(/[^。、？！（）/]+/g, wordRomaji).replace(/。/g, '.').replace(/、/g, ',').replace(/？/g, '?').replace(/！/g, '!'))
    .join(' ');
