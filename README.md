# Songes parfumés — site de la boutique (Bruxelles)

Vitrine + prise de rendez-vous + conseil, **sans vente en ligne**.
Next.js · React · Tailwind · Supabase · Vercel · Resend.

## Mise en route
1. Supabase : coller `supabase/schema.sql` dans *SQL Editor* puis *Run*.
2. Vercel : importer ce dépôt et ajouter les variables ci-dessous.
3. Créer son compte sur le site, puis se donner le rôle admin (dernière ligne de `supabase/schema.sql`).

## Variables Vercel
| Nom | Obligatoire | Valeur |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | oui | Supabase > Project Settings > API > Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | oui | Supabase > API > clé `anon` `public` |
| `SUPABASE_SERVICE_ROLE_KEY` | oui | Supabase > API > clé `service_role` (secrète) |
| `NEXT_PUBLIC_SITE_URL` | oui | adresse du site, ex. `https://songes-parfumes.vercel.app` |
| `RESEND_API_KEY` | pour les mails | Resend > API Keys |
| `NEWSLETTER_FROM` | pour les mails | ex. `Songes parfumés <bonjour@ton-domaine.be>` |
| `MAIL_FROM` | non | expéditeur des mails de rendez-vous (sinon `NEWSLETTER_FROM`) |
| `NEWSLETTER_REPLY_TO` | non | adresse qui reçoit les réponses |
| `CRON_SECRET` | conseillé | un mot de passe au hasard (protège la tâche quotidienne des rappels) |
| `ANTHROPIC_API_KEY` | non | assistant de l'admin + traduction des mails en néerlandais |
| `DEEPL_API_KEY` | non | traduction automatique des textes de l'admin (NL / EN) |
| `NEXT_PUBLIC_SUPABASE_IMAGE_RESIZE` | non | `1` seulement avec le plan Pro de Supabase |

## Où modifier
- Infos de la boutique (adresse, téléphone, Instagram…) : `lib/business.ts`
- Textes Google : `lib/seo.ts`
- Familles olfactives : `lib/olfactive.ts`
- Mails automatiques : Admin > Mails
