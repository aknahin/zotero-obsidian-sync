import { requestUrl } from "obsidian";
import { BBTNotesResult, BBTSearchItem } from "./types";

/**
 * Client for Better BibTeX's local JSON-RPC endpoint. This is the single
 * source of truth for both item metadata (CSL-JSON via item.search) and
 * note content (item.notes) keyed by citekey - no separate Zotero Web API
 * call is needed.
 * https://retorque.re/zotero-better-bibtex/exporting/json-rpc/
 */
export class BBTClient {
	// Zotero's embedded HTTP server doesn't handle overlapping requests well:
	// if a second request lands while the first is still being served (e.g.
	// the search modal firing one request per keystroke), one of them can
	// come back as net::ERR_EMPTY_RESPONSE. Serialize all calls through this
	// chain so only one is ever in flight, mirroring the approach the
	// obsidian-zotero-desktop-connector plugin uses for the same endpoint.
	private queue: Promise<unknown> = Promise.resolve();

	constructor(private baseUrl: string) {}

	private get rpcUrl(): string {
		return `${this.baseUrl.replace(/\/+$/, "")}/better-bibtex/json-rpc`;
	}

	private enqueue<T>(task: () => Promise<T>): Promise<T> {
		const run = this.queue.then(task, task);
		// Swallow rejections here so one failed call doesn't wedge the queue;
		// the real error still propagates to the caller via `run`.
		this.queue = run.catch(() => undefined);
		return run;
	}

	private async call<T>(method: string, params: unknown[]): Promise<T> {
		return this.enqueue(() => this.doCall<T>(method, params));
	}

	private async doCall<T>(method: string, params: unknown[]): Promise<T> {
		const request = {
			url: this.rpcUrl,
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				"User-Agent": "obsidian/zotero-obsidian-sync",
				Accept: "application/json",
				Connection: "keep-alive",
			},
			body: JSON.stringify({
				jsonrpc: "2.0",
				method,
				params,
				id: Date.now(),
			}),
			throw: false,
		} as const;

		let res;
		try {
			res = await requestUrl(request);
		} catch (e) {
			// Retry once - a stale/raced connection can surface as a thrown
			// network error (e.g. ERR_EMPTY_RESPONSE) rather than an HTTP status.
			res = await requestUrl(request);
		}

		if (res.status >= 400) {
			throw new Error(
				`Better BibTeX JSON-RPC HTTP ${res.status}. Is Zotero running with Better BibTeX installed, ` +
					`and "Allow other applications..." enabled in Zotero's Advanced settings?`
			);
		}

		const body = res.json;
		if (body?.error) {
			throw new Error(`Better BibTeX JSON-RPC error: ${body.error.message ?? JSON.stringify(body.error)}`);
		}
		return body?.result as T;
	}

	/** Confirms the JSON-RPC endpoint is reachable. */
	async ready(): Promise<boolean> {
		try {
			await this.call("api.ready", []);
			return true;
		} catch {
			return false;
		}
	}

	/** Free-text search (citekey, title, author, ...) for the picker UI. */
	async search(query: string): Promise<BBTSearchItem[]> {
		if (!query.trim()) return [];
		const result = await this.call<unknown[]>("item.search", [query]);
		if (!Array.isArray(result)) return [];
		return result.filter((e): e is BBTSearchItem => !!e && typeof e === "object" && "citekey" in e);
	}

	/** Resolves a single exact citekey to its CSL-JSON item, if it exists. */
	async getByCitekey(citekey: string): Promise<BBTSearchItem | null> {
		const matches = await this.search(citekey);
		return matches.find((m) => m.citekey === citekey) ?? null;
	}

	/** Fetches note HTML for one or more citekeys. */
	async getNotes(citekeys: string[]): Promise<BBTNotesResult> {
		if (citekeys.length === 0) return {};
		const result = await this.call<BBTNotesResult>("item.notes", [citekeys]);
		return result ?? {};
	}
}
