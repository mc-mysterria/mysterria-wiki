/*
 * Counts the month-long comparison of the wiki's two searches (src/lib/search-trial.ts). One row per visit to the
 * search box. No address, account, browser id or typed text is kept. The results are at /search-trial?key=, for whoever
 * has the key, and /search-trial/winner tells the search box the default once the month is over.
 */
import {FROM, TO} from '../src/lib/search-trial-dates';

/** SHA-256 of the key, so the key itself is not in this public repository. */
const KEY_HASH = 'bd00000abe20f0547429585f498afc10d45c6de7ffb211aca9c1fa6ecfbd78f0';
type Value = string | number | null;
type Row = Record<string, Value>;
interface State {
	storage: {sql: {exec(query: string, ...values: Value[]): {toArray(): Row[]}}};
}

/** The answers a column may hold. Anything else is refused. */
const ALLOWED: Record<string, RegExp> = {
	id: /^[0-9a-f-]{36}$/,
	given: /^(smart|normal|own)$/,
	mode: /^(smart|normal)$/,
	kind: /^(question|words|command|none)$/,
	language: /^[a-z]{2}$/,
	device: /^(phone|computer)$/,
	player: /^(9-7|6-4|3-0|none|unknown)$/,
	outcome: /^(opened|read|left)$/,
	place: /^[A-Za-z ,]{0,40}$/,
};
const FLAGS = ['first', 'switched', 'asked', 'failed'];
/** So that one busy reader, or a script, can't decide the result. */
const PER_READER_A_DAY = 30;
/** Smart search needs this many searches on each side, and a clear lead, to become the default. */
const ENOUGH = 200;

const WORKED = 'SUM(CASE WHEN helped IS NOT NULL THEN helped WHEN failed OR switched OR again THEN 0 ELSE 1 END)';
const COMPARED = "given != 'own' AND kind != 'none'";

export class SearchTrial {
	#sql: State['storage']['sql'];
	#day = '';
	#readers = new Map<string, number>();

	constructor(state: State) {
		this.#sql = state.storage.sql;
		this.#sql.exec(`CREATE TABLE IF NOT EXISTS searches (id TEXT PRIMARY KEY, day TEXT, ${Object.keys(ALLOWED).slice(1).map(name => `${name} TEXT`).join(', ')},
			${FLAGS.map(name => `${name} INTEGER`).join(', ')}, helped INTEGER, again INTEGER DEFAULT 0)`);
	}

	async fetch(request: Request) {
		if (request.method === 'GET') {
			const {pathname, searchParams} = new URL(request.url);
			if (pathname === '/search-trial/winner') return this.#winner();
			const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(searchParams.get('key') ?? ''));
			if ([...new Uint8Array(hash)].map(byte => byte.toString(16).padStart(2, '0')).join('') !== KEY_HASH) return new Response(null, {status: 404});
			return new Response(this.#report(), {headers: {'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex'}});
		}
		// a late row can't change a result that is already in use
		if (Date.now() < FROM || Date.now() >= TO) return new Response(null, {status: 403});
		const row = await request.json().catch(() => null) as Record<string, unknown> | null;
		return new Response(null, {status: row && this.#count(row, request.headers.get('x-reader') ?? '') ? 204 : 400});
	}

	#count(row: Record<string, unknown>, reader: string) {
		if (typeof row.again === 'string') {
			this.#sql.exec('UPDATE searches SET again = 1 WHERE id = ?', row.again);
			return true;
		}
		const names = Object.keys(ALLOWED);
		if (!names.every(name => typeof row[name] === 'string' && ALLOWED[name].test(row[name] as string))) return false;

		const day = new Date().toISOString().slice(0, 10);
		// only in memory, and gone with the day
		if (day !== this.#day) [this.#day, this.#readers] = [day, new Map()];
		const today = (this.#readers.get(reader) ?? 0) + 1;
		this.#readers.set(reader, today);
		if (today > PER_READER_A_DAY) return true;

		const columns = [...names, ...FLAGS, 'day', 'helped'];
		this.#sql.exec(
			`INSERT OR IGNORE INTO searches (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`,
			...names.map(name => row[name] as string), ...FLAGS.map(name => (row[name] === true ? 1 : 0)), day,
			typeof row.helped === 'boolean' ? Number(row.helped) : null,
		);
		return true;
	}

	/** Smart search only if it is clearly ahead: the normal search is faster and costs nothing, so it keeps a draw. */
	#winner() {
		if (Date.now() < TO) return new Response('undecided', {headers: {'Cache-Control': 'no-store'}});
		const [smart, normal] = ['smart', 'normal'].map(given => this.#sql.exec(`SELECT COUNT(*) AS searches, ${WORKED} AS worked FROM searches WHERE ${COMPARED} AND given = ?`, given).toArray()[0]);
		const lead = compare(smart, normal, ENOUGH);
		return new Response(lead && lead.gap > lead.margin ? 'smart' : 'normal', {headers: {'Cache-Control': 'public, max-age=86400'}});
	}

	/*
	 * People are compared by the search chance gave them, whatever they used later. Comparing by the search used would
	 * only show what kind of person likes which.
	 *
	 * A search worked if the reader said so. Without a vote, it worked if it found something and they neither switched
	 * nor searched again within two minutes. Opening a page is shown but not judged: John's answers need no click.
	 */
	#report() {
		const groups: [title: string, column: string, names?: Record<string, string>][] = [
			['Everybody', "'All searches'"],
			['Sequence', 'player', {'9-7': '9 to 7', '6-4': '6 to 4', '3-0': '3 to 0', none: 'Not a Beyonder yet', unknown: 'Not signed in on the site'}],
			['First search or later', "CASE first WHEN 1 THEN 'First search' ELSE 'Later' END"],
			['What they typed', 'kind', {question: 'A question', words: 'A few words', command: 'A command'}],
			['Device', 'device', {phone: 'Phone', computer: 'Computer'}],
			['Language', 'language'],
			['Page they opened', "CASE place WHEN '' THEN 'None' ELSE place END"],
		];
		const percent = (part: Value, whole: Value) => (Number(whole) ? `${Math.round(100 * Number(part) / Number(whole))}%` : '');
		const cells = (row: Row | undefined) => {
			const {people = 0, searches = 0, worked = 0, yes = 0, votes = 0, opened = 0, again = 0, switched = 0, asked = 0} = row ?? {};
			return [people, searches, `<b>${percent(worked, searches)}</b>`, votes ? `${percent(yes, votes)} of ${votes}` : '', ...[opened, again, switched, asked].map(part => percent(part, searches))]
				.map(cell => `<td>${cell}</td>`).join('');
		};
		const tables = groups.map(([title, column, names]) => {
			const rows = this.#sql.exec(`SELECT ${column} AS part, given, COUNT(*) AS searches, SUM(first) AS people,
					${WORKED} AS worked,
					SUM(helped) AS yes, COUNT(helped) AS votes, SUM(outcome = 'opened') AS opened, SUM(again) AS again, SUM(asked) AS asked, SUM(switched) AS switched
				FROM searches WHERE ${COMPARED} GROUP BY part, given`).toArray();
			const parts = [...new Set(rows.map(row => String(row.part)))].map(part => {
				const [smart, normal] = ['smart', 'normal'].map(given => rows.find(row => row.part === part && row.given === given));
				return {part, smart, normal, size: Number(smart?.searches ?? 0) + Number(normal?.searches ?? 0)};
			}).sort((a, b) => b.size - a.size);
			return `<h2>${title}</h2><table><tr><th></th><th>Began with</th><th>New people</th><th>Searches</th><th>Worked</th><th>Voted yes</th><th>Opened a page</th><th>Searched again</th><th>Switched</th><th>Asked John</th></tr>${parts.map(({part, smart, normal}) =>
				`<tr class="top"><td>${names?.[part] ?? part}</td><td>Smart</td>${cells(smart)}</tr><tr><td>${verdict(smart, normal)}</td><td>Normal</td>${cells(normal)}</tr>`).join('')}</table>`;
		});
		const [switches] = this.#sql.exec(`SELECT SUM(given = 'smart' AND mode = 'normal') AS away, SUM(given = 'normal' AND mode = 'smart') AS towards
			FROM searches WHERE switched`).toArray();
		return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Wiki search comparison</title>
<style>body{max-width:1000px;margin:32px auto;padding:0 16px;background:#141318;color:#e8e4da;font:15px/1.5 system-ui}h2{margin:32px 0 8px;font-size:18px}table{display:block;overflow-x:auto;border-collapse:collapse}td,th{padding:6px 14px 6px 0;text-align:left;white-space:nowrap}th{color:#9a958c;font-weight:500}.top td{border-top:1px solid #3a3740}</style>
<h1>Normal or Smart search?</h1><p>Began with Smart and switched to normal: ${switches.away ?? 0}. Began with normal and switched to Smart: ${switches.towards ?? 0}.</p>${tables.join('')}</html>`;
	}
}

/** How far Smart search is ahead in "Worked", in points, with the 95% margin. Undefined while either side has too few searches. */
function compare(smart: Row | undefined, normal: Row | undefined, enough: number) {
	const [a, b] = [Number(smart?.searches ?? 0), Number(normal?.searches ?? 0)];
	if (a < enough || b < enough) return;
	const [p, q] = [Number(smart!.worked) / a, Number(normal!.worked) / b];
	return {gap: Math.round(100 * (p - q)), margin: Math.ceil(196 * Math.sqrt(p * (1 - p) / a + q * (1 - q) / b))};
}

function verdict(smart?: Row, normal?: Row) {
	const lead = compare(smart, normal, 30);
	if (!lead) return 'Too few searches';
	return Math.abs(lead.gap) <= lead.margin ? 'Too close to call' : `${lead.gap > 0 ? 'Smart' : 'Normal'} by ${Math.abs(lead.gap)} points (±${lead.margin})`;
}
