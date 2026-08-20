import { NormalizedItem } from "../zotero/types";
import { noteHtmlToMarkdown } from "./html-to-markdown";

/** Delimits the Zotero-managed region of a file; everything outside it is left untouched on resync. */
export const SYNC_START = "<!-- zotero-sync:start -->";
export const SYNC_END = "<!-- zotero-sync:end -->";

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

function buildManagedBody(item: NormalizedItem): string {
	const parts: string[] = [];
	parts.push(`# ${item.title || item.citekey}`);
	parts.push("");
	if (item.creators.length > 0) parts.push(`**Creators:** ${item.creators.join(", ")}`);
	if (item.doi) parts.push(`**DOI:** [${item.doi}](https://doi.org/${item.doi})`);
	if (item.url) parts.push(`**URL:** ${item.url}`);
	parts.push("");
	parts.push("## Notes");

	if (item.notes.length === 0) {
		parts.push("");
		parts.push("*No notes in Zotero yet.*");
	} else {
		for (const note of item.notes) {
			const md = noteHtmlToMarkdown(note.html);
			parts.push("");
			parts.push(`### Note ${note.index + 1}`);
			parts.push("");
			parts.push(md || "*(empty note)*");
		}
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
	const managed = `${SYNC_START}\n${buildManagedBody(item)}\n${SYNC_END}`;
	const trailing = trailingUserContent(existingContent, opts);
	return `${frontmatter}\n\n${managed}${trailing}`;
}
