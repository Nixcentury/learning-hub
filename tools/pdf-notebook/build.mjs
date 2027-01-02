// Run from a disposable checkout of the pinned braiNOTES source (see rebuild.sh).
import { build } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
const notices = new Map([['braiNOTES 6682d32 · https://github.com/swimmingbrain/brainotes', readFileSync('LICENSE','utf8')]]);
const outDir = resolve(process.argv[2]);
await build({
  configFile: false, publicDir: false, base: './',
  resolve: { alias: { '$lib': resolve('src/lib'), '$app/environment': resolve('hub-env.js') } },
  plugins: [svelte({configFile:false}), {
    name: 'hub-notebook',
    transform(code, id) {
      // Share the Hub's existing copy of PDF.js and its data files. No app shell or SW.
      if (id.endsWith('/lib/pdf/pdf.ts')) {
        // Keep fewer decoded PDF previews in each touch pane, including
        // iPads that request a desktop website. Ink and page units stay intact.
        for (const part of ['const CACHE_PIXELS = 64_000_000;', 'ShotCache(CACHE_PIXELS, 8, 4)', 'const PARSED = 12;']) {
          if (!code.includes(part)) throw Error('Check upstream PDF cache settings');
        }
        return code.replace('const CACHE_PIXELS = 64_000_000;',
            'const tablet = navigator.maxTouchPoints > 1; const CACHE_PIXELS = tablet ? 20_000_000 : 64_000_000;')
          .replace('ShotCache(CACHE_PIXELS, 8, 4)', 'ShotCache(CACHE_PIXELS, tablet ? 3 : 8, tablet ? 2 : 4)')
          .replace('const PARSED = 12;', 'const PARSED = tablet ? 5 : 12;')
          .replace(/^import workerUrl .*;$/m,
          "const vendor = new URL('../../../vendor/pdfjs-6.4.299/', document.baseURI); const workerUrl = new URL('legacy/build/pdf.worker.min.mjs', vendor).href;")
          .replace("import('pdfjs-dist')\n    .then", "import(/* @vite-ignore */new URL('legacy/build/pdf.min.mjs', vendor).href)\n    .then")
          .replace('new URL(`pdfjs/${dir}/`, document.baseURI)',"new URL(dir + '/', vendor)");
      }
      // A page must never silently lose the source when both export paths fail.
      if (id.endsWith('/export/pdf.ts')) {
        if (!code.includes('if (picture) parts.push')) throw Error('Recheck PDF background fallback');
        // The white backing fill must not leak into the embedded PDF form.
        // A source may depend on PDF's initial black without specifying a colour.
        if (!code.includes('1 g ${box} f')) throw Error('Check PDF fill reset');
        return code.replace('1 g ${box} f', '1 g ${box} f 0 g 0 G')
          .replace('if (picture) parts.push', "if (!picture) throw Error('Missing PDF background'); parts.push");
      }
      if (id.endsWith('/engine/view.ts')) return code.replace("const BG_DEEP = '#111113'", "const BG_DEEP = '#e7ebf2'");
      if (id.endsWith('/storage/db.ts')) return code.replace("'brainotes'", "'learning-hub-pdf-notes-v1'");
      if (id.includes('/src/lib/')) return code.replaceAll("'brainotes-", "'hub-pdf-notes-");
    },
    enforce: 'pre',
    generateBundle(_, bundle) {
      for (const item of Object.values(bundle)) {
        if (item.type !== 'chunk') continue;
        for (const id of Object.keys(item.modules)) {
          if (!id.includes('/node_modules/') || id.startsWith('\0')) continue;
          const path = id.slice(0,id.lastIndexOf('/node_modules/')+14);
          const root = path + id.slice(path.length).split('/').slice(0,id[path.length]==='@'?2:1).join('/');
          const {name,version} = JSON.parse(readFileSync(root+'/package.json'));
          const file = readdirSync(root).find(f=>/^licen[cs]e(\.(txt|md))?$/i.test(f));
          if (!file) throw Error('Check distribution license for '+name);
          notices.set(name+' '+version,readFileSync(root+'/'+file,'utf8'));
        }
      }
    }
  }],
  build: {modulePreload:false,target:'es2022',outDir,emptyOutDir:false,cssCodeSplit:false,
    rollupOptions: {input:resolve('hub-entry.ts'), output:{entryFileNames:'editor.js',chunkFileNames:'export-pdf.js',
      banner:'/*! Adapted from braiNOTES. MIT © 2026 Braian PLAKU. See LICENSES.txt. */',
      assetFileNames:'editor.[ext]'}}}
});
writeFileSync(outDir+'/LICENSES.txt', [...notices].map(([name,text])=>name+'\n\n'+text).join('\n\n'));

// Preserve the whitespace list in Svelte's HTML parser even if a patch client
// strips trailing whitespace from the generated template literal.
const script = outDir + '/editor.js';
writeFileSync(script, readFileSync(script,'utf8').replace('[...` \t\n\\r\\f', '[...` \\t\\n\\r\\f'));

// Both sides of the lazy import must refer to the same editor module. Loading
// a second copy would reset the iframe session and PDF.js document registry.
const version = readFileSync(outDir+'/index.html','utf8').match(/editor\.js\?v=(\d+)"/)[1];
for (const [from,to] of [['editor','export-pdf'],['export-pdf','editor']]) {
  const path = outDir+'/'+from+'.js';
  const code = readFileSync(path,'utf8');
  const specifier = '"./'+to+'.js"';
  if (!code.includes(specifier)) throw Error('Check notebook chunk paths');
  writeFileSync(path, code.replaceAll(specifier, '"./'+to+'.js?v='+version+'"'));
}
