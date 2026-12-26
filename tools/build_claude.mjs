/**
 * Builds the version that runs as an artifact in Claude into build/claude/: one script, one page with the styles
 * inside, and the text without encryption (the artifact is private).
 *
 *   npm run build:claude        needs private/data.js (python3 tools/decrypt.py)
 */
import fs from 'node:fs';
import { build } from 'esbuild';

const OUT = 'build/claude';
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  format: 'iife',
  charset: 'utf8',
  outfile: `${OUT}/app.js`,
});
fs.copyFileSync('private/data.js', `${OUT}/data.js`);

let html = fs.readFileSync('index.html', 'utf8');
html = html.replace(
  / *<link rel="stylesheet" href="([^"]+)">\n/g,
  (_, path) => `<style>\n${fs.readFileSync(path, 'utf8')}</style>\n`,
);
html = html.replace(/ *<link rel="(manifest|apple-touch-icon|icon)"[^>]*>\n/g, '');
html = html.replace('<title>Biblia</title>', '<title>Biblia na scroll</title>');
html = html.replace(
  '<script src="start.js"></script>',
  '<script src="data.js"></script>\n<script src="app.js"></script>',
);
fs.writeFileSync(`${OUT}/index.html`, html);
console.log('Hotovo:', fs.readdirSync(OUT).join(', '));
