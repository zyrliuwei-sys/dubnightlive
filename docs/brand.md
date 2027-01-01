# DubNightLive 品牌视觉

总览图：[brand/brand-board.png](brand/brand-board.png)

## 一句话

深夜的配音棚：整屏群青蓝，银幕白的字和按钮，彩色只留给两个声音。

## 标志

| 文件                                                  | 用途                        |
| ----------------------------------------------------- | --------------------------- |
| `public/logo.svg`                                     | 图形标志、网站图标          |
| `public/apple-touch-icon.png`、`public/icon-512.png`  | 手机桌面图标、平台头像      |
| `docs/brand/lockup-light.svg` / `lockup-dark.svg`     | 图形加文字，深色底 / 浅色底 |
| `docs/brand/wordmark-light.svg` / `wordmark-dark.svg` | 纯文字，深色底 / 浅色底     |
| `public/imgs/share-card.jpg`                          | 社交分享图 1200×630         |

图形是放大的台词条：一句将要说的、一句正在说的，中间是它们穿过的白线。
SVG 已转曲，不需要装字体。不要改色、拉伸，也不要压在复杂画面上。

## 颜色

变量在 `src/styles/globals.css`，深色是默认模式。

| 名称    | 变量（深色）                | 值                     | 用在          |
| ------- | --------------------------- | ---------------------- | ------------- |
| Night   | `--background`              | oklch(0.255 0.105 266) | 页面底色      |
| Curtain | `--secondary`               | oklch(0.36 0.12 265)   | 面板、页脚    |
| Film    | `--band`                    | oklch(0.175 0.065 267) | 台词条底色    |
| Screen  | `--primary`、`--foreground` | oklch(0.975 0.01 258)  | 文字、主按钮  |
| Voice A | `--role-a`                  | oklch(0.84 0.145 80)   | 角色 A 的台词 |
| Voice B | `--role-b`                  | oklch(0.83 0.095 2)    | 角色 B 的台词 |

黄和粉只用于台词条样式，不用于按钮和链接。浅色模式用淡蓝底、群青字和群青按钮。

## 字体

- **标题 Anybody**：字宽可在 50% 到 150% 之间变化。规则来自配音棚的台词条：这个词要念多久，就有多宽。用 `PacedText` 组件，每页只在一个标题里混用字宽。
- **正文 Figtree**：字宽不变。

## 版式

- 面板和按钮圆角 8 px，台词条 4 px。
- 动效只有首页标题逐词点亮；系统开启“减少动态效果”时不播放。

## 重新生成

`pnpm brand:build` 生成分享图、图标和总览图。改字标时先运行：

```bash
uv run --with fonttools --with brotli scripts/brand/wordmark.py
```
