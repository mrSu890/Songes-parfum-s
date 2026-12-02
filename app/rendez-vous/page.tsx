import { Suspense } from "react"
import Navbar from "@/components/Navbar"
import Footer from "@/components/Footer"
import BookingClient from "./BookingClient"
import { PAGES, pageMeta } from "@/lib/seo"

export const metadata = pageMeta(PAGES.appointment)

export default function AppointmentPage() {
  return (
    <>
      <Navbar />
      <Suspense>
        <BookingClient />
      </Suspense>
      <Footer />
    </>
  )
}
