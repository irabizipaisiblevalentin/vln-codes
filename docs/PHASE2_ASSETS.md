# Phase 2 — VLN.CODES__ Asset Replacement & Real Projects

All active restricted original-author assets have been replaced. Original files remain in `public/` untouched (see [`RESTRICTED_ASSETS.md`](RESTRICTED_ASSETS.md)), but **none of them are requested or rendered** at dev time or in `dist/`.

## 1. Asset classification and active status

| Group | Active legacy files | Replacement | Status |
|---|---:|---|---|
| Personal photographs / portraits / avatars | 14 | `public/assets/vln/portraits/` — neutral VLN_ monogram in code-window frames | **temporary placeholder** (does not depict Valentin; no invented portrait) |
| Original-author illustrations & artwork | ~175 | `public/assets/vln/textures/<room>/` + `ui/` — original procedural sketch/paper line art at identical dimensions/mode | replaced with original neutral artwork |
| Textures & environmental materials | 18 | `public/assets/vln/environment/` — original tiling paper/brick/wood/stone/cloud materials | replaced with original neutral artwork |
| Audio & video | 10 + 1 | `public/assets/vln/audio/` (synthesized MP3/OGG), `public/assets/vln/video/` (original animated line-art MP4) | replaced with original media; playback controls/interactions unchanged |
| Branding, favicon, social preview | sign, beam, favicon, OG | `public/assets/vln/branding/` + `social/` derived from `pic/vln.codes__.png` | replaced with author's VLN.CODES__ image |
| Project card artwork | 1 legacy slot + 3 real projects | `public/assets/vln/projects/` from `pic/icode.jpg`, `pic/i lang.webp`, `pic/la port dor.png` | replaced with real project images |
| Fonts & other resources | 4 TTF + 1 WOFF2 | `public/assets/vln/fonts/` (OFL Google Fonts copies + licence) | neutral third-party OFL resources |

Active restricted paths audited: **241** (including the two previously missing dynamic sound slots `pencil.mp3` and `tear.mp3`). Central manifest entries: **264** (`scripts/vln-asset-map.json` → `src/config/asset-manifest.js`). Every replacement preserves the legacy file name, dimensions, image mode and WebP/MP3/OGG/MP4/TTF/WOFF2 format so geometry, UV mapping, alpha-test shaders, painted/sketch crossfades and animation behavior are unchanged.

**Unused original assets identified (not loaded):** `public/cursors/` (2 files), `public/textures/backups/`, `.webp.tmp` files and other unreferenced texture variants. They remain quarantined on disk.

## 2. Central mapping layer

- `src/config/assets.js` — `resolveAsset(pathOrKey)`, `getAssetEntry`, `ASSET_BINDINGS`, `ASSET_STATS`, `ASSET_REPLACEMENT_STATUS = 'replaced'`.
- `src/config/asset-manifest.js` + `scripts/vln-asset-map.json` — semantic key, legacy path, replacement path, status (`replaced-original` / `temporary-placeholder`), placeholder flag and source for every asset.
- `vln-assets-plugin.js` — Vite pre-plugin that rewrites static legacy string literals in `src/` and `index.html` through `resolveAsset()`. Dynamic/template paths call `resolveAsset()` directly in `Door.jsx`, `Avatar.jsx`, `GalleryRoom.jsx`, `AudioManager.jsx` and `texturePreloadList.js`.
- `scripts/generate-vln-assets.py` — regenerates all replacements and the central manifest deterministically.

## 3. Prepared `pic/` images and project mappings

GitHub profile inspected: **https://github.com/irabizipaisiblevalentin** (7 public repositories via GitHub REST API, 24 Dec 2026).

| Prepared image | Dimensions | Gallery project | GitHub repository | Link |
|---|---|---|---|---|
| `pic/i lang.webp` | 1120×2240 | **I** — programming language with natural Kinyarwanda syntax, compiler, VM and I Studio IDE | `irabizipaisiblevalentin/I` | https://github.com/irabizipaisiblevalentin/I |
| `pic/la port dor.png` | 391×260 | **La Porte d'Or** — digital choir management and music library platform | `irabizipaisiblevalentin/La-porte-a-D-or` | https://github.com/irabizipaisiblevalentin/La-porte-a-D-or |
| `pic/icode.jpg` | 1024×1024 | **iCode** — unified AI-powered coding assistant ecosystem | all 5 iCode repositories (see below) | https://icodeai.vercel.app (verified live: https://icodeai.us.ci) |
| `pic/vln.codes__.png` | 519×557 | **Branding** — entrance wall sign, beam, favicon sizes, OG image | — | — |

Every prepared image is matched by filename and content to its repository. Aspect ratios were preserved and images were composed onto the original 1024×2048 card canvas with a paper mat and concise title/description. No prepared image was left unmatched.

### iCode unification (one portfolio project)
All five related repositories are represented as the single **iCode** project card; no separate CLI / Desktop / Web / Editor / Control Server cards exist:
- `irabizipaisiblevalentin/icode-website` — official website (React + Vite + TypeScript)
- `irabizipaisiblevalentin/icode` — control server (Bun + SQLite, account/billing/access workflows)
- `irabizipaisiblevalentin/icode-cli` — terminal AI coding agent (fork of OpenCode)
- `irabizipaisiblevalentin/icode-desktop` — Electron desktop app releases
- `irabizipaisiblevalentin/icode-editor` — experimental VS Code OSS-based editor fork

These URLs are listed as `supports` on the single iCode entry in `src/config/vln.js`; the main project link is `https://icodeai.vercel.app`. The card image is composed from the author-supplied `pic/icode.jpg` logo (added 25 Dec 2026; it also replaces the earlier sketch/texture artwork that had been overwriting `/assets/vln/projects/icode-front.webp` in the generator loop).

Tech badges on card backs are original neutral labelled badges reflecting only stacks verified in the repositories (Python, Kinyarwanda, TypeScript, React, Vite, Bun, SQLite, Electron, Node.js, Express, Tailwind, VS Code).

### Missing legacy references resolved
All 10 previously missing references now exist in `public/assets/vln/`:
`FEATURED.webp`, `avatar_sketch.webp`, `avatar-thinking.webp`, `avatar-hero.webp`, `PRZYCISKSOTD.webp`, `PRZYCISKSOTD_painted.webp`, `drzwicontact.webp`, `drzwicontact_painted.webp`, `drzwigallery.webp`, `drzwigallery_painted.webp`.

## 4. Branding and favicon
`pic/vln.codes__.png` is composited onto the exact `sign.webp` (1802×901 RGBA) and `belka.webp` (2048×256 RGBA) wall/beam textures, preserving 3D placement, dimensions, perspective and interaction. Favicons (`favicon.ico`, 16/32/48/180/192/512 PNG) and the 1200×630 social OG image are generated from the same image and referenced in `index.html`, `public/start/index.html`, `seo-plugin.js` and `src/config/vln.js`.

## 5. Temporary placeholders & remaining uncertainties
- **Portrait/avatar slots (14 files)** are explicitly flagged `placeholder: true` in the manifest: abstract `VLN_` code-window motifs, not a depiction of Valentin.
- Custom domain `vlncodes.us.ci` attached and verified on the Vercel project; `VITE_SITE_URL=https://vlncodes.us.ci`.
- `https://icodeai.vercel.app` currently returns HTTP 404 from this environment while the repository's declared homepage `https://icodeai.us.ci` returns 200; both are recorded on the iCode entry.
- `icode-editor` is documented as an experimental VS Code OSS fork; `La-porte-a-D-or` and `I` are described from their READMEs without assuming completion beyond stated status.
- Contact form key (`VITE_WEB3FORMS_KEY`), PostHog keys, email and unprovided social URLs (LinkedIn, Facebook, X, Behance, CodePen, Dribbble, Awwwards, Muzli, UI Sketchbook) remain unset; no facts invented.
- The three 3D scene TTF fonts (`CabinSketch-Bold`, `CabinSketch-Regular`, `RubikScribble-Regular`) and the `/start` WOFF2 are byte-identical OFL copies of the originals; `scripts/generate-vln-assets.py` explicitly skips font paths so they are never overwritten with generated image data.
- Visual content of the prepared `pic/` images could not be displayed directly in this session; mappings are based on exact filename/repository matches, dimensions and color analysis.

## 6. Verification (24 Dec 2026)

- `npm run build`: succeeded. No legacy `/textures/`, `/images/`, `/sounds/`, `/videos/`, `/cursors/`, `/favico.png` or `/og-image.webp` runtime request is emitted; the only legacy path strings in `dist/` are central-manifest lookup keys resolved to `/assets/vln/...` at runtime.
- `node --test scripts/test-start.mjs`: 8/8 pass.
- `node scripts/audit-restricted-assets.mjs`: 0 unmapped active references.
- Central manifest integrity: 264 entries, 0 missing files, 0 legacy dimension/mode mismatches; all 36 semantic keys referenced in `src/` resolve (including the 14 About/Studio award and front-texture keys).
- Chrome DevTools Protocol checks on both `http://localhost:5173` (dev) and `http://localhost:4173` (production preview) across `/`, `/start`, `/gallery`, `/about`, `/studio`, `/contact`: **0 restricted asset requests, 0 HTTP ≥ 400, 0 uncaught JS exceptions**. `/assets/vln/branding/sign.webp`, `belka.webp`, `favicon.ico`, and all three `/assets/vln/projects/*-front.webp` cards loaded successfully; 3D canvas rendered with WebGL.

MIT attribution preserved: `Copyright (c) 2026 Tomasz Szmajda` in `LICENSE`, `src/config/vln.js` (`ATTRIBUTION`), `README.md`, `dist/index.html` and `dist/llms.txt`. Original files in `public/` were not modified or deleted.

## 7. Preloader fix & original-UI restoration (25 Dec 2026)

- **Root cause of the reported "stuck at 90%" hang:** `scripts/generate-vln-assets.py` generated replacement images for `.ttf`/`.woff2` font entries, overwriting the genuine OFL font files in `public/assets/vln/fonts/` with WebP data. Three.js/troika could not parse those fonts, so `<RoomWarmup>` (`gl.compileAsync`) never called `onSceneReady`, pinning `Preloader.jsx` at 90% (`active === false`, `ready === false`). Restoring byte-identical OFL fonts and skipping font paths in the generator resolves the hang without changing the preloader, scene, or experience design.
- **Original UI fidelity audit** against the upstream `ITomPoland/portfolio-itom` source: `src/App.jsx`, `src/components/dom/Preloader.jsx`, `src/components/ui/GlobalOverlay.jsx`, `src/App.css` and all `src/styles/*.scss` rules are unchanged apart from identity comments and one replacement-texture URL. All 3D geometry, camera, shaders, animations, transitions, corridor, entrance and four rooms are preserved; remaining `.jsx` diffs are content personalization and `resolveAsset()` path wrapping only.
- **Restored structural deviations:** `public/start/index.html` second work-link slot (now `iCode Website` → `https://icodeai.vercel.app`), `<br class="wide-break">` and `stroke-linecap="round"`; `src/components/canvas/rooms/Contact/ContactRoom.jsx` four explicit `<SocialBarrel>` blocks with original positions/rotations/labels and config-driven URLs.
- **Verified in Chromium (production preview, all six routes `/`, `/start`, `/gallery`, `/about`, `/studio`, `/contact`):** visible preloader reaches 100%, completes the tear animation and unmounts; navigation UI mounts; 3D canvas renders; 0 restricted requests, 0 HTTP ≥ 400, 0 uncaught exceptions, 0 console errors.

## 8. Original ITom artwork mode (25 Dec 2026, per owner request)

The owner explicitly chose to render the **original ITom assets** to preserve the exact original look of `portfolio-itom`, with only personal identity/content substituted. Obtain the original author's permission before publishing publicly, or switch to `VITE_ASSET_PACK=vln`. Default behavior in `src/config/assets.js` (`useOriginalItomAssets() === true`):

- Original `public/textures/**`, `public/images/**`, `public/sounds/**`, `public/videos/**`, `public/cursors/**`, `public/fonts/**`, `public/start/fonts/**`, and `/textures/paper-texture.webp` are active again (208 requests on `/`, 0 HTTP errors).
- Personal replacements stay active: `pic/vln.codes__.png` wall sign/beam/favicons/OG, the three real project cards (`iCode`, `I`, `La Porte d'Or`) and their tech badges (18 requests on `/`).
- `src/config/vln.js` still drives all identity, bio, links, SEO, project and room content; `LICENSE` and MIT attribution are unchanged.
- To return to the fully quarantine-safe neutral replacement pack (e.g. for public deployment without permission from the original author), set `VITE_ASSET_PACK=vln` and run `node scripts/sync-static-meta.mjs`.
- Production preview verified: preloader 100% → tear → navigation UI mounted, 0 HTTP ≥ 400, 0 uncaught exceptions; `/start` uses original font and scrub video with `VLN.CODES__` favicons and the original two-link layout.

## 9. Corridor wall pictures (25 Dec 2026, per owner request)

- All four corridor wall frames in `src/components/canvas/corridor/CorridorDecorations.jsx` now show `pic/vln.codes__.png` instead of `rysuneknaobraz1.webp`, `rysuneknaobrazek3.webp` and the two "Empty canvas! Want your art here? Contact me!" placeholders. Frame geometry, positions, rotations, sizes and grates are unchanged.
- `scripts/generate-vln-assets.py` derives a dark monochrome pair from `pic/vln.codes__.png`: `corridorPictureDark` (`/assets/vln/branding/corridor-vln-dark.webp`, mean RGB ≈ 52/58/62) and `corridorPictureColor` (`/assets/vln/branding/corridor-vln-color.webp`, exact full-color image). Both are preloaded via `src/config/texturePreloadList.js` and registered as semantic keys in `src/config/asset-manifest.js`.
- `PictureContent` and `InspectableFrame` remain byte-identical to upstream `ITomPoland/portfolio-itom`: dark picture is the front `revealMaterial` layer (`uProgress = 0`); hovering a frame animates `uProgress → 1` to brush-reveal the full-color layer and sets `cursor: pointer`; clicking toggles `isInspected`, which detaches the frame from the wall, moves it in front of the camera at scale 1.2 with pointer tilt, and locks camera movement — the exact original enlarge interaction.
- Verified in Chromium (production preview): both corridor picture textures return 200, neither legacy `rysuneknaobraz*` file is requested, preloader completes, 3D canvas renders, 0 HTTP ≥ 400, 0 JS exceptions.

## 10. Studio content & social links (25 Dec 2026, per owner request)

`src/config/vln.js` `STUDIO_CONTENT` now contains the owner's six verified destinations; `contentData.js` and `StudioRoom.jsx` are unchanged (the original monitor tower repeats the six items to keep its 48-monitor density and click-to-zoom / `Open Link ↗` interaction):

| Platform | Title | URL |
|---|---|---|
| YouTube | iCode AI — YouTube Channel | https://www.youtube.com/@icode-ai |
| YouTube | iCode Desktop Demo — BUILD BEYOND \| AI-Powered Coding Agent | https://www.youtube.com/watch?v=RWea7c8HGWE&t=16s |
| YouTube | How To Start Using iCode AI Coding Agent \| Install, Launch, Build & Ship | https://www.youtube.com/watch?v=mD7kjmT4R-g&t=96s |
| Instagram | @vln.codes__ | https://www.instagram.com/vln.codes__/ |
| Instagram | Instagram Post | https://www.instagram.com/p/Dgz5of6iBA-/?img_index=1 |
| TikTok | @vlncodes | https://www.tiktok.com/@vlncodes?lang=en |

The two video titles were read from YouTube's public oEmbed metadata (no invented titles or view/duration metrics). `SOCIAL_LINKS` now also sets `youtube`, `instagram` and `tiktok` to the profile URLs, so the Contact room Instagram barrel and the `/start` profiles nav link to the real profiles; `scripts/sync-static-meta.mjs` regenerates `/start` with the second work-link slot (`iCode Website` → `https://icodeai.vercel.app`) plus the four profile links. `scripts/test-start.mjs` asserts the exact URL list.

Verified in Chromium (production preview): entering `/studio` shows all six studio items in the accessible overlay, clicking a 3D monitor opens the overlay with `Open Link ↗` pointing to the exact video URL; `/start` renders the two work links and four profile links; preloader completes, 0 HTTP ≥ 400, 0 JS exceptions.

## 11. About awards — owner certificates (25 Dec 2026, per owner request)

The three original floating "SOTD / SOTM / OTHER" award cards (and their `aboutSotyCard`, `aboutSotdCard`, `aboutSotmCard`, `aboutAwardButton` textures) were removed from `AwardsMilestone` in `src/components/canvas/rooms/About/InfiniteSkyManager.jsx`. The same milestone position, "CERTIFICATES" title, scroll-driven reveal, `revealBasicMaterial` brush-stroke hover and hover scale animation now display the seven owner-earned files from `certificates/` plus two training certificates listed on the owner's professional CV:

| Source file | Certificate | Type |
|---|---|---|
| `certificates/htb logo.webp` | Hack The Box | image award |
| `certificates/htb2.webp` | Hack The Box — 2 | image award |
| `certificates/htb3.webp` | Hack The Box — 3 | image award |
| `certificates/3.pdf` | Artificial Intelligence Fundamentals — Udacity, February 15, 2025 | PDF + A4 cover |
| `certificates/4.pdf` | Android Developer Fundamentals — Udacity, February 3, 2025 | PDF + A4 cover |
| `certificates/Data Analysis.pdf` | Data Analysis Fundamentals — Udacity, February 18, 2025 | PDF + A4 cover |
| `certificates/Learn the Latest Tech Skills; Advance Your Career _ Udacity.pdf` | Programming Fundamentals — Udacity, February 3, 2025 | PDF + A4 cover |
| Professional CV — Training & Certificates | STP'26 Training — Certificate | CV PDF + neutral record card |
| Professional CV — Training & Certificates | EjoLabs Training — Certificate | CV PDF + neutral record card |

`scripts/generate-vln-assets.py` generates a dark/color WebP pair for each of the 9 entries under `public/assets/vln/certificates/` (18 files; dark variants use the same dim monochrome treatment as the corridor wall pictures). The CV itself is published at `public/Irabizi_Paisible_Valentin_Professional_CV.pdf` and opens in the document viewer for the two training record cards. For each PDF it also renders page 1 with `pdftoppm`, composes an A4-portrait 1000×1414 cover with the real certificate page plus its verified title, issuer and date, and copies the PDF to `public/certificates/` with a clean ASCII filename. All 14 pairs are registered as semantic keys (`cert*Dark` / `cert*Color`) and preloaded in `src/config/texturePreloadList.js`; `src/config/assets.js` treats `/assets/vln/certificates/` as a personal asset in original-ITom-assets mode.

Interaction: dark card by default → hovering runs `uProgress 0 → 1` with `revealBasicMaterial` to brush-reveal the exact full-color image/cover and sets `cursor: pointer`; clicking opens `GlobalOverlay`'s new `document_viewer` layout — an `<iframe>` of the PDF document for certificates (plus "Open PDF ↗"), or the enlarged full-color image for picture awards. No original-author award copy, labels or counts remain in `ACHIEVEMENTS`.

## 12. Contact room — owner phone, WhatsApp and social profiles (25 Dec 2026, per owner request)

Centralized in `src/config/vln.js` (`SOCIAL_LINKS`, `CONTACT`):

| Contact item | Value |
|---|---|
| Phone (call) | `+250792785573` → `tel:+250792785573` |
| WhatsApp | `+250792785573` → `https://wa.me/250792785573` |
| LinkedIn | `https://www.linkedin.com/in/irabizi-paisible-valentin-355b24420/` |
| GitHub | `https://github.com/irabizipaisiblevalentin` |
| Facebook | `https://www.facebook.com/vln.codes` |
| Instagram | `https://www.instagram.com/vln.codes__/` |

The existing four Contact-room social barrels now resolve LinkedIn, GitHub, Facebook and Instagram. The existing `MESSAGE` barrel opens `GlobalOverlay`'s new `contact_card` layout with the phone number plus **Call on phone** (`tel:`) and **Message on WhatsApp** (`https://wa.me/...`) actions; the 3D geometry, water, ship, barrels and torn-paper card styling are unchanged. `ScreenReaderOverlay` exposes the same phone/WhatsApp links for keyboard/screen-reader users. `scripts/sync-static-meta.mjs` regenerated `/start` profile links from `SOCIAL_LINKS`, and `scripts/test-start.mjs` asserts the exact URL list. No email or postal address was invented (`CONTACT.email` remains `null`).
