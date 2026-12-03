import { SUPABASE_URL } from "@/lib/supabaseUrl";
import { createBrowserClient } from "@supabase/ssr";

export const supabaseClient = createBrowserClient(
  SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);
