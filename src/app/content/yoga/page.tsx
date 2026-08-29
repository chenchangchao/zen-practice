import fs from "fs"
import path from "path"
import Link from "next/link"
import matter from "gray-matter"
import { getContentMarkdownFiles } from "@/lib/content"

type YogaEntry = {
  slug: string
  title: string
  author?: string
  summary?: string
}

function getYogaEntries(): YogaEntry[] {
  return getContentMarkdownFiles("yoga").map((filePath) => {
    const fileContent = fs.readFileSync(filePath, "utf8")
    const { data } = matter(fileContent)

    return {
      slug: path.basename(filePath, ".md"),
      title: typeof data.title === "string" ? data.title : path.basename(filePath, ".md"),
      author: typeof data.author === "string" ? data.author : undefined,
      summary: typeof data.summary === "string" ? data.summary : undefined,
    }
  })
}

export default function YogaIndexPage() {
  const entries = getYogaEntries()

  return (
    <main className="min-h-screen py-20 px-6 sm:px-12 selection:bg-primary/10">
      <div className="max-w-2xl mx-auto animate-in fade-in duration-1000 slide-in-from-bottom-4">
        <nav className="mb-16">
          <Link href="/content" className="text-sm text-muted-foreground hover:text-primary transition-colors tracking-widest">
            ← 归去
          </Link>
        </nav>

        <header className="mb-12 text-center space-y-4">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-widest leading-relaxed text-foreground">
            瑜伽与冥想
          </h1>
          <p className="text-sm text-muted-foreground tracking-[0.3em]">
            由身入心，缓缓安住
          </p>
        </header>

        <div className="divide-y divide-border/40">
          {entries.map((entry) => (
            <Link
              key={entry.slug}
              href={`/content/yoga/${entry.slug}`}
              className="block py-6 transition-colors hover:text-primary"
            >
              <span className="text-xs text-muted-foreground tracking-[0.25em]">
                瑜伽
              </span>
              <h2 className="mt-2 text-xl font-medium tracking-widest leading-relaxed">
                {entry.title}
              </h2>
              {entry.summary && (
                <p className="mt-3 text-sm leading-7 text-muted-foreground tracking-wider">
                  {entry.summary}
                </p>
              )}
              {entry.author && (
                <p className="mt-2 text-sm text-muted-foreground tracking-widest">
                  {entry.author}
                </p>
              )}
            </Link>
          ))}
        </div>
      </div>
    </main>
  )
}
