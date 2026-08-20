<div align="center">

# Zotero Sync for Obsidian

**Turn your Zotero library into living Obsidian notes.**

Search Zotero from Obsidian's command palette, get a note per item with real
frontmatter properties, and keep it in sync — highlights, citations, and all —
without ever losing what you write yourself.

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Obsidian](https://img.shields.io/badge/Obsidian-%3E%3D1.4.0-7c3aed.svg)](https://obsidian.md)
[![Better BibTeX](https://img.shields.io/badge/requires-Better%20BibTeX-orange.svg)](https://retorque.re/zotero-better-bibtex/)

</div>

---

## ✨ Features

- 🔎 **Fuzzy search** your entire Zotero library by citekey, title, or author — right from Obsidian.
- 🗂️ **One note per item**, with title, authors, DOI, date, and more as real frontmatter properties (Properties view, Bases, Dataview — all just work).
- 📝 **Notes stay in sync.** Highlighted text becomes `==highlight==`; citations on a highlighted PDF passage become clickable `zotero://` links that open Zotero to the exact page and annotation.
- ✍️ **Your edits are safe.** Write inside a note block, add a whole extra note, or add a section below the sync region — resync never overwrites it.
- 🔄 **Background sync** on an interval you choose, plus ribbon buttons for on-demand insert and force-sync.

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

## What a synced note looks like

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

Files are matched back to Zotero items by the `citekey` frontmatter property, so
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

## License

[MIT](LICENSE)
