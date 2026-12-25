/**
 * Studio Content Data — driven by src/config/vln.js
 *
 * Platforms: 'youtube', 'blog', 'tiktok'
 */
import { STUDIO_CONTENT } from '../../../../config/vln.js';
import { resolveAsset } from '../../../../config/assets.js';

export const PLATFORM_CONFIG = {
    youtube: {
        color: '#FF0000',
        accentColor: '#cc0000',
        icon: '▶',
        label: 'YouTube',
        shape: 'tv', // Wide CRT style
    },
    blog: {
        color: '#4A90D9',
        accentColor: '#2d6cb5',
        icon: '📝',
        label: 'Blog',
        shape: 'monitor', // Thin desktop monitor
    },
    tiktok: {
        color: '#00F2EA',
        accentColor: '#FF0050',
        icon: '🎵',
        label: 'TikTok',
        shape: 'phone', // Vertical phone
    },
    instagram: {
        color: '#E1306C',
        accentColor: '#C13584',
        icon: '📷',
        label: 'Instagram',
        shape: 'phone',
    },
    x: {
        color: '#000000',
        accentColor: '#14171A',
        icon: '𝕏',
        label: 'X (Twitter)',
        shape: 'monitor',
    },
    linkedin: {
        color: '#0077B5',
        accentColor: '#005E93',
        icon: 'in',
        label: 'LinkedIn',
        shape: 'monitor',
    },
    codrops: {
        color: '#0099FF',
        accentColor: '#0077CC',
        icon: '💧',
        label: 'Codrops',
        shape: 'monitor',
    },
};

// Studio items come from the centralized VLN.CODES__ content config.
// No original-author copywriting, links or metrics are retained.
const RAW_CONTENT_DATA = STUDIO_CONTENT.map((item, index) => ({
    id: item.id || `vln-studio-${index}`,
    platform: item.platform,
    title: item.title,
    description: item.description,
    url: item.url,
    date: item.date || '2026-01-01',
    thumbnail: null,
    views: null,
    duration: null,
    isPlaceholder: Boolean(item.isPlaceholder),
}));

const frontTextures = {
    youtube: [
        resolveAsset('studioYouTubeFront'),
        '/textures/studio/tvfront_filmikedytowaniezdjec.webp',
    ],
    blog: [resolveAsset('studioBlogFront')],
    tiktok: [resolveAsset('studioTikTokFront')],
};
const paintedTextures = {
    youtube: [
        resolveAsset('studioYouTubeFrontPainted'),
        '/textures/studio/tvfront_filmikedytowaniezdjec_painted.webp',
    ],
    blog: [resolveAsset('studioBlogFrontPainted')],
    tiktok: [resolveAsset('studioTikTokFrontPainted')],
};

const counters = { youtube: 0, blog: 0, tiktok: 0 };

export const CONTENT_DATA = RAW_CONTENT_DATA.map((item) => {
    const idx = counters[item.platform]++ || 0;
    const list = frontTextures[item.platform] || frontTextures.blog;
    const paintedList = paintedTextures[item.platform] || paintedTextures.blog;
    return {
        ...item,
        frontTexture: item.frontTexture || list[idx % list.length],
        paintedFrontTexture: item.paintedFrontTexture || paintedList[idx % paintedList.length],
    };
});

// Helper to get content by platform
export const getContentByPlatform = (platform) => {
    if (platform === 'all') return CONTENT_DATA;
    return CONTENT_DATA.filter(item => item.platform === platform);
};

// Get latest content (for "On Air" indicator)
export const getLatestContent = () => {
    return [...CONTENT_DATA].sort((a, b) => new Date(b.date) - new Date(a.date))[0];
};
