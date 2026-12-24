/*
 * Writes the 301s of src/lib/moved.mjs into public/_redirects (Cloudflare, the live site) and nginx.conf
 * (the Coolify fallback):   node scripts/redirects.mjs
 *
 * Cloudflare checks exact paths first, but only those above the first line with a placeholder or a splat, and it
 * does not keep the patterns in file order (/en/* won over /en/pathways/:name). So every exact path stands above
 * the patterns, once per language, and each old address reaches its page in one hop.
 */
import fs from 'node:fs';
import {MOVED, OLD_LANGUAGES, OLD_PATHWAYS} from '../src/lib/moved.mjs';

const lines = [];
const exact = (from, to) => lines.push(`${from} ${to} 301`, `${from}/ ${to} 301`);

lines.push('# Written by scripts/redirects.mjs from src/lib/moved.mjs: change it there', '', '# Old per-Pathway pages, now on the main site');
for (const name of OLD_PATHWAYS) for (const lang of ['en', 'uk']) exact(`/${lang}/pathways/${name}`, `https://www.mysterria.net/${lang}/pathways/${name}`);
lines.push('', '# Renamed, merged and removed pages, under every language the wiki once had');
for (const [from, to] of Object.entries(MOVED)) for (const prefix of ['', ...OLD_LANGUAGES.map(l => `/${l}`)]) exact(`${prefix}/${from}`, to);
lines.push('', '# The languages\' own home pages');
for (const lang of OLD_LANGUAGES) exact(`/${lang}`, '/');
lines.push('', '# Patterns: from here on, nothing is an exact path');
exact('/pathways/:name', 'https://www.mysterria.net/en/pathways/:name');
for (const lang of OLD_LANGUAGES) lines.push(`/${lang}/* /:splat 301`);
fs.writeFileSync('public/_redirects', lines.join('\n') + '\n');

const any = `(?:${OLD_LANGUAGES.join('|')})`;
const rules = [
	'rewrite ^/(?:en/)?pathways/([a-z]+)/?$ https://www.mysterria.net/en/pathways/$1 permanent;',
	'rewrite ^/uk/pathways/([a-z]+)/?$ https://www.mysterria.net/uk/pathways/$1 permanent;',
	...Object.entries(MOVED).map(([from, to]) => `rewrite ^/(?:${any}/)?${from}/?$ ${to} permanent;`),
	`rewrite ^/${any}/?$ / permanent;`,
	`rewrite ^/${any}/(.*)$ /$1 permanent;`,
];
const conf = fs.readFileSync('nginx.conf', 'utf8');
const block = /(# redirects:start[^\n]*\n)[\s\S]*?[ ]*(# redirects:end)/;
if (!block.test(conf)) throw new Error('nginx.conf has lost its redirects:start / redirects:end lines');
fs.writeFileSync('nginx.conf', conf.replace(block, (_, a, b) => a + rules.map(r => `    ${r}\n`).join('') + '    ' + b));
console.log(`${lines.filter(l => l.endsWith(' 301')).length} redirects written`);
