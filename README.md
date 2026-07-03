# Zen Practice

正念、冥想、修心与持戒主题的 Next.js 应用。主页是一个沉浸式冥想音乐空间，使用本地佛像图片、Canvas 烟雾层和本地纯音乐播放列表。

## Features

- 沉浸式佛像背景与 Canvas 烟雾效果
- R2 音频播放，不把 mp3 导入到 JavaScript bundle 或 Git 仓库
- 音乐标签筛选、搜索、播放/暂停、中断、重播
- 播放进度、音量、倍速和本次播放时长控制
- 水合后再挂载 `<audio>`，避免浏览器扩展注入导致 hydration mismatch

## Getting Started

```bash
bun install
bun run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

```bash
bun run lint
bun run build
```

## Audio Library

音频文件存储在 Cloudflare R2。当前播放列表使用 18 首音乐，每个标签 3 首，并统一使用英文文件名，便于部署和 URL 编码。

默认音频地址：

```txt
https://zen-media.chenchangchao.com/audio
```

播放器会请求：

```txt
https://zen-media.chenchangchao.com/audio/<file>.mp3
```

如需切换 R2 自定义域名或路径，设置：

```bash
NEXT_PUBLIC_AUDIO_BASE_URL=https://zen-media.chenchangchao.com/audio
```

`public/static/audio/*.mp3` 和 `public/static/audio-compressed/*.mp3` 不提交到 Git。代码只依赖这些固定文件名。

| Tag | Title | File |
| --- | --- | --- |
| 晨间 | 528Hz 早晨冥想 | `morning-528hz-yoga.mp3` |
| 晨间 | 早晨鸟鸣舒心音乐 | `morning-birdsong-renewal.mp3` |
| 晨间 | 天籁轻音乐正能量 | `morning-positive-energy.mp3` |
| 深睡 | 30 分钟深度睡眠 | `deep-sleep-30min-calm.mp3` |
| 深睡 | 轻柔雨声入眠 | `deep-sleep-soft-rain.mp3` |
| 深睡 | 雨夜小屋与壁炉 | `deep-sleep-rain-cabin.mp3` |
| 颂钵 | 1 小时颂钵疗愈 | `singing-bowl-1h-healing.mp3` |
| 颂钵 | 西藏钵音脉轮疗愈 | `tibetan-bowl-chakra-healing.mp3` |
| 颂钵 | 印度长笛与西藏颂钵 | `flute-and-singing-bowl-yoga.mp3` |
| 竹笛 | 日本尺八竹笛冥想 | `shakuhachi-zen-flute.mp3` |
| 竹笛 | 喜马拉雅长笛 | `himalayan-flute-stillness.mp3` |
| 竹笛 | 竹笛声声水波氤氲 | `bamboo-flute-water-meditation.mp3` |
| 疗愈 | 身体放松冥想 | `guided-body-relaxation-golden-light.mp3` |
| 疗愈 | 缓解压力音乐 | `stress-relief-meditation.mp3` |
| 疗愈 | 焦虑与恐惧释放 | `anxiety-fear-release.mp3` |
| 沉思 | 古代波斯内心和平 | `ancient-persian-inner-peace.mp3` |
| 沉思 | 内心深处平静咒语 | `inner-peace-mantras.mp3` |
| 沉思 | 中国古典心灵音乐 | `chinese-classical-mindfulness.mp3` |

## Upload Audio To R2

R2 配置：

```txt
Bucket: zenmedia
Prefix: audio
Public URL: https://zen-media.chenchangchao.com/audio
```

上传压缩后的音频：

```bash
bun scripts/upload-r2-audio.mjs \
  --dir public/static/audio-compressed \
  --bucket zenmedia \
  --prefix audio
```

可先 dry-run：

```bash
bun scripts/upload-r2-audio.mjs --dry-run
```

验证单个对象：

```bash
curl -I https://zen-media.chenchangchao.com/audio/morning-528hz-yoga.mp3
```

## Media Assets

- Background images: `public/static/images/img1.png`, `public/static/images/img2.png`
- Audio files: Cloudflare R2 `zenmedia/audio/*.mp3`

## Audio Generation Notes

Some article-reading audio can be generated with Edge TTS:

```bash
python3 -m venv .venv
source .venv/bin/activate
python3 --version
pip install edge-tts
edge-tts --version
```


## R2 Scripts

```bash
bun scripts/upload-r2-audio.mjs --dry-run
bun scripts/upload-r2-audio.mjs

bun scripts/upload-r2-audio.mjs \
  --dir public/static/audio-compressed \
  --bucket zenmedia \
  --prefix audio

bunx wrangler login
bunx wrangler r2 bucket list
```
