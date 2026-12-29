// Menyalin ikon logo Rolling Door dari logo/final/web ke icons/ (nama berkas mengikuti manifest dan index.html).
import { copyFileSync, mkdirSync } from 'node:fs';
mkdirSync('icons', { recursive: true });

const files = {
  'favicon.svg': 'favicon.svg',
  'favicon-32.png': 'favicon-32.png',
  'icon-192.png': 'icon-192.png',
  'icon-512.png': 'icon-512.png',
  'maskable-512.png': 'icon-maskable-512.png',
  'apple-touch-icon.png': 'apple-touch-icon.png',
};
for (const [from, to] of Object.entries(files)) copyFileSync(`logo/final/web/${from}`, `icons/${to}`);
console.log('icons OK');
