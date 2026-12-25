/**
 * VLN.CODES__ — Central asset path rewriter (Vite pre-plugin)
 * ============================================================
 * Rewrites every remaining static legacy asset path literal in `src/` and
 * `index.html` through `resolveAsset()` from `src/config/assets.js`, so no
 * restricted original-author asset is requested at dev time or in `dist/`.
 *
 * Dynamic/template paths in the few components that build names at runtime
 * call `resolveAsset()` directly.
 */

import { resolveAsset, ASSET_ROOT } from './src/config/assets.js';

const RESTRICTED_PREFIXES = [
    '/textures/',
    '/images/',
    '/sounds/',
    '/videos/',
    '/cursors/',
    '/fonts/',
    '/start/fonts/',
    '/favico.png',
    '/og-image.webp',
];

const isRestricted = (value) =>
    RESTRICTED_PREFIXES.some(prefix => value === prefix || value.startsWith(prefix)) &&
    !value.startsWith(ASSET_ROOT + '/');

// Match absolute root-relative asset paths inside quotes/backticks (not JS template expressions).
const PATH_RE = /(['"`])(\/(?:textures|images|sounds|videos|cursors|fonts|start\/fonts)\/[A-Za-z0-9_./-]+|\/favico\.png|\/og-image\.webp)\1/g;
// Match unquoted CSS url(/path) references in SCSS.
const URL_RE = /(url\(\s*)(\/(?:textures|images|sounds|videos|cursors|fonts|start\/fonts)\/[A-Za-z0-9_./-]+|\/favico\.png|\/og-image\.webp)(\s*\))/g;

function rewriteLiterals(code) {
    return code
        .replace(PATH_RE, (full, quote, path) => {
            if (!isRestricted(path)) return full;
            const resolved = resolveAsset(path);
            return resolved !== path ? `${quote}${resolved}${quote}` : full;
        })
        .replace(URL_RE, (full, pre, path, post) => {
            if (!isRestricted(path)) return full;
            const resolved = resolveAsset(path);
            return resolved !== path ? `${pre}${resolved}${post}` : full;
        });
}

export function vlnAssetRewritePlugin() {
    return {
        name: 'vln-asset-rewrite',
        enforce: 'pre',
        transform(code, id) {
            const clean = id.split('?')[0];
            if (!clean.includes('/src/')) return null;
            // src/config/ owns the central mapping and explicit resolveAsset() calls;
            // rewriting legacy keys there would break runtime lookup of dynamic paths.
            if (clean.includes('/src/config/')) return null;
            if (!/\.(jsx?|tsx?|scss|css)$/.test(clean)) return null;
            const out = rewriteLiterals(code);
            return out === code ? null : { code: out, map: null };
        },
        transformIndexHtml(html) {
            return rewriteLiterals(html);
        },
    };
}
