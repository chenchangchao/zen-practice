import Link from "next/link"
import { getAllContentEntries } from "@/lib/content"

const categoryLabels: Record<string, string> = {
  sutras: "经典",
  sinology: "国学",
  yoga: "瑜伽",
}

export default function ContentIndexPage() {
  const entries = getAllContentEntries()

  return (
    <main className="min-h-screen py-20 px-6 sm:px-12 selection:bg-primary/10">
      <div className="max-w-2xl mx-auto animate-in fade-in duration-1000 slide-in-from-bottom-4">
        <nav className="mb-16">
          <Link href="/" className="text-sm text-muted-foreground hover:text-primary transition-colors tracking-widest">
            ← 归去
          </Link>
        </nav>

        <header className="mb-12 text-center space-y-4">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-widest leading-relaxed text-foreground">
            清修文稿
          </h1>
          <p className="text-sm text-muted-foreground tracking-[0.3em]">
            闻思修持，随缘翻阅
          </p>
        </header>

        <div className="divide-y divide-border/40">
          {entries.map((entry) => (
            <Link
              key={`${entry.category}/${entry.slug}`}
              href={`/content/${entry.category}/${entry.slug}`}
              className="block py-6 transition-colors hover:text-primary"
            >
              <span className="text-xs text-muted-foreground tracking-[0.25em]">
                {categoryLabels[entry.category] || entry.category}
              </span>
              <h2 className="mt-2 text-xl font-medium tracking-widest leading-relaxed">
                {entry.title}
              </h2>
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
