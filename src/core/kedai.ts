// Kedai Tanaka (#/kedai; the product spec's shop game, level 4): buy things at the counter. Each purchase has two steps: ask for the thing
// with the right counter («tiga biji telur», «two cups of tea»), then hear the price and put that exact money on the counter.
// Data: content/kedai/<course>.json (what is sold, its counter, other counters that would also be right, the price of one in sen).
// Pure: no DOM; practice only, nothing is saved. Checked by tools/games-check.mjs.
import { course, type Course } from './course';
import { formatMoney, moneyReading, numberToWords, shuffled, type Rng } from './nombor';

export interface KedaiItem {
  pic: string;
  /** A mark on the picture where the thing alone doesn't show the measure: «kg», a box. */
  badge?: string;
  word: string;
  counter: string;
  /** Counters that are right too, or could be: never offered as a wrong answer. */
  also?: string[];
  /** The price of one, in sen: the lowest and the highest. */
  price: [number, number];
}

export interface KedaiShop {
  schema: 'katakata.kedai/1';
  lang: Course;
  chapter: number;
  /** {n} the number, {counter}/{counters} one or several, {one} the se- form, {word}, {money}. */
  say: { one: string; many: string; price: string; thanks: string };
  ones?: Record<string, string>;
  plurals?: Record<string, string>;
  /** Japanese: the number and the counter are one word with its own reading («{3本|さんぼん}»), for 1 to 5. */
  counts?: Record<string, string[]>;
  /** The counters' own cards, where another card has the same word («本», a book). */
  cards?: Record<string, string>;
  /** What prices are in: yen, or sen (the usual). */
  money?: 'yen';
  items: KedaiItem[];
}

const files = import.meta.glob<KedaiShop>('../../content/kedai/*.json', { eager: true, import: 'default' });
export const SHOPS: KedaiShop[] = Object.values(files);
export const shopFor = (c: Course = course): KedaiShop | undefined => SHOPS.find((s) => s.lang === c);

/** Purchases in a visit, and the most answers offered for the counter (three where few counters are plainly wrong). */
export const KEDAI_SIZE = 5;
export const KEDAI_OPTIONS = 4;
/** What is in the purse: notes and coins, in sen, or in yen. */
export const PURSE = [5000, 2000, 1000, 500, 100, 50, 20, 10] as const;
export const PURSE_YEN = [5000, 1000, 500, 100, 50, 10] as const;
export const purseOf = (shop: KedaiShop): readonly number[] => (shop.money === 'yen' ? PURSE_YEN : PURSE);
/** The smallest note: RM1, or 1,000 yen. */
export const isNote = (v: number, shop: KedaiShop): boolean => v >= (shop.money === 'yen' ? 1000 : 100);

export interface Purchase {
  item: KedaiItem;
  n: number;
  /** The words offered for the gap («biji», «ekor»; for one, «sebiji»), and which is right. */
  options: string[];
  /** The counter of each option, without its number. */
  counters: string[];
  answer: number;
  /** The order with a gap where the counter goes, and whole. */
  gap: [string, string];
  order: string;
  cents: number;
  /** The price as it is said, whole («Harganya empat ringgit lima puluh sen.»), and the money alone. */
  price: string;
  money: string;
}

const EN_ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const EN_TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
/** 0 to 999 in English words. */
export function englishNumber(n: number): string {
  if (n < 20) return EN_ONES[n];
  if (n < 100) return EN_TENS[Math.floor(n / 10)] + (n % 10 ? '-' + EN_ONES[n % 10] : '');
  return `${EN_ONES[Math.floor(n / 100)]} hundred` + (n % 100 ? ` and ${englishNumber(n % 100)}` : '');
}

export function sayNumber(n: number, c: Course): string {
  return c === 'en' ? englishNumber(n) : numberToWords(n);
}
const KANA = ['', 'いち', 'に', 'さん', 'よん', 'ご', 'ろく', 'なな', 'はち', 'きゅう'];
/** 1 to 9,999 yen as it is said: «{1350円|せんさんびゃくごじゅうえん}». */
export function yenText(n: number): string {
  const part = (d: number, unit: string, odd: Record<number, string>) => (d ? odd[d] ?? (d === 1 ? '' : KANA[d]) + unit : '');
  const kana =
    part(Math.floor(n / 1000) % 10, 'せん', { 3: 'さんぜん', 8: 'はっせん' }) +
    part(Math.floor(n / 100) % 10, 'ひゃく', { 3: 'さんびゃく', 6: 'ろっぴゃく', 8: 'はっぴゃく' }) +
    part(Math.floor(n / 10) % 10, 'じゅう', {}) +
    KANA[n % 10];
  return `{${n}円|${kana}えん}`;
}

export function sayMoney(cents: number, c: Course): string {
  if (c === 'ja') return yenText(cents);
  if (c !== 'en') return moneyReading(cents).text;
  const rm = Math.floor(cents / 100);
  const sen = cents % 100;
  return [rm ? `${englishNumber(rm)} ringgit` : '', sen ? `${englishNumber(sen)} sen` : ''].filter(Boolean).join(' ');
}

const capital = (s: string) => s[0].toUpperCase() + s.slice(1);
const fill = (s: string, x: Record<string, string>) => capital(s.replace(/\{(\w+)\}/g, (_, k: string) => x[k] ?? ''));

/** The word for the gap: the counter as the number wants it. */
export function counterForm(shop: KedaiShop, counter: string, n: number): string {
  if (shop.counts) return shop.counts[counter][n - 1];
  if (n === 1) return shop.ones ? shop.ones[counter] ?? counter : counter;
  return shop.plurals?.[counter] ?? counter;
}

/** Can this thing be bought one at a time? Only where the se- form is one the course teaches. */
const oneOk = (shop: KedaiShop, counter: string) => !shop.ones || counter in shop.ones;

export function purchase(shop: KedaiShop, item: KedaiItem, n: number, unit: number, rng: Rng): Purchase {
  const template = n === 1 ? shop.say.one : shop.say.many;
  const counters = [...new Set(shop.items.map((i) => i.counter))].filter((c) => c !== item.counter && !item.also?.includes(c) && (n > 1 || oneOk(shop, c)));
  const options = shuffled(rng, [item.counter, ...shuffled(rng, counters).slice(0, KEDAI_OPTIONS - 1)]);
  const form = counterForm(shop, item.counter, n);
  const words = { n: sayNumber(n, shop.lang), word: item.word };
  const split = fill(template.replace(/\{(counter|counters|one)\}/, '\u0000'), words).split('\u0000');
  const cents = unit * n;
  const money = sayMoney(cents, shop.lang);
  return {
    item,
    n,
    options: options.map((c) => counterForm(shop, c, n)),
    counters: options,
    answer: options.indexOf(item.counter),
    gap: [split[0], split[1]],
    order: split[0] + form + split[1],
    cents,
    price: fill(shop.say.price, { money }),
    money,
  };
}

const int = (rng: Rng, lo: number, hi: number) => lo + Math.floor(rng() * (hi - lo + 1));

/** A visit: different things, different counters where there are enough, never above RM100 (or 10,000 yen). */
export function visit(shop: KedaiShop, rng: Rng = Math.random, size = KEDAI_SIZE): Purchase[] {
  const out: Purchase[] = [];
  const counters = new Set<string>();
  const pool = shuffled(rng, shop.items);
  for (const strict of [true, false])
    for (const item of pool) {
      if (out.length >= size) break;
      if (out.some((p) => p.item === item) || (strict && counters.has(item.counter))) continue;
      counters.add(item.counter);
      const unit = int(rng, item.price[0] / 10, item.price[1] / 10) * 10;
      const most = Math.min(5, Math.floor(9900 / unit));
      const n = oneOk(shop, item.counter) && rng() < 0.2 ? 1 : int(rng, 2, Math.max(2, most));
      const p = purchase(shop, item, n, unit, rng);
      // «sebiji» against one other word is no question: buy two instead.
      out.push(p.options.length < 3 ? purchase(shop, item, 2, unit, rng) : p);
    }
  return out;
}

/** The fewest notes and coins for a sum: shown when the learner asks for help. */
export function change(cents: number, purse: readonly number[] = PURSE): number[] {
  const out: number[] = [];
  let left = cents;
  for (const v of purse) while (left >= v) { out.push(v); left -= v; }
  return out;
}

/** A sum in figures: «RM4.50», «450円». */
export const showMoney = (v: number, shop?: KedaiShop): string => (shop?.money === 'yen' ? `${v}円` : formatMoney(v));
export const moneyLabel = (cents: number, shop?: KedaiShop): string => (shop?.money === 'yen' ? showMoney(cents, shop) : cents < 100 ? `${cents} sen` : cents % 100 ? formatMoney(cents) : `RM${cents / 100}`);
