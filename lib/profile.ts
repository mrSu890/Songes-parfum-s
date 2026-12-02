/* ====================================================================
   PROFIL CLIENT : types et petites règles partagées
   ==================================================================== */

export type ProfileData = {
  first_name: string | null
  last_name: string | null
  phone: string | null
  email: string | null
  created_at: string | null
}

export const NAME_MAX = 40
export const PHONE_MAX = 30

export const cleanName = (v: unknown) => String(v ?? "").trim().slice(0, NAME_MAX) || null
export const cleanPhone = (v: unknown) =>
  String(v ?? "")
    .replace(/[^\d+()\s.-]/g, "")
    .trim()
    .slice(0, PHONE_MAX) || null
