-- =====================================================================
-- SONGES PARFUMÉS — LES MAISONS
-- À coller une seule fois dans Supabase → SQL Editor → Run.
-- Crée la table des maisons et ajoute les 26 maisons de la boutique.
-- (On peut le relancer sans risque : rien n'est créé en double.)
-- =====================================================================

create table if not exists public.houses (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  country text,
  city text,
  founded text,
  founders text,
  website text,
  description text,
  logo_url text,
  image_url text,
  is_hidden boolean not null default false,
  display_order int not null default 0,
  created_at timestamptz not null default now()
);

alter table public.houses enable row level security;
drop policy if exists "lecture publique" on public.houses;
create policy "lecture publique" on public.houses for select using (is_hidden = false or public.is_staff());
drop policy if exists "equipe" on public.houses;
create policy "equipe" on public.houses for all using (public.is_staff()) with check (public.is_staff());

insert into public.houses (name, slug, country, city, founded, founders, website, description, display_order) values
  ('Aedes de Venustas', 'aedes-de-venustas', 'États-Unis', 'New York', '1995', 'Robert Gerstner et Karl Bradl', 'https://aedes.com', '« Temple de la beauté » en latin. D''abord une boutique de parfums de niche devenue légendaire dans le West Village, puis, à partir de 2012, une maison à part entière. Ses créations tournent souvent autour de l''encens et de matières rares, composées avec de grands parfumeurs.', 1),
  ('Angelos Créations Olfactives', 'angelos-creations-olfactives', 'Grèce', 'Thessalonique', '2014', 'Angelos Balamis', null, 'La maison d''un parfumeur grec indépendant qui compose et fabrique ses parfums à la main. Fleurs généreuses, chypres verts, ambres épicés et cuirs : une écriture classique à la française, portée par une voix très personnelle.', 2),
  ('d''Annam', 'dannam', 'Vietnam', null, '2023', 'Nick Hoang', 'https://dannam.co', 'Une maison née au Vietnam qui raconte l''Asie par chapitres : le Vietnam, le Japon, la Chine. Café vietnamien, thé, riz, fleurs de cerisier… des souvenirs du quotidien traduits en parfums calmes et lumineux.', 3),
  ('Dissident Parfums', 'dissident-parfums', null, null, null, 'Alexandre Makhloufi (parfumeur indépendant)', 'https://dissidentparfums.com', 'Des parfums d''auteur signés par un parfumeur indépendant, un par an : Sleep No More (2024), Cœur Fauve (2025), Umbra Veris (2026). Une rose cuirée dans un jardin de nuit, le souvenir d''un jardin andalou… chaque création raconte une image précise.', 4),
  ('D''Orsay', 'dorsay', 'France', 'Paris', '1830', null, null, 'Tout part d''un parfum unisexe imaginé en 1830 par le comte Alfred d''Orsay, dandy célèbre, pour Lady Blessington, la femme qu''il aimait. Relancée en 2015, la maison explore les états amoureux à travers des parfums mixtes, comme des confidences.', 5),
  ('Ella K', 'ella-k', 'France', 'Paris', '2017', 'Sonia Constant et Olivier Gagliardi', 'https://www.ellakparfums.com', 'La maison de Sonia Constant, maître parfumeur chez Givaudan, et d''Olivier Gagliardi, spécialiste des matières naturelles. Chaque parfum est un carnet de voyage : Pushkar, Sagano, Ha Long, l''Okavango… Le nom rend hommage à l''exploratrice Ella Maillart.', 6),
  ('French Cowboy', 'french-cowboy', 'France', 'Paris', '2025', 'Ashley Santiago et Adrien Ollat', null, 'Une jeune maison parisienne fondée par une parfumeuse de Givaudan et son associé. Haute parfumerie, très concentrée, avec un esprit libre : chaque parfum est imaginé avec une personnalité d''un autre monde (chef, danseuse, créatrice). Mezcal Chocolat, Pear Pavlova…', 7),
  ('Hellenist', 'hellenist', 'France', 'Paris', '2024', null, null, 'Une maison méditerranéenne inspirée par la Grèce et ses mythes. Sa Collection Mythologie raconte Achille, Artémis, Morphée ou les dieux aux bains, avec des parfums faits en France, des matières naturelles et des étiquettes dessinées à la main.', 8),
  ('Istituto dell''Odore', 'istituto-dellodore', 'Italie', null, '2026', null, null, 'Une maison italienne pensée comme une archive : chaque parfum est construit autour d''une seule matière première, qui en devient le cœur. Une manière de rassembler les odeurs perdues et celles qui nous hantent.', 9),
  ('Jeroboam', 'jeroboam', 'France', 'Paris', null, 'François Hénin et Vanina Muracciole', null, 'Des extraits de parfum intenses pour « nomades urbains ». Tout part d''une question de François Hénin (fondateur de Jovoy) à la parfumeuse Vanina Muracciole : peut-on sentir les muscs ? D''où un cocktail de muscs mystérieux, signature de toute la maison.', 10),
  ('Jijide', 'jijide', 'Italie', 'Milan', '2016', 'Des amis italiens et chinois', null, 'Une maison milanaise née de l''amitié entre l''Italie et la Chine. Son nom vient du chinois « jījí de » : une attitude positive. Les parfums font dialoguer les deux cultures à travers des scènes du quotidien, la vapeur du riz, le café de la moka, les rues de Shanghai.', 11),
  ('Jouissance', 'jouissance', 'Royaume-Uni', 'Londres', '2022', 'Cherry Cheng', null, 'Une maison londonienne qui transpose la littérature érotique écrite par des femmes, d''Anaïs Nin à Catherine Millet, en parfums. Des compositions audacieuses, entre l''inattendu et le sublime, qui assument leur part animale.', 12),
  ('Laurent Mazzone', 'laurent-mazzone', 'France', null, '2011', 'Laurent Mazzone', null, 'LM Parfums, la maison d''un ancien DJ et créateur de boutiques de mode, né dans une famille italienne des Alpes françaises. Inspirée par l''ésotérisme et la nuit new-yorkaise, elle signe des parfums puissants, sombres et sensuels, avec des matières de chez Robertet.', 13),
  ('Marrakech Impérial', 'marrakech-imperial', 'Maroc', 'Marrakech', '2020', 'Kenza Snoussi et Massimo Di Nardo', null, 'La première maison de haute parfumerie marocaine, fondée par un couple italo-marocain. Elle célèbre l''orientalisme contemporain de la ville impériale, avec des flacons inspirés de l''artisanat des maâlems et une première collection lancée en 2024.', 14),
  ('Meo Fusciuni', 'meo-fusciuni', 'Italie', 'Salsomaggiore Terme', '2010', 'Giuseppe Imprezzabile', null, 'Le nom de plume de Giuseppe Imprezzabile, chimiste, herboriste et poète d''origine sicilienne. Ses parfums faits main sont des journaux intimes : voyages, souvenirs, poésie. Une parfumerie lente, presque spirituelle, née dans son atelier qu''il appelle son « temple ».', 15),
  ('Ode Ona', 'ode-ona', 'France', null, '2025', 'Ruth (psychologue de formation), avec la parfumeuse Emilie Coppermann', null, 'Le parfum comme chemin vers soi. Chaque création correspond à un état : se purifier, se renforcer, s''ancrer, apprécier, s''apaiser, aimer. Des parfums faits en France, et à chaque achat, un don à une association liée à l''intention du parfum.', 16),
  ('Omanluxury', 'omanluxury', 'Oman', 'Mascate', '2012', 'Muatasim Al Hinai et ses associés', 'https://omanluxury.store', 'Une maison omanaise indépendante qui traduit la richesse de son pays en parfumerie contemporaine : la route de l''encens, les souks, les paysages du Dhofar. Ses parfums sont composés avec de grands noms comme Dominique Ropion ou Marie Salamagne.', 17),
  ('Param Sara', 'param-sara', null, null, '2024', 'Ankita Gill', null, 'Une maison d''inspiration indienne, née entre l''Inde et Shanghai. Son nom signifie « l''essence ultime » en sanskrit. Les parfums puisent dans les rituels, la mythologie et les matières de l''Orient pour créer un refuge apaisant dans un monde agité.', 18),
  ('Pigmentarium', 'pigmentarium', 'République tchèque', 'Prague', '2018', 'Tomáš Ric', null, 'La première maison de parfum indépendante tchèque. Son nom évoque la peinture et les inscriptions latines des façades de Prague. Chaque parfum est pensé comme une œuvre, entre art, design et artisanat de Bohême.', 19),
  ('Régalien', 'regalien', 'Turquie', 'Istanbul', '2016', 'Bilen et Varol Besen', null, 'Une maison stambouliote fondée par deux frères, qui puise dans le carrefour de cultures qu''est Istanbul. Des extraits riches, ambrés et épicés, présentés dans des flacons en cristal.', 20),
  ('Sanya', 'sanya', null, null, null, 'Sanya Zaheer', null, 'Une jeune maison sans genre, née de souvenirs et d''émotions réels. Créée à Grasse avec la parfumeuse Rosalie Moulet, sa première collection voyage entre Istanbul, le Pakistan et Chypre.', 21),
  ('Seven Gates', 'seven-gates', 'Turquie', null, '2021', 'Muhip Önal', null, 'Une maison turque qui mêle parfum et art numérique. Sa « Duality Collection » explore les forces opposées qui vivent en chacun de nous, la matière et l''esprit, chaque flacon étant pensé comme une œuvre.', 22),
  ('Spoturno', 'spoturno', 'France', 'Paris', null, 'Véronique Spoturno, avec le parfumeur Christopher Sheldrake', null, 'Fondée par l''arrière-petite-fille de François Spoturno, dit François Coty, père de la parfumerie moderne. La maison ne copie pas le passé : elle prolonge son audace, avec des créations signées par le grand parfumeur Christopher Sheldrake.', 23),
  ('Tobba', 'tobba', 'Hong Kong', null, '2021', 'Jasper Li et Adrian Yu', null, 'La maison d''un peintre devenu parfumeur. Tobba traduit des images et des émotions en parfums fabriqués en France, pensés comme des œuvres à porter. Rose on the Shore, Serendipity…', 24),
  ('Une Nuit Nomade', 'une-nuit-nomade', 'France', 'Paris', '2015', 'Alexandra Cubizolles et Philippe Solas', null, 'Une invitation au voyage immobile. Chaque collection part d''une destination, Bali, Montauk, Oman, l''Afrique du Sud, et la raconte en parfums, comme on rapporte un souvenir de voyage.', 25),
  ('Voice from the Sky', 'voice-from-the-sky', 'Chine', null, '2019', 'Tianle Feng', null, 'Une maison chinoise indépendante, portée par son parfumeur Tianle Feng. Des parfums conceptuels et intimes, inspirés de la famille et des émotions simples, une première étreinte, une conversation avec la lune.', 26)
on conflict (slug) do nothing;

