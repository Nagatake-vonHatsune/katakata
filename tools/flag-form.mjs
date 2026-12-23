// npm run flag:form <form link> [--html saved-page.html]
// Writes content/feedback-form.json from the teacher's Google Form, so the ⚑ button can send reports.
// Same parsing as Hanashishou's src/feedback/formpage.ts (exported here for tests/unit/flag.test.ts).
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const TITLES = { who: 'who', app: 'app', where: 'where', 'on screen': 'screen', typed: 'typed', note: 'note' };
const FIELDS = ['who', 'app', 'where', 'screen', 'typed', 'note'];

export function formId(url) {
  return /\/forms\/d\/e\/([A-Za-z0-9_-]+)\//.exec(url + '/')?.[1] ?? null;
}

export function parseFormPage(html, url) {
  const id = formId(url);
  if (!id) throw new Error(`Not a Google Form link: ${url}`);
  const m = /FB_PUBLIC_LOAD_DATA_\s*=\s*(\[[\s\S]*?\]);\s*<\/script>/.exec(html);
  if (!m) throw new Error('The page has no form data (is the form published and open to anyone?)');
  const items = JSON.parse(m[1])?.[1]?.[1] ?? [];
  /** @type {Record<string, string>} */
  const entries = {};
  for (const item of items) {
    const field = TITLES[String(item?.[1] ?? '').trim().toLowerCase()];
    const entry = item?.[4]?.[0]?.[0];
    if (field && typeof entry === 'number') entries[field] = `entry.${entry}`;
  }
  const missing = FIELDS.filter((k) => !entries[k]);
  if (missing.length) throw new Error(`Questions not found: ${missing.join(', ')} (titles must be Who, App, Where, On screen, Typed, Note)`);
  return { action: `https://docs.google.com/forms/d/e/${id}/formResponse`, entries };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const url = args.find((a) => /^https:\/\//.test(a));
  const at = args.indexOf('--html');
  if (!url) {
    console.error('Usage: npm run flag:form <https://docs.google.com/forms/d/e/…/viewform> [--html page.html]');
    process.exit(1);
  }
  const res = at >= 0 ? null : await fetch(url, { redirect: 'follow' });
  const html = at >= 0 ? readFileSync(args[at + 1], 'utf8') : await res.text();
  const form = parseFormPage(html, res?.url ?? url);
  writeFileSync(new URL('../content/feedback-form.json', import.meta.url), JSON.stringify(form, null, 2) + '\n');
  console.log(`content/feedback-form.json written: ${form.action}`);
}
