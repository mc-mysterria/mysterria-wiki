/*
 * The wiki is static files. This answers two addresses for the search box: /assistant/ask passes a question on to
 * John Mysterria (github.com/mc-mysterria/mysterria-assistant) and streams his answer back, and /search-trial
 * counts how the two searches do (search-trial.ts).
 */
export {SearchTrial} from './search-trial';

interface Env {
	ASSETS: {fetch(request: Request): Promise<Response>};
	ASSISTANT_URL: string;
	SEARCH_TRIAL: {idFromName(name: string): unknown; get(id: unknown): {fetch(request: Request): Promise<Response>}};
	/** Secret, the assistant's own ASSISTANT_PROXY_KEY: `npx wrangler secret put ASSISTANT_PROXY_KEY`. */
	ASSISTANT_PROXY_KEY?: string;
}

const noStore = {'Cache-Control': 'no-store'};

export default {
	async fetch(request: Request, env: Env): Promise<Response> {
		const {pathname, origin} = new URL(request.url);
		if (pathname === '/search-trial' || pathname === '/search-trial/winner') {
			const posted = request.method === 'POST';
			if (posted ? request.headers.get('origin') !== origin : request.method !== 'GET') return new Response(null, {status: 403, headers: noStore});
			return env.SEARCH_TRIAL.get(env.SEARCH_TRIAL.idFromName('all')).fetch(new Request(request.url, {
				method: request.method,
				headers: {'X-Reader': request.headers.get('cf-connecting-ip') ?? ''},
				body: posted ? (await request.text()).slice(0, 1000) : undefined,
			}));
		}
		if (pathname !== '/assistant/ask') return env.ASSETS.fetch(request);
		if (request.method !== 'POST') return new Response(null, {status: 405, headers: {...noStore, Allow: 'POST'}});

		const body = await request.json().catch(() => null) as {question?: unknown; locale?: unknown} | null;
		if (typeof body?.question !== 'string') return new Response(null, {status: 400, headers: noStore});

		const upstream = await fetch(`${env.ASSISTANT_URL}/api/ask`, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
				'X-Assistant-Key': env.ASSISTANT_PROXY_KEY ?? '',
				// John limits questions per reader, by this address
				'X-Assistant-Client-IP': request.headers.get('cf-connecting-ip') ?? '',
			},
			// only these two: no login, so John answers from the public wiki alone
			body: JSON.stringify({question: body.question.slice(0, 500), locale: body.locale}),
			signal: request.signal,
		}).catch(() => null);
		if (!upstream) return new Response(null, {status: 502, headers: noStore});

		const headers = new Headers(noStore);
		headers.set('Content-Type', upstream.headers.get('content-type') ?? 'application/json');
		return new Response(upstream.body, {status: upstream.status, headers});
	},
};
