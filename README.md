# Zen Practice

正念、冥想、修心与持戒主题的 Next.js 应用。主页是一个沉浸式冥想音乐空间，使用本地佛像图片、Canvas 烟雾层和本地纯音乐播放列表。

## Features

- 沉浸式佛像背景与 Canvas 烟雾效果
- 本地音频播放，不把 mp3 导入到 JavaScript bundle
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

音频文件保存在 `public/static/audio/`。当前播放列表使用 18 首音乐，每个标签 3 首，并统一使用英文文件名，便于部署和 URL 编码。

`public/static/audio/*.mp3` 不提交到 Git。部署时需要把本机音频目录同步到服务器上的项目目录；代码只依赖这些固定文件名。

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

## Upload Audio To Server

服务器：

```txt
ubuntu@144.24.19.62
Ubuntu 24.04.4 LTS
```

上传前先在服务器项目目录创建音频目录。下面示例假设项目部署在 `~/zen-practice`：

```bash
ssh -i ~/.ssh/oracle_key ubuntu@144.24.19.62 "mkdir -p ~/zen-practice/public/static/audio"
scp -i ~/.ssh/oracle_key public/static/audio/*.mp3 ubuntu@144.24.19.62:~/zen-practice/public/static/audio/
```

如果只想上传当前播放列表用到的 18 首，可以用：

```bash
scp -i ~/.ssh/oracle_key \
  public/static/audio/morning-528hz-yoga.mp3 \
  public/static/audio/morning-birdsong-renewal.mp3 \
  public/static/audio/morning-positive-energy.mp3 \
  public/static/audio/deep-sleep-30min-calm.mp3 \
  public/static/audio/deep-sleep-soft-rain.mp3 \
  public/static/audio/deep-sleep-rain-cabin.mp3 \
  public/static/audio/singing-bowl-1h-healing.mp3 \
  public/static/audio/tibetan-bowl-chakra-healing.mp3 \
  public/static/audio/flute-and-singing-bowl-yoga.mp3 \
  public/static/audio/shakuhachi-zen-flute.mp3 \
  public/static/audio/himalayan-flute-stillness.mp3 \
  public/static/audio/bamboo-flute-water-meditation.mp3 \
  public/static/audio/guided-body-relaxation-golden-light.mp3 \
  public/static/audio/stress-relief-meditation.mp3 \
  public/static/audio/anxiety-fear-release.mp3 \
  public/static/audio/ancient-persian-inner-peace.mp3 \
  public/static/audio/inner-peace-mantras.mp3 \
  public/static/audio/chinese-classical-mindfulness.mp3 \
  ubuntu@144.24.19.62:~/zen-practice/public/static/audio/
```

如果服务器上的项目目录不同，把 `~/zen-practice` 替换成实际路径即可。

## Media Assets

- Background images: `public/static/images/img1.png`, `public/static/images/img2.png`
- Audio files: `public/static/audio/*.mp3`

## Audio Generation Notes

Some article-reading audio can be generated with Edge TTS:

```bash
python3 -m venv .venv
source .venv/bin/activate
python3 --version
pip install edge-tts
edge-tts --version
```
