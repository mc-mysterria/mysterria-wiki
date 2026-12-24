/*
 * The search box's index, one JSON file (/search/en.json): every page in the sidebar, cut into pieces
 * (src/lib/search-index.ts), then the pathway pages of the main site by name. The box (src/components/starlight/Search.astro) loads it on first use.
 */
import type {APIRoute} from 'astro';
import {getCollection, render, type CollectionEntry} from 'astro:content';
import {piecesOf, type Page} from '../../lib/search-index';
import {BOONS, PATHWAYS, PATHWAYS_URL} from '../../lib/pathways';
import {sidebar} from '../../lib/sidebar.mjs';

type Group = {label: string; items: (string | Group)[]};

/** Every page id in sidebar order, with the top-level section it sits in. */
function pagesOf(groups: Group[]): {id: string; section: string}[] {
	const walk = (items: (string | Group)[], section: string): {id: string; section: string}[] =>
		items.flatMap(item => (typeof item === 'string' ? [{id: item, section}] : walk(item.items, section)));
	return groups.flatMap(group => walk(group.items, group.label));
}

export const GET: APIRoute = async () => {
	const docs = new Map((await getCollection('docs')).map(entry => [entry.id, entry] as [string, CollectionEntry<'docs'>]));

	const pages: Page[] = [];
	for (const {id, section} of pagesOf(sidebar as Group[])) {
		const entry = docs.get(id);
		if (!entry) continue;
		const {headings} = await render(entry);
		pages.push({
			title: entry.data.title,
			url: `/${id}/`,
			section,
			description: entry.data.description ?? '',
			pieces: piecesOf(entry.body ?? '', headings.filter(h => h.depth === 2 || h.depth === 3)),
		});
	}

	const elsewhere = (title: string, section: string, url: string): Page => ({title, url, section, description: '', pieces: [['', '', '']]});
	pages.push(
		elsewhere('Pathways', 'Main site', PATHWAYS_URL),
		...Object.entries(PATHWAYS).map(([id, name]) => elsewhere(name, 'Pathway on the main site', `${PATHWAYS_URL}/${id}`)),
		...Object.entries(BOONS).map(([id, name]) => elsewhere(name, 'Boon on the main site', `${PATHWAYS_URL}/${id}`)),
	);

	return new Response(JSON.stringify(pages), {headers: {'Content-Type': 'application/json; charset=utf-8'}});
};
