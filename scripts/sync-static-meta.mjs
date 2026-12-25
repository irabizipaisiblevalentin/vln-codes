/**
 * Sync static meta files with the centralized VLN.CODES__ configuration.
 * Run: node scripts/sync-static-meta.mjs
 *
 * Generated files:
 *   public/sitemap.xml, public/robots.txt, public/_headers, public/start/index.html
 * All identity/domain/social values come from src/config/vln.js.
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import {
    IDENTITY,
    SITE,
    BIOGRAPHY,
    SOCIAL_LINKS,
    PROJECTS,
    getSiteUrl,
    getActiveSocialLinks,
    PATH_TO_ROOM,
} from '../src/config/vln.js';
import { configureSiteUrl } from '../src/config/vln.js';
import { resolveAsset } from '../src/config/assets.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const publicDir = resolve(root, 'public');

// Allow override: VLN_SITE_URL=https://example.com node scripts/sync-static-meta.mjs
if (process.argv[2]) configureSiteUrl(process.argv[2]);

const escapeHtml = (s) => String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const siteUrl = getSiteUrl();
const today = new Date().toISOString().slice(0, 10);

// 1. sitemap.xml — virtual SPA routes
const priorities = { '/': '1.0', '/gallery': '0.9', '/about': '0.8', '/studio': '0.8', '/contact': '0.7' };
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${Object.keys(PATH_TO_ROOM).map((path) => `  <url>
    <loc>${escapeHtml(siteUrl + path)}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>${priorities[path] || '0.7'}</priority>
  </url>`).join('\n')}
</urlset>
`;

// 2. robots.txt
const robots = `User-agent: *
Allow: /

User-agent: GPTBot
Allow: /

User-agent: OAI-SearchBot
Allow: /

User-agent: Google-Extended
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: ClaudeBot
Allow: /

User-agent: Applebot-Extended
Allow: /

User-agent: Meta-ExternalAgent
Allow: /

Sitemap: ${escapeHtml(siteUrl)}/sitemap.xml
`;

// 3. _headers — generic host-agnostic security & cache rules
// Domain-specific rules are added once the final domain is confirmed.
const headers = `/*
  X-Frame-Options: DENY
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()

# Cache static assets for 1 year
/*.js
  Cache-Control: public, max-age=31536000, immutable

/*.css
  Cache-Control: public, max-age=31536000, immutable

/*.webp
  Cache-Control: public, max-age=31536000, immutable

/*.png
  Cache-Control: public, max-age=31536000, immutable

/*.ktx2
  Cache-Control: public, max-age=31536000, immutable

/*.glb
  Cache-Control: public, max-age=31536000, immutable

/*.mp3
  Cache-Control: public, max-age=31536000, immutable

/assets/vln/fonts/*
  Cache-Control: public, max-age=31536000, immutable
`;

// 4. /start static landing page — original layout, VLN.CODES__ identity,
//    no unreachable/invented social links.
const arrowSvg = `<svg class="press-arrow" viewBox="0 0 82 82"><path class="arrow-back" d="M8 59 46 20 18 20 18 6 71 7 70 59 56 60 56 32 19 70Z"/><path class="arrow-face" d="M8 59 46 20 18 20 18 6 71 7 70 59 56 60 56 32 19 70Z"/></svg>`;

const sketchbookUrl = SOCIAL_LINKS.sketchbook.url;
const icodeUrl = PROJECTS.find(p => p.id === 'icode')?.url || null;
const secondWorkLink = sketchbookUrl
    ? { url: sketchbookUrl, label: 'UI Sketchbook', firstWord: 'UI', lastWord: 'Sketchbook', className: 'sketchbook-link' }
    : icodeUrl
        ? { url: icodeUrl, label: 'iCode Website', firstWord: 'iCode', lastWord: 'Website', className: 'sketchbook-link' }
        : null;
const activeSocials = getActiveSocialLinks();

const startHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#f4f1e9">
  <meta name="description" content="${escapeHtml(SITE.description)}">
  <title>${escapeHtml(SITE.title)}</title>
  <link rel="icon" type="image/x-icon" href="${resolveAsset('faviconIco')}">
  <link rel="icon" type="image/png" sizes="32x32" href="${resolveAsset('favicon32')}">
  <link rel="apple-touch-icon" sizes="180x180" href="${resolveAsset('appleTouchIcon')}">
  <link rel="preload" href="${resolveAsset('/start/fonts/barlow-condensed-700-latin.woff2')}" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/start/style.css">
  <script src="/start/script.js" defer></script>
</head>
<body>
  <video id="scrub-video" src="${resolveAsset('/videos/scrub-video-intra.mp4')}" muted playsinline preload="auto" aria-hidden="true"></video>
  <a class="skip-link" href="#links">Skip to links</a>
  <div class="sheet">
    <main>
      <div class="doodle-annotation top-annotation">
        <div class="signature"><h1>${escapeHtml(IDENTITY.brand)}</h1><p class="role">${escapeHtml(IDENTITY.name)}</p></div>
        <svg class="doodle-squiggle" viewBox="0 0 200 20" preserveAspectRatio="none" aria-hidden="true">
          <path d="M 5,10 Q 30,2 60,12 T 120,8 T 195,12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
        </svg>
      </div>

      <nav class="primary" id="links" aria-label="My work" tabindex="-1">
        <a class="work-link portfolio-link" href="/" aria-label="Interactive Portfolio">
          <span class="work-label" aria-hidden="true"><span class="word">Interactive</span> <span class="last-word"><span class="word">Portfolio</span>${arrowSvg}</span></span>
        </a>
${secondWorkLink ? `        <a class="work-link ${secondWorkLink.className}" href="${escapeHtml(secondWorkLink.url)}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHtml(secondWorkLink.label)}">
          <span class="work-label" aria-hidden="true"><span class="word">${escapeHtml(secondWorkLink.firstWord)}</span> <span class="last-word"><span class="word">${escapeHtml(secondWorkLink.lastWord)}</span>${arrowSvg}</span></span>
        </a>` : ''}
      </nav>

      <div class="doodle-annotation side-annotation">
        <p class="bio">${escapeHtml(BIOGRAPHY.intro)}</p>
        <svg class="doodle-arrow" viewBox="0 0 40 40" aria-hidden="true">
          <path d="M 10,10 Q 25,30 35,35 M 25,35 L 35,35 L 32,25" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
        </svg>
      </div>
${activeSocials.length > 0 ? `
      <nav class="profiles" aria-label="Profiles">
${activeSocials.map(({ label, url }) => `        <a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(label)}</a>`).join('\n')}
      </nav>` : ''}
    </main>
    <footer>
      <div class="availability-doodle">
        <svg class="doodle-circle" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">
          <path d="M 50,2 C 80,0 95,15 90,30 C 80,40 20,40 10,25 C 0,10 30,5 60,8" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
        <p class="availability">${escapeHtml(IDENTITY.signature)} · ${escapeHtml(IDENTITY.location)}</p>
      </div>
    </footer>
  </div>
  <p class="notice" role="status" aria-live="polite" aria-atomic="true"></p>
</body>
</html>
`;

writeFileSync(resolve(publicDir, 'sitemap.xml'), sitemap);
writeFileSync(resolve(publicDir, 'robots.txt'), robots);
writeFileSync(resolve(publicDir, '_headers'), headers);
writeFileSync(resolve(publicDir, 'start/index.html'), startHtml);

console.log(`Synced static meta from src/config/vln.js — site URL: ${siteUrl}`);
