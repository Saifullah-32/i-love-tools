import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const categoriesPath = path.join(rootDir, 'src', 'data', 'categories.js');
const outputPath = path.join(rootDir, 'public', 'sitemap.xml');
const SITE_URL = 'https://ilovetools.dev';

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

async function generateSitemap() {
  const mod = await import(pathToFileURL(categoriesPath).href);
  const rawCategories = mod.categories || mod.default || {};
  const toolIds = new Set();

  if (Array.isArray(mod.flatTools)) {
    for (const tool of mod.flatTools) {
      if (tool?.id) toolIds.add(tool.id);
    }
  }

  const categoryGroups = Array.isArray(rawCategories)
    ? rawCategories
    : Object.values(rawCategories);

  for (const group of categoryGroups) {
    const list = Array.isArray(group) ? group : group?.tools || group?.items || [];
    for (const tool of list) {
      if (tool?.id) toolIds.add(tool.id);
    }
  }

  const today = new Date().toISOString().split('T')[0];

  const staticRoutes = [
    { loc: `${SITE_URL}/`, changefreq: 'weekly', priority: '1.0' },
    { loc: `${SITE_URL}/tools`, changefreq: 'weekly', priority: '0.9' },
    { loc: `${SITE_URL}/about`, changefreq: 'monthly', priority: '0.5' },
    { loc: `${SITE_URL}/contact`, changefreq: 'monthly', priority: '0.5' },
  ];

  const toolRoutes = Array.from(toolIds).map((id) => ({
    loc: `${SITE_URL}/tool/${encodeURIComponent(id)}`,
    changefreq: 'monthly',
    priority: '0.8',
  }));

  const allRoutes = [...staticRoutes, ...toolRoutes];

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...allRoutes.map(
      (route) => `  <url>
    <loc>${escapeXml(route.loc)}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${route.changefreq}</changefreq>
    <priority>${route.priority}</priority>
  </url>`
    ),
    '</urlset>',
    '',
  ].join('\n');

  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, xml, 'utf8');
  console.log(`Generated public/sitemap.xml with ${allRoutes.length} URLs (${toolIds.size} tools).`);
}

generateSitemap().catch((err) => {
  console.error('Failed to generate sitemap:', err);
  process.exit(1);
});