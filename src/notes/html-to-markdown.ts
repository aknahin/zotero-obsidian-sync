import TurndownService from "turndown";

let service: TurndownService | null = null;

function isHighlight(node: HTMLElement): boolean {
	if (node.nodeName === "MARK") return true;
	const bg = node.style?.backgroundColor;
	return !!bg && bg !== "" && bg !== "transparent";
}

interface DecodedAnnotation {
	attachmentKey: string;
	annotationKey: string;
	page: string;
}

/**
 * Zotero's PDF-citing note snippets pair a highlight span (which carries
 * `data-annotation`, the JSON that identifies the source PDF attachment and
 * annotation) with an adjacent citation span (`(Author, year, p. N)`). Only
 * the highlight span has the attachment/annotation identity, so the citation
 * rule below looks at its preceding sibling to build the deep link.
 */
function decodeAnnotationLink(el: Element | null): DecodedAnnotation | null {
	const raw = el?.getAttribute?.("data-annotation");
	if (!raw) return null;
	try {
		const data = JSON.parse(decodeURIComponent(raw));
		const uri: string | undefined = data.attachmentURI;
		const annotationKey: string | undefined = data.annotationKey;
		if (!uri || !annotationKey) return null;
		const attachmentKey = uri.split("/").pop();
		if (!attachmentKey) return null;
		const page: string =
			data.pageLabel ?? (data.position?.pageIndex != null ? String(data.position.pageIndex + 1) : "");
		return { attachmentKey, annotationKey, page };
	} catch {
		return null;
	}
}

function zoteroOpenPdfUrl(a: DecodedAnnotation): string {
	const query = a.page
		? `page=${encodeURIComponent(a.page)}&annotation=${encodeURIComponent(a.annotationKey)}`
		: `annotation=${encodeURIComponent(a.annotationKey)}`;
	return `zotero://open-pdf/library/items/${a.attachmentKey}?${query}`;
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

	// Link a PDF-citing note's "(Author, year, p. N)" citation to the exact
	// highlighted spot in the PDF, e.g. zotero://open-pdf/library/items/KEY?page=31&annotation=KEY
	service.addRule("zoteroCitationLink", {
		filter: (node: HTMLElement) => node.nodeName === "SPAN" && node.classList?.contains("citation"),
		replacement: (content: string, node) => {
			const anno = decodeAnnotationLink((node as HTMLElement).previousElementSibling);
			return anno ? `[${content}](${zoteroOpenPdfUrl(anno)})` : content;
		},
	});

	return service;
}

/** Converts a Zotero note's HTML body to Obsidian-flavored Markdown. */
export function noteHtmlToMarkdown(html: string): string {
	if (!html || !html.trim()) return "";
	return getService().turndown(html).trim();
}
