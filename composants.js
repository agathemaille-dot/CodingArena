/* ITAK : composants partagés (icônes, en-tête, carte d'association, fenêtre de contact).
   React 18 + htm (syntaxe proche du JSX, sans compilation). */

const { useState, useEffect, useRef, useMemo } = React;
const html = htm.bind(React.createElement);

// ---------- Icônes Lucide (repli sur un cercle si un nom n'existe pas) ----------
function Icone({ nom, className = "w-5 h-5", ...reste }) {
  const Composant = LucideReact[nom] || LucideReact.Circle;
  return html`<${Composant} className=${className} aria-hidden="true" strokeWidth=${2} ...${reste} />`;
}

const causeDe = (asso) => CAUSES.find((c) => c.id === asso.cause);
const initiales = (texte) => (texte || "").trim().split(/\s+/).map((m) => m[0]).join("").slice(0, 2).toUpperCase();
const nomCourt = (asso) => asso.nom.split(" – ")[0];

function BadgeCause({ asso, petit }) {
  const c = causeDe(asso);
  return html`<span className=${`inline-flex items-center gap-1 rounded-full font-bold ${petit ? "px-2 py-0.5 text-[11px]" : "px-3 py-1 text-xs"}`}
    style=${{ background: c.couleur + "1f", color: c.couleur }}>${c.label}</span>`;
}

// Logo dessiné en SVG dans la page (pas de fichier image à charger)
function Logo({ className = "w-9 h-9" }) {
  return html`<svg viewBox="0 0 64 64" className=${className} aria-hidden="true">
    <rect width="64" height="64" rx="18" fill="#E07A5F" />
    <path d="M32 50s-15-8.6-18.3-17.8C11.4 25.6 15.6 18 22.6 18c4.1 0 7.3 2.3 9.4 5.6 2.1-3.3 5.3-5.6 9.4-5.6 7 0 11.2 7.6 8.9 14.2C47 41.4 32 50 32 50Z" fill="#FAF8F5" />
    <path d="M32 44c0-7 4-12.5 11-14-.6 7.2-4.6 12.4-11 14Z" fill="#81B29A" />
    <path d="M32 44c0-5-2.4-9-7-10.5.3 5 2.8 8.8 7 10.5Z" fill="#81B29A" opacity=".75" />
  </svg>`;
}

// ---------- En-tête ----------
function EnTete({ onAccueil, prenom, onProfil }) {
  return html`
    <header className="sticky top-0 z-30 bg-creme/85 backdrop-blur border-b border-anthracite/5">
      <div className="max-w-5xl mx-auto px-5 h-16 flex items-center">
        <button onClick=${onAccueil} className="flex items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-corail" aria-label="ITAK, retour à l'accueil">
          <${Logo} />
          <span className="font-extrabold text-xl tracking-wide text-anthracite">ITAK</span>
        </button>
        <span className="ml-auto text-sm text-anthracite/60 hidden sm:flex items-center gap-1.5">
          <${Icone} nom="MapPin" className="w-4 h-4 text-sauge" /> Lille & métropole
        </span>
        ${onProfil && html`
          <button onClick=${onProfil} className="ml-auto sm:ml-4 w-9 h-9 rounded-full bg-corail text-white font-extrabold text-sm grid place-items-center shadow-md shadow-corail/30" aria-label="Mon profil">
            ${prenom ? initiales(prenom) : html`<${Icone} nom="User" className="w-[18px] h-[18px]" />`}
          </button>`}
      </div>
    </header>`;
}

// ---------- Carte d'une association ----------
function CarteAssociation({ asso, index = 0, onRejoindre, favori, onFavori, active }) {
  const cause = causeDe(asso);
  return html`
    <article id=${`asso-${asso.id}`} className=${`bg-white rounded-3xl p-6 shadow-douce flex flex-col transition-all duration-300 apparition ring-2 ${active ? "ring-corail -translate-y-1 shadow-lg" : "ring-transparent hover:-translate-y-1 hover:shadow-lg"}`}
      style=${{ animationDelay: `${index * 70}ms` }}>
      <div className="flex items-start gap-3">
        <span className="w-12 h-12 shrink-0 rounded-2xl grid place-items-center" style=${{ background: cause.couleur + "22", color: cause.couleur }}>
          <${Icone} nom=${cause.icone} className="w-6 h-6" />
        </span>
        <${BadgeCause} asso=${asso} />
        ${onFavori && html`
          <button onClick=${() => onFavori(asso.id)} aria-pressed=${!!favori} aria-label=${favori ? "Retirer de mes associations" : "Ajouter à mes associations"}
            className=${`ml-auto -mt-1 -mr-1 w-10 h-10 rounded-full grid place-items-center transition-all active:scale-90 ${favori ? "text-corail" : "text-anthracite/30 hover:text-corail"}`}>
            <${Icone} nom="Heart" className="w-6 h-6" fill=${favori ? "currentColor" : "none"} />
          </button>`}
      </div>
      <h3 className="mt-4 text-lg font-extrabold text-anthracite leading-snug">${asso.nom}</h3>
      <p className="mt-1.5 text-sm text-anthracite/60 flex items-center gap-1.5">
        <${Icone} nom="MapPin" className="w-4 h-4 text-sauge" /> ${asso.ville}${asso.distanceKm != null ? html` <span className="text-anthracite/40">· à ${asso.distanceKm < 1 ? "moins d'1" : Math.round(asso.distanceKm)} km</span>` : ""}
      </p>
      <div className="mt-auto pt-6">
        <button onClick=${() => onRejoindre(asso)} className="bouton-principal w-full justify-center">
          <${Icone} nom="UserPlus" /> Rejoindre / S'affilier
        </button>
      </div>
    </article>`;
}

// ---------- Fenêtre « Rejoindre » ----------
function ModaleContact({ asso, onFermer, onToast, favori, onFavori, onContact }) {
  const boiteRef = useRef(null);
  useEffect(() => {
    const precedent = document.activeElement;
    boiteRef.current?.focus();
    const touche = (e) => { if (e.key === "Escape") onFermer(); };
    document.addEventListener("keydown", touche);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", touche); document.body.style.overflow = ""; precedent?.focus?.(); };
  }, []);

  async function copierEmail() {
    try { await navigator.clipboard.writeText(asso.email); }
    catch {
      const t = document.createElement("textarea"); t.value = asso.email; document.body.appendChild(t); t.select();
      document.execCommand("copy"); t.remove();
    }
    onContact(asso.id);
    onToast("Email copié ✓");
  }

  const contact = () => onContact(asso.id);
  const ligne = (icone, contenu) => html`
    <li className="flex items-start gap-3 py-3 border-b border-anthracite/5 last:border-0">
      <span className="w-9 h-9 shrink-0 rounded-xl bg-creme text-sauge grid place-items-center"><${Icone} nom=${icone} className="w-[18px] h-[18px]" /></span>
      <span className="pt-1.5 min-w-0 break-words">${contenu}</span>
    </li>`;
  const lienInscription = asso.inscription || asso.site;
  const prochaine = prochainesDates([asso])[0];

  return html`
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-5">
      <div className="absolute inset-0 bg-anthracite/40 backdrop-blur-sm fondu" onClick=${onFermer}></div>
      <div ref=${boiteRef} tabIndex="-1" role="dialog" aria-modal="true" aria-labelledby="titre-modale"
        className="relative w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl p-6 shadow-2xl outline-none montee max-h-[92vh] overflow-y-auto">
        <button onClick=${onFermer} className="absolute top-4 right-4 w-9 h-9 rounded-full bg-creme grid place-items-center text-anthracite/70 hover:text-anthracite" aria-label="Fermer">
          <${Icone} nom="X" />
        </button>
        <${BadgeCause} asso=${asso} />
        <h2 id="titre-modale" className="mt-3 text-2xl font-extrabold text-anthracite pr-10">${asso.nom}</h2>
        ${asso.description && html`<p className="mt-2 text-anthracite/70">${asso.description}</p>`}
        ${prochaine && html`
          <p className="mt-3 inline-flex items-center gap-2 rounded-2xl bg-sauge/15 px-3 py-2 text-sm font-semibold text-anthracite">
            <${Icone} nom="CalendarDays" className="w-4 h-4 text-sauge" /> Prochaine date : ${formaterDate(prochaine.date)}${prochaine.debut ? ` à ${prochaine.debut.replace(":", "h")}` : ""} · ${prochaine.titre}
          </p>`}

        <ul className="mt-4">
          ${asso.email && ligne("Mail", html`<a className="lien" href=${`mailto:${asso.email}`} onClick=${contact}>${asso.email}</a>`)}
          ${asso.telephone && ligne("Phone", html`<a className="lien" href=${`tel:${asso.telephone.replace(/\s/g, "")}`} onClick=${contact}>${asso.telephone}</a>`)}
          ${asso.adresse && ligne("MapPin", asso.adresse)}
          ${asso.site && ligne("Globe", html`<a className="lien" href=${asso.site} target="_blank" rel="noopener" onClick=${contact}>${asso.site.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}</a>`)}
        </ul>

        <div className="mt-5 grid gap-2.5">
          <a href=${lienInscription} target="_blank" rel="noopener" onClick=${contact} className="bouton-principal justify-center">
            <${Icone} nom="ExternalLink" /> ${asso.inscription ? "Devenir bénévole sur leur site" : "Aller sur leur site"}
          </a>
          ${asso.email
            ? html`<button onClick=${copierEmail} className="bouton-secondaire justify-center"><${Icone} nom="Copy" /> Copier l'email</button>`
            : html`<p className="text-sm text-anthracite/60 text-center">Pas d'email public : contactez-les via leur site.</p>`}
          <button onClick=${() => onFavori(asso.id)} aria-pressed=${!!favori} className="bouton-secondaire justify-center">
            <${Icone} nom="Heart" className=${`w-5 h-5 ${favori ? "text-corail" : ""}`} fill=${favori ? "currentColor" : "none"} />
            ${favori ? "Dans mes associations" : "Ajouter à mes associations"}
          </button>
        </div>
      </div>
    </div>`;
}

// ---------- Dates ----------
const JOURS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];
function aujourdhuiISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function formaterDate(iso, options = { weekday: "long", day: "numeric", month: "long" }) {
  const [a, m, j] = iso.split("-").map(Number);
  return new Date(a, m - 1, j).toLocaleDateString("fr-FR", options);
}
// Dates publiées à venir pour une liste d'associations, triées
function prochainesDates(assos) {
  const auj = aujourdhuiISO();
  return assos.flatMap((a) => (a.evenements || []).map((e) => ({ ...e, asso: a })))
    .filter((e) => e.date >= auj)
    .sort((x, y) => (x.date + (x.debut || "")).localeCompare(y.date + (y.debut || "")));
}
