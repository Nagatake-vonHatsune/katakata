// An update caught halfway: a style sheet that is not found or comes back empty, a wrong copy kept on the phone, an update whose pages
// are still the old ones. Kata-Kata and the Teacher Desk must open with their styles by themselves, never reload without end, and leave
// the learner's progress alone (24 Dec 2026: the live app opened once without its styles while an update went out).
// Serves dist/ itself, as Cloudflare does (a missing file answers 404; `vite preview` would answer with the page).
// Usage: npm run build && node tests/e2e/half-update.cjs
const { chromium, devices } = require('playwright');
const fs = require('fs');
const http = require('http');
const path = require('path');

const DIST = path.join(__dirname, '..', '..', 'dist');
const PORT = 4194;
const BASE = `http://localhost:${PORT}/`;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.mp3': 'audio/mpeg' };

/** `answer(path)` can stand in for a file: { status, type, body }, or null for the file as built. `next` serves the pages, the worker or both of the next release. */
let answer = () => null;
let next = { pages: false, rest: false };
const sheets = fs.readdirSync(path.join(DIST, 'assets')).filter((f) => f.endsWith('.css'));
/** The next release: the same app with every style sheet under a new name, so the old names are gone. */
const renamed = (text) => sheets.reduce((s, f) => s.split(f).join(f.replace(/\.css$/, '-next.css')), text).replace(/const VERSION = '(\w+)'/, "const VERSION = '$1next'");
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, BASE).pathname);
  if (p.endsWith('/')) p += 'index.html';
  const send = (status, type, body) => res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'public, max-age=0, must-revalidate' }).end(body);
  const odd = answer(p);
  if (odd) return send(odd.status, odd.type, odd.body);
  const isNew = p.endsWith('.html') ? next.pages : next.rest;
  let file = p;
  if (isNew && p.endsWith('.css')) {
    if (!p.endsWith('-next.css')) return send(404, 'text/plain', '');
    file = p.replace(/-next\.css$/, '.css');
  }
  const full = path.join(DIST, file);
  if (!full.startsWith(DIST) || !fs.existsSync(full) || !fs.statSync(full).isFile()) return send(404, 'text/plain', '');
  const ext = path.extname(full);
  const body = fs.readFileSync(full);
  send(200, TYPES[ext] || 'application/octet-stream', isNew && /^\.(html|js|css)$/.test(ext) ? renamed(body.toString('utf8')) : body);
});

const check = (ok, what) => {
  if (!ok) throw new Error(what);
  console.log(`  ok: ${what}`);
};
const isStyled = () => {
  const s = [...document.styleSheets].filter((x) => x.href);
  return !!document.querySelector('#app *, #desk *') && s.length > 0 && document.querySelectorAll('link[rel~=stylesheet]').length === s.length && s.every((x) => x.cssRules.length > 0) && s.some((x) => x.cssRules.length > 100);
};
const styled = (page, what) => page.waitForFunction(isStyled, null, { timeout: 25000 }).then(() => check(true, what), () => check(false, `${what} (still without styles after 25 s)`));
const loads = (page) => {
  const n = { count: 0 };
  page.on('load', () => n.count++);
  return n;
};
/** A learner who has been through the first questions, with the offline copy in place. */
const learner = async (browser) => {
  const ctx = await browser.newContext({ ...devices['Pixel 7'] });
  const page = await ctx.newPage();
  await page.goto(BASE);
  await page.getByRole('button', { name: '日本語' }).click();
  await page.getByRole('button', { name: '次へ' }).click();
  await page.getByRole('textbox').fill('Tanaka');
  await page.getByRole('button', { name: '次へ' }).click();
  await page.getByRole('button', { name: '聞こえない' }).click();
  await page.getByRole('button', { name: '次へ' }).click();
  await page.getByRole('button', { name: 'はじめる' }).click();
  await page.waitForSelector('.today');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  return { ctx, page };
};
const stored = (page) => page.evaluate(() => new Promise((resolve, reject) => {
  const open = indexedDB.open('katakata', 1);
  open.onerror = () => reject(open.error);
  open.onsuccess = () => {
    const all = open.result.transaction('kv').objectStore('kv').getAll();
    all.onsuccess = () => (open.result.close(), resolve(JSON.stringify(all.result).includes('Tanaka')));
  };
}));
/** Puts `body` in place of the kept copy of `url` (or of the page's style sheets). */
const spoil = (page, body, type, url) => page.evaluate(async ([text, t, u]) => {
  const urls = u ? [new URL(u, location.href).href] : [...document.querySelectorAll('link[rel~=stylesheet]')].map((l) => l.href);
  let n = 0;
  for (const name of await caches.keys()) {
    const c = await caches.open(name);
    for (const href of urls) {
      if (!(await c.match(href))) continue;
      await c.put(href, new Response(text, { headers: { 'Content-Type': t } }));
      n++;
    }
  }
  return n === urls.length;
}, [body, type, url]);

const cases = {
  'a style sheet that is not found, twice': async (browser) => {
    for (const where of ['', 'teacher/']) {
      const ctx = await browser.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block' });
      const page = await ctx.newPage();
      const misses = {};
      answer = (p) => (p.endsWith('.css') && (misses[p] = (misses[p] || 0) + 1) <= 2 ? { status: 404, type: 'text/plain', body: '' } : null);
      await page.goto(BASE + where).catch(() => {});
      await styled(page, `/${where} opens with its styles`);
      await ctx.close();
    }
  },
  'a style sheet that comes back empty, or as the page': async (browser) => {
    for (const where of ['', 'teacher/']) {
      for (const odd of [{ status: 200, type: 'text/css', body: '' }, { status: 200, type: 'text/html', body: '<!doctype html><title>x</title>' }]) {
        const ctx = await browser.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block' });
        const page = await ctx.newPage();
        const misses = {};
        answer = (p) => (p.endsWith('.css') && (misses[p] = (misses[p] || 0) + 1) <= 1 ? odd : null);
        await page.goto(BASE + where).catch(() => {});
        await styled(page, `/${where} opens with its styles after ${odd.body ? 'the page in their place' : 'an empty sheet'}`);
        await ctx.close();
      }
    }
  },
  'a style sheet that stays missing': async (browser) => {
    const ctx = await browser.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block' });
    const page = await ctx.newPage();
    const n = loads(page);
    answer = (p) => (p.endsWith('.css') ? { status: 404, type: 'text/plain', body: '' } : null);
    await page.goto(BASE).catch(() => {});
    await page.waitForTimeout(25000);
    const before = n.count;
    await page.waitForTimeout(8000);
    check(n.count === before && before <= 5, `the page opens five times at most, then rests (${before} times, then ${n.count - before} more)`);
    check(await page.getByRole('button', { name: '日本語' }).count() > 0, 'the app can still be used without its styles');
    await ctx.close();
  },
  'a wrong copy kept on the phone': async (browser) => {
    const { ctx, page } = await learner(browser);
    for (const [what, body, type] of [['an empty sheet', '', 'text/css'], ['the page itself', '<!doctype html><title>x</title>', 'text/html']]) {
      check(await spoil(page, body, type), `the kept style sheet is now ${what}`);
      await page.reload().catch(() => {});
      await styled(page, 'the app opens with its styles');
    }
    const html = await page.evaluate(async () => (await (await caches.match('./')).text()).replace(/assets\/[\w.-]+\.css/g, 'assets/gone.css'));
    check(await spoil(page, html, 'text/html', './'), 'the kept page now names a style sheet that is gone');
    await page.reload().catch(() => {});
    await styled(page, 'the app opens with its styles');
    await page.waitForSelector('.today');
    check(await stored(page), 'the progress is still there');
    await page.goto(BASE + 'teacher/');
    check(await spoil(page, '', 'text/css'), 'the kept style sheets of the Teacher Desk are now empty');
    await page.reload().catch(() => {});
    await styled(page, 'the Teacher Desk opens with its styles');
    await ctx.close();
  },
  'offline': async (browser) => {
    const { ctx, page } = await learner(browser);
    await ctx.setOffline(true);
    const n = loads(page);
    await page.reload();
    await styled(page, 'a good copy opens offline with its styles');
    check(await spoil(page, '', 'text/css'), 'the kept style sheet is now empty');
    n.count = 0;
    await page.reload();
    await page.waitForSelector('.today');
    await page.waitForTimeout(5000);
    check(n.count === 1, `the page does not reload while there is no network (${n.count} load)`);
    await ctx.setOffline(false);
    await page.reload().catch(() => {});
    await styled(page, 'back online the styles return');
    check(await stored(page), 'the progress is still there');
    await ctx.close();
  },
  'an update whose pages are still the old ones': async (browser) => {
    const { ctx, page } = await learner(browser);
    const names = () => page.evaluate(async () => (await caches.keys()).join(' '));
    const first = await names();
    next = { pages: false, rest: true };
    const end = await page.evaluate(async () => {
      const reg = await navigator.serviceWorker.getRegistration();
      await reg.update().catch(() => {});
      const w = reg.installing || reg.waiting || reg.active;
      return new Promise((resolve) => {
        const look = () => /redundant|activated/.test(w.state) && resolve(w.state);
        w.addEventListener('statechange', look);
        look();
        setTimeout(() => resolve('timeout'), 20000);
      });
    });
    check(end === 'redundant', `the half update is not taken (${end})`);
    check((await names()) === first, 'the copy on the phone is the one from before');
    await page.reload().catch(() => {});
    await styled(page, 'the app opens with its styles');
    next = { pages: true, rest: true };
    await page.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update());
    for (let i = 0; i < 100 && ((await names()) === first || (await names()).includes(' ')); i++) await page.waitForTimeout(200);
    check((await names()) !== first && !(await names()).includes(' '), 'the whole update is on the phone, and the old copy is gone');
    await page.reload().catch(() => {});
    await styled(page, 'the app opens with its styles again');
    check(await page.locator('link[href*="-next.css"]').count() > 0, 'and it is the new version');
    await page.waitForSelector('.today');
    check(await stored(page), 'the progress is still there');
    await ctx.close();
  },
};

(async () => {
  await new Promise((resolve) => server.listen(PORT, resolve));
  const browser = await chromium.launch();
  const failed = [];
  for (const [name, run] of Object.entries(cases)) {
    answer = () => null;
    next = { pages: false, rest: false };
    console.log(name);
    try {
      await run(browser);
    } catch (e) {
      failed.push(name);
      console.log(`  FAILED: ${e.message.split('\n')[0]}`);
    }
    for (const c of browser.contexts()) await c.close();
  }
  await browser.close();
  server.close();
  console.log(failed.length ? `${failed.length} of ${Object.keys(cases).length} cases failed` : 'every case passed');
  process.exit(failed.length ? 1 : 0);
})();
