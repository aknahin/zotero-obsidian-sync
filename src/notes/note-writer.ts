import { NormalizedItem } from "../zotero/types";
import { noteHtmlToMarkdown } from "./html-to-markdown";

/** Delimits the Zotero-managed region of a file; everything outside it is left untouched on resync. */
export const SYNC_START = "<!-- zotero-sync:start -->";
export const SYNC_END = "<!-- zotero-sync:end -->";

/**
 * Brackets the Zotero-sourced part of each note block, so anything the user
 * appends below it (up to the closing "---") is recognized as theirs and
 * carried forward on the next sync instead of being overwritten.
 */
const noteStartMarker = (index: number) => `<!-- zotero-note:${index} -->`;
const noteEndMarker = (index: number) => `<!-- zotero-note:${index}:end -->`;
const NOTE_START = /^<!-- zotero-note:(\d+) -->\n([\s\S]*)$/;

const BLOCK_SEPARATOR = "\n\n---\n\n";
const NO_NOTES_PLACEHOLDER = "*No notes in Zotero yet.*";

export interface NoteWriterOptions {
	/** Append a "## My notes" scaffold below the managed region on first creation. */
	scaffoldMyNotes: boolean;
}

function yamlScalar(v: string): string {
	if (v === "") return '""';
	if (/[:#\-\[\]{}",\n]|^\s|\s$/.test(v)) return JSON.stringify(v);
	return v;
}

function buildFrontmatter(item: NormalizedItem, syncedAt: string): string {
	const lines: string[] = ["---"];
	lines.push(`citekey: ${yamlScalar(item.citekey)}`);
	lines.push(`title: ${yamlScalar(item.title)}`);
	lines.push(`itemType: ${yamlScalar(item.itemType)}`);
	lines.push(`date: ${yamlScalar(item.date)}`);
	lines.push(`doi: ${yamlScalar(item.doi)}`);
	lines.push(`url: ${yamlScalar(item.url)}`);
	lines.push(`container: ${yamlScalar(item.containerTitle)}`);
	if (item.creators.length > 0) {
		lines.push("creators:");
		for (const c of item.creators) lines.push(`  - ${yamlScalar(c)}`);
	} else {
		lines.push("creators: []");
	}
	lines.push(`zotero-synced: ${yamlScalar(syncedAt)}`);
	lines.push("---");
	return lines.join("\n");
}

interface ExistingNotes {
	/** Text the user appended below a still-tracked Zotero note's own content, keyed by note index. */
	trailingByIndex: Map<number, string>;
	/** Whole blocks this sync doesn't own: unmarked user blocks, or ones whose index no longer exists. */
	extraBlocks: string[];
}

/**
 * Reads the previous "## Notes" body to find what to carry forward: text
 * appended inside a still-tracked note block, and whole blocks (user-typed,
 * or orphaned by a note being removed/reordered in Zotero) this sync doesn't
 * own. Blocks/text inside the Zotero-sourced markers are dropped here since
 * they're about to be regenerated from Zotero.
 */
function readExistingNotes(existingContent: string | null, freshCount: number): ExistingNotes {
	const empty: ExistingNotes = { trailingByIndex: new Map(), extraBlocks: [] };
	if (!existingContent) return empty;
	const startIdx = existingContent.indexOf(SYNC_START);
	const endIdx = existingContent.indexOf(SYNC_END);
	if (startIdx === -1 || endIdx === -1) return empty;

	let managed = existingContent.slice(startIdx + SYNC_START.length, endIdx).trim();
	if (!managed.startsWith("## Notes")) return empty;
	managed = managed.slice("## Notes".length).trim();
	if (!managed || managed === NO_NOTES_PLACEHOLDER) return empty;

	// Undo the trailing "---" appended after the last block before splitting.
	if (managed.endsWith("\n\n---")) managed = managed.slice(0, -"\n\n---".length);

	const trailingByIndex = new Map<number, string>();
	const extraBlocks: string[] = [];

	for (const raw of managed.split(BLOCK_SEPARATOR).map((b) => b.trim())) {
		const m = raw.match(NOTE_START);
		if (!m) {
			extraBlocks.push(raw); // no marker at all - user-added block, keep it
			continue;
		}
		const index = Number(m[1]);
		if (index >= freshCount) {
			extraBlocks.push(raw); // marker points past the current Zotero note list - orphaned, keep it
			continue;
		}
		const end = noteEndMarker(index);
		const endPos = m[2].indexOf(end);
		if (endPos === -1) continue; // pre-marker-format block; nothing reliably separable to preserve
		const trailing = m[2].slice(endPos + end.length).trim();
		if (trailing) trailingByIndex.set(index, trailing);
	}

	return { trailingByIndex, extraBlocks };
}

function buildManagedBody(item: NormalizedItem, existing: ExistingNotes): string {
	const blocks: string[] = item.notes.map((note) => {
		const md = noteHtmlToMarkdown(note.html) || "*(empty note)*";
		const trailing = existing.trailingByIndex.get(note.index);
		const trailingPart = trailing ? `\n\n${trailing}` : "";
		return `${noteStartMarker(note.index)}\n${md}\n${noteEndMarker(note.index)}${trailingPart}`;
	});
	blocks.push(...existing.extraBlocks);

	const parts: string[] = ["## Notes"];
	if (blocks.length === 0) {
		parts.push("", NO_NOTES_PLACEHOLDER);
	} else {
		parts.push("", blocks.join(BLOCK_SEPARATOR) + "\n\n---");
	}
	return parts.join("\n");
}

/**
 * Returns whatever should follow the managed region in the new file:
 * - existing user content after the end marker, if the file already has one
 * - the full existing content (preserved, not discarded) if the file exists
 *   but predates the marker convention
 * - a fresh "My notes" scaffold (or nothing) for a brand-new file
 */
function trailingUserContent(existingContent: string | null, opts: NoteWriterOptions): string {
	if (existingContent === null) {
		return opts.scaffoldMyNotes ? "\n\n## My notes\n\n" : "\n";
	}
	const idx = existingContent.indexOf(SYNC_END);
	if (idx === -1) {
		return "\n\n" + existingContent.trim() + "\n";
	}
	return existingContent.slice(idx + SYNC_END.length);
}

/** Builds the full file content for a Zotero item, merging with any existing user content. */
export function buildFileContent(
	item: NormalizedItem,
	existingContent: string | null,
	opts: NoteWriterOptions
): string {
	const frontmatter = buildFrontmatter(item, new Date().toISOString());
	const existing = readExistingNotes(existingContent, item.notes.length);
	const managed = `${SYNC_START}\n${buildManagedBody(item, existing)}\n${SYNC_END}`;
	const trailing = trailingUserContent(existingContent, opts);
	return `${frontmatter}\n\n${managed}${trailing}`;
}
