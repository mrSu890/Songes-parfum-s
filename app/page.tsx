import Navbar from "@/components/Navbar";
import type { Metadata } from "next";
import { homeCopy, SITE } from "@/lib/seo";
import { getLocale } from "next-intl/server";

/* ====================================================================
   ACCUEIL : le site s'ouvre sur le logo plein (la porte).
   On pousse la porte de gauche → elle recouvre l'écran → le menu.
   ==================================================================== */

export async function generateMetadata(): Promise<Metadata> {
  const { title, description } = homeCopy(await getLocale());
  return { title, description, alternates: { canonical: SITE } };
}

export default function Home() {
  return (
    <main className="h-[100svh] overflow-hidden bg-background">
      <h1 className="sr-only">Songes Parfumés — parfumerie de niche, Place du Châtelain, Ixelles</h1>
      <Navbar home />
    </main>
  );
}
