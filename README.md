# dsh-phrase

Canned phrases for DeepSeek Harness — save the lines you type often, then drop one into the composer with a single click.

[![version](https://img.shields.io/badge/version-0.3.0-4d6bfe)](./package.json)
[![dsh](https://img.shields.io/badge/dsh-%E2%89%A5%200.2.2--rc.1-4d6bfe)](./package.json)
[![license](https://img.shields.io/badge/license-MIT-green)](./LICENSE)

**Phrases panel** — add, edit and delete in one place:

| English | 中文 |
|---|---|
| ![The Phrases panel in English](docs/images/panel-en.png) | ![口头禅面板](docs/images/panel-zh.png) |

**Composer dropdown** — one click to insert, one link to the panel:

| English | 中文 |
|---|---|
| ![The phrase dropdown in English](docs/images/menu-en.png) | ![口头禅下拉](docs/images/menu-zh.png) |

*Both views come from the plugin's own component; the panel follows the GUI language.*

[中文说明](#中文说明)

## What it does

- **One chip in the composer tool row** — right after the permission control, in a New Session and in a running Session alike. Click it and the saved list opens in place: pick a line and it lands in the composer at the caret, or hit **Manage** to open the panel.
- **A right-Sidebar "Phrases" tab** to add, edit and delete lines, with a live count and a **Refresh** that re-reads the Host store.
- **Insertion keeps your draft** — the phrase goes in at the caret through the conversation's own insertion API, so text you were already typing, reference chips and attachments stay untouched. If the editor refuses (locked, or the draft moved), the line is appended to the draft and the panel says so instead of failing silently.
- **Keyboard reachable** — the dropdown opens from the keyboard, takes focus, moves with Arrow / Home / End, and Escape closes it and returns you to the chip. A pointer open deliberately leaves the caret in the composer.
- **Ordered by what you actually use** — the list leads with your most-used lines and breaks ties by the most recent use, so the line you reach for every day stays on top. Saving order is kept on disk, so nothing is lost if you stop using one.
- **Your data stays yours** — the list lives on the Host in `<DSH_HOME>/dsh-phrase.json`, survives DSH restarts, is independent of the browser origin, and can be edited by hand. The plugin registers no model tools: nothing is sent anywhere until you insert a line and press send.
- **Bilingual UI** — English and 中文 follow the GUI language (Settings → General → Language).

## Install

```bash
dsh plugin add dsh-phrase
```

Or open **Plugins → Add plugin** and enter `dsh-phrase`; from a checkout, pass the directory path instead. Requires DSH `>= 0.2.2-rc.1`. After installing, refresh the page (or restart DSH) so the browser half loads.

## Usage

1. Click the **Phrases** chip in the composer tool row. Pick a line — it lands at the caret. The dropdown's **Manage** opens the side panel.
2. In the panel, type a line in the box at the top and press **Save**.
3. Click a saved line (or its **Insert** button) to drop it into the current Session's composer.
4. **Edit** rewrites a line in place; **Delete** asks once before removing it.

## Storage and API

The list lives in `<DSH_HOME>/dsh-phrase.json` (default `~/.dsh/dsh-phrase.json`). The Host half serves it over two routes:

| Route | Purpose |
|---|---|
| `GET /api/dsh-phrase` | `{ phrases: [{ id, text, createdAt }] }` |
| `POST /api/dsh-phrase` | `{ action: "add" \| "update" \| "delete" \| "use", id?, text? }` → the updated list, in display order |

A phrase that has been inserted carries `useCount` and `lastUsedAt` next to its text; the two routes always answer in display order (most used first, then most recently used, then oldest saved), while the file keeps the saving order. Counting a use is what `"use"` does, and it is fired after a successful insertion — a counter that fails never blocks the insertion.

A write needs `content-type: application/json` and an `x-dsh-phrase-write: 1` header — both force a CORS preflight this server never answers — and a foreign `Origin` is refused. Writes are serialized and atomic (temp file + rename), so two browser tabs cannot lose an edit. A corrupt store is reported with `store_corrupt` and its path instead of being treated as an empty list.

## Limits

- 100 lines, 300 characters each; empty, oversized and duplicate lines are refused. These are fixed bounds, not settings.
- The chip and the panel both need a Session; the panel only shows a hint when there is none.
- The composer tool row is hidden while the host's activity panel is expanded; the right-Sidebar tab stays reachable.

## Development

```bash
node --test test/*.test.js
```

Layout: `index.js` (Host routes), `src/store.js` (pure shape and validation), `client.js` (the panel, the composer chip, the dropdown and insertion), `cordis.patch.yml` (the bundle row), `locale/` (Plugin Manager metadata), `docs/DETAIL.md` (the detail page).

## Changelog

### 0.3.0 — 2026-11-20

- **The list is ordered by usage**: most-used first, then most recently used, then the oldest saved. Picking a line from the panel or the dropdown counts as one use, and the panel reorders as soon as the phrase lands in the composer.
- **Usage lives in the store**, next to the phrase (`useCount`, `lastUsedAt`, both optional), so the order survives a restart; the file still keeps the saving order and reading never rewrites it.
- The Host answers `/api/dsh-phrase` in display order for reads and writes alike, and gains a `use` action; the plugin-manager description and the detail page document the order.

### 0.2.0 — 2026-11-20

- **The chip moved to the composer tool row** (`conversation.input.left`, right after the permission control) and now opens the saved list as a dropdown instead of switching to the side panel; the New Session page and a running Session share that one seat.
- **The dropdown renders in the shell overlay**, so no composer or page container can clip it; it flips above the chip when the row sits low on screen and caps its own list height.
- **Insertion from the dropdown** lands at the caret and keeps the composer focused; **Manage** is the only path to the side panel now.
- **Keyboard support**: open from the keyboard to focus the list, move with Arrow / Home / End, Escape to close.

### 0.1.0 — 2026-11-19

- First release: a right-Sidebar **Phrases** panel with add / edit / delete, click-to-insert at the caret, a refresh control and a live count.
- Host-side JSON store with atomic, serialized writes and the two `/api/dsh-phrase` routes.
- Bilingual UI (English / 中文) and Plugin Manager metadata.

## License

MIT © wayblink

---

## 中文说明

**dsh-phrase** 是 DeepSeek Harness 的口头禅插件：把常说的话存起来，在输入框工具行点一下，选中的那句就插到当前会话的输入框里。

- **输入框工具行上的一个 chip**：在权限控件右边，新会话页和已有会话都在同一位置。点开是保存的列表，选一句直接插入输入框；下拉里的「管理」打开右侧面板。
- **右侧「口头禅」面板**：新增、编辑、删除，显示条数，**刷新** 可重新读取 Host 上的列表。
- **插入不动你的草稿**：走会话自己的插入接口，插在光标处，正在打的字、引用块和附件都保留；编辑器拒绝时（锁定或草稿版本变化）退化为追加到草稿末尾并给出提示，不会静默失败。
- **键盘可用**：键盘打开时焦点进入列表，Arrow / Home / End 移动，Escape 关闭并把焦点还给 chip；鼠标打开时则刻意不抢焦点，好让光标留在输入框里。
- **按使用频率排序**：常用的排前面，次数相同则最近用过的在前，你每天都会点的那句一直在最上面；文件里仍保留保存顺序，某句不再用也不会丢。
- **数据在自己机器上**：列表存在 `<DSH_HOME>/dsh-phrase.json`，重启 DSH 不丢，与浏览器域无关，也可以直接编辑文件。插件不注册任何模型工具，不插入不发送就什么都不外传。
- **中英文界面**跟随 DSH 的语言设置（设置 → 通用 → 语言）。

### 安装

```bash
dsh plugin add dsh-phrase
```

也可以在「插件 → 添加插件」里输入 `dsh-phrase`；从本地仓库安装则填该目录的绝对路径。需要 DSH `>= 0.2.2-rc.1`，装完刷新页面（或重启 DSH）让浏览器端加载。

### 用法

1. 点输入框工具行里的「口头禅」chip，选一句即插入到光标处；下拉里的「管理」打开右侧面板。
2. 面板顶部输入一句话，点「保存」。
3. 点句子本身或它的「插入」按钮，写进当前会话的输入框。
4. 「编辑」原地改文字；「删除」需要再点一次确认。

### 存储与接口

列表存放在 `<DSH_HOME>/dsh-phrase.json`（默认 `~/.dsh/dsh-phrase.json`），由 Host 端的两个路由提供读写：

| 路由 | 作用 |
|---|---|
| `GET /api/dsh-phrase` | `{ phrases: [{ id, text, createdAt }] }` |
| `POST /api/dsh-phrase` | `{ action: "add" \| "update" \| "delete" \| "use", id?, text? }` → 更新后的列表（按显示顺序） |

插入过的句子会多带 `useCount` 与 `lastUsedAt` 两个字段；两个路由返回的都是显示顺序（常用在前，其次最近使用，最后按保存时间），文件本身仍保存保存顺序。计数就是 `"use"` 动作，在插入成功之后触发，计数失败绝不阻塞插入。

写请求要求 `content-type: application/json` 与 `x-dsh-phrase-write: 1` 头（都会触发本服务不响应的 CORS 预检），并拒绝 Origin 与 Host 不一致的请求。写入串行且原子（临时文件 + rename），两个标签页同时改也不会丢；文件损坏时返回 `store_corrupt` 并给出路径，不会静默当成空列表。

### 限制

- 最多 100 条、每条 300 字；空内容、超长和重复内容会被拒绝。这是固定上限，不提供设置项。
- chip 和面板都需要会话；没有会话时面板只提示、不插入。
- 宿主展开活动面板（activity）时会隐藏输入框工具行，此时改用右侧栏面板。

### 开发

```bash
node --test test/*.test.js
```

代码结构：`index.js`（Host 路由）、`src/store.js`（纯数据形状与校验）、`client.js`（面板、chip、下拉与插入）、`cordis.patch.yml`（bundle 行）、`locale/`（插件管理页元数据）、`docs/DETAIL.md`（详情页）。

### 变更记录

#### 0.3.0 — 2026-11-20

- **列表按使用频率排序**：常用在前，其次最近使用，最后按保存时间。从面板或下拉里点一句就算一次使用，句子落进输入框后面板立刻重排。
- **使用统计存在存储里**，与句子并排（`useCount`、`lastUsedAt`，都可缺省），重启不丢；文件本身仍保持保存顺序，读取不会改写文件。
- Host 端读和写都按显示顺序返回，并新增 `use` 动作；插件管理页描述与详情页同步说明该排序。

#### 0.2.0 — 2026-11-20

- **chip 移到输入框工具行**（`conversation.input.left`，权限控件右侧），点开是保存列表的下拉，不再直接跳右侧面板；新会话页与已有会话共用这一个位置。
- **下拉渲染在 shell overlay 里**，不会被输入框或页面容器裁掉；工具行靠下时自动翻到 chip 上方，并限制自身列表高度。
- **从下拉插入**落在光标处且保持输入框焦点；「管理」成为进入右侧面板的唯一入口。
- **键盘支持**：键盘打开时焦点进列表，Arrow / Home / End 移动，Escape 关闭。

#### 0.1.0 — 2026-11-19

- 首个版本：右侧「口头禅」面板，支持新增 / 编辑 / 删除、点击插入到光标处、刷新与条数显示。
- Host 端 JSON 存储（原子、串行写入）与两个 `/api/dsh-phrase` 路由。
- 中英文双语界面与插件管理页元数据。
