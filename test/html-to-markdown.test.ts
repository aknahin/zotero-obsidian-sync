import { describe, expect, it } from "vitest";
import { noteHtmlToMarkdown } from "../src/notes/html-to-markdown";

describe("noteHtmlToMarkdown", () => {
	it("converts <mark> to Obsidian highlight syntax", () => {
		expect(noteHtmlToMarkdown("<p><mark>important</mark></p>")).toBe("==important==");
	});

	it("converts background-color spans to Obsidian highlight syntax", () => {
		const html = '<p>before <span style="background-color: #ffd400">highlighted</span> after</p>';
		expect(noteHtmlToMarkdown(html)).toBe("before ==highlighted== after");
	});

	it("leaves plain spans untouched", () => {
		expect(noteHtmlToMarkdown('<p><span class="foo">plain</span></p>')).toBe("plain");
	});

	it("converts basic formatting", () => {
		expect(noteHtmlToMarkdown("<p>Hello <b>world</b></p>")).toBe("Hello **world**");
	});

	it("returns an empty string for empty input", () => {
		expect(noteHtmlToMarkdown("")).toBe("");
	});

	it("links a PDF citation span to the exact annotation via its preceding highlight span", () => {
		const annotation = encodeURIComponent(
			JSON.stringify({
				attachmentURI: "http://zotero.org/users/11931461/items/G6HJZN6N",
				annotationKey: "V2K27YEJ",
				pageLabel: "31",
			})
		);
		const html =
			`<p><span class="highlight" data-annotation="${annotation}">` +
			`<span style="background-color: #ffd400">"quoted text"</span></span> ` +
			`<span class="citation" data-citation="ignored">(<span class="citation-item">Zhang et al., 2025, p. 31</span>)</span></p>`;

		expect(noteHtmlToMarkdown(html)).toBe(
			'=="quoted text"== [(Zhang et al., 2025, p. 31)](zotero://open-pdf/library/items/G6HJZN6N?page=31&annotation=V2K27YEJ)'
		);
	});

	it("leaves a citation span untouched when there's no adjacent annotation data", () => {
		const html = '<p><span class="citation">(Zhang et al., 2025, p. 31)</span></p>';
		expect(noteHtmlToMarkdown(html)).toBe("(Zhang et al., 2025, p. 31)");
	});
});
