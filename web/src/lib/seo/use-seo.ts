import { useLayoutEffect } from 'react';
import {
  absoluteUrl,
  SEO_PAGES,
  SEO_SITE,
  type SeoPageKey,
} from './seo.config';

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(
    `meta[${attr}="${key}"]`
  );
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.content = content;
}

function upsertCanonical(href: string) {
  let el = document.head.querySelector<HTMLLinkElement>(
    'link[rel="canonical"]'
  );
  if (!el) {
    el = document.createElement('link');
    el.rel = 'canonical';
    document.head.appendChild(el);
  }
  el.href = href;
}

/** Sets per-route title, meta, canonical, OG/Twitter and JSON-LD. */
function useSeo(key: SeoPageKey) {
  useLayoutEffect(() => {
    const page = SEO_PAGES[key];
    const url = absoluteUrl(window.location.origin, page.path);
    const image = absoluteUrl(window.location.origin, page.image);

    document.title = page.title;
    upsertCanonical(url);
    upsertMeta('name', 'description', page.description);
    upsertMeta('name', 'robots', 'index, follow');
    upsertMeta('property', 'og:type', page.ogType);
    upsertMeta('property', 'og:site_name', SEO_SITE.name);
    upsertMeta('property', 'og:locale', SEO_SITE.locale);
    upsertMeta('property', 'og:title', page.title);
    upsertMeta('property', 'og:description', page.description);
    upsertMeta('property', 'og:url', url);
    upsertMeta('property', 'og:image', image);
    upsertMeta('name', 'twitter:card', SEO_SITE.twitterCard);
    upsertMeta('name', 'twitter:title', page.title);
    upsertMeta('name', 'twitter:description', page.description);
    upsertMeta('name', 'twitter:image', image);

    let script = document.head.querySelector<HTMLScriptElement>(
      'script[data-seo="jsonld"]'
    );
    if (!script) {
      script = document.createElement('script');
      script.type = 'application/ld+json';
      script.dataset.seo = 'jsonld';
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(page.jsonLd(window.location.origin));
  }, [key]);
}

export { useSeo };
