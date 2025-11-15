import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const notionProxyTarget = 'https://api.notion.com';
const notionProxyConfig = {
  target: notionProxyTarget,
  changeOrigin: true,
  secure: true,
  rewrite: (path: string) => path.replace(/^\/notion/, ''),
};

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/notion': notionProxyConfig,
    },
  },
  preview: {
    proxy: {
      '/notion': notionProxyConfig,
    },
  },
});
