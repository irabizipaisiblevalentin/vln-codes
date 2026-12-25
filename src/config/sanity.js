import { createClient } from '@sanity/client';
import { createImageUrlBuilder } from '@sanity/image-url';
import { SANITY, SITE } from './vln.js';

// Disabled by default (SANITY.projectId === null) so no original-author CMS data
// is loaded. Set a personal Sanity projectId in src/config/vln.js to enable.
export const isSanityEnabled = Boolean(SANITY.projectId);

export const sanityClient = isSanityEnabled
    ? createClient({
        projectId: SANITY.projectId,
        dataset: SANITY.dataset,
        useCdn: SANITY.useCdn,
        apiVersion: SANITY.apiVersion,
    })
    : null;

const builder = sanityClient ? createImageUrlBuilder(sanityClient) : null;

export const urlFor = (source) => (builder ? builder.image(source) : null);

// Rewrite Sanity CDN URLs to the Cloudflare /sanity-cdn proxy when configured.
export const getProxyUrl = (imageBuilder) => {
    if (!imageBuilder) return null;
    const url = imageBuilder.url();
    if (url && typeof window !== 'undefined') {
        return url.replace('https://cdn.sanity.io', '/sanity-cdn');
    }
    return url;
};

export const sanityProxyTarget = 'https://cdn.sanity.io';
export const siteTitle = SITE.title;
