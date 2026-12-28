// Bundles src/ into one self-contained HTML file (no server or internet needed to run it).
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', write: false, target: 'es2020' });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const html = readFileSync('src/index.html', 'utf8').replace('/*__JS__*/', () => js);
writeFileSync('Landrone-Warehouse-Planner.html', html);
console.log('wrote Landrone-Warehouse-Planner.html', (html.length / 1024).toFixed(0) + ' KB');
