/**
 * VLN.CODES__ — Central asset mapping layer
 * ========================================
 * Single source of truth for every asset rendered or loaded by the application.
 *
 * Default mode (`USE_ORIGINAL_ITOM_ASSETS = true`) uses the original ITom
 * hand-drawn environment, textures, sounds, video, cursors and fonts directly
 * from `public/` — matching the original look and feel of
 * https://github.com/ITomPoland/portfolio-itom — while keeping only the
 * VLN.CODES__ identity assets (wall sign, beam, favicons, OG image, real project
 * cards and tech badges) from `public/assets/vln/`.
 *
 * Set VITE_ASSET_PACK=vln to switch back to the full neutral replacement pack
 * (useful if the original author's artwork cannot be redistributed).
 *
 * `src/config/asset-manifest.js` records every legacy path, its replacement
 * path, status and placeholder flag. `vln-assets-plugin.js` uses this central
 * layer to rewrite the remaining static literals in components/CSS/index.html.
 */

import {
    ASSET_MANIFEST,
    ASSET_SEMANTIC_KEYS,
    ASSET_REPLACEMENT_STATUS,
    ASSET_ROOT,
} from './asset-manifest.js';

export { ASSET_REPLACEMENT_STATUS, ASSET_ROOT, ASSET_MANIFEST, ASSET_SEMANTIC_KEYS };

/** Original ITom asset groups (used directly in the default mode). */
export const LEGACY_ASSET_GROUPS = Object.freeze({
    textures: { root: '/textures/', status: 'active — original ITom artwork' },
    images: { root: '/images/', status: 'active — original ITom artwork' },
    sounds: { root: '/sounds/', status: 'active — original ITom audio' },
    videos: { root: '/videos/', status: 'active — original ITom video' },
    cursors: { root: '/cursors/', status: 'active — original ITom cursors' },
    favicon: { root: '/favico.png', status: 'replaced — VLN.CODES__ favicon' },
    ogImage: { root: '/og-image.webp', status: 'replaced — VLN.CODES__ social preview' },
    fonts: { root: '/fonts/', status: 'active — original OFL fonts' },
    startAssets: { root: '/start/', status: 'active — original layout, personalized copy' },
});

/** Reverse lookup: replacement path -> original legacy path. */
const REPLACEMENT_TO_LEGACY = Object.freeze(
    Object.fromEntries(
        Object.entries(ASSET_MANIFEST)
            .filter(([key, entry]) => key.startsWith('/') && entry.path.startsWith(ASSET_ROOT + '/'))
            .map(([key, entry]) => [entry.path, key])
    )
);

/** Personal VLN.CODES__ replacement paths kept even in original-ITom-assets mode. */
const isPersonalAsset = (path) =>
    typeof path === 'string' &&
    (path.startsWith(ASSET_ROOT + '/branding/') ||
     path === ASSET_ROOT + '/social/og-image.webp' ||
     path.startsWith(ASSET_ROOT + '/projects/') ||
     path.startsWith(ASSET_ROOT + '/certificates/') ||
     path.startsWith(ASSET_ROOT + '/audio/'));

let assetPackOverride = null;

/** Called by vite.config.js / src/main.jsx from VITE_ASSET_PACK. */
export function configureAssetPack(pack) {
    if (typeof pack === 'string' && pack.trim()) assetPackOverride = pack.trim();
}

export function useOriginalItomAssets() {
    const pack = assetPackOverride ||
        (typeof globalThis !== 'undefined' && globalThis.__VLN_ASSET_PACK__);
    return pack !== 'vln';
}

/** Semantic key -> resolved URL in the active asset mode. */
export const ASSET_BINDINGS = Object.freeze(
    Object.fromEntries(
        Object.entries(ASSET_SEMANTIC_KEYS).map(([key, path]) => [key, resolveAsset(path)])
    )
);

/**
 * Resolve a semantic key, an original legacy path, or a `/assets/vln/...` path
 * to the URL used by the application in the active mode.
 */
export function resolveAsset(pathOrKey, fallback = null) {
    const input = pathOrKey ?? fallback;
    if (!input || typeof input !== 'string') return input;

    const originalMode = useOriginalItomAssets();

    // Semantic key (e.g. 'brandingWall', 'contactBarrel').
    if (ASSET_SEMANTIC_KEYS[input]) {
        const replacement = ASSET_SEMANTIC_KEYS[input];
        if (!originalMode || isPersonalAsset(replacement)) return replacement;
        return REPLACEMENT_TO_LEGACY[replacement] || replacement;
    }

    // Already a VLN asset path (optionally under a custom VITE_ASSET_PACK).
    if (input.startsWith(ASSET_ROOT + '/')) {
        if (!originalMode || isPersonalAsset(input)) return applyPack(input);
        return REPLACEMENT_TO_LEGACY[input] || input;
    }

    const entry = ASSET_MANIFEST[input];
    if (!entry) return input;
    if (!originalMode || isPersonalAsset(entry.path)) return applyPack(entry.path);
    return input; // Original ITom asset in public/.
}

function applyPack(path) {
    const pack = assetPackOverride ||
        (typeof globalThis !== 'undefined' && globalThis.__VLN_ASSET_PACK__);
    if (pack && pack !== 'vln' && path.startsWith(ASSET_ROOT + '/')) {
        return path.replace(ASSET_ROOT, `/assets/${pack}`);
    }
    return path;
}

/** Full manifest record for a legacy path or semantic key. */
export function getAssetEntry(pathOrKey) {
    if (ASSET_SEMANTIC_KEYS[pathOrKey]) return ASSET_MANIFEST[ASSET_SEMANTIC_KEYS[pathOrKey]] || null;
    return ASSET_MANIFEST[pathOrKey] || null;
}

export function isTemporaryPlaceholder(pathOrKey) {
    return Boolean(getAssetEntry(pathOrKey)?.placeholder);
}

export const ASSET_STATS = Object.freeze({
    replacementStatus: ASSET_REPLACEMENT_STATUS,
    mappedPaths: Object.keys(ASSET_MANIFEST).length,
    semanticKeys: Object.keys(ASSET_SEMANTIC_KEYS).length,
    placeholders: Object.values(ASSET_MANIFEST).filter(e => e.placeholder).length,
    activeMode: 'original-itom-assets',
});
