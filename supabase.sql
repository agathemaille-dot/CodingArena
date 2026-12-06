-- ============================================================
--  LilleAsso : configuration de la base Supabase
--  À coller dans Supabase > SQL Editor > New query, puis "Run".
--  Le script peut être relancé sans risque (il est idempotent).
--  L'étape 2 (vider la table) est désactivée : la table contient
--  maintenant les vrais événements.
-- ============================================================

-- ------------------------------------------------------------
-- 1. Supprimer la table en double `events`
--    (colonnes en anglais : title, category, location...).
--    Le site utilise la table `evenements`.
-- ------------------------------------------------------------
drop table if exists public.events;

-- ------------------------------------------------------------
-- 2. (Désactivé) Vider `evenements`
--    Utilisé au premier lancement pour retirer les tests. Ne pas
--    réactiver : cela effacerait les vrais événements.
-- ------------------------------------------------------------
-- delete from public.evenements;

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

-- Critères du questionnaire (saisis à la publication ; vides pour les anciens
-- événements : le site les déduit alors automatiquement)
alter table public.evenements add column if not exists causes text[] not null default '{}';
alter table public.evenements add column if not exists missions text[] not null default '{}';
alter table public.evenements add column if not exists publics text[] not null default '{}';
alter table public.evenements add column if not exists cadres text[] not null default '{}';

alter table public.evenements drop constraint if exists evt_criteres;
alter table public.evenements add constraint evt_criteres check (
  cardinality(causes) <= 2
  and causes <@ array['solidarite', 'alimentaire', 'ecologie', 'animaux', 'education', 'sport', 'sante', 'lien-social']::text[]
  and missions <@ array['accueil', 'maraude', 'distribution', 'devoirs', 'ateliers', 'stand']::text[]
  and publics <@ array['jeunes', 'adultes', 'familles', 'ages', 'handicap', 'animaux', 'environnement']::text[]
  and cadres <@ array['exterieur', 'ecole', 'sante', 'evenements']::text[]
);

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
-- 5 bis. Comptes : une ligne `profils` par compte (e-mail + mot de passe)
--    - type : particulier ou association
--    - association : nom + numéro RNA (W + 9 caractères) ou SIRET (14 chiffres)
--    - abonnement simulé (obligatoire pour publier, voir étape 6)
--    - filtres et favoris, pour les retrouver sur un autre appareil
--    Réglage Supabase : Authentication > Sign In / Providers > Email,
--    « Confirm email » désactivé (aucun e-mail envoyé).
-- ------------------------------------------------------------
create table if not exists public.profils (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  type text not null,
  prenom text not null default '',
  nom_asso text,
  identifiant_asso text,
  abonnement_formule text,
  abonnement_depuis date,
  filtres jsonb not null default '{}'::jsonb,
  favoris text[] not null default '{}',
  rappels boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profils drop constraint if exists profil_type;
alter table public.profils add constraint profil_type check (type in ('particulier', 'association'));

alter table public.profils drop constraint if exists profil_textes;
alter table public.profils add constraint profil_textes check (
  char_length(prenom) <= 80
  and (nom_asso is null or char_length(nom_asso) between 2 and 80)
  and (identifiant_asso is null or identifiant_asso ~ '^(W[0-9A-Z]{9}|[0-9]{14})$')
);

-- Une association a forcément un nom et un numéro ; seul un compte association a un abonnement
alter table public.profils drop constraint if exists profil_association;
alter table public.profils add constraint profil_association check (
  (type <> 'association' or (nom_asso is not null and identifiant_asso is not null))
  and (abonnement_formule is null or (type = 'association' and abonnement_formule in ('mois', 'an') and abonnement_depuis is not null))
);

-- Taille limitée (anti-abus)
alter table public.profils drop constraint if exists profil_tailles;
alter table public.profils add constraint profil_tailles check (
  jsonb_typeof(filtres) = 'object' and octet_length(filtres::text) <= 4000
  and cardinality(favoris) <= 300
);

alter table public.profils enable row level security;
grant select, insert, update on public.profils to authenticated;

-- Chacun ne voit et ne modifie que SON profil ; pas de profil pour un compte anonyme
drop policy if exists "Lecture de son profil" on public.profils;
create policy "Lecture de son profil"
  on public.profils for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "Creation de son profil" on public.profils;
create policy "Creation de son profil"
  on public.profils for insert
  to authenticated
  with check (user_id = auth.uid() and coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false);

drop policy if exists "Modification de son profil" on public.profils;
create policy "Modification de son profil"
  on public.profils for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- ------------------------------------------------------------
-- 6. Règles d'accès (RLS)
--    - tout le monde peut LIRE
--    - un compte ASSOCIATION ABONNÉ peut AJOUTER,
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
drop policy if exists "Ajout par une association abonnee" on public.evenements;
create policy "Ajout par une association abonnee"
  on public.evenements for insert
  to authenticated
  with check (
    owner_id = auth.uid()
    and exists (
      select 1 from public.profils p
      where p.user_id = auth.uid()
        and p.type = 'association'
        and p.abonnement_formule is not null
    )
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
-- 7. Vérification : doit afficher 7 règles
--    (3 sur evenements, 1 sur admins, 3 sur profils)
-- ------------------------------------------------------------
select tablename, policyname, cmd from pg_policies where tablename in ('evenements', 'admins', 'profils') order by tablename;

-- ------------------------------------------------------------
-- 8. Déclarer l'administrateur (À FAIRE APRÈS avoir créé le compte)
--    a) Créer le compte depuis le site (Profil > Paramètres > Créer un compte),
--       ou Authentication > Users > Add user > Create new user :
--       e-mail + mot de passe, cocher "Auto Confirm User".
--    b) Remplacer l'e-mail ci-dessous, retirer les "--" et lancer
--       uniquement ces deux lignes :
-- ------------------------------------------------------------
insert into public.admins (user_id)
  select id from auth.users where email = 'martin.dewavrin@2027.icam.fr' on conflict do nothing;
