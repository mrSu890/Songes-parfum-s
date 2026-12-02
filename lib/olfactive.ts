/* ====================================================================
   FAMILLES OLFACTIVES
   Rangées des plus fraîches aux plus profondes : c'est l'ordre d'affichage
   (filtres, fiches parfums, questionnaire conseil).
   Pour changer un nom ou une phrase : modifie-le ici, dans la bonne langue.
   ==================================================================== */

export type FamilyId =
  | "agrume"
  | "aromatique"
  | "vert"
  | "floral"
  | "fruite"
  | "musque"
  | "gourmand"
  | "boise"
  | "chypre"
  | "epice"
  | "ambre"
  | "cuir"

export const FAMILY_ORDER: FamilyId[] = [
  "agrume",
  "aromatique",
  "vert",
  "floral",
  "fruite",
  "musque",
  "gourmand",
  "boise",
  "chypre",
  "epice",
  "ambre",
  "cuir",
]

type L3 = { fr: string; nl: string; en: string }

const FAMILIES: Record<FamilyId, { name: L3; line: L3 }> = {
  agrume: {
    name: { fr: "Hespéridé", nl: "Citrus", en: "Citrus" },
    line: {
      fr: "Bergamote, citron, pamplemousse. Une fraîcheur vive et lumineuse.",
      nl: "Bergamot, citroen, grapefruit. Een levendige, heldere frisheid.",
      en: "Bergamot, lemon, grapefruit. A bright, lively freshness.",
    },
  },
  aromatique: {
    name: { fr: "Aromatique", nl: "Aromatisch", en: "Aromatic" },
    line: {
      fr: "Lavande, romarin, sauge. Des herbes franches et rassurantes.",
      nl: "Lavendel, rozemarijn, salie. Frisse, geruststellende kruiden.",
      en: "Lavender, rosemary, sage. Clear, reassuring herbs.",
    },
  },
  vert: {
    name: { fr: "Vert", nl: "Groen", en: "Green" },
    line: {
      fr: "Feuilles froissées, tiges, herbe coupée. Le végétal à l'état brut.",
      nl: "Gekneusde bladeren, stengels, gemaaid gras. Planten in hun ruwe staat.",
      en: "Crushed leaves, stems, cut grass. Plants in their raw state.",
    },
  },
  floral: {
    name: { fr: "Floral", nl: "Bloemig", en: "Floral" },
    line: {
      fr: "Rose, jasmin, iris, fleurs blanches. Une douceur élégante.",
      nl: "Roos, jasmijn, iris, witte bloemen. Een elegante zachtheid.",
      en: "Rose, jasmine, iris, white flowers. An elegant softness.",
    },
  },
  fruite: {
    name: { fr: "Fruité", nl: "Fruitig", en: "Fruity" },
    line: {
      fr: "Poire, figue, fruits rouges. Une gourmandise juteuse et gaie.",
      nl: "Peer, vijg, rood fruit. Een sappige, vrolijke toets.",
      en: "Pear, fig, red berries. A juicy, cheerful touch.",
    },
  },
  musque: {
    name: { fr: "Musqué", nl: "Muskusachtig", en: "Musky" },
    line: {
      fr: "Peau, coton, chaleur propre. Une présence douce, presque silencieuse.",
      nl: "Huid, katoen, schone warmte. Een zachte, bijna stille aanwezigheid.",
      en: "Skin, cotton, clean warmth. A soft, almost silent presence.",
    },
  },
  gourmand: {
    name: { fr: "Gourmand", nl: "Gourmand", en: "Gourmand" },
    line: {
      fr: "Vanille, caramel, praliné. Des notes réconfortantes et enveloppantes.",
      nl: "Vanille, karamel, praliné. Troostende, omhullende noten.",
      en: "Vanilla, caramel, praline. Comforting, enveloping notes.",
    },
  },
  boise: {
    name: { fr: "Boisé", nl: "Houtachtig", en: "Woody" },
    line: {
      fr: "Cèdre, santal, vétiver. Un fond calme qui ancre.",
      nl: "Ceder, sandelhout, vetiver. Een rustige basis die aardt.",
      en: "Cedar, sandalwood, vetiver. A calm base that grounds.",
    },
  },
  chypre: {
    name: { fr: "Chypré", nl: "Chypre", en: "Chypre" },
    line: {
      fr: "Bergamote, mousse de chêne, patchouli. Un contraste chic et profond.",
      nl: "Bergamot, eikenmos, patchoeli. Een chic en diep contrast.",
      en: "Bergamot, oakmoss, patchouli. A chic, deep contrast.",
    },
  },
  epice: {
    name: { fr: "Épicé", nl: "Kruidig", en: "Spicy" },
    line: {
      fr: "Poivre, cardamome, gingembre. Une chaleur nette, une légère tension.",
      nl: "Peper, kardemom, gember. Een heldere warmte, een lichte spanning.",
      en: "Pepper, cardamom, ginger. A clear warmth, a slight tension.",
    },
  },
  ambre: {
    name: { fr: "Ambré", nl: "Amber", en: "Amber" },
    line: {
      fr: "Résines, encens, benjoin. Une chaleur dense et sensuelle.",
      nl: "Harsen, wierook, benzoë. Een dichte, sensuele warmte.",
      en: "Resins, incense, benzoin. A dense, sensual warmth.",
    },
  },
  cuir: {
    name: { fr: "Cuir", nl: "Leer", en: "Leather" },
    line: {
      fr: "Cuir, daim, tabac. Des matières sombres, dessinées, profondes.",
      nl: "Leer, suède, tabak. Donkere, vormvaste, diepe materialen.",
      en: "Leather, suede, tobacco. Dark, shaped, deep materials.",
    },
  },
}

const pick = (l3: L3, locale: string) => l3[(locale === "nl" || locale === "en" ? locale : "fr") as keyof L3]

export function isFamilyId(value: unknown): value is FamilyId {
  return typeof value === "string" && value in FAMILIES
}

export function getFamilyCopy(id: FamilyId, locale: string) {
  const f = FAMILIES[id]
  return { id, name: pick(f.name, locale), line: pick(f.line, locale) }
}

/** Nom de la famille dans la langue, ou null si inconnue */
export function familyName(id: unknown, locale: string): string | null {
  return isFamilyId(id) ? pick(FAMILIES[id].name, locale) : null
}

// Pour la liste déroulante de l'admin (en français)
export const FAMILY_ADMIN_LIST = FAMILY_ORDER.map((id) => ({ id, label: FAMILIES[id].name.fr }))
