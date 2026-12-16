import {postPath} from '../shared/writing.js';
import {feed, llmsText, manifest, page, posts, profileDocument, profileMarkdown, siteUrl} from './document.js';
import type {SpotifyClient} from './spotify.js';

export async function response(path: string, client: SpotifyClient, script: string, stylesheet: string) {
  const base = {status: 200, content_type: 'text/html; charset=utf-8', cache_control: 'no-store', headers: {} as Record<string,string>};
  if (path === '/api/spotify' || path === '/api/spotify/now-playing') return {...base, content_type: 'application/json; charset=utf-8', body: JSON.stringify(await client.getTrack())};
  if (path === '/manifest.webmanifest') return {...base, content_type: 'application/manifest+json', cache_control: 'public, max-age=3600', body: JSON.stringify(manifest)};
  if (path === '/robots.txt') return {...base, content_type: 'text/plain; charset=utf-8', cache_control: 'public, max-age=3600', body: `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}sitemap.xml\n`};
  if (path === '/sitemap.xml') return {...base, content_type: 'application/xml; charset=utf-8', cache_control: 'public, max-age=3600', body: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['', 'writing', 'projects', ...posts.filter(post => !post.draft).map(post => postPath(post).slice(1))].map(path => `<url><loc>${siteUrl}${path}</loc></url>`).join('')}</urlset>\n`};
  if (path === '/writing/feed.xml') return {...base, content_type: 'application/rss+xml; charset=utf-8', cache_control: 'public, max-age=3600', body: feed()};
  if (path === '/llms.txt') return {...base, content_type: 'text/plain; charset=utf-8', cache_control: 'public, max-age=3600', body: llmsText()};
  if (path === '/profile.md') return {...base, content_type: 'text/markdown; charset=utf-8', cache_control: 'public, max-age=3600', body: profileMarkdown()};
  if (path === '/profile') return {...base, body: profileDocument()};
  // on vercel /inkling is routed to its own project before it gets here; locally, send it to the live one
  if (path === '/inkling' || path.startsWith('/inkling/')) return {...base, status: 302, headers: {Location: 'https://www.zidankazi.com'+(path === '/inkling' ? '/inkling/' : path)}, body: ''};
  // trailing slashes go to the one canonical address
  if (path.length > 1 && path.endsWith('/')) return {...base, status: 308, headers: {Location: path.replace(/\/+$/, '') || '/'}, body: ''};
  const html = page(path, script, stylesheet);
  if (html) return {...base, body: html};
  // Keep missing resources as errors so browsers never receive HTML as a script or image.
  const missingResource=(/\.[^/]+$/.test(path) && !/\.html?$/i.test(path)) || path==='/api' || path.startsWith('/api/') || path.startsWith('/assets/');
  if (missingResource) return {...base, status: 404, content_type: 'text/plain; charset=utf-8', body: 'Not found.\n'};
  // A temporary redirect leaves room for future pages without a cached permanent redirect.
  return {...base, status: 302, headers: {Location:'/'}, body: ''};
}
