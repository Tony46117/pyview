/**
 * Assemble the static bundle that Cloudflare Workers serves.
 *
 * static/index.html is the site root, and the /static/... URLs it references
 * keep working because the whole static/ tree is copied under public/static.
 */
import { cp, mkdir, rm } from 'node:fs/promises';

await rm('public', { recursive: true, force: true });
await mkdir('public/static', { recursive: true });
await cp('static/index.html', 'public/index.html');
for (const directory of ['css', 'js', 'data']) {
  await cp(`static/${directory}`, `public/static/${directory}`, { recursive: true });
}
console.log('Built public/ for Cloudflare Workers');
