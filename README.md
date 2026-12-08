# dsh-phrase

[English](README.md) · [简体中文](README.zh-CN.md)

[![version](https://img.shields.io/badge/version-0.3.0-4d6bfe)](./package.json) [![dsh](https://img.shields.io/badge/dsh-%E2%89%A5%200.2.2--rc.1-4d6bfe)](./package.json) [![license](https://img.shields.io/badge/license-MIT-green)](./LICENSE)

> Save the lines you type all day, then put one in the composer with a click.

dsh-phrase adds a **Phrases** chip to the DeepSeek Harness composer tool row. Click it, pick a saved line, and it lands at the caret without disturbing the draft, references or attachments you already have. A right-sidebar panel handles add, edit and delete, and the list is ordered by what you actually use.

![The Phrases chip in the composer tool row, with its dropdown open](docs/images/composer.png)

*The Phrases chip sits in the composer tool row; the dropdown opens from it and adds the chosen line at the caret.*

## Features

- **One chip in the composer tool row.** It sits right after the permission control, on the New Session page and in a running Session alike. Click it and the saved list opens in place; pick a line to insert it, or choose **Manage** to open the panel.
- **A right-sidebar Phrases tab.** Add, edit and delete lines in one place, with a live count and a **Refresh** that re-reads the Host store.
- **Insertion keeps your draft.** The phrase goes in at the caret through the conversation's own insertion API, so text you were already typing, reference chips and attachments stay untouched. If the editor refuses (it is locked, or the draft moved), the line is appended to the draft and the panel says so instead of failing silently.
- **Keyboard reachable.** Open the dropdown from the keyboard and focus moves into the list; Arrow, Home and End move through it, and Escape closes it and returns you to the chip. Opening with the pointer deliberately leaves the caret in the composer.
- **Ordered by what you use.** The list leads with your most-used lines and breaks ties by the most recent use, so the line you reach for every day stays on top. The save order is kept on disk, so a line you stop using is never lost — it just moves down.
- **Your data stays local.** The list lives on the Host in `<DSH_HOME>/dsh-phrase.json`, survives DSH restarts, does not depend on the browser origin, and can be edited by hand. The plugin registers no model tools: nothing leaves the machine until you insert a line and send it.
- **Bilingual UI.** English and 中文 follow the GUI language (Settings → General → Language).

## Install

The plugin is not on the public npm registry yet, so install it from a checkout: open **Plugins → Add plugin** in DSH and enter the checkout's absolute path (or pick the directory). Once it is published, the one-liner will be:

```bash
dsh plugin add dsh-phrase
```

Requires DSH `>= 0.2.2-rc.1`. After installing, refresh the page (or restart DSH) so the browser half loads.

## Usage

1. Click the **Phrases** chip in the composer tool row. Pick a line — it lands at the caret. **Manage** in the dropdown opens the side panel.
2. In the panel, type a line in the box at the top and press **Save**.
3. Click a saved line (or its **Insert** button) to drop it into the current Session's composer.
4. **Edit** rewrites a line in place; **Delete** asks once before removing it.

## Configuration

There are no settings to tune — the useful knobs are the storage location and the fixed limits.

- **Store.** `<DSH_HOME>/dsh-phrase.json`, default `~/.dsh/dsh-phrase.json`. Set `DSH_HOME` to move it with the rest of the Harness data.
- **Limits.** 100 lines, 300 characters each. Empty, oversized and duplicate lines are refused. These are fixed bounds, not settings.
- **Where it appears.** The chip and the panel both need a Session; a window with no Session renders no chip, and the panel shows a hint instead of inserting. The host hides the composer tool row while the activity panel is expanded, but the right-sidebar tab stays reachable.

The Host half serves the list over two routes, for scripts and for anything that wants to read it directly:

| Route                  | Purpose                                                                                  |
| ---------------------- | ---------------------------------------------------------------------------------------- |
| `GET /api/dsh-phrase`  | `{ phrases: [{ id, text, createdAt }] }`, in display order.                               |
| `POST /api/dsh-phrase` | `{ action: "add" \| "update" \| "delete" \| "use", id?, text? }` → the updated list.      |

A phrase that has been inserted carries `useCount` and `lastUsedAt` beside its text. The file itself keeps the save order, and reading never rewrites it. Counting a use is what `"use"` does; it fires after a successful insertion, and a failed counter never blocks the insertion.

Writes need `content-type: application/json` and an `x-dsh-phrase-write: 1` header — both force a CORS preflight this server never answers — and a foreign `Origin` is refused. Writes are serialized and atomic (temp file + rename), so two browser tabs cannot lose an edit. A corrupt store returns `store_corrupt` with its path instead of being treated as an empty list.

## Screenshots

The panel and the dropdown, in both UI languages:

| English | 中文 |
|---|---|
| ![The Phrases panel in English](docs/images/panel-en.png) | ![口头禅面板](docs/images/panel-zh.png) |
| ![The phrase dropdown in English](docs/images/menu-en.png) | ![口头禅下拉](docs/images/menu-zh.png) |

## Development

```bash
node --test test/*.test.js
```

Layout: `index.js` (Host routes), `src/store.js` (pure shape and validation), `client.js` (the panel, the composer chip, the dropdown and insertion), `cordis.patch.yml` (the bundle row), `locale/` (Plugin Manager metadata), `docs/DETAIL.md` (the detail page).

## Changelog

### 0.3.0 — 2026-11-20

- **The list is ordered by usage:** most-used first, then most recently used, then the oldest saved. Picking a line from the panel or the dropdown counts as one use, and the panel reorders as soon as the phrase lands in the composer.
- **Usage lives in the store**, next to the phrase (`useCount`, `lastUsedAt`, both optional), so the order survives a restart; the file still keeps the save order and reading never rewrites it.
- The Host answers `/api/dsh-phrase` in display order for reads and writes alike, and gains a `use` action; the plugin-manager description and the detail page document the order.

### 0.2.0 — 2026-11-20

- **The chip moved to the composer tool row** (`conversation.input.left`, right after the permission control) and now opens the saved list as a dropdown instead of switching to the side panel; the New Session page and a running Session share that one seat.
- **The dropdown renders in the shell overlay**, so no composer or page container can clip it; it flips above the chip when the row sits low on screen and caps its own list height.
- **Insertion from the dropdown** lands at the caret and keeps the composer focused; **Manage** is the only path to the side panel now.
- **Keyboard support**: open from the keyboard to focus the list, move with Arrow / Home / End, Escape to close.

### 0.1.0 — 2026-11-19

- First release: a right-sidebar **Phrases** panel with add / edit / delete, click-to-insert at the caret, a refresh control and a live count.
- Host-side JSON store with atomic, serialized writes and the two `/api/dsh-phrase` routes.
- Bilingual UI (English / 中文) and Plugin Manager metadata.

## License

MIT © wayblink
