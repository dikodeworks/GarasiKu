// Menyalin library dari node_modules ke folder aplikasi (agar tanpa CDN).
// Font Google Sans (fonts/ + css/fonts.css) disimpan langsung di repo, sama dengan situs DikodeWorks lain.
import { copyFileSync, mkdirSync } from 'node:fs';
mkdirSync('js', { recursive: true });

copyFileSync('node_modules/chart.js/dist/chart.umd.min.js', 'js/chart.umd.min.js');
copyFileSync('node_modules/lucide/dist/umd/lucide.min.js', 'js/lucide.min.js');
console.log('vendor OK');
