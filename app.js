/* ITAK : trouver l'association lilloise qui vous ressemble.
   React 18 + htm (syntaxe proche du JSX, sans étape de compilation) + Tailwind CSS + Lucide.
   Les données et le filtrage sont dans mockAssociations.js. */

const { useState, useEffect, useRef } = React;
const html = htm.bind(React.createElement);

// ---------- Icônes Lucide (repli sur un cercle si un nom n'existe pas) ----------
function Icone({ nom, className = "w-5 h-5", ...reste }) {
  const Composant = LucideReact[nom] || LucideReact.Circle;
  return html`<${Composant} className=${className} aria-hidden="true" strokeWidth=${2} ...${reste} />`;
}

// ---------- Les 4 étapes du questionnaire ----------
const ETAPES = [
  { cle: "causes", titre: "Quelles causes vous tiennent à cœur ?", aide: "Choisissez-en une ou plusieurs.", options: CAUSES, multiple: true },
  { cle: "disponibilites", titre: "Quand êtes-vous disponible ?", aide: "Plusieurs réponses possibles.", options: DISPONIBILITES, multiple: true },
  { cle: "zone", titre: "Où voulez-vous vous engager ?", aide: "Choisissez une zone, puis la distance maximale.", options: ZONES, multiple: false },
  { cle: "competences", titre: "Qu'aimeriez-vous faire ?", aide: "Vos envies et vos compétences, plusieurs réponses possibles.", options: COMPETENCES, multiple: true },
];

const CRITERES_VIDES = { causes: [], disponibilites: [], zone: null, distance: 10, competences: [] };

function lireCriteres() {
  try { return { ...CRITERES_VIDES, ...JSON.parse(localStorage.getItem("itak-criteres")) }; }
  catch { return CRITERES_VIDES; }
}

// ---------- En-tête ----------
function EnTete({ onAccueil }) {
  return html`
    <header className="sticky top-0 z-20 bg-creme/85 backdrop-blur border-b border-anthracite/5">
      <div className="max-w-5xl mx-auto px-5 h-16 flex items-center">
        <button onClick=${onAccueil} className="flex items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-corail" aria-label="ITAK, retour à l'accueil">
          <img src="logo.svg" alt="" className="w-9 h-9" />
          <span className="font-extrabold text-xl tracking-wide text-anthracite">ITAK</span>
        </button>
        <span className="ml-auto text-sm text-anthracite/60 hidden sm:flex items-center gap-1.5">
          <${Icone} nom="MapPin" className="w-4 h-4 text-sauge" /> Lille & métropole
        </span>
      </div>
    </header>`;
}

// ---------- Écran 1 : accueil ----------
function Accueil({ onCommencer, nbAssociations }) {
  return html`
    <section className="max-w-3xl mx-auto px-5 pt-14 pb-20 sm:pt-24 text-center apparition">
      <div className="relative inline-flex mb-8">
        <span className="absolute inset-0 rounded-full bg-corail/20 animate-ping-lent"></span>
        <span className="relative w-20 h-20 rounded-full bg-white shadow-douce grid place-items-center">
          <${Icone} nom="HandHeart" className="w-10 h-10 text-corail" />
        </span>
      </div>
      <h1 className="text-4xl sm:text-5xl font-extrabold text-anthracite leading-tight">
        Donnez un peu de temps,<br /><span className="text-corail">changez beaucoup de choses.</span>
      </h1>
      <p className="mt-5 text-lg sm:text-xl text-anthracite/75">Trouvez l'association lilloise qui vous ressemble en 1 minute.</p>
      <button onClick=${onCommencer} className="bouton-principal mt-10 text-lg px-9 py-4">
        Commencer <${Icone} nom="ArrowRight" />
      </button>
      <ul className="mt-14 grid grid-cols-1 sm:grid-cols-3 gap-4 text-left">
        ${[
          ["ListChecks", "4 questions", "Vos causes, vos disponibilités, votre quartier, vos envies."],
          ["Sparkles", "5 à 6 associations", `Choisies parmi ${nbAssociations} associations de la métropole.`],
          ["Mail", "Un contact direct", "Leurs coordonnées officielles pour les rejoindre."],
        ].map(([icone, titre, texte]) => html`
          <li key=${titre} className="bg-white rounded-3xl p-5 shadow-douce">
            <span className="w-10 h-10 rounded-2xl bg-sauge/15 text-sauge grid place-items-center mb-3"><${Icone} nom=${icone} /></span>
            <p className="font-bold text-anthracite">${titre}</p>
            <p className="text-sm text-anthracite/65 mt-1">${texte}</p>
          </li>`)}
      </ul>
    </section>`;
}

// ---------- Écran 2 : questionnaire ----------
function CarteOption({ option, choisi, onClick, multiple }) {
  return html`
    <button type="button" onClick=${onClick} aria-pressed=${choisi} role=${multiple ? undefined : "radio"} aria-checked=${multiple ? undefined : choisi}
      className=${`carte-option group ${choisi ? "carte-option-choisie" : ""}`}>
      <span className=${`w-12 h-12 shrink-0 rounded-2xl grid place-items-center transition-colors ${choisi ? "bg-white/25 text-white" : "bg-creme text-corail"}`}>
        <${Icone} nom=${option.icone} className="w-6 h-6" />
      </span>
      <span className="text-left">
        <span className="block font-bold leading-snug">${option.label}</span>
        ${option.detail && html`<span className=${`block text-sm mt-0.5 ${choisi ? "text-white/85" : "text-anthracite/60"}`}>${option.detail}</span>`}
      </span>
      <span className=${`ml-auto w-6 h-6 shrink-0 rounded-full grid place-items-center border-2 transition-all ${choisi ? "bg-white border-white text-corail scale-100" : "border-anthracite/20 text-transparent"}`}>
        <${Icone} nom="Check" className="w-4 h-4" strokeWidth=${3} />
      </span>
    </button>`;
}

function Questionnaire({ criteres, setCriteres, etape, setEtape, onTerminer, onAccueil }) {
  const e = ETAPES[etape];
  const valeur = criteres[e.cle];
  const valide = e.multiple ? valeur.length > 0 : !!valeur;
  const titreRef = useRef(null);
  useEffect(() => { titreRef.current?.focus(); }, [etape]);

  function basculer(id) {
    if (e.multiple) {
      setCriteres({ ...criteres, [e.cle]: valeur.includes(id) ? valeur.filter((v) => v !== id) : [...valeur, id] });
    } else {
      setCriteres({ ...criteres, zone: id, distance: id === "mel" ? 0 : criteres.distance || 10 });
    }
  }

  const derniere = etape === ETAPES.length - 1;
  return html`
    <section className="max-w-2xl mx-auto px-5 pt-8 pb-32">
      <div className="mb-8">
        <div className="flex items-center justify-between text-sm font-semibold text-anthracite/60 mb-2">
          <span>Étape ${etape + 1} sur ${ETAPES.length}</span>
          <span>${Math.round(((etape + (valide ? 1 : 0)) / ETAPES.length) * 100)} %</span>
        </div>
        <div className="h-2.5 rounded-full bg-anthracite/10 overflow-hidden" role="progressbar" aria-valuemin="1" aria-valuemax=${ETAPES.length} aria-valuenow=${etape + 1}>
          <div className="h-full rounded-full bg-gradient-to-r from-corail to-sauge transition-all duration-500" style=${{ width: `${((etape + (valide ? 1 : 0.35)) / ETAPES.length) * 100}%` }}></div>
        </div>
      </div>

      <div key=${etape} className="apparition">
        <h2 ref=${titreRef} tabIndex="-1" className="text-2xl sm:text-3xl font-extrabold text-anthracite outline-none">${e.titre}</h2>
        <p className="text-anthracite/65 mt-1.5 mb-6">${e.aide}</p>

        <div className=${`grid gap-3 ${e.options.length > 4 ? "sm:grid-cols-2" : ""}`} role=${e.multiple ? "group" : "radiogroup"} aria-label=${e.titre}>
          ${e.options.map((o) => html`
            <${CarteOption} key=${o.id} option=${o} multiple=${e.multiple}
              choisi=${e.multiple ? valeur.includes(o.id) : valeur === o.id}
              onClick=${() => basculer(o.id)} />`)}
        </div>

        ${e.cle === "zone" && html`
          <div className=${`mt-7 bg-white rounded-3xl p-5 shadow-douce transition-opacity ${criteres.zone && criteres.zone !== "mel" ? "" : "opacity-50"}`}>
            <p className="font-bold text-anthracite flex items-center gap-2"><${Icone} nom="Navigation" className="w-5 h-5 text-sauge" /> Distance maximale</p>
            <p className="text-sm text-anthracite/60 mb-4">${criteres.zone === "mel" ? "Toute la métropole est incluse." : "Autour du centre de la zone choisie."}</p>
            <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Distance maximale">
              ${DISTANCES.map((d) => html`
                <button key=${d.km} type="button" role="radio" aria-checked=${criteres.distance === d.km}
                  disabled=${!criteres.zone || criteres.zone === "mel"}
                  onClick=${() => setCriteres({ ...criteres, distance: d.km })}
                  className=${`py-3 rounded-2xl font-bold transition-all disabled:cursor-not-allowed ${criteres.distance === d.km && criteres.zone !== "mel" ? "bg-sauge text-white shadow-md" : "bg-creme text-anthracite hover:bg-sauge/15"}`}>
                  ${d.label}
                </button>`)}
            </div>
          </div>`}
      </div>

      <nav className="fixed bottom-0 inset-x-0 z-20 bg-creme/90 backdrop-blur border-t border-anthracite/5">
        <div className="max-w-2xl mx-auto px-5 py-4 flex items-center gap-3">
          <button type="button" onClick=${() => (etape === 0 ? onAccueil() : setEtape(etape - 1))} className="bouton-secondaire">
            <${Icone} nom="ArrowLeft" /> Précédent
          </button>
          ${!valide && html`<span className="text-sm text-anthracite/55 hidden sm:block">Choisissez au moins une option</span>`}
          <button type="button" disabled=${!valide} onClick=${() => (derniere ? onTerminer() : setEtape(etape + 1))} className="bouton-principal ml-auto">
            ${derniere ? html`<${Icone} nom="Sparkles" /> Découvrir mes associations` : html`Suivant <${Icone} nom="ArrowRight" />`}
          </button>
        </div>
      </nav>
    </section>`;
}

// ---------- Écran de chargement ----------
function Chargement() {
  return html`
    <section className="max-w-xl mx-auto px-5 py-28 text-center apparition" role="status" aria-live="polite">
      <div className="relative w-24 h-24 mx-auto mb-8">
        <span className="absolute inset-0 rounded-full border-4 border-sauge/25"></span>
        <span className="absolute inset-0 rounded-full border-4 border-transparent border-t-corail animate-spin"></span>
        <span className="absolute inset-0 grid place-items-center text-corail"><${Icone} nom="HandHeart" className="w-9 h-9" /></span>
      </div>
      <h2 className="text-2xl font-extrabold text-anthracite">Nous cherchons les associations faites pour vous…</h2>
      <p className="mt-3 text-anthracite/65">On compare vos causes, vos disponibilités, votre zone et vos envies.</p>
    </section>`;
}

// ---------- Écran 3 : résultats ----------
function CarteAssociation({ asso, index, onRejoindre }) {
  const cause = CAUSES.find((c) => c.id === asso.cause);
  return html`
    <article className="bg-white rounded-3xl p-6 shadow-douce flex flex-col hover:-translate-y-1 hover:shadow-lg transition-all duration-300 apparition" style=${{ animationDelay: `${index * 70}ms` }}>
      <div className="flex items-start gap-3">
        <span className="w-12 h-12 shrink-0 rounded-2xl grid place-items-center" style=${{ background: cause.couleur + "22", color: cause.couleur }}>
          <${Icone} nom=${cause.icone} className="w-6 h-6" />
        </span>
        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold" style=${{ background: cause.couleur + "1f", color: cause.couleur }}>${cause.label}</span>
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

function Resultats({ resultats, onModifier, onRejoindre }) {
  return html`
    <section className="max-w-5xl mx-auto px-5 pt-10 pb-20">
      <div className="flex flex-col sm:flex-row sm:items-end gap-4 mb-8 apparition">
        <div>
          <p className="text-sauge font-bold flex items-center gap-1.5"><${Icone} nom="Sparkles" className="w-4 h-4" /> Votre sélection</p>
          <h2 className="text-3xl font-extrabold text-anthracite mt-1">${resultats.length} associations faites pour vous</h2>
        </div>
        <button onClick=${onModifier} className="bouton-secondaire sm:ml-auto self-start">
          <${Icone} nom="SlidersHorizontal" /> Modifier mes critères
        </button>
      </div>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        ${resultats.map((a, i) => html`<${CarteAssociation} key=${a.id} asso=${a} index=${i} onRejoindre=${onRejoindre} />`)}
      </div>
      <p className="mt-10 text-center text-xs text-anthracite/50">Coordonnées issues des sites officiels des associations. Vérifiez sur leur site avant de vous déplacer.</p>
    </section>`;
}

// ---------- Modale « Rejoindre » ----------
function ModaleContact({ asso, onFermer, onToast }) {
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
    onToast("Email copié ✓");
  }

  const cause = CAUSES.find((c) => c.id === asso.cause);
  const ligne = (icone, contenu) => html`
    <li className="flex items-start gap-3 py-3 border-b border-anthracite/5 last:border-0">
      <span className="w-9 h-9 shrink-0 rounded-xl bg-creme text-sauge grid place-items-center"><${Icone} nom=${icone} className="w-[18px] h-[18px]" /></span>
      <span className="pt-1.5 min-w-0 break-words">${contenu}</span>
    </li>`;
  const lienInscription = asso.inscription || asso.site;

  return html`
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-5">
      <div className="absolute inset-0 bg-anthracite/40 backdrop-blur-sm fondu" onClick=${onFermer}></div>
      <div ref=${boiteRef} tabIndex="-1" role="dialog" aria-modal="true" aria-labelledby="titre-modale"
        className="relative w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl p-6 shadow-2xl outline-none montee max-h-[92vh] overflow-y-auto">
        <button onClick=${onFermer} className="absolute top-4 right-4 w-9 h-9 rounded-full bg-creme grid place-items-center text-anthracite/70 hover:text-anthracite" aria-label="Fermer">
          <${Icone} nom="X" />
        </button>
        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold" style=${{ background: cause.couleur + "1f", color: cause.couleur }}>${cause.label}</span>
        <h2 id="titre-modale" className="mt-3 text-2xl font-extrabold text-anthracite pr-10">${asso.nom}</h2>
        ${asso.description && html`<p className="mt-2 text-anthracite/70">${asso.description}</p>`}

        <ul className="mt-4">
          ${asso.email && ligne("Mail", html`<a className="lien" href=${`mailto:${asso.email}`}>${asso.email}</a>`)}
          ${asso.telephone && ligne("Phone", html`<a className="lien" href=${`tel:${asso.telephone.replace(/\s/g, "")}`}>${asso.telephone}</a>`)}
          ${asso.adresse && ligne("MapPin", asso.adresse)}
          ${asso.site && ligne("Globe", html`<a className="lien" href=${asso.site} target="_blank" rel="noopener">${asso.site.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}</a>`)}
        </ul>

        <div className="mt-5 grid gap-2.5">
          <a href=${lienInscription} target="_blank" rel="noopener" className="bouton-principal justify-center">
            <${Icone} nom="ExternalLink" /> ${asso.inscription ? "Devenir bénévole sur leur site" : "Aller sur leur site"}
          </a>
          ${asso.email
            ? html`<button onClick=${copierEmail} className="bouton-secondaire justify-center"><${Icone} nom="Copy" /> Copier l'email</button>`
            : html`<p className="text-sm text-anthracite/60 text-center">Pas d'email public : contactez-les via leur site.</p>`}
        </div>
      </div>
    </div>`;
}

// ---------- Application ----------
function App() {
  const [ecran, setEcran] = useState("accueil"); // accueil | questionnaire | chargement | resultats
  const [etape, setEtape] = useState(0);
  const [criteres, setCriteres] = useState(lireCriteres);
  const [resultats, setResultats] = useState([]);
  const [contact, setContact] = useState(null);
  const [toast, setToast] = useState("");

  useEffect(() => { localStorage.setItem("itak-criteres", JSON.stringify(criteres)); }, [criteres]);
  useEffect(() => { window.scrollTo({ top: 0, behavior: "smooth" }); }, [ecran, etape]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(""), 2200); return () => clearTimeout(t); }, [toast]);

  async function terminer() {
    setEcran("chargement");
    const [liste] = await Promise.all([rechercherAssociations(criteres), new Promise((r) => setTimeout(r, 1600))]);
    setResultats(liste);
    setEcran("resultats");
  }

  return html`
    <div className="min-h-screen flex flex-col">
      <${EnTete} onAccueil=${() => setEcran("accueil")} />
      <main className="flex-1">
        ${ecran === "accueil" && html`<${Accueil} nbAssociations=${ASSOCIATIONS.length} onCommencer=${() => { setEtape(0); setEcran("questionnaire"); }} />`}
        ${ecran === "questionnaire" && html`<${Questionnaire} criteres=${criteres} setCriteres=${setCriteres} etape=${etape} setEtape=${setEtape} onTerminer=${terminer} onAccueil=${() => setEcran("accueil")} />`}
        ${ecran === "chargement" && html`<${Chargement} />`}
        ${ecran === "resultats" && html`<${Resultats} resultats=${resultats} onRejoindre=${setContact} onModifier=${() => { setEtape(0); setEcran("questionnaire"); }} />`}
      </main>
      ${contact && html`<${ModaleContact} asso=${contact} onFermer=${() => setContact(null)} onToast=${setToast} />`}
      <div role="status" aria-live="polite"
        className=${`fixed left-1/2 -translate-x-1/2 bottom-24 z-[60] px-5 py-3 rounded-2xl bg-anthracite text-white font-semibold shadow-xl transition-all duration-300 ${toast ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3 pointer-events-none"}`}>
        ${toast}
      </div>
    </div>`;
}

ReactDOM.createRoot(document.getElementById("root")).render(html`<${App} />`);
