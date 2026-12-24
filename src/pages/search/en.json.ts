/*
 * The quick search index, one small JSON file (/search/en.json).
 *
 * It holds only what people type when they look for a page: each page's title, its section,
 * its description, its headings and the terms it puts in bold. The search box
 * (src/components/starlight/Search.astro) loads it on first use and ranks title matches
 * first, so "acting" opens the Acting page instead of every page that mentions acting.
 * Full text stays with Pagefind, as a second list under the quick results.
 */
import type {APIRoute} from 'astro';
import {getCollection, render, type CollectionEntry} from 'astro:content';
import {sidebar} from '../../lib/sidebar.mjs';

type Group = {label: string; items: (string | Group)[]};

/** Every page id in sidebar order, with the top-level section it sits in. */
function pagesOf(groups: Group[]): {id: string; section: string}[] {
	const walk = (items: (string | Group)[], section: string): {id: string; section: string}[] =>
		items.flatMap(item => (typeof item === 'string' ? [{id: item, section}] : walk(item.items, section)));
	return groups.flatMap(group => walk(group.items, group.label));
}

const boldTerms = (body: string | undefined) =>
	[...new Set([...(body ?? '').matchAll(/\*\*([^*\n]{2,60})\*\*/g)].map(m => m[1].trim()))].slice(0, 40);

export const GET: APIRoute = async () => {
	const docs = new Map((await getCollection('docs')).map(entry => [entry.id, entry] as [string, CollectionEntry<'docs'>]));

	const pages = [];
	for (const {id, section} of pagesOf(sidebar as Group[])) {
		const entry = docs.get(id);
		if (!entry) continue;
		const {headings} = await render(entry);
		pages.push({
			t: entry.data.title,
			u: `/${id}/`,
			s: section,
			d: entry.data.description ?? '',
			h: headings.filter(h => h.depth === 2 || h.depth === 3).map(h => [h.text, h.slug]),
			k: boldTerms(entry.body),
		});
	}

	return new Response(JSON.stringify(pages), {headers: {'Content-Type': 'application/json; charset=utf-8'}});
};
