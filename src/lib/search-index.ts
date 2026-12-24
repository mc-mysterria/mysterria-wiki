/*
 * Cuts a page's Markdown into the pieces the search box looks through: the opening and each heading's text.
 */

/** Heading, its anchor, and the plain text under it. */
export type Piece = [heading: string, slug: string, text: string];
export type Page = {title: string; url: string; section: string; description: string; pieces: Piece[]};

const plain = (text: string) => text
	.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
	.replace(/<\/?[A-Za-z][^>]*>/g, '')
	.replace(/\*\*|`|\\(?=\W)/g, '')
	.replace(/(^|[\s(])[*_]([^*_\n]+)[*_](?=[\s).,;:!?]|$)/g, '$1$2')
	.replace(/\s+/g, ' ')
	.trim();

const cellsOf = (row: string) => row.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map(plain);

/** One line per paragraph, list item or table row. A row reads "first cell: the rest", with column names when there are several. */
function linesOf(markdown: string): string[] {
	const out: string[] = [];
	let header: string[] = [];
	const lines = markdown.split('\n');
	lines.forEach((line, i) => {
		if (!line.trim().startsWith('|')) {
			out.push(plain(line.replace(/^\s*(?:[*+-]|\d+\.|>)\s+/, '').replace(/^:::\w*(?:\[(.*)\])?.*$/, '$1')));
			return;
		}
		if (/^[\s|:-]+$/.test(line) && line.includes('-')) return;
		const cells = cellsOf(line);
		if (/^\s*\|[\s|:-]*-[\s|:-]*$/.test(lines[i + 1] ?? '')) {
			header = cells;
			return;
		}
		const [first, ...rest] = cells;
		const name = /^[\d\s,to-]+$/.test(first) && header[0] ? `${header[0]} ${first}` : first;
		const values = rest.map((cell, n) => (cell && rest.length > 1 && header[n + 1] ? `${header[n + 1]} ${cell}` : cell)).filter(Boolean);
		out.push([name, values.join(', ')].filter(Boolean).join(': '));
	});
	return out.filter(Boolean);
}

export function piecesOf(body: string, headings: {text: string; slug: string}[]): Piece[] {
	const text = body
		.replace(/^import .*$/gm, '')
		.replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
		.replace(/<[A-Z][\s\S]*?\/>/g, '');
	return text.split(/^(?=#{2,3} )/m).map((part, i): Piece => {
		// the text before the first heading belongs to the page itself
		const {text: heading, slug} = i ? headings[i - 1] : {text: '', slug: ''};
		const content = i ? part.slice(part.indexOf('\n') + 1) : part;
		return [heading, slug, linesOf(content).join('\n')];
	});
}
