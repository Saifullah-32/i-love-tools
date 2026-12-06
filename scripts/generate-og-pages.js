import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const templatePath = path.join(distDir, 'index.html');
const categoriesPath = path.join(rootDir, 'src', 'data', 'categories.js');

const SITE_URL = 'https://ilovetools.dev';
const SITE_NAME = 'I Love Tools';
const DEFAULT_IMAGE = `${SITE_URL}/og-image.png`;

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function injectMetaTags(baseHtml, page) {
  const { title, description, url, image = DEFAULT_IMAGE, jsonLd = null } = page;

  const safeTitle = escapeHtml(title);
  const safeDesc = escapeHtml(description);
  const safeUrl = escapeHtml(url);
  const safeImage = escapeHtml(image);

  let html = baseHtml
    .replace(/<title>[\s\S]*?<\/title>\s*/i, '')
    .replace(/<meta\s+name=["']description["'][^>]*>\s*/gi, '')
    .replace(/<link\s+rel=["']canonical["'][^>]*>\s*/gi, '')
    .replace(/<meta\s+property=["']og:[^"']+["'][^>]*>\s*/gi, '')
    .replace(/<meta\s+name=["']twitter:[^"']+["'][^>]*>\s*/gi, '');

  const metaBlock = [
    `  <title>${safeTitle}</title>`,
    `  <meta name="description" content="${safeDesc}" />`,
    `  <link rel="canonical" href="${safeUrl}" />`,
    `  <meta property="og:type" content="website" />`,
    `  <meta property="og:site_name" content="${escapeHtml(SITE_NAME)}" />`,
    `  <meta property="og:title" content="${safeTitle}" />`,
    `  <meta property="og:description" content="${safeDesc}" />`,
    `  <meta property="og:url" content="${safeUrl}" />`,
    `  <meta property="og:image" content="${safeImage}" />`,
    `  <meta property="og:image:width" content="1200" />`,
    `  <meta property="og:image:height" content="630" />`,
    `  <meta property="og:image:alt" content="${safeTitle}" />`,
    `  <meta name="twitter:card" content="summary_large_image" />`,
    `  <meta name="twitter:title" content="${safeTitle}" />`,
    `  <meta name="twitter:description" content="${safeDesc}" />`,
    `  <meta name="twitter:image" content="${safeImage}" />`,
    jsonLd
      ? `  <script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>`
      : '',
  ]
    .filter(Boolean)
    .join('\n');

  return html.replace('</head>', `${metaBlock}\n</head>`);
}

function writeRouteHtml(baseHtml, routePath, pageMeta) {
  const cleanRoute = routePath.replace(/^\/+|\/+$/g, '');
  const targetDir = cleanRoute ? path.join(distDir, cleanRoute) : distDir;
  fs.mkdirSync(targetDir, { recursive: true });
  const finalHtml = injectMetaTags(baseHtml, pageMeta);
  fs.writeFileSync(path.join(targetDir, 'index.html'), finalHtml, 'utf8');
}

async function generateOgPages() {
  if (!fs.existsSync(templatePath)) {
    throw new Error('dist/index.html not found. Run "vite build" before generating OG pages.');
  }

  const baseHtml = fs.readFileSync(templatePath, 'utf8');
  const mod = await import(pathToFileURL(categoriesPath).href);
  const rawCategories = mod.categories || mod.default || {};

  const toolCategoryMap = new Map();
  if (rawCategories && typeof rawCategories === 'object' && !Array.isArray(rawCategories)) {
    for (const [catName, list] of Object.entries(rawCategories)) {
      if (Array.isArray(list)) {
        for (const item of list) {
          if (item?.id) toolCategoryMap.set(item.id, catName);
        }
      }
    }
  }

  const toolsMap = new Map();
  if (Array.isArray(mod.flatTools)) {
    for (const tool of mod.flatTools) {
      if (tool?.id) toolsMap.set(tool.id, tool);
    }
  }
  const categoryGroups = Array.isArray(rawCategories)
    ? rawCategories
    : Object.values(rawCategories);

  for (const group of categoryGroups) {
    const list = Array.isArray(group) ? group : group?.tools || group?.items || [];
    for (const tool of list) {
      if (tool?.id && !toolsMap.has(tool.id)) {
        toolsMap.set(tool.id, tool);
      }
    }
  }

  const staticPages = [
    {
      route: '/',
      title: 'I Love Tools | 102+ Free, Fast & Private Client-Side Web Utilities',
      description:
        'Process PDFs, edit images, format code, encrypt files, and convert data locally in your browser. 100% free with zero server uploads.',
      url: `${SITE_URL}/`,
    },
    {
      route: '/tools',
      title: 'All 102 Free Client-Side Web Tools | I Love Tools',
      description:
        'Browse 102 free, fast, and private browser-based utilities for PDFs, images, developers, security, text, and business workflows.',
      url: `${SITE_URL}/tools`,
    },
    {
      route: '/about',
      title: 'About Us | I Love Tools',
      description:
        'Learn how I Love Tools delivers 100% client-side web utilities with zero file uploads and complete browser privacy.',
      url: `${SITE_URL}/about`,
    },
    {
      route: '/contact',
      title: 'Contact | I Love Tools',
      description:
        'Get in touch with the I Love Tools team for tool requests, bug reports, or feedback.',
      url: `${SITE_URL}/contact`,
    },
  ];

  let count = 0;

  for (const page of staticPages) {
    writeRouteHtml(baseHtml, page.route, page);
    count++;
  }

  for (const tool of toolsMap.values()) {
    const toolUrl = `${SITE_URL}/tool/${encodeURIComponent(tool.id)}`;
    const categoryName = toolCategoryMap.get(tool.id) || 'Web Utilities';
    const rawDesc = (tool.description || '').trim();
    const fullDescription = rawDesc
      ? `${rawDesc} 100% free, private, client-side ${tool.name} tool—your files never leave your browser.`
      : `Free online ${tool.name} utility. Runs 100% client-side in your browser with zero server uploads.`;

    writeRouteHtml(baseHtml, `/tool/${tool.id}`, {
      title: `Free ${tool.name} Tool | Secure & Private - ${SITE_NAME}`,
      description: fullDescription,
      url: toolUrl,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'WebApplication',
        name: tool.name,
        url: toolUrl,
        description: fullDescription,
        applicationCategory: categoryName,
        operatingSystem: 'Any (Web Browser)',
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'USD',
        },
        publisher: {
          '@type': 'Organization',
          name: SITE_NAME,
          url: SITE_URL,
        },
      },
    });
    count++;
  }

  console.log(`Generated ${count} static SEO & Open Graph HTML pages (${toolsMap.size} tools).`);
}

generateOgPages().catch((err) => {
  console.error('Failed to generate OG pages:', err);
  process.exit(1);
});