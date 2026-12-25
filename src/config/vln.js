/**
 * VLN.CODES__ — Centralized identity & portfolio content
 * =====================================================
 * Single source of truth for identity, site metadata, social links and structured
 * content used by the React UI, 3D rooms, build-time SEO plugin and static meta files.
 *
 * Derived from the MIT-licensed architecture of portfolio-itom by Tomasz Szmajda.
 * See LICENSE and ATTRIBUTION below — original code attribution is preserved.
 *
 * STATUS: Phase 1 identity foundation + Phase 2 verified projects and asset
 * replacements. Unknown URLs / facts are intentionally `null` or empty rather
 * than invented. Populate them here as verified information is supplied.
 */

import { ASSET_BINDINGS, resolveAsset } from './assets.js';

// ---------------------------------------------------------------------------
// Attribution (required by the original MIT licence — do not remove)
// ---------------------------------------------------------------------------
export const ATTRIBUTION = Object.freeze({
    originalAuthor: 'Tomasz Szmajda (ITom Dev)',
    originalProject: 'portfolio-itom',
    licence: 'MIT License',
    licenceFile: 'LICENSE',
    sourceRepository: 'https://github.com/ITomPoland/portfolio-itom',
    note: '3D architecture, shaders and interaction systems adapted from the original MIT-licensed project. All original personal artwork, textures, images, audio, video and copywriting remain his copyright and are quarantined (not rendered); see docs/RESTRICTED_ASSETS.md.',
});

// ---------------------------------------------------------------------------
// Identity
// ---------------------------------------------------------------------------
export const IDENTITY = Object.freeze({
    name: 'IRABIZI Paisible Valentin',
    brand: 'VLN.CODES__',
    monogram: 'VLN',
    signature: 'Building beyond imagination.',
    location: 'Rwanda',
    identity: 'AI-driven technology creator and product visionary.',
    role: 'AI-Driven Technology Creator & Product Visionary',
});

// ---------------------------------------------------------------------------
// Site / domain metadata (temporary development URL until final domain is set)
// ---------------------------------------------------------------------------
const TEMPORARY_DEV_URL = 'http://localhost:5173';

let siteUrlOverride = null;

/** Called by vite.config.js (loadEnv) and src/main.jsx (import.meta.env). */
export function configureSiteUrl(url) {
    if (typeof url === 'string' && url.trim()) {
        siteUrlOverride = url.trim().replace(/\/+$/, '');
    }
}

export function getSiteUrl() {
    const runtimeUrl =
        typeof globalThis !== 'undefined' && globalThis.__VLN_SITE_URL__
            ? globalThis.__VLN_SITE_URL__
            : null;
    return (siteUrlOverride || runtimeUrl || TEMPORARY_DEV_URL).replace(/\/+$/, '');
}

export function getSiteHost() {
    try {
        return new URL(getSiteUrl()).hostname;
    } catch {
        return 'localhost';
    }
}

/** Absolute canonical/Open Graph URL for a virtual room route. */
export function getCanonicalUrl(path = '/') {
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    return `${getSiteUrl()}${cleanPath}`;
}

export const SITE = {
    get url() { return getSiteUrl(); },
    get host() { return getSiteHost(); },
    title: `${IDENTITY.brand} — ${IDENTITY.name}`,
    description: `${IDENTITY.brand}: interactive 3D portfolio of ${IDENTITY.name}, ${IDENTITY.identity} Based in ${IDENTITY.location}. ${IDENTITY.signature}`,
    author: IDENTITY.name,
    keywords: [
        IDENTITY.brand,
        IDENTITY.name,
        'AI-driven technology creator',
        'product visionary',
        IDENTITY.location,
        'interactive 3D portfolio',
    ],
    themeColor: '#fafafa',
    ogImage: resolveAsset('ogImage'),
    favicon: resolveAsset('favicon32'),
    appleTouchIcon: resolveAsset('appleTouchIcon'),
    isTemporaryUrl: true, // Flip to false once the final domain is confirmed.
};

// ---------------------------------------------------------------------------
// Sanity CMS — disabled by default so no third-party / original-author CMS data
// is fetched. Set your own projectId here to enable Sanity-backed content.
// ---------------------------------------------------------------------------
export const SANITY = Object.freeze({
    projectId: null,
    dataset: 'production',
    apiVersion: '2024-03-01',
    useCdn: true,
});

// ---------------------------------------------------------------------------
// Social links — centralized, no invented URLs.
// Set a verified URL per platform when available; null means "not configured"
// and the corresponding UI link/barrel will not navigate anywhere.
// ---------------------------------------------------------------------------
export const SOCIAL_LINKS = Object.freeze({
    linkedin:    { label: 'LinkedIn',    url: 'https://www.linkedin.com/in/irabizi-paisible-valentin-355b24420/' },
    github:      { label: 'GitHub',      url: 'https://github.com/irabizipaisiblevalentin' },
    facebook:    { label: 'Facebook',    url: 'https://www.facebook.com/vln.codes' },
    instagram:   { label: 'Instagram',   url: 'https://www.instagram.com/vln.codes__/' },
    youtube:     { label: 'YouTube',     url: 'https://www.youtube.com/@icode-ai' },
    tiktok:      { label: 'TikTok',      url: 'https://www.tiktok.com/@vlncodes?lang=en' },
    x:           { label: 'X',           url: null },
    behance:     { label: 'Behance',     url: null },
    codepen:     { label: 'CodePen',     url: null },
    dribbble:    { label: 'Dribbble',    url: null },
    awwwards:    { label: 'Awwwards',    url: null },
    muzli:       { label: 'Muzli',       url: null },
    sketchbook:  { label: 'UI Sketchbook', url: null },
});

export const getSocialUrl = (key) => SOCIAL_LINKS[key]?.url || null;

export const getActiveSocialLinks = () =>
    Object.entries(SOCIAL_LINKS)
        .filter(([, value]) => Boolean(value.url))
        .map(([key, value]) => ({ key, ...value }));

// ---------------------------------------------------------------------------
// Structured content definitions
// ---------------------------------------------------------------------------

/** Personal biography — only verified identity facts until expanded by the author. */
export const BIOGRAPHY = Object.freeze({
    heading: `About ${IDENTITY.name}`,
    headline: `${IDENTITY.brand} — ${IDENTITY.role}`,
    intro: `${IDENTITY.name} — ${IDENTITY.identity} Based in ${IDENTITY.location}. ${IDENTITY.signature}`,
    paragraphs: [
        `${IDENTITY.name} creates at the intersection of artificial intelligence, product vision and interactive technology. Working from ${IDENTITY.location}, the focus is on building experiences that turn ambitious ideas into usable, memorable products.`,
        `${IDENTITY.brand} is the home for that work — ${IDENTITY.signature}`,
    ],
    location: IDENTITY.location,
    identity: IDENTITY.identity,
    signature: IDENTITY.signature,
    // Detailed career narrative, verified credentials and links can be added here.
    extended: [],
});

/**
 * Education — structured slots awaiting verified details.
 * Entry shape: { institution, degree, field, location, period, description, url }
 */
export const EDUCATION = Object.freeze({
    heading: 'Education',
    subtitle: 'Details to be added',
    items: [],
});

/**
 * Projects — verified from public GitHub repositories of
 * https://github.com/irabizipaisiblevalentin (inspected Dec 2026).
 *
 * The five iCode repositories (icode-website, icode, icode-cli, icode-desktop,
 * icode-editor) are represented as ONE unified "iCode" project entry.
 * Entry shape: { id, title, description, url, techStack: string[], front, painted,
 *                supports?, isPlaceholder }
 */
export const PROJECTS = Object.freeze([
    {
        id: 'icode',
        title: 'iCode',
        description: 'AI-powered coding assistant ecosystem: terminal agent, desktop app, editor and control server.',
        url: 'https://icodeai.vercel.app',
        liveUrl: 'https://icodeai.us.ci',
        supports: [
            'https://github.com/irabizipaisiblevalentin/icode-website',
            'https://github.com/irabizipaisiblevalentin/icode-cli',
            'https://github.com/irabizipaisiblevalentin/icode-desktop',
            'https://github.com/irabizipaisiblevalentin/icode-editor',
            'https://github.com/irabizipaisiblevalentin/icode',
        ],
        techStack: [
            resolveAsset('badgeTypescript'),
            resolveAsset('badgeBun'),
            resolveAsset('badgeElectron'),
            resolveAsset('badgeReact'),
            resolveAsset('badgeVite'),
            resolveAsset('badgeSqlite'),
            resolveAsset('badgeVscode'),
        ],
        front: resolveAsset('projectICodeFront'),
        painted: resolveAsset('projectICodePainted'),
        isPlaceholder: false,
    },
    {
        id: 'i-language',
        title: 'I',
        description: 'Programming language with natural Kinyarwanda syntax, compiler, VM and I Studio IDE.',
        url: 'https://github.com/irabizipaisiblevalentin/I',
        techStack: [resolveAsset('badgePython'), resolveAsset('badgeKinyarwanda')],
        front: resolveAsset('projectIFront'),
        painted: resolveAsset('projectIPainted'),
        isPlaceholder: false,
    },
    {
        id: 'la-porte-a-d-or',
        title: "La Porte d'Or",
        description: 'Digital choir management and music library platform with admissions, attendance and reports.',
        url: 'https://github.com/irabizipaisiblevalentin/La-porte-a-D-or',
        techStack: [
            resolveAsset('badgeTypescript'),
            resolveAsset('badgeReact'),
            resolveAsset('badgeNodejs'),
            resolveAsset('badgeExpress'),
            resolveAsset('badgeSqlite'),
            resolveAsset('badgeTailwind'),
        ],
        front: resolveAsset('projectLaPorteFront'),
        painted: resolveAsset('projectLaPortePainted'),
        isPlaceholder: false,
    },
]);

/**
 * Technical interests — domains derived strictly from the stated identity.
 * Entry shape: { title, description }
 */
export const TECHNICAL_INTERESTS = Object.freeze({
    heading: 'Technical Interests',
    subtitle: 'AI-driven technology & product vision',
    items: [
        { title: 'AI-Driven Technology', description: 'Applying artificial intelligence to build capable, forward-looking technology.' },
        { title: 'Product Vision', description: 'Shaping ideas into coherent products with a clear purpose and direction.' },
        { title: 'Interactive Experiences', description: 'Exploring expressive, browser-native interfaces and real-time 3D.' },
        { title: 'Creative Engineering', description: 'Building beyond imagination through experimentation and craft.' },
    ],
    // Verified stacks, tools and certifications can be added here.
    stack: [],
});

/**
 * Achievements — owner-earned certificates from certificates/.
 * Image awards (Hack The Box) and PDF certificates (Udacity) each have a dark
 * default texture and a full-color texture revealed on hover; clicking opens
 * the enlarged document/image in the existing overlay.
 */
const VERIFIED_CERTIFICATES = Object.freeze([
    {
        id: 'htb-logo', kind: 'image', label: 'Hack The Box', title: 'Hack The Box',
        date: '', issuer: 'Hack The Box',
        dark: resolveAsset('certHtbLogoDark'), color: resolveAsset('certHtbLogoColor'),
        image: resolveAsset('certHtbLogoColor'), url: null, pdf: null,
    },
    {
        id: 'htb-2', kind: 'image', label: 'Hack The Box — 2', title: 'Hack The Box — 2',
        date: '', issuer: 'Hack The Box',
        dark: resolveAsset('certHtb2Dark'), color: resolveAsset('certHtb2Color'),
        image: resolveAsset('certHtb2Color'), url: null, pdf: null,
    },
    {
        id: 'htb-3', kind: 'image', label: 'Hack The Box — 3', title: 'Hack The Box — 3',
        date: '', issuer: 'Hack The Box',
        dark: resolveAsset('certHtb3Dark'), color: resolveAsset('certHtb3Color'),
        image: resolveAsset('certHtb3Color'), url: null, pdf: null,
    },
    {
        id: 'ai-fundamentals', kind: 'pdf', label: 'Artificial Intelligence Fundamentals',
        title: 'Artificial Intelligence Fundamentals', date: 'February 15, 2025', issuer: 'Udacity',
        dark: resolveAsset('certAiFundamentalsDark'), color: resolveAsset('certAiFundamentalsColor'),
        image: resolveAsset('certAiFundamentalsColor'),
        pdf: '/certificates/artificial-intelligence-fundamentals.pdf',
        url: '/certificates/artificial-intelligence-fundamentals.pdf',
    },
    {
        id: 'android-fundamentals', kind: 'pdf', label: 'Android Developer Fundamentals',
        title: 'Android Developer Fundamentals', date: 'February 3, 2025', issuer: 'Udacity',
        dark: resolveAsset('certAndroidFundamentalsDark'), color: resolveAsset('certAndroidFundamentalsColor'),
        image: resolveAsset('certAndroidFundamentalsColor'),
        pdf: '/certificates/android-developer-fundamentals.pdf',
        url: '/certificates/android-developer-fundamentals.pdf',
    },
    {
        id: 'data-analysis-fundamentals', kind: 'pdf', label: 'Data Analysis Fundamentals',
        title: 'Data Analysis Fundamentals', date: 'February 18, 2025', issuer: 'Udacity',
        dark: resolveAsset('certDataAnalysisFundamentalsDark'), color: resolveAsset('certDataAnalysisFundamentalsColor'),
        image: resolveAsset('certDataAnalysisFundamentalsColor'),
        pdf: '/certificates/data-analysis-fundamentals.pdf',
        url: '/certificates/data-analysis-fundamentals.pdf',
    },
    {
        id: 'programming-fundamentals', kind: 'pdf', label: 'Programming Fundamentals',
        title: 'Programming Fundamentals', date: 'February 3, 2025', issuer: 'Udacity',
        dark: resolveAsset('certProgrammingFundamentalsDark'), color: resolveAsset('certProgrammingFundamentalsColor'),
        image: resolveAsset('certProgrammingFundamentalsColor'),
        pdf: '/certificates/programming-fundamentals.pdf',
        url: '/certificates/programming-fundamentals.pdf',
    },
]);

export const ACHIEVEMENTS = Object.freeze({
    heading: 'Awards',
    subtitle: 'certificates & credentials',
    items: VERIFIED_CERTIFICATES,
    /** Shape consumed by the existing 3D About awards milestone & overlay. */
    awardsData: {
        id: 'award-certificates',
        layout: 'certificate_grid',
        title: 'Awards & Certificates',
        items: VERIFIED_CERTIFICATES,
        platformConfig: { label: 'CERTIFICATE', color: '#1a1a1a', icon: '🏆' },
    },
});

/**
 * Studio content — owner-supplied, verified social profiles and posts.
 * Titles for the two YouTube videos come from YouTube's public oEmbed metadata.
 * Entry shape matches src/components/canvas/rooms/Studio/contentData.js.
 */
export const STUDIO_CONTENT = Object.freeze([
    {
        id: 'yt-channel',
        platform: 'youtube',
        title: 'iCode AI — YouTube Channel',
        description: 'YouTube channel @icode-ai.',
        url: 'https://www.youtube.com/@icode-ai',
        date: '2026-01-01',
    },
    {
        id: 'yt-video-1',
        platform: 'youtube',
        title: 'iCode Desktop Demo — BUILD BEYOND | AI-Powered Coding Agent',
        description: 'Video on the @icode-ai YouTube channel.',
        url: 'https://www.youtube.com/watch?v=RWea7c8HGWE&t=16s',
        date: '2026-01-01',
    },
    {
        id: 'yt-video-2',
        platform: 'youtube',
        title: 'How To Start Using iCode AI Coding Agent | Install, Launch, Build & Ship',
        description: 'Video on the @icode-ai YouTube channel.',
        url: 'https://www.youtube.com/watch?v=mD7kjmT4R-g&t=96s',
        date: '2026-01-01',
    },
    {
        id: 'ig-profile',
        platform: 'instagram',
        title: '@vln.codes__',
        description: `Instagram profile — ${IDENTITY.brand}.`,
        url: 'https://www.instagram.com/vln.codes__/',
        date: '2026-01-01',
    },
    {
        id: 'ig-post-1',
        platform: 'instagram',
        title: 'Instagram Post',
        description: 'First post on @vln.codes__.',
        url: 'https://www.instagram.com/p/Dgz5of6iBA-/?img_index=1',
        date: '2026-01-01',
    },
    {
        id: 'tiktok-profile',
        platform: 'tiktok',
        title: '@vlncodes',
        description: `TikTok profile — ${IDENTITY.brand}.`,
        url: 'https://www.tiktok.com/@vlncodes?lang=en',
        date: '2026-01-01',
    },
]);

/**
 * Contact information — owner-supplied phone (call + WhatsApp) and verified links.
 * No email or postal address was supplied, so none is invented.
 * Allowed origins are derived from the configured site URL plus local dev hosts.
 */
export const CONTACT = Object.freeze({
    name: IDENTITY.name,
    location: IDENTITY.location,
    phone: '+250792785573',
    phoneDisplay: '+250 792 785 573',
    telUrl: 'tel:+250792785573',
    whatsappUrl: 'https://wa.me/250792785573',
    email: null, // Add a verified email address when provided.
    availability: null,
    formEndpoint: 'https://api.web3forms.com/submit',
    formKeyEnv: 'VITE_WEB3FORMS_KEY',
    get allowedOrigins() {
        return Array.from(new Set([getSiteHost(), 'localhost', '127.0.0.1'].filter(Boolean)));
    },
    socialKeys: ['linkedin', 'github', 'facebook', 'instagram'],
});

// ---------------------------------------------------------------------------
// Virtual routes & room metadata (History API)
// ---------------------------------------------------------------------------
export const ROOM_META = Object.freeze({
    null: {
        path: '/',
        title: `${IDENTITY.brand} — ${IDENTITY.name}`,
        description: SITE.description,
    },
    about: {
        path: '/about',
        title: `About — ${IDENTITY.brand}`,
        description: `About ${IDENTITY.name}. ${IDENTITY.identity} Based in ${IDENTITY.location}. ${IDENTITY.signature}`,
    },
    gallery: {
        path: '/gallery',
        title: `Gallery — ${IDENTITY.brand}`,
        description: `Interactive 3D project gallery of ${IDENTITY.brand} by ${IDENTITY.name}.`,
    },
    studio: {
        path: '/studio',
        title: `Studio — ${IDENTITY.brand}`,
        description: `Explore ideas, interests and work from ${IDENTITY.brand} in an interactive 3D studio.`,
    },
    contact: {
        path: '/contact',
        title: `Contact — ${IDENTITY.brand}`,
        description: `Get in touch with ${IDENTITY.name} (${IDENTITY.brand}), based in ${IDENTITY.location}.`,
    },
});

export const PATH_TO_ROOM = Object.freeze({
    '/': null,
    '/about': 'about',
    '/gallery': 'gallery',
    '/studio': 'studio',
    '/contact': 'contact',
});

export { ASSET_BINDINGS };
