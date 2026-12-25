import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import viteCompression from 'vite-plugin-compression';
import { generateSeoHtml } from './seo-plugin.js';
import { configureSiteUrl } from './src/config/vln.js';
import { configureAssetPack } from './src/config/assets.js';
import { vlnAssetRewritePlugin } from './vln-assets-plugin.js';

const START_PAGE_PATHS = new Set(['/start', '/start/']);

function rewriteStartPage(req, _res, next) {
  const [pathname, query = ''] = req.url.split('?');

  if (START_PAGE_PATHS.has(pathname)) {
    req.url = `/start/index.html${query ? `?${query}` : ''}`;
  }

  next();
}

function serveStaticStartPage() {
  return {
    name: 'serve-static-start-page',
    configureServer(server) {
      server.middlewares.use(rewriteStartPage);
    },
    configurePreviewServer(server) {
      server.middlewares.use(rewriteStartPage);
    }
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  configureSiteUrl(env.VITE_SITE_URL || env.VLN_SITE_URL);
  configureAssetPack(env.VITE_ASSET_PACK);

  return {
    plugins: [vlnAssetRewritePlugin(), serveStaticStartPage(), react(), viteCompression(), generateSeoHtml()],
    server: {
      proxy: {
        '/sanity-cdn': {
          target: 'https://cdn.sanity.io',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/sanity-cdn/, '')
        }
      }
    }
  };
})
