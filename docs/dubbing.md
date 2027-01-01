# DubNightLive 配音游戏说明

第一版范围是需求文档的 M0 和 M1：单人模式完整可玩，两个人可以共用一台设备分角色。好友接力（M2）还没有做，页面上也没有相关按钮。

## 启动

```bash
pnpm install
pnpm dev            # http://localhost:3000
pnpm test:dubbing   # 时间轴、素材完整性、WAV 测试
pnpm build
```

麦克风只在 HTTPS 或 localhost 下可用。手机实测要用部署后的 HTTPS 地址，局域网 IP 不行。

## 代码结构

| 模块             | 位置                                                               |
| ---------------- | ------------------------------------------------------------------ |
| 素材清单         | `src/content/clips/*.json`，媒体在 `public/clips/<id>/v<version>/` |
| 素材读取         | `src/features/dubbing/clips.ts`、`media.ts`                        |
| 时间轴和同步校正 | `src/features/dubbing/timeline.ts`                                 |
| 录音             | `src/features/dubbing/recorder.ts`                                 |
| 回放             | `src/features/dubbing/player.ts`                                   |
| 混音、WAV        | `src/features/dubbing/mixer.ts`                                    |
| MP4 导出         | `src/features/dubbing/exporter.ts`                                 |
| 流程状态         | `src/features/dubbing/use-studio.ts`                               |
| 界面             | `src/blocks/dubbing/`                                              |

### 和需求文档不同的地方

- **框架**：沿用现有的 TanStack Start，没有换成 Next.js。
- **导出**：用 Mediabunny，没有用 ffmpeg.wasm。ffmpeg.wasm 核心文件约 32 MB，超过 Cloudflare Workers 单个静态文件 25 MB 的上限，手机下载也慢。处理方式和文档一致：视频流原样复制，只把混音编码成 AAC。浏览器没有原生 AAC 编码器时，自动加载小型 WASM 编码器。

## 素材授权台账

| 素材                     | 来源                                                                                      | 状态                         |
| ------------------------ | ----------------------------------------------------------------------------------------- | ---------------------------- |
| 三段动画画面、封面       | 本项目原创，由 `scripts/clips/scenes.js` 绘制                                             | 可用，上线前请人工看一遍     |
| 分享图、标志、图标       | 本项目原创，由 `scripts/brand/` 生成，字体 Courier Prime 和 Reenie Beanie 为 OFL 开源授权 | 可用                         |
| 三段背景音               | 本项目原创，由 `scripts/clips/build-clips.mjs` 合成                                       | 可用，上线前请人工听一遍     |
| 示范人声（`sample.mp4`） | macOS 系统语音                                                                            | **仅供测试，上线前必须替换** |

替换示范人声：把自己录的或已获授权的 WAV 放到 `scripts/clips/voices/<片段 id>-<台词序号从 0 开始>.wav`，然后运行 `pnpm clips:build`（需要 macOS、Chrome 和 ffmpeg）。12 句全部替换后，把三个清单里的 `assetStatus` 改为 `cleared`，并在上表登记声音来源和授权凭证。

玩家自己录音导出的视频只含画面、背景音和玩家的声音，不含示范人声。

已发布的片段要改画面或时间时，先把清单的 `version` 加 1 再生成，旧版本文件保留。

## 真机验收清单

自动测试用的是桌面 Chrome 无头模式和合成的麦克风信号，**不能代替真机结果**。下面每一格都还没有测：

| 步骤                                                          | iPhone Safari | Android Chrome | macOS Safari | 桌面 Chrome |
| ------------------------------------------------------------- | ------------- | -------------- | ------------ | ----------- |
| T01 看示例、拒绝麦克风、恢复授权                              | 未测          | 未测           | 未测         | 未测        |
| T02 录完整段，回看两角和背景音，麦克风指示灯熄灭              | 未测          | 未测           | 未测         | 未测        |
| T03 片头、片中、片尾声画偏差不超过 150 ms                     | 未测          | 未测           | 未测         | 未测        |
| T04 连续导出三次，MP4 在系统播放器能播，时长偏差不超过 0.2 秒 | 未测          | 未测           | 未测         | 未测        |
| T09 录音中切后台或来电，返回后不自动续录                      | 未测          | 未测           | 未测         | 未测        |
| 系统分享（支持时）                                            | 未测          | 未测           | 未测         | 未测        |
| 蓝牙耳机：延迟能否用 Sync 校正                                | 未测          | 未测           | 未测         | 未测        |

记录时写明设备型号、系统版本、浏览器版本和失败步骤。
