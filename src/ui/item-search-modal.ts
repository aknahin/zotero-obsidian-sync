import { App, Notice, SuggestModal } from "obsidian";
import { BBTClient } from "../zotero/bbt-client";
import { BBTSearchItem } from "../zotero/types";
import { SyncEngine } from "../sync/sync-engine";

export class ItemSearchModal extends SuggestModal<BBTSearchItem> {
	constructor(app: App, private bbt: BBTClient, private sync: SyncEngine) {
		super(app);
		this.setPlaceholder("Search Zotero by citekey, title, or author...");
	}

	async getSuggestions(query: string): Promise<BBTSearchItem[]> {
		if (!query.trim()) return [];
		try {
			return await this.bbt.search(query);
		} catch (e) {
			console.error("Zotero search failed:", e);
			new Notice(`Zotero search failed: ${(e as Error).message}`);
			return [];
		}
	}

	renderSuggestion(item: BBTSearchItem, el: HTMLElement): void {
		el.createEl("div", { text: item.title || "(untitled)" });
		el.createEl("small", { text: item.citekey, cls: "zotero-sync-citekey" });
	}

	async onChooseSuggestion(item: BBTSearchItem): Promise<void> {
		try {
			const file = await this.sync.createOrOpenItem(item.citekey);
			await this.app.workspace.getLeaf(false).openFile(file);
		} catch (e) {
			console.error(e);
			new Notice(`Failed to create/open note for ${item.citekey}: ${(e as Error).message}`);
		}
	}
}
