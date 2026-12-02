import type { Segment } from "@/lib/customers"

/* AUDIENCES D'ENVOI : tous les inscrits, ou un segment du CRM (mêmes noms que dans Clients) */
export type Audience = "all" | Segment
export const AUDIENCES: { id: Audience; label: string }[] = [
  { id: "all", label: "Tous les inscrits" },
  { id: "loyal", label: "Fidèles" },
  { id: "new", label: "Venus une fois" },
  { id: "risk", label: "À relancer" },
  { id: "prospect", label: "Jamais venus" },
]
export const isAudience = (x: unknown): x is Audience => AUDIENCES.some((a) => a.id === x)

export type Topic = "all" | "collections" | "private" | "events"
export const TOPICS: { id: Topic; label: string }[] = [
  { id: "all", label: "Tout" },
  { id: "collections", label: "Nouveaux parfums" },
  { id: "private", label: "Offres et avant-premières" },
  { id: "events", label: "Ateliers et événements" },
]
export const isTopic = (x: unknown): x is Topic => TOPICS.some((t) => t.id === x)

