# Zotero Sync (for Obsidian)

Search your [Zotero](https://www.zotero.org/) library by [Better BibTeX](https://retorque.re/zotero-better-bibtex/)
citekey, title, or author right from Obsidian's command palette, and get a note for
that item: Zotero metadata as file properties, and the item's Zotero notes kept in
sync — highlighted text converted to Obsidian's `==highlight==` syntax, PDF citations
turned into clickable links back to the exact page/annotation in Zotero. A background
job keeps every tracked file up to date on an interval you control, and anything you
write yourself — inside a note block or below it — is never overwritten.

## Requirements

- Zotero desktop, running.
- The [Better BibTeX](https://retorque.re/zotero-better-bibtex/) Zotero add-on installed.
- In Zotero: **Settings → Advanced → "Allow other applications on this computer to
  communicate with Zotero"** enabled. This exposes the local JSON-RPC endpoint the
  plugin talks to (`http://127.0.0.1:23119` by default) — nothing leaves your machine.

## Usage

- **Ribbon icon (file-plus) / command "Insert/Open item"** — opens a fuzzy search
  over your Zotero library. Pick an item and its file is created (or opened, if it
  already exists) at `<notes folder>/<citekey>.md`.
- **Ribbon icon (refresh) / command "Sync all items now"** — manually refresh every
  tracked file immediately.
- Otherwise, tracked files refresh automatically every N minutes (default 5,
  configurable in settings, `0` disables auto-sync).

Each generated file looks like:

```markdown
---
citekey: smithFasterGraphTraversal2024
title: Faster Graph Traversal on Sparse Networks
itemType: journalArticle
date: 2024-06-01
doi: 10.9999/example.123
url: https://example.com/paper
container: "Journal of Example Systems"
creators:
  - A. Smith
  - B. Lee
zotero-synced: "2026-08-20T23:40:00.000Z"
---

<!-- zotero-sync:start -->
## Notes

<!-- zotero-note:0 -->
=="a highlighted quote"== [(Smith et al., 2024, p. 12)](zotero://open-pdf/library/items/ABCD1234?page=12&annotation=WXYZ5678)
<!-- zotero-note:0:end -->

Anything you type here, below a note's own content and above the `---`, is yours.

---
<!-- zotero-sync:end -->

## My notes

Anything you write below the sync markers is yours too — resync never touches it.
```

- All metadata lives in frontmatter, so it works with Obsidian's Properties view,
  Bases, Dataview, etc.
- The citation link on a highlighted passage opens Zotero directly to that page and
  annotation.
- Files are matched back to Zotero items by the `citekey` frontmatter property, so
  renaming or moving a file doesn't break syncing.

### What gets overwritten, and what doesn't

Everything between `<!-- zotero-sync:start -->` and `<!-- zotero-sync:end -->` is
regenerated from Zotero on every sync — except:

- Text you add **inside** a note block, below its `<!-- zotero-note:N:end -->`
  marker and above the closing `---`, is read back and kept.
- A whole block with no Zotero marker (something you typed directly into the Notes
  section), or one whose Zotero note no longer exists (removed/reordered upstream),
  is preserved as-is rather than deleted.
- Everything after the closing `<!-- zotero-sync:end -->` (e.g. a `## My notes`
  section) is left completely untouched.

Sync is pull-only: edits made in Obsidian aren't written back to Zotero. Zotero's
local HTTP server only supports reads, and writing through Zotero's cloud API
requires that library to be actively syncing to zotero.org — not assumed here.

## Automatically turning highlights into notes

This plugin syncs whatever notes already exist on a Zotero item — it doesn't create
them from your PDF highlights. Pair it with
**[AnnoSync](https://github.com/aknahin/AnnoSync)** to have Zotero PDF
highlights/annotations turned into notes automatically; those notes then show up
here on the next sync, citation links and all.

## Known limitations

- Zotero highlight *colors* aren't preserved — Obsidian's core highlight syntax only
  supports one style, so all highlight colors collapse to `==text==`.
- The citation deep-link only appears when Zotero's note HTML carries the
  highlight's annotation metadata (the normal case for "Add to note" from a PDF).
  Plain typed citations render as plain text.
- Sync does a full refetch of every tracked item on each interval; fine for typical
  libraries, but not optimized for very large note collections.

## Development

```bash
npm install
npm run dev     # esbuild watch mode
npm run build   # typecheck + production bundle -> main.js
npm test        # vitest unit tests
```

For local testing, symlink (or copy) this folder's `manifest.json`, `main.js`, and
`styles.css` into a test vault's `.obsidian/plugins/zotero-obsidian-sync/`, then
enable the plugin from Obsidian's Community Plugins settings.

## License

[MIT](LICENSE)
