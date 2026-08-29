import { notFound } from "next/navigation"
import Link from "next/link"
import { marked } from "marked"
import ZenAudioPlayer from "@/components/zen-audio-player"
import { getContentEntry, getStaticContentParams } from "@/lib/content"

export function generateStaticParams() {
  return getStaticContentParams("yoga")
}

export default async function YogaPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const entry = getContentEntry("yoga", slug)

  if (!entry) notFound()

  const htmlContent = await marked.parse(entry.content)

  return (
    <main className="min-h-screen py-20 px-6 sm:px-12 selection:bg-primary/10">
      <article className="max-w-2xl mx-auto animate-in fade-in duration-1000 slide-in-from-bottom-4">
        <nav className="mb-16">
          <Link href="/content/yoga" className="text-sm text-muted-foreground hover:text-primary transition-colors tracking-widest">
            ← 归去
          </Link>
        </nav>

        <header className="mb-12 text-center space-y-4">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-widest leading-relaxed text-foreground">
            {entry.title}
          </h1>
          {entry.author && (
            <p className="text-sm text-muted-foreground tracking-[0.3em]">
              {entry.author}
            </p>
          )}
        </header>

        {entry.audioSrc && (
          <ZenAudioPlayer
            src={entry.audioSrc}
            title={entry.title}
            provider={entry.audioProvider}
            voice={entry.audioVoice}
          />
        )}

        <div
          className="prose prose-stone dark:prose-invert max-w-none
                     prose-headings:font-normal prose-headings:tracking-widest prose-headings:text-center
                     prose-p:leading-loose prose-p:tracking-wider prose-p:text-justify
                     prose-a:text-primary hover:prose-a:text-primary/80"
          dangerouslySetInnerHTML={{ __html: htmlContent }}
        />

        <footer className="mt-32 pt-8 border-t border-border/40 text-center">
          <p className="text-xs text-muted-foreground tracking-widest">
            调身，调息，调心；动静之间，照见当下。
          </p>
        </footer>
      </article>
    </main>
  )
}
