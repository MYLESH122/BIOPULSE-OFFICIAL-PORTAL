import fs from 'node:fs';
import path from 'node:path';
import { build } from 'vite';
import react from '@vitejs/plugin-react';

const rootDir = process.cwd();
const outDir = path.join(rootDir, '.singlefile-tmp');

await build({
  root: rootDir,
  plugins: [react()],
  build: {
    outDir,
    emptyOutDir: true,
    cssCodeSplit: false,
    rollupOptions: {
      output: {
        inlineDynamicImports: true,
      },
    },
  },
});

const htmlPath = path.join(outDir, 'index.html');
let html = fs.readFileSync(htmlPath, 'utf8');

const assetsDir = path.join(outDir, 'assets');
const assetFiles = fs.readdirSync(assetsDir);

for (const file of assetFiles) {
  const filePath = path.join(assetsDir, file);
  const content = fs.readFileSync(filePath, 'utf8');
  if (file.endsWith('.css')) {
    const linkRegex = new RegExp(`<link[^>]*href="/assets/${file.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*>`);
    html = html.replace(linkRegex, () => `<style>${content}</style>`);
  } else if (file.endsWith('.js')) {
    const scriptRegex = new RegExp(`<script[^>]*src="/assets/${file.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*></script>`);
    const safeJs = content.replace(/<\/script>/gi, '<\\/script>');
    html = html.replace(scriptRegex, () => `<script type="module">${safeJs}</script>`);
  }
}

const logoPath = path.join(rootDir, 'public', 'biopulse-logo.jpg');
if (fs.existsSync(logoPath)) {
  const logoDataUri = `data:image/jpeg;base64,${fs.readFileSync(logoPath).toString('base64')}`;
  html = html.replaceAll('/biopulse-logo.jpg', logoDataUri);
}

const targetHtml = path.join(rootDir, 'biopulse.html');
fs.writeFileSync(targetHtml, html, 'utf8');
fs.rmSync(outDir, { recursive: true, force: true });

console.log(`Generated standalone HTML: ${targetHtml} (${(Buffer.byteLength(html, 'utf8') / 1024).toFixed(1)} kB)`);
