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
});
