/* ====================================================================
   NOTRE HISTOIRE (texte de Tolga Senel) — FR / NL / EN
   Pour modifier : changer le texte ci-dessous, dans la bonne langue.
   ==================================================================== */

export type Story = { eyebrow: string; title: string; chapters: { title: string; text: string[] }[]; closing: string; signature: string; visit: string; book: string }

export const STORY: Record<string, Story> = {
  fr: {
    eyebrow: "Notre histoire",
    title: "Le nez qui traîne partout",
    chapters: [
      {
        title: "L'enfance",
        text: [
          "Je m'appelle Tolga, et je crois que j'ai toujours eu le nez qui traîne partout. Sur les fruits, dans la cuisine quand quelque chose mijotait des heures, sur la terre juste après la pluie, et même, ça va paraître étrange, sur le goudron qui chauffe au soleil l'été.",
          "Les parfums que portaient mon oncle et ma mère, eux, je ne les ai jamais oubliés. C'est sans doute là, vers l'âge de huit ans, que tout a commencé.",
        ],
      },
      {
        title: "La niche",
        text: [
          "J'ai démarré ma collection à l'adolescence et je n'ai plus jamais arrêté. Le vrai tournant, ça a été la découverte de ce qu'on appelle aujourd'hui la parfumerie de niche : des maisons indépendantes qui osent davantage, qui prennent le temps, qui travaillent des matières qu'on ne croise nulle part ailleurs.",
          "À une époque où tout le monde produit toujours plus pour qu'on ressente toujours moins, ces gens-là faisaient exactement l'inverse. Ça m'a parlé tout de suite.",
        ],
      },
      {
        title: "Les mots",
        text: [
          "Au bout d'un moment, j'ai eu besoin d'en parler. C'est comme ça qu'est né NTSCENTS, mes critiques de parfums sur Instagram, puis le podcast « L'Instant Parfumé », où j'essaie de raconter un parfum rien qu'avec des mots, sans la moindre image.",
        ],
      },
      {
        title: "Le voyage",
        text: [
          "Et comme ça ne me suffisait toujours pas, je suis allé voir de plus près. Sentir l'encens en Oman. La rose en Turquie. Marcher dans les champs de lavande du sud de la France. Retrouver l'odeur des figuiers méditerranéens.",
          "Rencontrer des parfumeurs, des fondateurs, des cultivateurs. Traîner dans les foires un peu partout. J'en reviens chaque fois avec quelque chose que je n'avais pas en partant.",
        ],
      },
      {
        title: "La boutique",
        text: ["Et puis en septembre 2023, Yelda et moi avons ouvert Songes Parfumés sur la Place du Châtelain, à Ixelles."],
      },
    ],
    closing: "Je suis parti à la découverte des parfums il y a bien longtemps. J'ai simplement fini par ouvrir un endroit où partager le voyage.",
    signature: "Tolga Senel",
    visit: "Place du Châtelain, Ixelles",
    book: "Réserver une expérience",
  },
  nl: {
    eyebrow: "Ons verhaal",
    title: "Een neus die overal rondsnuffelt",
    chapters: [
      {
        title: "De kindertijd",
        text: [
          "Ik heet Tolga, en ik denk dat mijn neus altijd al overal rondsnuffelde. Aan fruit, in de keuken wanneer er urenlang iets stond te pruttelen, aan de aarde net na de regen, en zelfs, hoe vreemd het ook klinkt, aan het asfalt dat in de zomer opwarmt in de zon.",
          "De parfums van mijn oom en mijn moeder ben ik nooit vergeten. Daar, rond mijn achtste, is het waarschijnlijk allemaal begonnen.",
        ],
      },
      {
        title: "De niche",
        text: [
          "Als tiener begon ik mijn verzameling en ik ben nooit meer gestopt. Het echte keerpunt was de ontdekking van wat we vandaag nicheparfumerie noemen: onafhankelijke huizen die meer durven, die de tijd nemen, die werken met grondstoffen die je nergens anders tegenkomt.",
          "In een tijd waarin iedereen steeds meer produceert zodat we steeds minder voelen, deden zij precies het omgekeerde. Dat sprak me meteen aan.",
        ],
      },
      {
        title: "De woorden",
        text: [
          "Na een tijd moest ik erover praten. Zo ontstond NTSCENTS, mijn parfumrecensies op Instagram, en daarna de podcast « L'Instant Parfumé », waarin ik een parfum probeer te vertellen met enkel woorden, zonder één beeld.",
        ],
      },
      {
        title: "De reis",
        text: [
          "En omdat dat nog steeds niet genoeg was, ging ik van dichterbij kijken. Wierook ruiken in Oman. De roos in Turkije. Wandelen door de lavendelvelden in Zuid-Frankrijk. De geur van mediterrane vijgenbomen terugvinden.",
          "Parfumeurs, oprichters en telers ontmoeten. Rondhangen op beurzen overal ter wereld. Telkens kom ik terug met iets wat ik bij vertrek nog niet had.",
        ],
      },
      {
        title: "De winkel",
        text: ["En in september 2023 openden Yelda en ik Songes Parfumés op het Kasteleinsplein (Place du Châtelain) in Elsene."],
      },
    ],
    closing: "Lang geleden ging ik op ontdekking in de wereld van parfum. Uiteindelijk opende ik gewoon een plek om de reis te delen.",
    signature: "Tolga Senel",
    visit: "Place du Châtelain, Elsene",
    book: "Een ervaring reserveren",
  },
  en: {
    eyebrow: "Our story",
    title: "A nose that wanders everywhere",
    chapters: [
      {
        title: "Childhood",
        text: [
          "My name is Tolga, and I think my nose has always wandered everywhere. Over fruit, into the kitchen when something was simmering for hours, over the earth just after the rain, and even, strange as it sounds, over tarmac warming in the summer sun.",
          "The perfumes my uncle and my mother wore, I never forgot. That's probably where it all began, around the age of eight.",
        ],
      },
      {
        title: "Niche",
        text: [
          "I started my collection as a teenager and never stopped. The real turning point was discovering what we now call niche perfumery: independent houses that dare more, take their time, and work with materials you won't find anywhere else.",
          "At a time when everyone produces ever more so that we feel ever less, these people were doing the exact opposite. It spoke to me straight away.",
        ],
      },
      {
        title: "Words",
        text: [
          "After a while, I needed to talk about it. That's how NTSCENTS was born, my perfume reviews on Instagram, followed by the podcast « L'Instant Parfumé », where I try to tell a perfume with words alone, without a single image.",
        ],
      },
      {
        title: "The journey",
        text: [
          "And since that still wasn't enough, I went to see for myself. Smelling incense in Oman. Roses in Turkey. Walking through the lavender fields of southern France. Finding again the scent of Mediterranean fig trees.",
          "Meeting perfumers, founders, growers. Wandering through trade fairs all over. Every time, I come back with something I didn't have when I left.",
        ],
      },
      {
        title: "The shop",
        text: ["And then, in September 2023, Yelda and I opened Songes Parfumés on Place du Châtelain, in Ixelles."],
      },
    ],
    closing: "I set off to discover perfume a long time ago. I simply ended up opening a place to share the journey.",
    signature: "Tolga Senel",
    visit: "Place du Châtelain, Ixelles",
    book: "Book an experience",
  },
}

// photos posées entre les chapitres (dans /public/images)
export const STORY_IMAGES = ["/images/tolga.jpg", "/images/flacons-1.jpg", "/images/niche-2.jpg", "/images/etagere-1.jpg", "/images/boutique-1.jpg"]
