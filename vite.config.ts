import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync, writeFileSync, existsSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

const root = import.meta.dirname;

function walk(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

/**
 * virtual:katakata-content — every *live* pack of every course (content/ms, content/en, content/ja: every two-letter folder), bundled into
 * the app so it works offline. Draft packs stay in the repo but never ship.
 * Also lists recorded audio clips in public/audio (plan B for phones with no
 * Malay voice).
 */
function contentPlugin(): Plugin {
  const id = 'virtual:katakata-content';
  const resolved = '\0' + id;
  return {
    name: 'katakata-content',
    resolveId(source) {
      return source === id ? resolved : null;
    },
    load(source) {
      if (source !== resolved) return null;
      // content/<lang>/bacaan holds passages and latihan drills, not packs, and guru teacher pages (src/core/bacaan.ts, latihan.ts and course-guru.ts load those).
      const files = readdirSync(join(root, 'content')).filter((l) => /^[a-z]{2}$/.test(l)).sort().flatMap((l) => walk(join(root, 'content', l)).filter((f) => f.endsWith('.json') && !/[\\/](?:bacaan|latihan|guru)[\\/]c\d\db?\.json$/.test(f)).sort());
      const packs = [];
      for (const f of files) {
        this.addWatchFile(f);
        const pack = JSON.parse(readFileSync(f, 'utf8'));
        if (pack.status === 'live') packs.push(pack);
      }
      const audio = walk(join(root, 'public', 'audio'))
        .filter((f) => /\.(mp3|m4a|ogg|wav)$/.test(f))
        .map((f) => relative(join(root, 'public'), f).split('\\').join('/'));
      return `export const packs = ${JSON.stringify(packs)};\nexport const audioClips = ${JSON.stringify(audio)};\n`;
    },
  };
}

/**
 * virtual:katakata-guru — the Guru area in teacher mode: `index` (chapter numbers and stage titles, small) and `loaders` (one dynamic import per live chapter or
 * stage file, so each is its own chunk and loads when that screen opens). Learners never download any of it; the service worker precaches every chunk like the
 * rest of the build.
 */
function guruPlugin(): Plugin {
  const id = 'virtual:katakata-guru';
  const resolved = '\0' + id;
  const files = () => walk(join(root, 'content', 'guru')).filter((f) => f.endsWith('.json') && !f.endsWith('mentions.json')).sort();
  return {
    name: 'katakata-guru',
    resolveId(source) {
      if (source === id) return resolved;
      return source.startsWith(id + '/') ? '\0' + source : null;
    },
    load(source) {
      // one module per chapter or stage file (virtual:katakata-guru/c10): each becomes its own chunk, loaded when that screen opens
      if (source.startsWith(resolved + '/')) {
        const key = source.slice(resolved.length + 1);
        for (const f of files()) {
          const g = JSON.parse(readFileSync(f, 'utf8'));
          const k = g.schema === 'katakata.guru.stage/1' ? g.id : String(g.chapter);
          if (g.status === 'live' && k === key) {
            this.addWatchFile(f);
            return `export default ${JSON.stringify(g)};\n`;
          }
        }
        return null;
      }
      if (source !== resolved) return null;
      const chapters: Array<{ chapter: number; id: string }> = [];
      const stages: Array<{ id: string; stage: number; after_chapter: number; title: unknown }> = [];
      for (const f of files()) {
        this.addWatchFile(f);
        const g = JSON.parse(readFileSync(f, 'utf8'));
        if (g.status !== 'live') continue;
        if (g.schema === 'katakata.guru.stage/1') stages.push({ id: g.id, stage: g.stage, after_chapter: g.after_chapter, title: g.title });
        else chapters.push({ chapter: g.chapter, id: g.id });
      }
      const loaders = [...chapters.map((c) => [String(c.chapter), c.chapter]), ...stages.map((x) => [x.id, x.id])]
        .map(([k, key]) => `${JSON.stringify(k)}: () => import(${JSON.stringify(id + '/' + key)})`)
        .join(',\n  ');
      return `export const index = ${JSON.stringify({ chapters, stages })};\nexport const loaders = {\n  ${loaders}\n};\n`;
    },
  };
}

/** Puts src/page-guard.js at the top of both pages, in the page itself: it has to be there when a file is not. */
function pageGuardPlugin(): Plugin {
  const mark = '<!-- page-guard -->';
  return {
    name: 'katakata-page-guard',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        if (!html.includes(mark)) throw new Error(`a page has no ${mark}`);
        return html.replace(mark, () => `<script>\n${readFileSync(join(root, 'src', 'page-guard.js'), 'utf8')}</script>`);
      },
    },
  };
}

/** Writes dist/sw.js with a precache list of every built file (offline after first visit). */
function serviceWorkerPlugin(): Plugin {
  let outDir = 'dist';
  return {
    name: 'katakata-sw',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const files = walk(outDir)
        .map((f) => relative(outDir, f).split('\\').join('/'))
        .filter((f) => f !== 'sw.js' && !f.startsWith('.') && f !== '_headers' && f !== '404.html' && !f.endsWith('.md'))
        .sort();
      const hash = createHash('sha256');
      for (const f of files) hash.update(f).update(readFileSync(join(outDir, f)));
      const template = readFileSync(join(root, 'src', 'sw-template.js'), 'utf8');
      const version = hash.update(template).digest('hex').slice(0, 12); // a new worker never shares its cache with the one before
      const urls = files.map((f) => './' + f.replace(/(^|\/)index\.html$/, '$1'));
      writeFileSync(
        join(outDir, 'sw.js'),
        template.replace('__VERSION__', version).replace('__PRECACHE__', JSON.stringify(urls, null, 0)),
      );
    },
  };
}

const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));

export default defineConfig({
  base: './',
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  plugins: [contentPlugin(), guruPlugin(), pageGuardPlugin(), serviceWorkerPlugin()],
  build: {
    target: 'es2020',
    rollupOptions: {
      input: {
        main: resolve(root, 'index.html'),
        teacher: resolve(root, 'teacher', 'index.html'),
      },
    },
  },
  test: {
    environment: 'node',
    include: ['tests/unit/**/*.test.ts'],
    // The content checks (the affix guard over every pack, the Guru check over every chapter and stage) take several seconds on a slow
    // CI runner while the other test files run beside them; the default 5 s timed out there.
    testTimeout: 30000,
  },
} as Parameters<typeof defineConfig>[0]);
