/*
 * Which search serves players better, the normal one or Smart search? For a month every new searcher begins with
 * one of the two by chance, and may switch at any time. Each visit to the search box is counted as one row
 * (worker/search-trial.ts); the results are at /search-trial. What was typed and who typed it are never sent.
 *
 * When the month is over nothing is counted any more. Then set SMART_BY_DEFAULT to the winner: everybody who never
 * touched the switch follows it, and a choice somebody made themselves stays.
 */
const FROM = Date.parse('2027-01-01T00:00:00Z');
const TO = Date.parse('2027-02-01T00:00:00Z');
const SMART_BY_DEFAULT = false;

/** What the player chose with the switch: on | off. */
const CHOICE = 'wiki-smart-search';
/** What chance gave them for the month: smart | normal, with " new" until their first search is counted. */
const GIVEN = 'wiki-search-given';
/** The last search in this tab, "id time", to see whether another one follows at once. */
const LAST = 'wiki-last-search';
const AT_ONCE = 2 * 60 * 1000;

export const trialRuns = () => Date.now() >= FROM && Date.now() < TO;

/** Whether the box opens in Smart search. */
export function opensSmart() {
	const choice = localStorage.getItem(CHOICE);
	if (trialRuns() && !choice && !localStorage.getItem(GIVEN)) localStorage.setItem(GIVEN, `${Math.random() < 0.5 ? 'smart' : 'normal'} new`);
	if (choice) return choice === 'on';
	return trialRuns() ? localStorage.getItem(GIVEN)!.startsWith('smart') : SMART_BY_DEFAULT;
}

export const remember = (smart: boolean) => localStorage.setItem(CHOICE, smart ? 'on' : 'off');

const send = (data: object) => navigator.sendBeacon('/search-trial', JSON.stringify(data));

function kindOf(query: string) {
	if (!query) return 'none';
	if (query.startsWith('/')) return 'command';
	return /\?|^(how|what|where|when|why|who|which|can|do|does|is|are)\b/i.test(query) || query.split(/\s+/).length > 3 ? 'question' : 'words';
}

/** One visit to the search box, from the first letter until a page is opened or the box is closed. */
export class SearchVisit {
	query = '';
	switched = false;
	asked = false;
	answered = false;
	/** John couldn't answer, or no page matched. */
	failed = false;
	helped?: boolean;
	#id = crypto.randomUUID();

	constructor() {
		const [id, time] = (sessionStorage.getItem(LAST) ?? '').split(' ');
		if (id && Date.now() - Number(time) < AT_ONCE) send({again: id});
	}

	/** `place`: the section of the page that was opened, if one was. */
	end(smart: boolean, place?: string) {
		const query = this.query.trim();
		if (query.length < 3 && !this.switched) return;
		// somebody who used the switch before the month began was never given one by chance
		const [given, first] = (localStorage.getItem(GIVEN) ?? 'own').split(' ');
		if (first) localStorage.setItem(GIVEN, given);
		sessionStorage.setItem(LAST, `${this.#id} ${Date.now()}`);
		send({
			id: this.#id,
			given,
			first: Boolean(first),
			mode: smart ? 'smart' : 'normal',
			switched: this.switched,
			kind: kindOf(query),
			language: navigator.language.slice(0, 2).toLowerCase(),
			device: matchMedia('(pointer: coarse)').matches ? 'phone' : 'computer',
			// the main site leaves a signed-in player's rough Sequence (its src/utils/sharedLook.ts)
			player: document.cookie.match(/(?:^|; )myst-player=(9-7|6-4|3-0|none)/)?.[1] ?? 'unknown',
			asked: this.asked,
			failed: this.failed,
			outcome: place !== undefined ? 'opened' : this.answered ? 'read' : 'left',
			place: place ?? '',
			helped: this.helped,
		});
	}
}
