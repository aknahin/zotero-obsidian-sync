import TurndownService from "turndown";

let service: TurndownService | null = null;

function isHighlight(node: HTMLElement): boolean {
	if (node.nodeName === "MARK") return true;
	const bg = node.style?.backgroundColor;
	return !!bg && bg !== "" && bg !== "transparent";
}

function getService(): TurndownService {
	if (service) return service;
	service = new TurndownService({
		headingStyle: "atx",
		bulletListMarker: "-",
		codeBlockStyle: "fenced",
	});

	// Zotero's note editor marks highlighted text as either <mark> or a
	// <span style="background-color: ...">. Obsidian's highlight syntax
	// doesn't carry color, so all highlight colors collapse to ==text==.
	service.addRule("zoteroHighlight", {
		filter: (node: HTMLElement) => node.nodeName === "SPAN" && isHighlight(node),
		replacement: (content: string) => (content.trim() ? `==${content}==` : content),
	});
	service.addRule("mark", {
		filter: "mark",
		replacement: (content: string) => (content.trim() ? `==${content}==` : content),
	});

	return service;
}

/** Converts a Zotero note's HTML body to Obsidian-flavored Markdown. */
export function noteHtmlToMarkdown(html: string): string {
	if (!html || !html.trim()) return "";
	return getService().turndown(html).trim();
}
