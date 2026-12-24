/*
 * The search box's ranking. Players type questions ("how do i sell ore") as often as names ("acting"), so a
 * query is reduced to the words that carry it, each word may also match its wiki name (search-words.ts), a
 * form of itself or a typo, and rare words count for more than common ones (BM25). Not every word has to match.
 */
import type {Page, Piece} from './search-index';
import {PLAYER_WORDS} from './search-words';

export type Hit = {page: Page; piece: Piece; snippet: {text: string; mark: boolean}[]};

const FILLER = new Set(('a an the and or but for of on in at to from by with as is are was were be been am do does did done how what whats when where '
	+ 'wheres which who why can could should would will i im ive me my mine we our you your u ur it its this that these those there here they them '
	+ 'have has had if so not no any some just also than then get gets got getting go need want know pls please help tell thing things way '
	+ 'im dont doesnt cant isnt use using used make makes making made again really much many up lol bro hey guys mysterria server wiki').split(' '));

const normalize = (text: string) => text.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/['’]/g, '');
const wordsOf = (text: string) => normalize(text).match(/[\p{L}\p{N}]+/gu) ?? [];

/** "brews", "brewing" and "brewed" are one word. */
function stem(word: string) {
	if (word.length < 4) return word;
	const cut = word.replace(/ie[sd]$/, 'y').replace(/(?<=\w{3})(?:ings?|ed|es|s)$/, '').replace(/(?<=\w{2})e$/, '');
	return cut.replace(/([^aeiou])\1$/, '$1');
}

/** One typo apart: a letter changed, added, dropped, or two neighbours swapped. Doubled letters don't count ("marionnete"). */
function nearly(typed: string, known: string) {
	const [a, b] = [typed, known].map(word => word.replace(/(.)\1+/g, '$1'));
	if (a.length < 4 || Math.abs(a.length - b.length) > 1) return false;
	let i = 0;
	while (i < a.length && i < b.length && a[i] === b[i]) i++;
	if (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2)) return true;
	return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i);
}

type Counted = {counts: Map<string, number>; length: number};
type Entry = {page: Page; piece: Piece; whole: Counted; title: Set<string>; heading: Set<string>} & Counted;
/** A typed word and the stems that answer it, each with how well it does. */
type Term = Map<string, number>;

const TITLE = 3;
const HEADING = 4;
const DESCRIPTION = 1;

export class Search {
	#entries: Entry[] = [];
	/** every word on the wiki, to its stem */
	#words = new Map<string, string>();
	#spread = new Map<string, number>();
	#average: number;
	#pageAverage: number;

	constructor(pages: Page[]) {
		const wholes: Counted[] = [];
		for (const page of pages) {
			const whole: Counted = {counts: new Map(), length: 0};
			wholes.push(whole);
			for (const piece of page.pieces) {
				const counts = new Map<string, number>();
				const add = (text: string, weight: number) => {
					const stems = wordsOf(text).map(word => {
						if (!this.#words.has(word)) this.#words.set(word, stem(word));
						return this.#words.get(word)!;
					});
					for (const s of stems) counts.set(s, (counts.get(s) ?? 0) + weight);
					return stems;
				};
				const title = new Set(add(page.title, TITLE));
				const heading = new Set(add(piece[0], HEADING));
				if (!piece[1]) add(page.description, DESCRIPTION);
				const length = add(piece[2], 1).length;
				for (const s of counts.keys()) this.#spread.set(s, (this.#spread.get(s) ?? 0) + 1);
				for (const [s, n] of counts) whole.counts.set(s, (whole.counts.get(s) ?? 0) + n);
				whole.length += length;
				this.#entries.push({page, piece, whole, title, heading, counts, length});
			}
		}
		this.#average = this.#entries.reduce((sum, e) => sum + e.length, 0) / this.#entries.length;
		this.#pageAverage = wholes.reduce((sum, w) => sum + w.length, 0) / wholes.length;
	}

	#rarity(s: string) {
		const n = this.#spread.get(s) ?? 0;
		return Math.log(1 + (this.#entries.length - n + 0.5) / (n + 0.5));
	}

	/** How well a text answers a term. A very short text gains nothing over a middling one. */
	#value(term: Term, {counts, length}: Counted, average: number) {
		const size = 0.4 + 0.6 * Math.max(length / average, 0.7);
		return Math.max(0, ...[...term].map(([s, fit]) => {
			const count = counts.get(s) ?? 0;
			return fit * this.#rarity(s) * count * 2.2 / (count + 1.2 * size);
		}));
	}

	#terms(query: string): Term[] {
		const typed = wordsOf(query);
		const meaningful = typed.filter(word => !FILLER.has(word));
		const words = meaningful.length ? meaningful : typed;
		const text = ` ${typed.join(' ')} `;
		return words.map((word, i) => {
			const term: Term = new Map();
			if (this.#spread.has(stem(word))) term.set(stem(word), 1);
			for (const [theirs, ours] of Object.entries(PLAYER_WORDS)) {
				const phrase = theirs.split(' ');
				const said = phrase.length > 1 ? phrase.includes(word) && text.includes(` ${theirs} `) : stem(theirs) === stem(word);
				if (said) for (const w of ours.split(' ')) if (!term.has(stem(w))) term.set(stem(w), 0.6);
			}
			if (term.size) return term;
			// unknown so far: still being typed, or misspelt
			const last = i === words.length - 1;
			for (const [known, s] of this.#words) {
				if (word.length >= (last ? 2 : 4) && known.startsWith(word)) term.set(s, 0.8);
				else if (word.length >= 5 && (nearly(word, known) || (last && nearly(word, known.slice(0, word.length))))) term.set(s, 0.7);
			}
			return term;
		});
	}

	find(query: string, limit = 8): Hit[] {
		const terms = this.#terms(query);
		if (!terms.length) return [];
		// a word the wiki doesn't know still counts: a match on "best" alone says little about "best terraria weapon"
		const weights = terms.map(term => Math.max(...[...term].map(([s, fit]) => fit * this.#rarity(s)), term.size ? 0 : this.#rarity('') / 2));
		const total = weights.reduce((a, b) => a + b, 0);

		const subject = new Map<Counted, number>();
		const best = new Map<Page, {entry: Entry; score: number}>();
		for (const entry of this.#entries) {
			let score = 0;
			let covered = 0;
			let inHeading = true;
			let inTitle = true;
			terms.forEach((term, i) => {
				const value = this.#value(term, entry, this.#average);
				if (value) covered += weights[i];
				score += value;
				if ([...term.keys()].some(s => entry.title.has(s))) score += weights[i] * 0.6;
				inHeading &&= [...term.keys()].some(s => entry.heading.has(s));
				inTitle &&= [...term.keys()].some(s => entry.title.has(s));
			});
			if (covered < total * 0.25) continue;
			score *= 0.3 + 0.7 * covered / total;
			if (inHeading) score *= 1.3;
			// a page's name leads to its top
			if (inTitle) score *= entry.piece[1] ? 1.2 : 1.6 + terms.length / entry.title.size;
			// a page that is about the subject beats one that mentions it once
			if (!subject.has(entry.whole)) subject.set(entry.whole, terms.reduce((sum, term) => sum + this.#value(term, entry.whole, this.#pageAverage), 0));
			score += subject.get(entry.whole)! * 0.7;
			const current = best.get(entry.page);
			if (!current || score > current.score) best.set(entry.page, {entry, score});
		}

		const stems = new Set(terms.flatMap(term => [...term.keys()]));
		return [...best.values()]
			.sort((a, b) => b.score - a.score)
			.slice(0, limit)
			.map(({entry: {page, piece}}) => ({page, piece, snippet: this.#snippet(piece[2] || page.description, stems)}));
	}

	/** The sentence that answers best, and what follows it in its paragraph. */
	#snippet(text: string, stems: Set<string>) {
		const value = (part: string) => [...new Set(wordsOf(part).map(stem))].reduce((sum, s) => sum + (stems.has(s) ? this.#rarity(s) : 0), 0);
		const top = (parts: string[]) => parts.map((part, i) => ({i, v: value(part)})).reduce((a, b) => (b.v > a.v ? b : a)).i;
		const lines = text.split('\n').map(line => line.split(/(?<=[.!?]) /));
		const line = lines[top(lines.map(sentences => sentences[top(sentences)]))];
		let shown = line.slice(top(line)).join(' ');
		if (shown.length > 180) shown = `${shown.slice(0, 180).replace(/\s+\S*$/, '')}…`;
		return shown.split(/([\p{L}\p{N}]+)/u).map((part, i) => ({text: part, mark: i % 2 === 1 && stems.has(stem(normalize(part)))}));
	}
}
