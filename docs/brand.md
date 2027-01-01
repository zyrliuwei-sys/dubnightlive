# DubNightLive 品牌视觉：Rewrite

总览图：[brand/brand-board.png](brand/brand-board.png)

## 一句话

整个网站是一页打字机剧本，有人拿红笔把台词划掉，改成了更好笑的。

## 标志

| 文件                                                  | 用途                        |
| ----------------------------------------------------- | --------------------------- |
| `public/logo.svg`、`public/favicon.svg`               | 图形标志、网站图标          |
| `public/apple-touch-icon.png`、`public/icon-512.png`  | 手机桌面图标、平台头像      |
| `docs/brand/lockup-light.svg` / `lockup-dark.svg`     | 图形加文字，深色底 / 浅色底 |
| `docs/brand/wordmark-light.svg` / `wordmark-dark.svg` | 纯文字，深色底 / 浅色底     |
| `public/imgs/share-card.jpg`                          | 社交分享图 1200×630         |

图形是黑底上一个打字机字母 D，下面一道红笔线。SVG 已转曲，不需要装字体。

## 颜色

变量在 `src/styles/globals.css`。浅色是默认模式。

| 名称   | 变量或值                          | 用在                           |
| ------ | --------------------------------- | ------------------------------ |
| 纸     | `--background` #ffffff            | 页面底色                       |
| 字     | `--ink` #111111                   | 文字、线条、主按钮、黑色板块   |
| 红笔   | `--pen` #d3121d，深色底上 #ff5a62 | 划线、手写字、录音状态、声波   |
| 荧光笔 | `--mark` #ffe45c                  | 第二个角色的台词，以及表格重点 |

角色 A 是白底，角色 B 是黄底。台词底色上的文字固定用 `.paper`，深色模式下也保持黑字。

## 字体

- **Courier Prime**：所有打字的内容。标题用 `font-display`，700 字重，字距收紧。
- **Reenie Beanie**：只给“有人手写的话”，用 `.pen` 或 `PenNote`，永远是红色。不要拿它写说明或按钮。

后台和控制台正文用 Inter，公开页面由 `PageShell` 上的 `.script` 切换成 Courier Prime。

## 版式

- 公开页面用 `PageShell`（`src/components/page-shell.tsx`），大标题用 `TITLE`，大按钮用 `BIG`，左右边距用 `page-x`。
- 红笔的三种用法在 `src/components/pen.tsx`：`PenNote` 批注、`Struck` 划掉、`PenUnderline` 下划线。
- 板块之间是 2px 黑线，图片是 3px 黑框，全部直角，没有阴影。

## 改台词

录音页每句台词旁边有红笔按钮，玩家可以划掉原句写自己的。代码在 `src/features/dubbing/rewrites.ts` 和 `src/blocks/dubbing/script.tsx`。改过的词只存在当前标签页，不上传。

## 重新生成

`pnpm brand:build` 生成分享图、图标和总览图。改标志或字标时先运行：

```bash
uv run --with fonttools --with brotli scripts/brand/wordmark.py
```
