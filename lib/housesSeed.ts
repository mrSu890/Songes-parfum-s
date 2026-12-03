/* ====================================================================
   LES MAISONS DE LA BOUTIQUE (première version, recherchée sur le web)
   Sert uniquement à générer supabase/houses.sql. Ensuite tout se modifie
   dans l'admin (Admin → Maisons).
   ==================================================================== */

export type HouseSeed = {
  name: string
  country?: string
  city?: string
  founded?: string
  founders?: string
  website?: string
  description: string
}

export const HOUSES_SEED: HouseSeed[] = [
  {
    name: "Aedes de Venustas",
    country: "États-Unis",
    city: "New York",
    founded: "1995",
    founders: "Robert Gerstner et Karl Bradl",
    website: "https://aedes.com",
    description:
      "« Temple de la beauté » en latin. D'abord une boutique de parfums de niche devenue légendaire dans le West Village, puis, à partir de 2012, une maison à part entière. Ses créations tournent souvent autour de l'encens et de matières rares, composées avec de grands parfumeurs.",
  },
  {
    name: "Angelos Créations Olfactives",
    country: "Grèce",
    city: "Thessalonique",
    founded: "2014",
    founders: "Angelos Balamis",
    description:
      "La maison d'un parfumeur grec indépendant qui compose et fabrique ses parfums à la main. Fleurs généreuses, chypres verts, ambres épicés et cuirs : une écriture classique à la française, portée par une voix très personnelle.",
  },
  {
    name: "d'Annam",
    country: "Vietnam",
    founded: "2023",
    founders: "Nick Hoang",
    website: "https://dannam.co",
    description:
      "Une maison née au Vietnam qui raconte l'Asie par chapitres : le Vietnam, le Japon, la Chine. Café vietnamien, thé, riz, fleurs de cerisier… des souvenirs du quotidien traduits en parfums calmes et lumineux.",
  },
  {
    name: "Dissident Parfums",
    founders: "Alexandre Makhloufi (parfumeur indépendant)",
    website: "https://dissidentparfums.com",
    description:
      "Des parfums d'auteur signés par un parfumeur indépendant, un par an : Sleep No More (2024), Cœur Fauve (2025), Umbra Veris (2026). Une rose cuirée dans un jardin de nuit, le souvenir d'un jardin andalou… chaque création raconte une image précise.",
  },
  {
    name: "D'Orsay",
    country: "France",
    city: "Paris",
    founded: "1830",
    description:
      "Tout part d'un parfum unisexe imaginé en 1830 par le comte Alfred d'Orsay, dandy célèbre, pour Lady Blessington, la femme qu'il aimait. Relancée en 2015, la maison explore les états amoureux à travers des parfums mixtes, comme des confidences.",
  },
  {
    name: "Ella K",
    country: "France",
    city: "Paris",
    founded: "2017",
    founders: "Sonia Constant et Olivier Gagliardi",
    website: "https://www.ellakparfums.com",
    description:
      "La maison de Sonia Constant, maître parfumeur chez Givaudan, et d'Olivier Gagliardi, spécialiste des matières naturelles. Chaque parfum est un carnet de voyage : Pushkar, Sagano, Ha Long, l'Okavango… Le nom rend hommage à l'exploratrice Ella Maillart.",
  },
  {
    name: "French Cowboy",
    country: "France",
    city: "Paris",
    founded: "2025",
    founders: "Ashley Santiago et Adrien Ollat",
    description:
      "Une jeune maison parisienne fondée par une parfumeuse de Givaudan et son associé. Haute parfumerie, très concentrée, avec un esprit libre : chaque parfum est imaginé avec une personnalité d'un autre monde (chef, danseuse, créatrice). Mezcal Chocolat, Pear Pavlova…",
  },
  {
    name: "Hellenist",
    country: "France",
    city: "Paris",
    founded: "2024",
    description:
      "Une maison méditerranéenne inspirée par la Grèce et ses mythes. Sa Collection Mythologie raconte Achille, Artémis, Morphée ou les dieux aux bains, avec des parfums faits en France, des matières naturelles et des étiquettes dessinées à la main.",
  },
  {
    name: "Istituto dell'Odore",
    country: "Italie",
    founded: "2026",
    description:
      "Une maison italienne pensée comme une archive : chaque parfum est construit autour d'une seule matière première, qui en devient le cœur. Une manière de rassembler les odeurs perdues et celles qui nous hantent.",
  },
  {
    name: "Jeroboam",
    country: "France",
    city: "Paris",
    founders: "François Hénin et Vanina Muracciole",
    description:
      "Des extraits de parfum intenses pour « nomades urbains ». Tout part d'une question de François Hénin (fondateur de Jovoy) à la parfumeuse Vanina Muracciole : peut-on sentir les muscs ? D'où un cocktail de muscs mystérieux, signature de toute la maison.",
  },
  {
    name: "Jijide",
    country: "Italie",
    city: "Milan",
    founded: "2016",
    founders: "Des amis italiens et chinois",
    description:
      "Une maison milanaise née de l'amitié entre l'Italie et la Chine. Son nom vient du chinois « jījí de » : une attitude positive. Les parfums font dialoguer les deux cultures à travers des scènes du quotidien, la vapeur du riz, le café de la moka, les rues de Shanghai.",
  },
  {
    name: "Jouissance",
    country: "Royaume-Uni",
    city: "Londres",
    founded: "2022",
    founders: "Cherry Cheng",
    description:
      "Une maison londonienne qui transpose la littérature érotique écrite par des femmes, d'Anaïs Nin à Catherine Millet, en parfums. Des compositions audacieuses, entre l'inattendu et le sublime, qui assument leur part animale.",
  },
  {
    name: "Laurent Mazzone",
    country: "France",
    founded: "2011",
    founders: "Laurent Mazzone",
    description:
      "LM Parfums, la maison d'un ancien DJ et créateur de boutiques de mode, né dans une famille italienne des Alpes françaises. Inspirée par l'ésotérisme et la nuit new-yorkaise, elle signe des parfums puissants, sombres et sensuels, avec des matières de chez Robertet.",
  },
  {
    name: "Marrakech Impérial",
    country: "Maroc",
    city: "Marrakech",
    founded: "2020",
    founders: "Kenza Snoussi et Massimo Di Nardo",
    description:
      "La première maison de haute parfumerie marocaine, fondée par un couple italo-marocain. Elle célèbre l'orientalisme contemporain de la ville impériale, avec des flacons inspirés de l'artisanat des maâlems et une première collection lancée en 2024.",
  },
  {
    name: "Meo Fusciuni",
    country: "Italie",
    city: "Salsomaggiore Terme",
    founded: "2010",
    founders: "Giuseppe Imprezzabile",
    description:
      "Le nom de plume de Giuseppe Imprezzabile, chimiste, herboriste et poète d'origine sicilienne. Ses parfums faits main sont des journaux intimes : voyages, souvenirs, poésie. Une parfumerie lente, presque spirituelle, née dans son atelier qu'il appelle son « temple ».",
  },
  {
    name: "Ode Ona",
    country: "France",
    founded: "2025",
    founders: "Ruth (psychologue de formation), avec la parfumeuse Emilie Coppermann",
    description:
      "Le parfum comme chemin vers soi. Chaque création correspond à un état : se purifier, se renforcer, s'ancrer, apprécier, s'apaiser, aimer. Des parfums faits en France, et à chaque achat, un don à une association liée à l'intention du parfum.",
  },
  {
    name: "Omanluxury",
    country: "Oman",
    city: "Mascate",
    founded: "2012",
    founders: "Muatasim Al Hinai et ses associés",
    website: "https://omanluxury.store",
    description:
      "Une maison omanaise indépendante qui traduit la richesse de son pays en parfumerie contemporaine : la route de l'encens, les souks, les paysages du Dhofar. Ses parfums sont composés avec de grands noms comme Dominique Ropion ou Marie Salamagne.",
  },
  {
    name: "Param Sara",
    founded: "2024",
    founders: "Ankita Gill",
    description:
      "Une maison d'inspiration indienne, née entre l'Inde et Shanghai. Son nom signifie « l'essence ultime » en sanskrit. Les parfums puisent dans les rituels, la mythologie et les matières de l'Orient pour créer un refuge apaisant dans un monde agité.",
  },
  {
    name: "Pigmentarium",
    country: "République tchèque",
    city: "Prague",
    founded: "2018",
    founders: "Tomáš Ric",
    description:
      "La première maison de parfum indépendante tchèque. Son nom évoque la peinture et les inscriptions latines des façades de Prague. Chaque parfum est pensé comme une œuvre, entre art, design et artisanat de Bohême.",
  },
  {
    name: "Régalien",
    country: "Turquie",
    city: "Istanbul",
    founded: "2016",
    founders: "Bilen et Varol Besen",
    description:
      "Une maison stambouliote fondée par deux frères, qui puise dans le carrefour de cultures qu'est Istanbul. Des extraits riches, ambrés et épicés, présentés dans des flacons en cristal.",
  },
  {
    name: "Sanya",
    founders: "Sanya Zaheer",
    description:
      "Une jeune maison sans genre, née de souvenirs et d'émotions réels. Créée à Grasse avec la parfumeuse Rosalie Moulet, sa première collection voyage entre Istanbul, le Pakistan et Chypre.",
  },
  {
    name: "Seven Gates",
    country: "Turquie",
    founded: "2021",
    founders: "Muhip Önal",
    description:
      "Une maison turque qui mêle parfum et art numérique. Sa « Duality Collection » explore les forces opposées qui vivent en chacun de nous, la matière et l'esprit, chaque flacon étant pensé comme une œuvre.",
  },
  {
    name: "Spoturno",
    country: "France",
    city: "Paris",
    founders: "Véronique Spoturno, avec le parfumeur Christopher Sheldrake",
    description:
      "Fondée par l'arrière-petite-fille de François Spoturno, dit François Coty, père de la parfumerie moderne. La maison ne copie pas le passé : elle prolonge son audace, avec des créations signées par le grand parfumeur Christopher Sheldrake.",
  },
  {
    name: "Tobba",
    country: "Hong Kong",
    founded: "2021",
    founders: "Jasper Li et Adrian Yu",
    description:
      "La maison d'un peintre devenu parfumeur. Tobba traduit des images et des émotions en parfums fabriqués en France, pensés comme des œuvres à porter. Rose on the Shore, Serendipity…",
  },
  {
    name: "Une Nuit Nomade",
    country: "France",
    city: "Paris",
    founded: "2015",
    founders: "Alexandra Cubizolles et Philippe Solas",
    description:
      "Une invitation au voyage immobile. Chaque collection part d'une destination, Bali, Montauk, Oman, l'Afrique du Sud, et la raconte en parfums, comme on rapporte un souvenir de voyage.",
  },
  {
    name: "Voice from the Sky",
    country: "Chine",
    founded: "2019",
    founders: "Tianle Feng",
    description:
      "Une maison chinoise indépendante, portée par son parfumeur Tianle Feng. Des parfums conceptuels et intimes, inspirés de la famille et des émotions simples, une première étreinte, une conversation avec la lune.",
  },
]
