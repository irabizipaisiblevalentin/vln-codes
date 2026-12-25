import {
    IDENTITY,
    SITE,
    BIOGRAPHY,
    EDUCATION,
    PROJECTS,
    TECHNICAL_INTERESTS,
    ACHIEVEMENTS,
    STUDIO_CONTENT,
    CONTACT,
    ATTRIBUTION,
    getSiteUrl,
    getCanonicalUrl,
    getActiveSocialLinks,
} from './src/config/vln.js';

// Only verified, non-placeholder entries are published in structured data.
const publicProjects = () => PROJECTS.filter(p => !p.isPlaceholder);
const publicStudio = () => STUDIO_CONTENT.filter(s => !s.isPlaceholder);
const publicAchievements = () => ACHIEVEMENTS.items.filter(a => !a.isPlaceholder);

const escapeHtml = (s) => String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

function formatIsoDate(dateString) {
    if (!dateString) return undefined;
    if (dateString.includes('T')) return dateString;
    return `${dateString}T12:00:00Z`;
}

/**
 * Build schema.org JSON-LD from the centralized VLN.CODES__ content config.
 * Preserves the original Knowledge Graph structure (Person / WebSite / ProfilePage /
 * FAQPage / ItemList / CreativeWork / VideoObject / Article).
 */
function buildJsonLd() {
    const siteUrl = getSiteUrl();
    const personId = `${getCanonicalUrl('/')}#person`;
    const graph = [];

    graph.push({
        '@type': 'Person',
        '@id': personId,
        name: IDENTITY.name,
        alternateName: [IDENTITY.brand],
        url: siteUrl,
        jobTitle: IDENTITY.role,
        description: BIOGRAPHY.intro,
        knowsAbout: TECHNICAL_INTERESTS.items.map(i => i.title),
        ...(CONTACT.email ? { email: `mailto:${CONTACT.email}` } : {}),
        sameAs: getActiveSocialLinks().map(s => s.url),
    });

    graph.push({
        '@type': 'WebSite',
        '@id': `${getCanonicalUrl('/')}#website`,
        url: siteUrl,
        name: SITE.title,
        description: SITE.description,
        publisher: { '@id': personId },
    });

    graph.push({
        '@type': 'ProfilePage',
        '@id': `${getCanonicalUrl('/')}#profilepage`,
        url: siteUrl,
        mainEntity: { '@id': personId },
        about: { '@id': personId },
    });

    const faqList = [
        {
            question: `Who is ${IDENTITY.name}?`,
            answer: BIOGRAPHY.intro,
        },
        {
            question: `What is ${IDENTITY.brand}?`,
            answer: `${IDENTITY.brand} is the interactive 3D portfolio of ${IDENTITY.name}. ${IDENTITY.signature}`,
        },
        {
            question: `Where is ${IDENTITY.name} based?`,
            answer: `${IDENTITY.name} is based in ${IDENTITY.location}.`,
        },
    ];

    graph.push({
        '@type': 'FAQPage',
        '@id': `${getCanonicalUrl('/')}#faq`,
        mainEntity: faqList.map(item => ({
            '@type': 'Question',
            name: item.question,
            acceptedAnswer: { '@type': 'Answer', text: item.answer },
        })),
    });

    const projects = publicProjects();
    if (projects.length > 0) {
        graph.push({
            '@type': 'ItemList',
            '@id': `${getCanonicalUrl('/')}#projectslist`,
            name: `Portfolio Projects by ${IDENTITY.name}`,
            numberOfItems: projects.length,
            itemListElement: projects.map((p, i) => ({
                '@type': 'ListItem',
                position: i + 1,
                item: {
                    '@type': 'CreativeWork',
                    name: p.title,
                    description: p.description || '',
                    ...(p.url ? { url: p.url } : {}),
                    creator: { '@id': personId },
                    ...(p.techStack?.length ? { keywords: p.techStack.join(', ') } : {}),
                },
            })),
        });

        projects.forEach((p) => {
            const slug = p.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
            graph.push({
                '@type': 'CreativeWork',
                '@id': `${getCanonicalUrl('/')}#project-${slug}`,
                name: p.title,
                description: p.description || '',
                ...(p.url ? { url: p.url } : {}),
                creator: { '@id': personId },
            });
        });
    }

    const studio = publicStudio();
    studio.forEach((s, idx) => {
        const base = {
            '@id': `${getCanonicalUrl('/')}#studio-item-${idx}`,
            name: s.title,
            description: s.description || '',
            author: { '@id': personId },
            ...(s.url ? { url: s.url } : {}),
        };
        if (s.platform === 'blog') {
            graph.push({
                '@type': 'Article',
                headline: s.title,
                ...base,
                ...(s.date ? { datePublished: formatIsoDate(s.date) } : {}),
            });
        } else {
            graph.push({
                '@type': 'VideoObject',
                ...base,
                thumbnailUrl: `${siteUrl}${SITE.ogImage}`,
                ...(s.date ? { uploadDate: formatIsoDate(s.date) } : {}),
            });
        }
    });

    const achievements = publicAchievements();
    if (achievements.length > 0) {
        graph.push({
            '@type': 'ItemList',
            '@id': `${getCanonicalUrl('/')}#achievementslist`,
            name: `Achievements of ${IDENTITY.name}`,
            numberOfItems: achievements.length,
            itemListElement: achievements.map((a, i) => ({
                '@type': 'ListItem',
                position: i + 1,
                item: {
                    '@type': 'CreativeWork',
                    name: a.title,
                    ...(a.date ? { dateCreated: formatIsoDate(a.date) } : {}),
                    ...(a.url ? { url: a.url } : {}),
                    description: a.description || '',
                    creator: { '@id': personId },
                },
            })),
        });
    }

    return { '@context': 'https://schema.org', '@graph': graph };
}

function buildLlmsTxt() {
    let content = `# ${SITE.title}\n`;
    content += `> ${SITE.description}\n\n`;
    content += `## Biography\n`;
    content += `${BIOGRAPHY.intro}\n\n`;
    BIOGRAPHY.paragraphs.forEach(p => { content += `${p}\n\n`; });

    content += `## Identity\n`;
    content += `- Name: ${IDENTITY.name}\n`;
    content += `- Brand: ${IDENTITY.brand}\n`;
    content += `- Signature: ${IDENTITY.signature}\n`;
    content += `- Location: ${IDENTITY.location}\n`;
    content += `- Focus: ${IDENTITY.identity}\n\n`;

    content += `## ${TECHNICAL_INTERESTS.heading}\n`;
    TECHNICAL_INTERESTS.items.forEach(i => { content += `- ${i.title}: ${i.description}\n`; });
    content += `\n`;

    if (EDUCATION.items.length > 0) {
        content += `## ${EDUCATION.heading}\n`;
        EDUCATION.items.forEach(e => { content += `- ${e.institution}${e.degree ? ` — ${e.degree}` : ''}${e.period ? ` (${e.period})` : ''}\n`; });
        content += `\n`;
    }

    const projects = publicProjects();
    if (projects.length > 0) {
        content += `## Projects\n`;
        projects.forEach(p => { content += `- ${p.title}: ${p.description}${p.url ? ` (${p.url})` : ''}\n`; });
        content += `\n`;
    }

    const achievements = publicAchievements();
    if (achievements.length > 0) {
        content += `## Achievements\n`;
        achievements.forEach(a => { content += `- ${a.title}${a.date ? ` (${a.date})` : ''}: ${a.description || ''}\n`; });
        content += `\n`;
    }

    content += `## Contact\n`;
    content += `- Location: ${CONTACT.location}\n`;
    if (CONTACT.email) content += `- Email: ${CONTACT.email}\n`;
    getActiveSocialLinks().forEach(s => { content += `- ${s.label}: ${s.url}\n`; });
    content += `\n## Attribution\n`;
    content += `3D architecture adapted from ${ATTRIBUTION.originalProject} by ${ATTRIBUTION.originalAuthor} (${ATTRIBUTION.licence}).\n`;

    return content;
}

function buildSeoHtml() {
    const siteUrl = getSiteUrl();
    let html = `\n<div id="seo-content" class="sr-only-seo">\n`;
    html += `  <header>\n    <h1>${escapeHtml(SITE.title)}</h1>\n    <p>${escapeHtml(SITE.description)}</p>\n  </header>\n`;
    html += `  <section id="about">\n    <h2>${escapeHtml(BIOGRAPHY.heading)}</h2>\n`;
    html += `    <p>${escapeHtml(BIOGRAPHY.intro)}</p>\n`;
    BIOGRAPHY.paragraphs.forEach(p => { html += `    <p>${escapeHtml(p)}</p>\n`; });
    html += `    <p>Location: ${escapeHtml(IDENTITY.location)}. ${escapeHtml(IDENTITY.signature)}</p>\n`;
    getActiveSocialLinks().forEach(s => {
        html += `    <a href="${escapeHtml(s.url)}">${escapeHtml(s.label)}</a>\n`;
    });
    html += `  </section>\n`;

    html += `  <section id="interests">\n    <h2>${escapeHtml(TECHNICAL_INTERESTS.heading)}</h2>\n    <ul>\n`;
    TECHNICAL_INTERESTS.items.forEach(i => {
        html += `      <li><strong>${escapeHtml(i.title)}</strong>: ${escapeHtml(i.description)}</li>\n`;
    });
    html += `    </ul>\n  </section>\n`;

    if (EDUCATION.items.length > 0) {
        html += `  <section id="education">\n    <h2>${escapeHtml(EDUCATION.heading)}</h2>\n    <ul>\n`;
        EDUCATION.items.forEach(e => {
            html += `      <li>${escapeHtml(e.institution)} — ${escapeHtml(e.degree || '')} ${escapeHtml(e.period || '')}</li>\n`;
        });
        html += `    </ul>\n  </section>\n`;
    }

    const projects = publicProjects();
    if (projects.length > 0) {
        html += `  <section id="projects">\n    <h2>Projects</h2>\n    <ul>\n`;
        projects.forEach(p => {
            html += `      <li><h3>${escapeHtml(p.title)}</h3><p>${escapeHtml(p.description || '')}</p>${p.url ? `<a href="${escapeHtml(p.url)}">Visit</a>` : ''}</li>\n`;
        });
        html += `    </ul>\n  </section>\n`;
    }

    const achievements = publicAchievements();
    if (achievements.length > 0) {
        html += `  <section id="achievements">\n    <h2>Achievements</h2>\n    <ul>\n`;
        achievements.forEach(a => {
            html += `      <li>${escapeHtml(a.title)} ${escapeHtml(a.date || '')}</li>\n`;
        });
        html += `    </ul>\n  </section>\n`;
    }

    html += `  <section id="contact">\n    <h2>Contact</h2>\n    <p>${escapeHtml(IDENTITY.name)} — ${escapeHtml(IDENTITY.location)}</p>\n`;
    if (CONTACT.email) html += `    <a href="mailto:${escapeHtml(CONTACT.email)}">${escapeHtml(CONTACT.email)}</a>\n`;
    html += `  </section>\n`;
    html += `  <footer><p>${escapeHtml(ATTRIBUTION.originalProject)} architecture © ${escapeHtml(ATTRIBUTION.originalAuthor)} (${escapeHtml(ATTRIBUTION.licence)})</p></footer>\n`;
    html += `</div>\n`;
    return { html, siteUrl };
}

export function generateSeoHtml() {
    let cachedLlmsContent = '';
    const getLlmsContent = () => (cachedLlmsContent ||= buildLlmsTxt());

    return {
        name: 'vln-codes-seo-plugin',

        // Serve llms.txt in local development mode
        configureServer(server) {
            server.middlewares.use((req, res, next) => {
                if (req.url === '/llms.txt') {
                    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
                    res.end(getLlmsContent());
                } else {
                    next();
                }
            });
        },

        async transformIndexHtml(html) {
            const { html: seoHtml, siteUrl } = buildSeoHtml();
            cachedLlmsContent = getLlmsContent();
            const jsonLd = JSON.stringify(buildJsonLd(), null, 2);

            let out = html
                .replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(SITE.title)}</title>`)
                .replace(/<meta name="description"[\s\S]*?\/?>/, `<meta name="description" content="${escapeHtml(SITE.description)}" />`)
                .replace(/<meta name="author"[^>]*\/?>/, `<meta name="author" content="${escapeHtml(SITE.author)}" />`)
                .replace(/<meta name="keywords"[\s\S]*?\/?>/, `<meta name="keywords" content="${escapeHtml(SITE.keywords.join(', '))}" />`)
                .replace(/<link rel="canonical"[^>]*\/?>/, `<link rel="canonical" href="${escapeHtml(getCanonicalUrl('/'))}" />`)
                .replace(/<meta property="og:title"[^>]*\/?>/i, `<meta property="og:title" content="${escapeHtml(SITE.title)}" />`)
                .replace(/<meta property="og:description"[\s\S]*?\/?>/i, `<meta property="og:description" content="${escapeHtml(SITE.description)}" />`)
                .replace(/<meta property="og:url"[^>]*\/?>/i, `<meta property="og:url" content="${escapeHtml(getCanonicalUrl('/'))}" />`)
                .replace(/<meta property="og:site_name"[^>]*\/?>/i, `<meta property="og:site_name" content="${escapeHtml(IDENTITY.brand)}" />`)
                .replace(/<meta property="og:image"[^>]*\/?>/i, `<meta property="og:image" content="${escapeHtml(siteUrl + SITE.ogImage)}" />`)
                .replace(/<meta name="twitter:title"[^>]*\/?>/i, `<meta name="twitter:title" content="${escapeHtml(SITE.title)}" />`)
                .replace(/<meta name="twitter:description"[\s\S]*?\/?>/i, `<meta name="twitter:description" content="${escapeHtml(SITE.description)}" />`)
                .replace(/<meta name="twitter:image"[^>]*\/?>/i, `<meta name="twitter:image" content="${escapeHtml(siteUrl + SITE.ogImage)}" />`);

            // Remove any previous JSON-LD block and inject the generated one
            out = out.replace(/\s*<script type="application\/ld\+json">[\s\S]*?<\/script>/g, '');
            out = out.replace('</head>', `  <script type="application/ld+json">\n${jsonLd}\n  </script>\n</head>`);

            // Replace the static SEO fallback block to avoid duplicate h1 / stale copy
            if (out.includes('id="seo-content"')) {
                out = out.replace(/<div id="seo-content"[^>]*>[\s\S]*?<\/div>/, seoHtml.trim());
            } else {
                out = out.replace('</body>', `${seoHtml}</body>`);
            }

            return out;
        },

        generateBundle() {
            this.emitFile({ type: 'asset', fileName: 'llms.txt', source: getLlmsContent() });
        },
    };
}
