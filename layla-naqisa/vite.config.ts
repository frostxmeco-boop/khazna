import { defineConfig } from 'vite';

export default defineConfig({
  base: './',                                   // مسارات نسبية: تعمل اللعبة في أي مجلد
  build: { target: 'es2022', modulePreload: false, chunkSizeWarningLimit: 3000 },
  plugins: [{ name: 'no-crossorigin', enforce: 'post', transformIndexHtml: html => html.replaceAll(' crossorigin', '') }],
});
