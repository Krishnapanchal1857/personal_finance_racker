import { createHash } from 'node:crypto';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// Builds a strict Content-Security-Policy for production. It is injected as a <meta> tag at build time so it can name the
// real API origin (VITE_API_URL) and whitelist the tiny inline theme script by hash instead of allowing all inline scripts.
const cspPlugin = (apiUrl) => ({
  name: 'inject-csp',
  apply: 'build',
  transformIndexHtml: {
    order: 'post',
    handler(html) {
      const apiOrigin = new URL(apiUrl).origin;
      const hashes = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(
        (m) => `'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`,
      );
      const policy = [
        "default-src 'self'",
        `script-src 'self' ${hashes.join(' ')}`.trim(),
        // React and Recharts set inline style attributes; Google Fonts serves the stylesheet.
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "font-src 'self' https://fonts.gstatic.com",
        "img-src 'self' data:",
        `connect-src 'self' ${apiOrigin}`,
        "manifest-src 'self'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
      ].join('; ');
      return html.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${policy}" />`);
    },
  },
});

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react(), cspPlugin(env.VITE_API_URL || 'http://localhost:5000/api')],
    server: { port: 5173 },
    test: { environment: 'jsdom', include: ['src/**/*.test.{js,jsx}'] },
  };
});
