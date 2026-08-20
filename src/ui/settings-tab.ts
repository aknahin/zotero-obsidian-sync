import { App, PluginSettingTab, Setting } from "obsidian";
import type ZoteroSyncPlugin from "../main";

export class ZoteroSyncSettingTab extends PluginSettingTab {
	constructor(app: App, private plugin: ZoteroSyncPlugin) {
		super(app, plugin);
	}

	display(): void {
		const { containerEl } = this;
		containerEl.empty();

		new Setting(containerEl)
			.setName("Zotero base URL")
			.setDesc(
				"Base URL of Zotero's local HTTP server (Better BibTeX JSON-RPC). Requires Zotero " +
					'running with Settings -> Advanced -> "Allow other applications..." enabled.'
			)
			.addText((text) =>
				text
					.setPlaceholder("http://127.0.0.1:23119")
					.setValue(this.plugin.settings.zoteroBaseUrl)
					.onChange(async (value) => {
						this.plugin.settings.zoteroBaseUrl = value.trim() || "http://127.0.0.1:23119";
						await this.plugin.saveSettings();
					})
			);

		new Setting(containerEl)
			.setName("Notes folder")
			.setDesc("Vault-relative folder where Zotero item files are created.")
			.addText((text) =>
				text
					.setPlaceholder("Zotero")
					.setValue(this.plugin.settings.notesFolder)
					.onChange(async (value) => {
						this.plugin.settings.notesFolder = value.trim() || "Zotero";
						await this.plugin.saveSettings();
					})
			);

		new Setting(containerEl)
			.setName("Sync interval (minutes)")
			.setDesc("How often to refresh tracked item files from Zotero. Set to 0 to disable auto-sync.")
			.addText((text) =>
				text
					.setPlaceholder("5")
					.setValue(String(this.plugin.settings.syncIntervalMinutes))
					.onChange(async (value) => {
						const n = Number(value);
						this.plugin.settings.syncIntervalMinutes = Number.isFinite(n) && n >= 0 ? n : 5;
						await this.plugin.saveSettings();
						this.plugin.rescheduleSync();
					})
			);

		new Setting(containerEl)
			.setName('Scaffold "My notes" section')
			.setDesc('Add an empty "## My notes" section below the synced content when a file is first created.')
			.addToggle((toggle) =>
				toggle.setValue(this.plugin.settings.scaffoldMyNotes).onChange(async (value) => {
					this.plugin.settings.scaffoldMyNotes = value;
					await this.plugin.saveSettings();
				})
			);
	}
}
