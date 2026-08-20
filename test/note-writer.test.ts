import { describe, expect, it } from "vitest";
import { buildFileContent, SYNC_END, SYNC_START } from "../src/notes/note-writer";
import { NormalizedItem } from "../src/zotero/types";

function makeItem(overrides: Partial<NormalizedItem> = {}): NormalizedItem {
	return {
		citekey: "smithFasterGraphTraversal2024",
		itemType: "conferencePaper",
		title: "Faster Graph Traversal on Sparse Networks",
		creators: ["A. Smith", "B. Lee"],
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

		expect(content).toContain('citekey: smithFasterGraphTraversal2024');
		expect(content).toContain("title: Faster Graph Traversal on Sparse Networks");
		expect(content).toContain("- A. Smith");
		expect(content).toContain("doi: 10.1234/xyz");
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

		expect(updated).toContain("title: Updated Title");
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

	it("preserves a whole note block the user typed directly into the Notes section on resync", () => {
		const first = buildFileContent(makeItem(), null, { scaffoldMyNotes: false });
		const withHandwrittenNote = first.replace(
			"<!-- zotero-note:0:end -->\n\n---",
			"<!-- zotero-note:0:end -->\n\n---\n\nMy own extra note, not from Zotero.\n\n---"
		);

		const updated = buildFileContent(makeItem(), withHandwrittenNote, { scaffoldMyNotes: false });

		expect(updated).toContain("Hello **world**");
		expect(updated).toContain("My own extra note, not from Zotero.");
	});

	it("preserves text the user appends inside a still-tracked Zotero note block", () => {
		const first = buildFileContent(makeItem(), null, { scaffoldMyNotes: false });
		const withAppendedText = first.replace(
			"<!-- zotero-note:0:end -->\n\n---",
			"<!-- zotero-note:0:end -->\n\ntest\n\n---"
		);

		// Simulate the Zotero-sourced content itself changing on this sync too.
		const updated = buildFileContent(
			makeItem({ notes: [{ index: 0, html: "<p>Hello <b>Obsidian</b></p>" }] }),
			withAppendedText,
			{ scaffoldMyNotes: false }
		);

		expect(updated).toContain("Hello **Obsidian**");
		expect(updated).toContain("test");
		expect(updated).not.toContain("Hello **world**");
	});

	it("keeps a note whose Zotero index disappears (e.g. deleted upstream) instead of dropping it", () => {
		const twoNotes = makeItem({
			notes: [
				{ index: 0, html: "<p>First</p>" },
				{ index: 1, html: "<p>Second</p>" },
			],
		});
		const first = buildFileContent(twoNotes, null, { scaffoldMyNotes: false });

		// Zotero now only reports one note (index 1 is gone).
		const oneNote = makeItem({ notes: [{ index: 0, html: "<p>First</p>" }] });
		const updated = buildFileContent(oneNote, first, { scaffoldMyNotes: false });

		expect(updated).toContain("First");
		expect(updated).toContain("Second");
	});
});
