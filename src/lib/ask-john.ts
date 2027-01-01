/*
 * Smart search: asks John Mysterria and reads his answer as he writes it. worker/index.ts passes the question on.
 * He streams server-sent events: `sources`, then `delta`s of Markdown, then `done` or `error`.
 */
import MarkdownIt from 'markdown-it';

type Source = {title: string; heading: string | null; url: string};

// his Markdown only, never HTML
const markdown = new MarkdownIt({html: false, linkify: true});

/** [1] and [2, 3] become links to the pages they stand for; code keeps its brackets. */
const cite = (text: string, sources: Source[]) => text.replace(/(`+[^`]*`+)|\[(\d+(?:\s*,\s*\d+)*)\]/g, (_, code, numbers: string) => code
	?? numbers.split(',').map(Number).filter(n => sources[n - 1]).map(n => {
		const {title, heading, url} = sources[n - 1];
		return `[\\[${n}\\]](<${url}> "${[title, heading].filter(Boolean).join(' › ').replace(/["\\]/g, '')}")`;
	}).join(' '));

/** He answers in the language he is told, so read it from the question, and from the browser if it isn't English. */
function localeOf(question: string) {
	if (/\p{Script=Cyrillic}/u.test(question)) return 'uk';
	const mine = navigator.language.toLowerCase();
	if (/\p{Script=Han}/u.test(question)) return /^zh-(tw|hk|hant)/.test(mine) ? 'zh-tw' : 'zh-cn';
	if (/\b(how|what|where|when|why|who|which|can|do|does|is|are|the|to|my|i)\b/i.test(question)) return 'en';
	return ['de', 'es', 'fr', 'ro'].find(locale => mine.startsWith(locale)) ?? 'en';
}

/** Calls `show` with the answer so far, as HTML. Throws with John's own message when he gives one. */
export async function askJohn(question: string, signal: AbortSignal, show: (html: string) => void) {
	const response = await fetch('/assistant/ask', {
		method: 'POST',
		headers: {'Content-Type': 'application/json'},
		body: JSON.stringify({question, locale: localeOf(question)}),
		signal,
	});
	if (!response.ok || !response.body) throw new Error((await response.json().catch(() => null))?.message);

	let sources: Source[] = [];
	let answer = '';
	let finished = false;
	let buffer = '';
	const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
	for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
		buffer += chunk.value;
		const events = buffer.split(/\r?\n\r?\n/);
		buffer = events.pop()!;
		for (const event of events) {
			const name = event.match(/^event: ?(.*)$/m)?.[1].trim();
			const data = JSON.parse(event.match(/^data: ?(.*)$/m)?.[1] ?? '{}');
			if (name === 'error') throw new Error(data.message);
			if (name === 'sources') sources = data.sources;
			if (name === 'delta') show(markdown.render(cite(answer += data.text, sources)));
			if (name === 'done') finished = true;
		}
	}
	if (!finished) throw new Error();
}
