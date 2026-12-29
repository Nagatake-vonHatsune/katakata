#!/usr/bin/env node
// The checks for the data of Kedai Tanaka (content/kedai/<course>.json) and Jaring! (content/jaring/<course>.json), part of
// `npm run content:check`: the format, every word of a web is a card of its chapter or an earlier one, a web has four different words, and every
// sentence the shop can say uses only words taught by its chapter. `node tools/games-check.mjs` runs it alone.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { malayProblems } from './cerita-check.mjs';
import { gateFor, loadCourse, ROOT, ruleHits } from './course-check.mjs';

const LANGS = ['ms', 'en', 'ja'];
const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
const under = (d) => (existsSync(d) ? readdirSync(d, { recursive: true, withFileTypes: true }).filter((e) => e.isFile() && e.name.endsWith('.json')).map((e) => read(join(e.parentPath ?? e.path, e.name))) : []);

/** Every live card of a course with the first chapter it is in (the ⚡ words left out). */
export function cardChapters(lang, root = ROOT) {
  const dirs = lang === 'ms' ? ['content/ms/kelas', 'content/ms/dunia'] : [`content/${lang}/kelas`];
  const m = new Map();
  for (const p of dirs.flatMap((d) => under(join(root, d))))
    if (p.status === 'live') for (const c of p.cards) { const t = c.term ?? c.text; if (!(m.get(t) <= p.chapter)) m.set(t, p.chapter); }
  return m;
}

/** What the shop can say: each thing with its counter, one and several, and a price. */
export function shopSentences(s) {
  const say = (tpl, x) => tpl.replace(/\{(\w+)\}/g, (_, k) => x[k] ?? `{${k}}`);
  const [n, money] = s.lang === 'en' ? ['three', 'four ringgit fifty sen'] : s.lang === 'ms' ? ['tiga', 'empat ringgit lima puluh sen'] : ['', ''];
  if (s.counts) return s.items.flatMap((i) => s.counts[i.counter].map((counter) => say(s.say.many, { word: i.word, counter }))).concat(say(s.say.price, { money: '{450円|よんひゃくごじゅうえん}' }), s.say.thanks);
  return s.items.flatMap((i) => {
    const one = s.ones ? s.ones[i.counter] : i.counter;
    const x = { word: i.word, n, counter: i.counter, counters: s.plurals?.[i.counter] ?? i.counter };
    return [...(one ? [say(s.say.one, { ...x, one, counter: one })] : []), say(s.say.many, x)];
  }).concat(say(s.say.price, { money }), s.say.thanks);
}

export function checkGames(root = ROOT) {
  const errors = [];
  const counts = {};
  for (const lang of LANGS) {
    const wf = join(root, 'content', 'jaring', `${lang}.json`);
    if (existsSync(wf)) {
      const d = read(wf);
      const cards = cardChapters(lang, root);
      if (d.schema !== 'katakata.jaring/1' || d.lang !== lang) errors.push(`content/jaring/${lang}.json: schema or lang`);
      const seen = new Set();
      for (const w of d.webs) {
        const at = `content/jaring/${lang}.json: chapter ${w.chapter} «${w.hub}»`;
        if (!w.topic) errors.push(`${at}: no topic`);
        if (seen.has(`${w.chapter}|${w.hub}`)) errors.push(`${at}: twice`);
        seen.add(`${w.chapter}|${w.hub}`);
        if (w.links.length !== 4 || new Set([w.hub, ...w.links]).size !== 5) errors.push(`${at}: needs four different words`);
        for (const t of [w.hub, ...w.links]) if (!(cards.get(t) <= w.chapter)) errors.push(`${at}: «${t}» ${cards.has(t) ? `is taught in chapter ${cards.get(t)}` : 'has no card'}`);
      }
      counts[`jaring ${lang}`] = d.webs.length;
    }
    const sf = join(root, 'content', 'kedai', `${lang}.json`);
    if (existsSync(sf)) {
      const s = read(sf);
      const file = `content/kedai/${lang}.json`;
      if (s.schema !== 'katakata.kedai/1' || s.lang !== lang) errors.push(`${file}: schema or lang`);
      for (const i of s.items) {
        if (i.also?.includes(i.counter)) errors.push(`${file}: «${i.word}» lists its own counter as another`);
        if (!(i.price[0] >= 10 && i.price[0] < i.price[1] && i.price[1] * 2 <= 9900 && i.price.every((x) => x % 10 === 0))) errors.push(`${file}: «${i.word}» price`);
        if (s.counts && s.counts[i.counter]?.length !== 5) errors.push(`${file}: «${i.counter}» needs its five forms`);
        if (s.plurals && !s.plurals[i.counter]) errors.push(`${file}: no plural for «${i.counter}»`);
      }
      const texts = shopSentences(s);
      if (lang === 'ms') errors.push(...malayProblems(texts.map((text) => ({ at: file, chapter: s.chapter, text }))));
      else {
        const c = loadCourse(lang, root);
        const gate = gateFor(c.rules, c.packs.slice().sort((a, b) => a.chapter - b.chapter));
        for (const text of texts) {
          for (const h of ruleHits(c.rules, text, s.chapter)) errors.push(`${file}: «${text}»: ${h.id}, ${h.why}`);
          const miss = [...new Set(gate.unknown(text, s.chapter))];
          if (miss.length) errors.push(`${file}: «${text}» uses ${miss.join(', ')}, not taught by chapter ${s.chapter}`);
        }
      }
      counts[`kedai ${lang}`] = s.items.length;
    }
  }
  return { errors, counts };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { errors, counts } = checkGames();
  console.log(`games: ${Object.entries(counts).map(([k, n]) => `${k} ${n}`).join(', ')}, ${errors.length} problem(s)`);
  for (const e of errors) console.log(`  ✗ ${e}`);
  if (errors.length) process.exit(1);
}
