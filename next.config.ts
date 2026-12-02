import type { NextConfig } from 'next';
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

/** @type {import('next').NextConfig} */
const nextConfig: NextConfig = {
  // une page déjà visitée ou préparée d'avance se rouvre instantanément (30 s) ; le retour arrière aussi
  experimental: {
    staleTimes: { dynamic: 30, static: 180 },
  },
  images: {
    // les photos peuvent être redimensionnées par Supabase (plan Pro) : voir lib/supabaseImageLoader.ts
    loader: "custom",
    loaderFile: "./lib/supabaseImageLoader.ts",
    remotePatterns: [
      { protocol: "https", hostname: "**.supabase.co" },
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
    ],
  },
};

export default withNextIntl(nextConfig);
