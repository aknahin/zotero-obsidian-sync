import { BBTNotesResult, BBTSearchItem, CSLName, NormalizedItem } from "./types";

function formatName(n: CSLName): string {
	if (n.literal) return n.literal;
	return [n.given, n.family].filter(Boolean).join(" ").trim();
}

function formatDate(issued: BBTSearchItem["issued"]): string {
	if (issued?.raw) return issued.raw;
	const parts = issued?.["date-parts"]?.[0];
	if (!parts || parts.length === 0) return "";
	return parts.map((p) => String(p).padStart(2, "0")).join("-");
}

export function normalizeItem(item: BBTSearchItem, notes: BBTNotesResult): NormalizedItem {
	const noteList = notes[item.citekey] ?? [];
	return {
		citekey: item.citekey,
		itemType: item.type ?? "",
		title: item.title ?? "",
		creators: (item.author ?? []).map(formatName).filter(Boolean),
		date: formatDate(item.issued),
		doi: item.DOI ?? "",
		url: item.URL ?? "",
		containerTitle: item["container-title"] ?? "",
		notes: noteList.map((n, index) => ({ index, html: n.note })),
	};
}
