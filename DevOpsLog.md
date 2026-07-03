

# 静态博客 DevOps 记录：AI 音频朗读方案

本文记录为 `src/app/blog/[slug]` 下的 Markdown 博客增加类似公众号「朗读」能力的方案。最初尝试 Cloudflare Workers AI TTS，但中文长文效果不稳定，并且会返回 WAV 等需要额外处理的格式；最终改为本地使用免费的 `edge-tts` 批量生成 MP3，再作为静态资源发布。

## 1. 最终方案

```txt
文章 Markdown -> 清洗正文 -> edge-tts -> mp3 文件 -> 文章 frontmatter -> 静态播放器
```

选择 Edge TTS 的原因：

- 不需要昂贵的 TTS API。
- 生成结果是 MP3，适合直接作为静态资源发布。
- 声音质量比浏览器 Web Speech API 更稳定。
- 生成动作发生在本地或构建前，不需要把密钥放到浏览器。

## 2. 数据模型

不新增数据库，只在文章 frontmatter 中记录音频信息：

```yaml
audio:
  src: "/static/audio/blog/example.mp3"
  provider: "Edge-TTS"
  voice: "zh-CN-XiaoxiaoNeural"
```

文章页构建时读取 `audio.src`，如果存在就展示播放器；如果不存在，不影响原文章渲染。

## 3. 生成脚本

脚本入口：

```bash
scripts/generate-post-audio.mjs
```

单篇文章：

```bash
bun run generate:post-audio -- <slug> --dry-run
bun run generate:post-audio -- <slug> --force
```

批量刷新所有文章：

```bash
bun run generate:post-audio:all
```

脚本职责：

- 读取 `src/app/blog/[slug]/*.md`
- 使用 `gray-matter` 解析 frontmatter，但不朗读 `title`、`category`、`description` 等文档元信息
- 清理 Markdown 语法、图片、视频、HTML 标签和富媒体符号
- 移除 `链接：...`、`来源：...`、`著作权：...`、裸 URL 等不适合朗读的内容
- 调用 `edge-tts --voice zh-CN-XiaoxiaoNeural --file <txt> --write-media <mp3>`
- 默认输出到 `public/static/audio/blog/<slug>.mp3`
- 自动写回文章 frontmatter

## 4. prebuild 自动刷新

`package.json` 中的 `prebuild` 会尝试批量刷新音频：

```bash
bun run generate:post-audio:all -- --skip-missing-edge
```

刷新策略：

- 如果音频文件不存在，生成。
- 如果 Markdown 比音频新，重新生成。
- 如果音频比 Markdown 新，跳过。
- 如果使用 `--force`，强制重新生成。
- 如果构建环境没有安装 `edge-tts`，使用 `--skip-missing-edge` 跳过，不阻塞 GitHub Actions。

这个设计让本地开发时可以自动刷新音频，同时避免 CI 因缺少 `edge-tts` 失败。

## 5. 安装 Edge TTS

本机需要安装：

```bash
pipx install edge-tts
```

或使用 Python 环境：

```bash
pip install edge-tts
```

确认可用：

```bash
edge-tts --voice zh-CN-XiaoxiaoNeural -f text.txt --write-media test.mp3
```

## 6. 存储策略

当前默认输出到：

```txt
public/static/audio/blog/
```

优点：

- 实现简单。
- 不需要额外数据库。
- 不需要 R2 或 Supabase Storage。
- 静态导出后直接随主站发布。

注意：

- 音频会进入 Git 仓库，文章很多时仓库体积会增长。
- 后续如果音频数量变多，可以迁移到 Cloudflare R2，并让 frontmatter 指向 `audio.chenchangchao.com`。

## 7. 与现有部署的关系

音频朗读不改变现有部署边界：

```txt
主站：GitHub Actions -> chenchangchao-cfpages
评论 API：Wrangler -> chenchangchao-comments-api
音频生成：本地 edge-tts 或 prebuild
音频存储：public/static/audio，后续可迁移 R2
```

注意：

- 不要把 TTS 改成浏览器直接调用第三方 API。
- 不要把本地试验用的 `text.txt`、`text2.txt`、根目录测试 MP3 提交到仓库。
- 迁移到 R2 后，不再提交 `public/static/audio/blog/*.mp3`，只提交文章 frontmatter 中的远程音频 URL。

## 8. 后续优化方向

- 支持自定义不同文章的 voice。
- 支持 R2 自动上传，避免音频撑大 Git 仓库。
- 支持 `/admin/audio` 页面选择文章后一键生成音频。
- 支持更细的文本清洗规则，例如跳过版权声明、外部引用和广告语。

# 静态博客 DevOps 记录：文章朗读音频迁移到 Cloudflare R2

## 1. 背景

文章朗读功能最初把音频输出到：

```txt
public/static/audio/blog/
```

这个方案实现简单，但随着文章数量增加，MP3 会持续撑大 Git 仓库。音频属于大体积二进制对象，不适合长期放在源码仓库里。

最终选择：

```txt
Markdown 文章 -> Edge TTS 生成 MP3 -> 上传 Cloudflare R2 -> frontmatter 写入 R2 公网 URL
```

这样 Git 仓库只保存 Markdown 和音频 URL，音频文件由 R2 承载。

## 2. R2 存储边界

推荐约定：

```txt
R2 Bucket: audiobucket
Public Domain: https://audio.chenchangchao.com
Object Prefix: blog/
Object Example: blog/reading-note-time-management.mp3
```

文章 frontmatter 写成：

```yaml
audio:
  src: "https://audio.chenchangchao.com/blog/reading-note-time-management.mp3"
  provider: "Edge-TTS"
  voice: "zh-CN-XiaoxiaoNeural"
```

不需要额外数据库。Supabase 或 PostgreSQL 只适合存评论、点赞、播放统计等结构化数据，不适合直接存放音频二进制文件。

## 3. Cloudflare 操作步骤

创建 R2 bucket：

```bash
bunx wrangler r2 bucket create audiobucket
```

在 Cloudflare Dashboard 中给 R2 bucket 绑定自定义域名：

```txt
audio.chenchangchao.com
```

绑定后确认域名可以公开访问 R2 对象。音频是公开资源，不需要鉴权。

## 4. 本地环境变量

本机生成和上传音频前设置：

```bash
export R2_AUDIO_BUCKET=audiobucket
export R2_AUDIO_PUBLIC_URL=https://audio.chenchangchao.com
export R2_AUDIO_PREFIX=blog
```

如果只生成某一篇：

```bash
bun run generate:post-audio:r2 -- reading-note-time-management --force
```

如果批量刷新所有文章：

```bash
bun run generate:post-audio:r2:all -- --force
```

脚本行为：

- 清理 Markdown，移除 frontmatter、链接、图片、视频、HTML 标签和富媒体符号。
- 使用 `edge-tts` 生成 MP3。
- 临时音频写入 `.cache/audio/blog/`。
- 使用 Wrangler 上传到远程 R2。
- 把文章 frontmatter 的 `audio.src` 改成 R2 公网 URL。

关键踩坑：

- `wrangler r2 object put` 必须显式带 `--remote`。
- 如果没有 `--remote`，Wrangler 可能操作本地模拟 R2，脚本看似上传成功，但 `https://audio.chenchangchao.com/...` 会返回 404。
- 浏览器播放器遇到这个 404 HTML 页面时，会报 `NotSupportedError: The element has no supported sources`。

检查方法：

```bash
curl -I https://audio.chenchangchao.com/blog/reading-note-time-management.mp3
```

正常结果应该是：

```txt
HTTP/2 200
content-type: audio/mpeg
```

如果仍然是 404，先重新执行远程上传；如果刚刚访问过 404，Cloudflare 可能短暂缓存错误结果，可以在 Cloudflare 中清理 `audio.chenchangchao.com` 对应路径缓存后再测。

## 5. R2 上传 403 权限问题

如果执行：

```bash
bun run generate:post-audio:r2:all -- --force
```

出现：

```txt
Failed to fetch /accounts/.../r2/buckets/.../objects/... - 403: Forbidden
Authentication error
It looks like you are authenticating Wrangler via a custom API token set in an environment variable.
```

说明脚本已经在访问远程 R2，但当前 shell 里的 `CLOUDFLARE_API_TOKEN` 权限不足。

常见原因：

- 这个 token 之前只用于部署 Worker Static Assets，只有 Workers 相关权限。
- R2 写入需要额外的 R2 Edit 权限。
- 如果 shell 中设置了 `CLOUDFLARE_API_TOKEN`，Wrangler 会优先使用它，`wrangler login` 的 OAuth 登录不会生效。

修复方式二选一：

```bash
# 方式 A：临时取消 token，改用 wrangler login
unset CLOUDFLARE_API_TOKEN
bunx wrangler login
```

然后重新上传。

或者创建新的 Cloudflare API Token，并至少包含：

```txt
Account - Workers R2 Storage - Edit
Account - Account Settings - Read
```

同时建议显式设置：

```bash
export CLOUDFLARE_ACCOUNT_ID=<your-account-id>
```

再执行 R2 上传。

## 6. R2 bucket 名称不一致

如果执行远程上传时出现：

```txt
The specified bucket does not exist.
```

说明 `R2_AUDIO_BUCKET` 和 Cloudflare Dashboard 里的真实 bucket 名不一致。

本次实际 bucket 名为：

```txt
audiobucket
```

所以应设置：

```bash
export R2_AUDIO_BUCKET=audiobucket
```

注意：

- `audio.chenchangchao.com` 需要绑定到 `audiobucket`。
- `blog/xxx.mp3` 不需要手动创建文件夹，R2 会把 `blog/` 当作对象 key 前缀。
- 如果脚本显示上传成功，但 Dashboard 中对象仍为空，优先检查是否误用了本地 R2、错误 bucket 名或错误 Cloudflare 账号。

## 7. Git 仓库策略

`.gitignore` 中忽略：

```txt
/.cache/
/public/static/audio/
/.wrangler/
```

原则：

- 不提交生成出来的 MP3。
- 不提交 `.wrangler/`，它只是 Wrangler/Miniflare 的本地模拟状态。
- 只提交文章 Markdown 中的 `audio.src` 远程地址。
- 如果之前已经提交过音频文件，需要从 Git 跟踪中移除，但不要删除 R2 上的正式音频。

## 8. 与 GitHub Actions 的关系

主站部署仍保持：

```txt
GitHub main -> GitHub Actions -> next build -> wrangler deploy -> Cloudflare Workers Static Assets
```

R2 音频上传接入 `prebuild`，但设置为“缺依赖就跳过”的安全模式：

```bash
bun run generate:post-audio:r2:all -- --skip-missing-edge --skip-missing-r2
```

这意味着：

- 本机或 CI 没有安装 `edge-tts` 时，跳过音频生成。
- 没有配置 `R2_AUDIO_BUCKET` 或 `R2_AUDIO_PUBLIC_URL` 时，跳过 R2 上传。
- 配置齐全时，会在构建前刷新远程音频并写回 frontmatter。

这个设计避免每次普通构建都因为缺少音频工具或 R2 凭据失败。仍然建议把正式音频刷新作为一个有意识的操作，因为：

- GitHub Actions 环境默认没有 `edge-tts`。
- R2 上传需要 Cloudflare 凭据。
- 音频生成是有副作用的生产操作，不应该每次普通构建都自动改远程对象。

推荐节奏：

```txt
写文章 -> 本地生成并上传 R2 -> 检查播放器 -> 提交 Markdown frontmatter -> GitHub Actions 部署主站
```

后续如果文章数量更多，可以单独增加一个手动触发的 GitHub Actions workflow，只负责安装 `edge-tts` 并上传 R2。
