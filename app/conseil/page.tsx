import Navbar from "@/components/Navbar"
import Footer from "@/components/Footer"
import QuizClient from "./QuizClient"
import { PAGES, pageMeta } from "@/lib/seo"

export const metadata = pageMeta(PAGES.quiz)

export default function QuizPage() {
  return (
    <>
      <Navbar />
      <QuizClient />
      <Footer />
    </>
  )
}
