-- ============================================================
--  LilleAsso : configuration de la base Supabase
--  À coller dans Supabase > SQL Editor > New query, puis "Run".
--  Le script peut être relancé sans risque (il est idempotent),
--  SAUF l'étape 2 qui vide la table : lisez-la avant.
-- ============================================================

-- ------------------------------------------------------------
-- 1. Supprimer la table en double `events`
--    (colonnes en anglais : title, category, location...).
--    Le site utilise la table `evenements`.
-- ------------------------------------------------------------
drop table if exists public.events;

-- ------------------------------------------------------------
-- 2. Vider `evenements`
--    Aucune publication n'a jamais réussi : les lignes éventuelles
--    sont des tests ou des faux événements. Supprimez cette ligne
--    si vous voulez garder le contenu actuel.
-- ------------------------------------------------------------
delete from public.evenements;

-- ------------------------------------------------------------
-- 3. Colonnes : identifiant automatique, auteur, date de création
-- ------------------------------------------------------------
alter table public.evenements alter column id set default gen_random_uuid()::text;

-- Auteur : rempli automatiquement avec l'utilisateur connecté (connexion anonyme)
alter table public.evenements add column if not exists owner_id uuid default auth.uid();
alter table public.evenements alter column owner_id set default auth.uid();
alter table public.evenements alter column owner_id set not null;

alter table public.evenements alter column created_at set default now();

-- Heures de début et de fin (format "HH:MM", facultatives) : format du site d'Agathe
alter table public.evenements add column if not exists heure text;
alter table public.evenements add column if not exists heure_fin text;

alter table public.evenements alter column titre set not null;
alter table public.evenements alter column asso set not null;
alter table public.evenements alter column description set not null;
alter table public.evenements alter column date set not null;
alter table public.evenements alter column lieu set not null;
alter table public.evenements alter column quartier set not null;
alter table public.evenements alter column zone set not null;
alter table public.evenements alter column lat set not null;
alter table public.evenements alter column lng set not null;
alter table public.evenements alter column prix set not null;
alter table public.evenements alter column themes set not null;
alter table public.evenements alter column engagement set not null;
alter table public.evenements alter column lien set not null;

-- ------------------------------------------------------------
-- 4. Contrôles anti-abus appliqués PAR LA BASE
--    (impossible à contourner, même en appelant l'API directement)
-- ------------------------------------------------------------
alter table public.evenements drop constraint if exists evt_titre;
alter table public.evenements add constraint evt_titre check (char_length(titre) between 4 and 80);

-- Identifiant : uniquement un UUID (empêche d'injecter du code via l'id)
alter table public.evenements drop constraint if exists evt_id;
alter table public.evenements add constraint evt_id check (id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$');

alter table public.evenements drop constraint if exists evt_asso;
alter table public.evenements add constraint evt_asso check (char_length(asso) between 2 and 80);

alter table public.evenements drop constraint if exists evt_description;
alter table public.evenements add constraint evt_description check (char_length(description) between 10 and 500);

alter table public.evenements drop constraint if exists evt_lieu;
alter table public.evenements add constraint evt_lieu check (char_length(lieu) between 1 and 120 and char_length(quartier) <= 60);

-- Date au format du site : "AAAA-MM-JJ" ; heures "HH:MM" facultatives, fin après début
alter table public.evenements drop constraint if exists evt_date;
alter table public.evenements add constraint evt_date check (date ~ '^\d{4}-\d{2}-\d{2}$');

alter table public.evenements drop constraint if exists evt_heures;
alter table public.evenements add constraint evt_heures check (
  (heure is null or heure ~ '^\d{2}:\d{2}$')
  and (heure_fin is null or heure_fin ~ '^\d{2}:\d{2}$')
  and (heure is null or heure_fin is null or heure_fin > heure)
);

alter table public.evenements drop constraint if exists evt_zone;
alter table public.evenements add constraint evt_zone check (zone in ('lille', 'mel'));

-- Coordonnées dans la métropole lilloise
alter table public.evenements drop constraint if exists evt_coordonnees;
alter table public.evenements add constraint evt_coordonnees check (lat between 50.4 and 50.9 and lng between 2.7 and 3.4);

alter table public.evenements drop constraint if exists evt_prix;
alter table public.evenements add constraint evt_prix check (prix >= 0 and prix <= 500);

-- 1 ou 2 thématiques, parmi la liste connue (anti-abus des filtres)
alter table public.evenements drop constraint if exists evt_themes;
alter table public.evenements add constraint evt_themes check (
  cardinality(themes) between 1 and 2
  and themes <@ array['sport', 'ecologie', 'social', 'culture', 'animaux', 'education']::text[]
);

alter table public.evenements drop constraint if exists evt_engagement;
alter table public.evenements add constraint evt_engagement check (engagement in ('ponctuel', 'regulier'));

-- Lien obligatoirement en http(s) : bloque les liens "javascript:..."
alter table public.evenements drop constraint if exists evt_lien;
alter table public.evenements add constraint evt_lien check (lien ~* '^https?://[^\s]+$' and char_length(lien) <= 200);

-- Pas de doublon : même titre le même jour
drop index if exists public.evenements_sans_doublon;
create unique index evenements_sans_doublon on public.evenements (lower(titre), date);

-- ------------------------------------------------------------
-- 5. Administrateurs du site
--    Un administrateur est un utilisateur Supabase (e-mail + mot de
--    passe) dont l'identifiant figure dans la table `admins`.
--    Voir l'étape 8 en bas du fichier pour déclarer le vôtre.
-- ------------------------------------------------------------
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;

-- Chacun peut seulement vérifier s'il est lui-même admin
drop policy if exists "Lecture de sa propre ligne admin" on public.admins;
create policy "Lecture de sa propre ligne admin"
  on public.admins for select
  to authenticated
  using (user_id = auth.uid());

-- Fonction utilisée par le site et par les règles : "suis-je admin ?"
create or replace function public.est_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;
revoke all on function public.est_admin() from public;
grant execute on function public.est_admin() to anon, authenticated;

-- ------------------------------------------------------------
-- 6. Règles d'accès (RLS)
--    - tout le monde peut LIRE
--    - un utilisateur connecté (anonyme compris) peut AJOUTER,
--      à son nom, une date future, 20 événements max par 24 h
--    - l'AUTEUR ou un ADMINISTRATEUR peut SUPPRIMER
--    - personne ne peut MODIFIER depuis le site
-- ------------------------------------------------------------
alter table public.evenements enable row level security;

drop policy if exists "Lecture publique" on public.evenements;
create policy "Lecture publique"
  on public.evenements for select
  to anon, authenticated
  using (true);

drop policy if exists "Ajout par un utilisateur connecte" on public.evenements;
create policy "Ajout par un utilisateur connecte"
  on public.evenements for insert
  to authenticated
  with check (
    owner_id = auth.uid()
    and date >= to_char(now() at time zone 'Europe/Paris', 'YYYY-MM-DD')
    and (
      select count(*) from public.evenements e
      where e.owner_id = auth.uid()
        and e.created_at > now() - interval '24 hours'
    ) < 20
  );

drop policy if exists "Suppression par l'auteur" on public.evenements;
drop policy if exists "Suppression par l'auteur ou un admin" on public.evenements;
create policy "Suppression par l'auteur ou un admin"
  on public.evenements for delete
  to authenticated
  using (owner_id = auth.uid() or public.est_admin());

-- ------------------------------------------------------------
-- 7. Vérification : doit afficher 4 règles
--    (3 sur evenements, 1 sur admins)
-- ------------------------------------------------------------
select tablename, policyname, cmd from pg_policies where tablename in ('evenements', 'admins');

-- ------------------------------------------------------------
-- 8. Déclarer l'administrateur (À FAIRE APRÈS avoir créé le compte)
--    a) Authentication > Users > Add user > Create new user :
--       e-mail + mot de passe, cocher "Auto Confirm User".
--    b) Remplacer l'e-mail ci-dessous, retirer les "--" et lancer
--       uniquement ces deux lignes :
-- ------------------------------------------------------------
-- insert into public.admins (user_id)
--   select id from auth.users where email = 'admin@exemple.fr' on conflict do nothing;
