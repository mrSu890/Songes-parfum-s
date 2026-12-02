"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { useLocale, useTranslations } from "next-intl"
import { CalendarDays, Heart, LogOut, Pencil, X } from "lucide-react"
import type { ProfileData } from "@/lib/profile"
import UserWishlist from "./UserWishlist"
import UserAppointments from "./UserAppointments"

/* ====================================================================
   ESPACE CLIENT
   Bonjour {prénom} · Liste à essayer · Mes rendez-vous · Modifier mes infos
   ==================================================================== */

type TabId = "try" | "appointments"

const COPY: Record<string, {
  hello: (n: string) => string
  space: string
  tabs: Record<TabId, string>
  edit: string
  firstName: string
  lastName: string
  phone: string
  save: string
  saving: string
  saved: string
  cancel: string
  book: string
  quiz: string
}> = {
  fr: {
    hello: (n) => `Bonjour ${n}`,
    space: "Mon compte",
    tabs: { try: "À essayer", appointments: "Mes rendez-vous" },
    edit: "Modifier mes informations",
    firstName: "Prénom",
    lastName: "Nom",
    phone: "Téléphone",
    save: "Enregistrer",
    saving: "Enregistrement…",
    saved: "Enregistré",
    cancel: "Annuler",
    book: "Prendre rendez-vous",
    quiz: "Trouver mon parfum",
  },
  nl: {
    hello: (n) => `Hallo ${n}`,
    space: "Mijn account",
    tabs: { try: "Om te proberen", appointments: "Mijn afspraken" },
    edit: "Mijn gegevens wijzigen",
    firstName: "Voornaam",
    lastName: "Achternaam",
    phone: "Telefoon",
    save: "Opslaan",
    saving: "Opslaan…",
    saved: "Opgeslagen",
    cancel: "Annuleren",
    book: "Afspraak maken",
    quiz: "Mijn parfum vinden",
  },
  en: {
    hello: (n) => `Hello ${n}`,
    space: "My account",
    tabs: { try: "To try", appointments: "My appointments" },
    edit: "Edit my details",
    firstName: "First name",
    lastName: "Last name",
    phone: "Phone",
    save: "Save",
    saving: "Saving…",
    saved: "Saved",
    cancel: "Cancel",
    book: "Book an appointment",
    quiz: "Find my perfume",
  },
}

const TAB_ICON: Record<TabId, typeof Heart> = { try: Heart, appointments: CalendarDays }

export default function ProfileHub({ user, onLogout, loggingOut }: { user: any; onLogout: () => void; loggingOut: boolean }) {
  const t = useTranslations("Profile")
  const locale = useLocale()
  const c = COPY[locale] ?? COPY.fr

  const [profile, setProfile] = useState<ProfileData | null>(null)
  const [tab, setTab] = useState<TabId>("try")
  const [editing, setEditing] = useState(false)

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/profile", { cache: "no-store" })
      if (!res.ok) return
      const json = await res.json()
      setProfile(json.profile)
      return json.profile as ProfileData
    } catch {}
  }, [])

  useEffect(() => {
    load().then((p) => {
      // pas encore de prénom : on propose de le renseigner
      if (p && !p.first_name) setEditing(true)
    })
  }, [load])

  const name = profile?.first_name || user?.user_metadata?.first_name || t("fallbackName")
  const btn =
    "flex h-11 cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-full border border-foreground/25 px-4 text-sm transition active:scale-95 hover:border-foreground/60 disabled:opacity-40"

  return (
    <>
      <main className="mx-auto w-11/12 max-w-6xl pb-24 pt-32 sm:pt-44">
        <p className="text-[11px] font-light uppercase tracking-[0.22em] text-foreground/50">( {c.space} )</p>
        <h1 className="mt-6 break-words text-4xl font-bold leading-[1.02] tracking-tight sm:text-6xl">{c.hello(name)}</h1>
        {profile?.email && <p className="mt-2 text-sm font-light text-foreground/55">{profile.email}</p>}

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link href="/rendez-vous" className={`${btn} border-foreground bg-foreground text-background`}>
            <CalendarDays className="h-4 w-4" strokeWidth={1.5} />
            {c.book}
          </Link>
          <Link href="/conseil" className={btn}>
            {c.quiz}
          </Link>
          <button type="button" onClick={() => setEditing(true)} disabled={!profile} className={btn} aria-label={c.edit} title={c.edit}>
            <Pencil className="h-4 w-4" strokeWidth={1.3} />
          </button>
          <button
            type="button"
            onClick={onLogout}
            disabled={loggingOut}
            className={btn + " text-foreground/55"}
            aria-label={loggingOut ? t("signingOut") : t("signOut")}
            title={loggingOut ? t("signingOut") : t("signOut")}
          >
            <LogOut className="h-4 w-4" strokeWidth={1.3} />
          </button>
        </div>

        <nav className="no-scrollbar mt-14 flex gap-2 overflow-x-auto border-b border-foreground/15 sm:gap-4">
          {(Object.keys(TAB_ICON) as TabId[]).map((id) => {
            const Icon = TAB_ICON[id]
            const on = tab === id
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                aria-current={on ? "page" : undefined}
                className={`-mb-px flex shrink-0 cursor-pointer touch-manipulation items-center gap-2.5 border-b px-3.5 py-4 transition ${
                  on ? "border-foreground" : "border-transparent text-foreground/45 hover:text-foreground"
                }`}
              >
                <Icon className="h-5 w-5" strokeWidth={1.3} />
                <span className="text-[11px] font-light uppercase tracking-[0.2em]">{c.tabs[id]}</span>
              </button>
            )
          })}
        </nav>

        <div className="pt-10">
          {tab === "try" && <UserWishlist />}
          {tab === "appointments" && <UserAppointments />}
        </div>
      </main>

      {editing && profile && (
        <EditSheet
          profile={profile}
          c={c}
          onClose={() => setEditing(false)}
          onSaved={async () => {
            await load()
            setEditing(false)
          }}
        />
      )}
    </>
  )
}

function EditSheet({
  profile,
  c,
  onClose,
  onSaved,
}: {
  profile: ProfileData
  c: (typeof COPY)["fr"]
  onClose: () => void
  onSaved: () => void
}) {
  const [first, setFirst] = useState(profile.first_name ?? "")
  const [last, setLast] = useState(profile.last_name ?? "")
  const [phone, setPhone] = useState(profile.phone ?? "")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function save() {
    setSaving(true)
    setError(null)
    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ first_name: first, last_name: last, phone }),
      })
      const j = await res.json().catch(() => null)
      if (!res.ok) throw new Error(j?.error || "Erreur")
      onSaved()
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur")
    } finally {
      setSaving(false)
    }
  }

  const input = "w-full rounded-2xl border border-foreground/20 bg-transparent px-4 py-3 text-base outline-none focus:border-foreground/60"

  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/40 backdrop-blur-sm sm:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-label={c.edit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-t-[28px] bg-background p-6 text-foreground shadow-2xl sm:rounded-[28px]"
        style={{ paddingBottom: "calc(24px + env(safe-area-inset-bottom))" }}
      >
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{c.edit}</h2>
          <button type="button" onClick={onClose} aria-label={c.cancel} className="cursor-pointer rounded-full p-2 opacity-60">
            <X size={18} />
          </button>
        </div>
        <div className="space-y-3">
          <input className={input} placeholder={c.firstName} autoComplete="given-name" value={first} onChange={(e) => setFirst(e.target.value)} />
          <input className={input} placeholder={c.lastName} autoComplete="family-name" value={last} onChange={(e) => setLast(e.target.value)} />
          <input className={input} placeholder={c.phone} autoComplete="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
        </div>
        {error && <p className="mt-3 text-sm text-red-500">{error}</p>}
        <button
          type="button"
          onClick={save}
          disabled={saving}
          className="mt-5 h-12 w-full cursor-pointer rounded-full bg-foreground text-sm font-medium text-background disabled:opacity-50"
        >
          {saving ? c.saving : c.save}
        </button>
      </div>
    </div>
  )
}
