import { App, Notice, TFile, normalizePath } from "obsidian";
import { BBTClient } from "../zotero/bbt-client";
import { normalizeItem } from "../zotero/mapper";
import { buildFileContent } from "../notes/note-writer";
import { ZoteroSyncSettings } from "../settings";

export class SyncEngine {
	constructor(
		private app: App,
		private bbt: BBTClient,
		private getSettings: () => ZoteroSyncSettings
	) {}

	private get folder(): string {
		return normalizePath(this.getSettings().notesFolder);
	}

	private filePath(citekey: string): string {
		return normalizePath(`${this.folder}/${citekey}.md`);
	}

	/** Creates (or, if it exists, refreshes and returns) the note file for a citekey. */
	async createOrOpenItem(citekey: string): Promise<TFile> {
		await this.ensureFolder();
		const path = this.filePath(citekey);
		const existing = this.app.vault.getAbstractFileByPath(path);
		const existingFile = existing instanceof TFile ? existing : null;

		const content = await this.renderCitekey(citekey, existingFile);

		if (existingFile) {
			await this.app.vault.modify(existingFile, content);
			return existingFile;
		}
		return this.app.vault.create(path, content);
	}

	/** Re-fetches and rewrites every tracked item file (those with a `citekey` frontmatter property). */
	async syncAll(): Promise<{ updated: number; failed: number }> {
		let updated = 0;
		let failed = 0;
		const files = this.app.vault
			.getMarkdownFiles()
			.filter((f) => f.path.startsWith(this.folder + "/"));

		for (const file of files) {
			const citekey = this.app.metadataCache.getFileCache(file)?.frontmatter?.citekey as
				| string
				| undefined;
			if (!citekey) continue;
			try {
				const content = await this.renderCitekey(citekey, file);
				const current = await this.app.vault.read(file);
				if (content !== current) {
					await this.app.vault.modify(file, content);
					updated++;
				}
			} catch (e) {
				failed++;
				console.error(`Zotero sync failed for ${citekey}:`, e);
			}
		}

		if (failed > 0) {
			new Notice(`Zotero sync: ${updated} updated, ${failed} failed (see console).`);
		}
		return { updated, failed };
	}

	private async renderCitekey(citekey: string, existingFile: TFile | null): Promise<string> {
		const item = await this.bbt.getByCitekey(citekey);
		if (!item) {
			throw new Error(`Citekey "${citekey}" not found in Zotero.`);
		}
		const notes = await this.bbt.getNotes([citekey]);
		const normalized = normalizeItem(item, notes);
		const existingContent = existingFile ? await this.app.vault.read(existingFile) : null;
		return buildFileContent(normalized, existingContent, {
			scaffoldMyNotes: this.getSettings().scaffoldMyNotes,
		});
	}

	private async ensureFolder(): Promise<void> {
		const existing = this.app.vault.getAbstractFileByPath(this.folder);
		if (!existing) {
			await this.app.vault.createFolder(this.folder);
		}
	}
}
