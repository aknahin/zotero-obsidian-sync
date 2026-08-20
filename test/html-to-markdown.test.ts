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
				attachmentURI: "http://zotero.org/users/1000000/items/ABCD1234",
				annotationKey: "WXYZ5678",
				pageLabel: "12",
			})
		);
		const html =
			`<p><span class="highlight" data-annotation="${annotation}">` +
			`<span style="background-color: #ffd400">"quoted text"</span></span> ` +
			`<span class="citation" data-citation="ignored">(<span class="citation-item">Smith et al., 2024, p. 12</span>)</span></p>`;

		expect(noteHtmlToMarkdown(html)).toBe(
			'=="quoted text"== [(Smith et al., 2024, p. 12)](zotero://open-pdf/library/items/ABCD1234?page=12&annotation=WXYZ5678)'
		);
	});

	it("leaves a citation span untouched when there's no adjacent annotation data", () => {
		const html = '<p><span class="citation">(Smith et al., 2024, p. 12)</span></p>';
		expect(noteHtmlToMarkdown(html)).toBe("(Smith et al., 2024, p. 12)");
	});
});
