export interface ZoteroSyncSettings {
	/** Base URL of the Zotero local HTTP server, e.g. http://127.0.0.1:23119 */
	zoteroBaseUrl: string;
	/** Vault-relative folder where item files are created/kept. */
	notesFolder: string;
	/** Sync interval in minutes. */
	syncIntervalMinutes: number;
	/** Whether to scaffold a "## My notes" section on first creation. */
	scaffoldMyNotes: boolean;
}

export const DEFAULT_SETTINGS: ZoteroSyncSettings = {
	zoteroBaseUrl: "http://127.0.0.1:23119",
	notesFolder: "Zotero",
	syncIntervalMinutes: 5,
	scaffoldMyNotes: true,
};
