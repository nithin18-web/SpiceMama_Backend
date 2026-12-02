// Builds a review copy of the public site that runs from a folder of the live site, e.g.
// https://spicemama.in/preview/, without touching the live pages. Page, asset and script paths are
// prefixed with the folder; the API (/api/v1) and product photos (/uploads/) stay on the live site,
// so the preview shows the real catalogue (read-only). Every page is marked noindex.
//   node tools/build-preview.mjs <out-dir> [/preview]
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const [out, base = '/preview'] = process.argv.slice(2);
if (!out || !/^\/[a-z0-9-]+$/.test(base)) {
  console.error('Usage: node tools/build-preview.mjs <out-dir> [/folder]');
  process.exit(1);
}
const root = fileURLToPath(new URL('..', import.meta.url));
const src = join(root, 'frontend');
const skip = (rel) => /^(admin|mock|dev|uploads)(\/|$)|^assets\/js\/admin(\/|$)|^maintenance\.html$|\.md$|(^|\/)\.(DS_Store|gitkeep|launched)$/.test(rel);

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const files = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    const rel = relative(src, path);
    if (skip(rel)) continue;
    if (statSync(path).isDirectory()) walk(path);
    else { cpSync(path, join(out, rel)); files.push(rel); }
  }
})(src);

// Root-relative URLs that belong to the site itself (not the API, not product photos, not protocol-relative).
const own = (url) => url.startsWith('/') && !url.startsWith('//') && !/^\/(api|uploads)\//.test(url);
let changed = 0;
for (const rel of files) {
  const path = join(out, rel);
  if (rel.endsWith('.html')) {
    let html = readFileSync(path, 'utf8');
    html = html.replace(/\b(href|src|poster|action)="([^"]*)"/g, (all, attr, url) => (own(url) ? (changed++, `${attr}="${base}${url}"`) : all));
    // srcset="url 700w, url 1400w": prefix each candidate URL.
    html = html.replace(/\bsrcset="([^"]*)"/g, (all, list) => `srcset="${list.split(',').map((c) => {
      const part = c.trim(); const url = part.split(/\s+/)[0];
      return own(url) ? (changed++, part.replace(url, base + url)) : part;
    }).join(', ')}"`);
    html = html.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<meta name="robots" content="noindex, nofollow">');
    writeFileSync(path, html);
  } else if (rel.endsWith('.js')) {
    let js = readFileSync(path, 'utf8');
    // String literals that start with a page or asset path ('/contact.html', `/product.html?slug=…`, '/assets/…').
    js = js.replace(/(['"`])\/((?:assets\/|[a-z0-9-]+\.html)[^'"`]*)\1/g, (all, q, rest) => (changed++, `${q}${base}/${rest}${q}`));
    writeFileSync(path, js);
  }
}
writeFileSync(join(out, '.htaccess'), `# Review copy of the site (${base}/). Not indexed by search engines.
<IfModule mod_headers.c>
    Header set X-Robots-Tag "noindex, nofollow"
</IfModule>
`);
console.log(`Preview built in ${out}: ${files.length} files, ${changed} paths moved under ${base}/`);
