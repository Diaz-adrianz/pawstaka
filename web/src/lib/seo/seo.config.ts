// Pure config: imported by both the app (browser) and vite.config.ts (build).
// No import.meta.env / DOM access here.

export const SEO_SITE = {
  name: 'Pawstaka',
  tagline: 'Discover, borrow, and enjoy books online.',
  locale: 'en_US',
  twitterCard: 'summary_large_image',
} as const;

export type SeoPageKey = 'home' | 'catalog';

export interface SeoPageConfig {
  path: string;
  title: string;
  description: string;
  /** Path relative to the site root. */
  image: string;
  ogType: 'website';
  jsonLd: (siteUrl: string) => Record<string, unknown>[];
}

const site = (url: string) => url.replace(/\/+$/, '');

export const absoluteUrl = (siteUrl: string, path: string) =>
  `${site(siteUrl)}${path.startsWith('/') ? path : `/${path}`}`;

export const SEO_PAGES: Record<SeoPageKey, SeoPageConfig> = {
  home: {
    path: '/',
    title: 'Pawstaka — Discover and Borrow Books Online',
    description:
      'Pawstaka is a digital library to browse curated collections, discover new arrivals, and borrow your next favorite book online.',
    image: '/images/icon-192.png',
    ogType: 'website',
    jsonLd: (siteUrl) => [
      {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        '@id': `${site(siteUrl)}/#website`,
        name: SEO_SITE.name,
        url: absoluteUrl(siteUrl, '/'),
        description: SEO_SITE.tagline,
        inLanguage: 'en',
        publisher: { '@id': `${site(siteUrl)}/#organization` },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        '@id': `${site(siteUrl)}/#organization`,
        name: SEO_SITE.name,
        url: absoluteUrl(siteUrl, '/'),
        logo: absoluteUrl(siteUrl, '/images/icon-192.png'),
      },
    ],
  },
  catalog: {
    path: '/catalog',
    title: 'Book Catalog — Browse the Full Collection | Pawstaka',
    description:
      'Search and browse every book in the Pawstaka digital library. Filter by title, author, ISBN, or category and find your next read.',
    image: '/images/icon-192.png',
    ogType: 'website',
    jsonLd: (siteUrl) => [
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        '@id': `${absoluteUrl(siteUrl, '/catalog')}#page`,
        url: absoluteUrl(siteUrl, '/catalog'),
        name: 'Book Catalog',
        description:
          'Search and browse every book in the Pawstaka digital library.',
        inLanguage: 'en',
        isPartOf: { '@id': `${site(siteUrl)}/#website` },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: absoluteUrl(siteUrl, '/'),
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Catalog',
            item: absoluteUrl(siteUrl, '/catalog'),
          },
        ],
      },
    ],
  },
};

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/** Serialized <head> block used by the build-time prerenderer. */
export function renderSeoHead(key: SeoPageKey, siteUrl: string) {
  const page = SEO_PAGES[key];
  const url = absoluteUrl(siteUrl, page.path);
  const image = absoluteUrl(siteUrl, page.image);

  const tags: [string, string, string][] = [
    ['name', 'description', page.description],
    ['name', 'robots', 'index, follow'],
    ['property', 'og:type', page.ogType],
    ['property', 'og:site_name', SEO_SITE.name],
    ['property', 'og:locale', SEO_SITE.locale],
    ['property', 'og:title', page.title],
    ['property', 'og:description', page.description],
    ['property', 'og:url', url],
    ['property', 'og:image', image],
    ['name', 'twitter:card', SEO_SITE.twitterCard],
    ['name', 'twitter:title', page.title],
    ['name', 'twitter:description', page.description],
    ['name', 'twitter:image', image],
  ];

  return [
    `<title>${escapeHtml(page.title)}</title>`,
    `<link rel="canonical" href="${escapeHtml(url)}" />`,
    ...tags.map(
      ([attr, key2, content]) =>
        `<meta ${attr}="${escapeHtml(key2)}" content="${escapeHtml(content)}" />`
    ),
    ...page.jsonLd(siteUrl).map(
      (data) =>
        `<script type="application/ld+json" data-seo="jsonld">${JSON.stringify(
          data
        ).replace(/</g, '\\u003c')}</script>`
    ),
  ].join('\n    ');
}
