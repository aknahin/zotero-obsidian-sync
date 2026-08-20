import { Notice, Plugin } from "obsidian";
import { DEFAULT_SETTINGS, ZoteroSyncSettings } from "./settings";
import { BBTClient } from "./zotero/bbt-client";
import { SyncEngine } from "./sync/sync-engine";
import { ItemSearchModal } from "./ui/item-search-modal";
import { ZoteroSyncSettingTab } from "./ui/settings-tab";

export default class ZoteroSyncPlugin extends Plugin {
	settings: ZoteroSyncSettings = DEFAULT_SETTINGS;
	bbt!: BBTClient;
	sync!: SyncEngine;
	private intervalId: number | null = null;

	async onload(): Promise<void> {
		await this.loadSettings();

		this.bbt = new BBTClient(this.settings.zoteroBaseUrl);
		this.sync = new SyncEngine(this.app, this.bbt, () => this.settings);

		this.addCommand({
			id: "zotero-sync-insert-item",
			name: "Insert/Open item",
			callback: () => new ItemSearchModal(this.app, this.bbt, this.sync).open(),
		});

		this.addCommand({
			id: "zotero-sync-now",
			name: "Sync all items now",
			callback: async () => {
				new Notice("Zotero sync: starting...");
				const { updated } = await this.sync.syncAll();
				new Notice(`Zotero sync: ${updated} file(s) updated.`);
			},
		});

		this.addSettingTab(new ZoteroSyncSettingTab(this.app, this));

		this.rescheduleSync();
	}

	onunload(): void {
		if (this.intervalId !== null) {
			window.clearInterval(this.intervalId);
			this.intervalId = null;
		}
	}

	async loadSettings(): Promise<void> {
		this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
	}

	async saveSettings(): Promise<void> {
		await this.saveData(this.settings);
		this.bbt = new BBTClient(this.settings.zoteroBaseUrl);
		this.sync = new SyncEngine(this.app, this.bbt, () => this.settings);
	}

	/** Recreates the auto-sync interval to match the current settings. */
	rescheduleSync(): void {
		if (this.intervalId !== null) {
			window.clearInterval(this.intervalId);
			this.intervalId = null;
		}
		const minutes = this.settings.syncIntervalMinutes;
		if (minutes <= 0) return;

		this.intervalId = window.setInterval(() => {
			this.sync.syncAll().catch((e) => console.error("Zotero background sync failed:", e));
		}, minutes * 60 * 1000);
		this.registerInterval(this.intervalId);
	}
}
