import { describe, expect, it } from "vitest";
import { buildFileContent, SYNC_END, SYNC_START } from "../src/notes/note-writer";
import { NormalizedItem } from "../src/zotero/types";

function makeItem(overrides: Partial<NormalizedItem> = {}): NormalizedItem {
	return {
		citekey: "zhangCypressVLSIInspiredPCB2025",
		itemType: "conferencePaper",
		title: "Cypress: A VLSI-Inspired PCB",
		creators: ["X. Zhang", "J. Doe"],
		date: "2025-03-01",
		doi: "10.1234/xyz",
		url: "https://example.com/paper",
		containerTitle: "Proc. Example Conf.",
		notes: [{ index: 0, html: "<p>Hello <b>world</b></p>" }],
		...overrides,
	};
}

describe("buildFileContent", () => {
	it("creates a fresh file with frontmatter, managed region, and a My notes scaffold", () => {
		const content = buildFileContent(makeItem(), null, { scaffoldMyNotes: true });

		expect(content).toContain('citekey: zhangCypressVLSIInspiredPCB2025');
		expect(content).toContain("# Cypress: A VLSI-Inspired PCB");
		expect(content).toContain("**Creators:** X. Zhang, J. Doe");
		expect(content).toContain("**DOI:** [10.1234/xyz](https://doi.org/10.1234/xyz)");
		expect(content).toContain(SYNC_START);
		expect(content).toContain(SYNC_END);
		expect(content).toContain("## My notes");
		// Managed region must close before the scaffold.
		expect(content.indexOf(SYNC_END)).toBeLessThan(content.indexOf("## My notes"));
	});

	it("omits the My notes scaffold when disabled", () => {
		const content = buildFileContent(makeItem(), null, { scaffoldMyNotes: false });
		expect(content).not.toContain("## My notes");
	});

	it("preserves user content after the managed region on resync", () => {
		const first = buildFileContent(makeItem(), null, { scaffoldMyNotes: false });
		const withUserEdits = first + "\n## My notes\n\nSome thoughts I wrote by hand.\n";

		const updated = buildFileContent(
			makeItem({ title: "Updated Title" }),
			withUserEdits,
			{ scaffoldMyNotes: false }
		);

		expect(updated).toContain("# Updated Title");
		expect(updated).toContain("Some thoughts I wrote by hand.");
	});

	it("preserves the entire existing file if it predates the marker convention", () => {
		const legacy = "# Old handwritten note\n\nNo markers here.\n";
		const updated = buildFileContent(makeItem(), legacy, { scaffoldMyNotes: false });

		expect(updated).toContain(SYNC_START);
		expect(updated).toContain("Old handwritten note");
	});

	it("reflects new notes content on resync", () => {
		const first = buildFileContent(makeItem(), null, { scaffoldMyNotes: false });
		const updated = buildFileContent(
			makeItem({ notes: [{ index: 0, html: "<p>Changed</p>" }] }),
			first,
			{ scaffoldMyNotes: false }
		);
		expect(updated).toContain("Changed");
		expect(updated).not.toContain("Hello **world**");
	});
});
