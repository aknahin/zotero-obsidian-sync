# Zotero Sync (for Obsidian)

Search your Zotero library by Better BibTeX citekey, title, or author from Obsidian's
command palette and get a dedicated note for that item — Zotero metadata as file
properties, a readable header (title/creators/DOI/URL), and the item's Zotero notes
synced in, with highlighted text converted to Obsidian's `==highlight==` syntax.
A background job keeps every such file up to date on an interval you control.

## Requirements

- Zotero desktop, running.
- The [Better BibTeX](https://retorque.re/zotero-better-bibtex/) Zotero add-on installed.
- In Zotero: **Settings → Advanced → "Allow other applications on this computer to
  communicate with Zotero"** enabled. This exposes the local JSON-RPC endpoint the
  plugin talks to (`http://127.0.0.1:23119` by default) — nothing leaves your machine.

## Usage

- **Command: "Zotero Sync: Insert/Open item"** — opens a fuzzy search over your
  Zotero library. Pick an item and its file is created (or opened, if it already
  exists) at `<notes folder>/<citekey>.md`.
- **Command: "Zotero Sync: Sync all items now"** — manually refresh every tracked
  file immediately.
- Otherwise, tracked files refresh automatically every N minutes (default 5,
  configurable in settings, 0 disables auto-sync).

Each generated file looks like:

```markdown
---
citekey: zhangCypressVLSIInspiredPCB2025
title: "Cypress: A VLSI-Inspired PCB"
itemType: conferencePaper
date: 2025-03-01
doi: 10.1234/xyz
url: https://example.com/paper
container: "Proc. Example Conf."
creators:
  - X. Zhang
  - J. Doe
zotero-synced: "2026-08-20T23:40:00.000Z"
---

<!-- zotero-sync:start -->
# Cypress: A VLSI-Inspired PCB

**Creators:** X. Zhang, J. Doe
**DOI:** [10.1234/xyz](https://doi.org/10.1234/xyz)
**URL:** https://example.com/paper

## Notes

### Note 1
Body of your Zotero note, with ==highlighted text== preserved.
<!-- zotero-sync:end -->

## My notes

Anything you write below the sync markers is yours — resync never touches it.
```

Everything between `<!-- zotero-sync:start -->` and `<!-- zotero-sync:end -->` (plus
the frontmatter) is regenerated from Zotero on every sync. Everything after the end
marker is left completely untouched, so you can freely add your own commentary below
it. Files are matched back to Zotero items by the `citekey` frontmatter property, so
renaming or moving a file doesn't break syncing.

## Known limitations

- Only standalone/child notes are synced (not PDF annotations/highlights made in
  Zotero's PDF reader).
- Zotero highlight *colors* aren't preserved — Obsidian's core highlight syntax only
  supports one style, so all highlight colors collapse to `==text==`.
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
