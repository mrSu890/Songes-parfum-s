import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { supabaseServer } from "@/lib/supabaseServer";
import { NEXT_COOKIE } from "@/lib/authNext";
import { welcomeIfNeeded } from "@/lib/welcome";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);

  // /api/auth/callback?me=1 : qui est connecté ? (lu côté serveur, sans passer par la session du navigateur)
  if (requestUrl.searchParams.get("me")) {
    try {
      const supabase = await supabaseServer();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) return NextResponse.json({ user: null }, { status: 401 });

      return NextResponse.json({
        user: { id: user.id, email: user.email, user_metadata: user.user_metadata ?? {} },
      });
    } catch {
      return NextResponse.json({ user: null }, { status: 500 });
    }
  }

  const code = requestUrl.searchParams.get("code");

  if (code) {
    const supabase = await supabaseServer();
    const { data } = await supabase.auth.exchangeCodeForSession(code);
    // nouveau compte (Google ou e-mail confirmé) : mail de bienvenue, une seule fois
    if (data?.user) {
      const jar = await cookies();
      await welcomeIfNeeded(data.user, jar.get("NEXT_LOCALE")?.value ?? "fr");
    }
  }

  // retour à la page d'où la personne venait (rendez-vous, fiche parfum…), sinon l'accueil
  let target = "/";
  try {
    const jar = await cookies();
    const raw = jar.get(NEXT_COOKIE)?.value;
    const next = raw ? decodeURIComponent(raw) : "";
    if (next.startsWith("/") && !next.startsWith("//")) target = next;
  } catch {
    /* ignore */
  }
  const res = NextResponse.redirect(new URL(target, request.url));
  res.cookies.set(NEXT_COOKIE, "", { path: "/", maxAge: 0 });
  return res;
}
