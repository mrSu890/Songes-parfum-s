import type { Metadata } from "next"
import Navbar from "@/components/Navbar"
import Footer from "@/components/Footer"
import ManageClient from "./ManageClient"

export const metadata: Metadata = { title: "Mon rendez-vous — Songes parfumés", robots: { index: false, follow: false } }

export default async function ManagePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  return (
    <>
      <Navbar />
      <ManageClient token={token} />
      <Footer />
    </>
  )
}
