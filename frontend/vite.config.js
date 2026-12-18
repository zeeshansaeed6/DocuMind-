import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// Production-only Content-Security-Policy: no inline script, only our own files, Google Fonts, and the backend API.
// (frame-ancestors and HSTS cannot be set from a meta tag: set them as headers at the host, see README.)
const csp = (api) =>
  [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' https://fonts.googleapis.com",
    "style-src-attr 'unsafe-inline'",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data:",
    "media-src 'self' blob:",
    `connect-src 'self' ${api}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ');

export default defineConfig(({ mode }) => {
  const api = (loadEnv(mode, process.cwd(), '').VITE_API_URL || 'http://localhost:5000').replace(/\/+$/, '');
  return {
    plugins: [
      react(),
      {
        name: 'documind-csp',
        apply: 'build',
        transformIndexHtml: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: csp(api) }, injectTo: 'head-prepend' }],
      },
    ],
    build: { sourcemap: false },
  };
});
