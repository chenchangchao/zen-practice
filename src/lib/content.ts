import fs from "fs"
import path from "path"
import matter from "gray-matter"

export type ContentEntry = {
  category: string
  slug: string
  title: string
  author?: string
  audioSrc?: string
  audioProvider?: string
  audioVoice?: string
  audioRate?: string
  content: string
}

const contentRoot = path.join(process.cwd(), "src", "app", "content")

export function getContentRoot() {
  return contentRoot
}

export function getCategoryDir(category: string) {
  return path.join(contentRoot, category, "[slug]")
}

export function getContentMarkdownFiles(category?: string) {
  const roots = category
    ? [getCategoryDir(category)]
    : fs
        .readdirSync(contentRoot, { withFileTypes: true })
        .filter((entry) => entry.isDirectory() && !entry.name.startsWith("["))
        .map((entry) => getCategoryDir(entry.name))

  return roots
    .filter((dir) => fs.existsSync(dir))
    .flatMap((dir) =>
      fs
        .readdirSync(dir)
        .filter((file) => file.endsWith(".md"))
        .map((file) => path.join(dir, file))
    )
    .sort((a, b) => a.localeCompare(b))
}

export function getStaticContentParams(category: string) {
  return getContentMarkdownFiles(category).map((filePath) => ({
    slug: path.basename(filePath, ".md"),
  }))
}

export function getAllContentEntries() {
  return getContentMarkdownFiles().map((filePath) => {
    const relativePath = path.relative(contentRoot, filePath)
    const [category] = relativePath.split(path.sep)
    const slug = path.basename(filePath, ".md")
    const fileContent = fs.readFileSync(filePath, "utf8")
    const { data } = matter(fileContent)

    return {
      category,
      slug,
      title: typeof data.title === "string" ? data.title : slug,
      author: typeof data.author === "string" ? data.author : undefined,
    }
  })
}

export function getContentEntry(category: string, slug: string): ContentEntry | undefined {
  const filePath = path.join(getCategoryDir(category), `${slug}.md`)

  if (!fs.existsSync(filePath)) return undefined

  const fileContent = fs.readFileSync(filePath, "utf8")
  const { data, content } = matter(fileContent)
  const audioSrc =
    typeof data.audio === "string"
      ? data.audio
      : typeof data.audio?.src === "string"
        ? data.audio.src
        : undefined
  const audioProvider = typeof data.audio?.provider === "string" ? data.audio.provider : undefined
  const audioVoice = typeof data.audio?.voice === "string" ? data.audio.voice : undefined
  const audioRate = typeof data.audio?.rate === "string" ? data.audio.rate : undefined

  return {
    category,
    slug,
    title: typeof data.title === "string" ? data.title : slug,
    author: typeof data.author === "string" ? data.author : undefined,
    audioSrc: audioSrc || undefined,
    audioProvider,
    audioVoice,
    audioRate,
    content,
  }
}
