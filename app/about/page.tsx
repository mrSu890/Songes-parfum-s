import { getAboutBlocks } from "@/lib/db/about"
import Navbar from "@/components/Navbar"
import Footer from "@/components/Footer"
import { getLocale } from "next-intl/server"
import Link from "next/link"
import { STORY, STORY_IMAGES } from "@/lib/story"
import { ArchDoor } from "@/components/Brand/Logo"
import { PAGES, pageMeta } from "@/lib/seo"

export const metadata = pageMeta(PAGES.about)

export default async function AboutPage() {
  const locale = await getLocale()
  const s = STORY[locale] ?? STORY.fr
  const blocks = await getAboutBlocks()
  const pad = (n: number) => String(n).padStart(2, "0")
  // cadre en arc (comme les niches de la boutique)
  const arch = { borderRadius: "999px 999px 18px 18px" }

  return (
    <>
      <Navbar />
      <main className="bg-background text-foreground">
        {/* ouverture : portrait dans un arc, titre */}
        <section className="mx-auto max-w-5xl px-6 pb-20 pt-36 sm:pt-44">
          <p className="text-center text-[11px] uppercase tracking-[0.2em] text-foreground/60">{s.eyebrow}</p>
          <h1 className="mx-auto mt-5 max-w-[14em] text-center text-[38px] leading-[1.05] sm:text-[64px]">{s.title}</h1>
          <div className="mx-auto mt-14 aspect-[3/4] w-[72%] max-w-[360px] overflow-hidden" style={arch}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={STORY_IMAGES[0]} alt={s.signature} className="h-full w-full object-cover grayscale" />
          </div>
          <p className="mt-4 text-center text-[11px] uppercase tracking-[0.18em] text-foreground/60">{s.signature}</p>
        </section>

        {/* chapitres */}
        <div className="mx-auto max-w-3xl px-6">
          {s.chapters.map((ch, i) => {
            const img = STORY_IMAGES[i + 1]
            return (
              <section key={ch.title} className="border-t border-foreground/20 py-16 sm:py-24">
                <div className="grid gap-8 sm:grid-cols-[150px_1fr]">
                  <p className="text-[11px] uppercase tracking-[0.18em] text-foreground/60">( {pad(i + 1)} ) {ch.title}</p>
                  <div className="space-y-5 text-[15px] leading-[1.8] sm:text-base">
                    {ch.text.map((t, k) => (
                      <p key={k}>{t}</p>
                    ))}
                  </div>
                </div>
                {img && i < s.chapters.length - 1 && (
                  <div className={`mt-14 aspect-[3/4] w-[58%] max-w-[300px] overflow-hidden ${i % 2 ? "ml-auto" : "sm:ml-[150px]"}`} style={arch}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img} alt="" className="h-full w-full object-cover" />
                  </div>
                )}
              </section>
            )
          })}
        </div>

        {/* la phrase de la fin */}
        <section className="mx-auto max-w-3xl px-6 py-24 text-center sm:py-32">
          <ArchDoor className="mx-auto h-14 w-auto text-foreground/70" />
          <blockquote className="font-serif-title mx-auto mt-10 max-w-[22em] text-[26px] leading-[1.3] sm:text-[36px]">« {s.closing} »</blockquote>
          <p className="mt-6 text-[11px] uppercase tracking-[0.18em] text-foreground/60">{s.signature} · {s.visit}</p>
          <Link href="/rendez-vous" className="mt-12 inline-flex h-12 items-center rounded-full bg-foreground px-8 text-sm text-background">
            {s.book}
          </Link>
        </section>

        {/* blocs ajoutés dans l'admin (Histoire & boutique), s'il y en a */}
        {blocks.length > 0 && (
          <div className="mx-auto max-w-3xl px-6 pb-24">
            {blocks.map((block) => (
              <section key={block.id} className="border-t border-foreground/20 py-16">
                {block.image_url && (
                  <div className="mb-10 aspect-[3/4] w-[58%] max-w-[300px] overflow-hidden" style={arch}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={block.image_url} alt={block.title} className="h-full w-full object-cover" />
                  </div>
                )}
                <h2 className="text-[28px] sm:text-[40px]">{block.title}</h2>
                <div className="mt-6 space-y-4 text-[15px] leading-[1.8]">
                  {block.about_block_paragraphs
                    ?.sort((a, b) => a.order_index - b.order_index)
                    .map((p) => (
                      <p key={p.id}>{p.content}</p>
                    ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </>
  )
}
