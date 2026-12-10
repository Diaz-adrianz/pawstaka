import fs from 'fs';
import path from 'path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import { SEO_PAGES, renderSeoHead, absoluteUrl } from './src/lib/seo/seo.config';

const SEO_HEAD_BLOCK = /<!--seo-->[\s\S]*?<!--\/seo-->/;

/**
 * Writes static HTML + head metadata per public route so crawlers get
 * title/canonical/OG/JSON-LD without running JS. Body still hydrates client-side.
 */
function seoPrerender(siteUrl: string): Plugin {
  return {
    name: 'seo-prerender',
    apply: 'build',
    writeBundle(options) {
      const dist = path.resolve(options.dir ?? 'dist');
      const template = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
      if (!SEO_HEAD_BLOCK.test(template)) {
        this.warn('seo marker <!--seo--> missing from index.html');
        return;
      }

      for (const [key, page] of Object.entries(SEO_PAGES)) {
        const html = template.replace(
          SEO_HEAD_BLOCK,
          renderSeoHead(key as keyof typeof SEO_PAGES, siteUrl)
        );
        // flat files so nginx try_files can serve /catalog without a slash
        const file =
          page.path === '/' ? 'index.html' : `${page.path.slice(1)}.html`;
        fs.writeFileSync(path.join(dist, file), html);
      }

      const urls = Object.values(SEO_PAGES).map(
        (page) =>
          `  <url><loc>${absoluteUrl(siteUrl, page.path)}</loc></url>`
      );
      fs.writeFileSync(
        path.join(dist, 'sitemap.xml'),
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`
      );
      fs.writeFileSync(
        path.join(dist, 'robots.txt'),
        `User-agent: *\nDisallow: /auth\nDisallow: /admin\nDisallow: /officer\nDisallow: /profile\nDisallow: /settings\nDisallow: /loans\nDisallow: /notifications\n\nSitemap: ${absoluteUrl(siteUrl, '/sitemap.xml')}\n`
      );
    },
  };
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const siteUrl = env.VITE_SITE_URL || 'https://example.com';
  if (!env.VITE_SITE_URL)
    console.warn(
      '⚠ VITE_SITE_URL not set — canonical/sitemap URLs fall back to https://example.com'
    );

  return {
    plugins: [react(), tailwindcss(), seoPrerender(siteUrl)],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, './src'),
      },
    },
  };
});
