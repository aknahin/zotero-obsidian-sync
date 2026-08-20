/** Raw shapes returned by Better BibTeX's JSON-RPC endpoint. */

export interface CSLName {
	family?: string;
	given?: string;
	literal?: string;
}

export interface CSLDate {
	"date-parts"?: number[][];
	raw?: string;
}

/** CSL-JSON item as returned by item.search, plus BBT's added fields. */
export interface BBTSearchItem {
	id?: string;
	type?: string;
	title?: string;
	author?: CSLName[];
	DOI?: string;
	URL?: string;
	issued?: CSLDate;
	"container-title"?: string;
	library?: string;
	citekey: string;
}

/** item.notes(citekeys) result: citekey -> array of raw note HTML strings. */
export type BBTNotesResult = Record<string, string[]>;

/** Normalized shape the rest of the plugin works with. */
export interface NormalizedNote {
	/** Stable-ish index since BBT doesn't expose a note key, used only for ordering. */
	index: number;
	html: string;
}

export interface NormalizedItem {
	citekey: string;
	itemType: string;
	title: string;
	creators: string[];
	date: string;
	doi: string;
	url: string;
	containerTitle: string;
	notes: NormalizedNote[];
}
