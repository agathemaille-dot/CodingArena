/* ITAK : écran d'accueil, questionnaire en 4 étapes et écran de chargement. */

const ETAPES = [
  { cle: "causes", titre: "Quelles causes vous tiennent à cœur ?", aide: "Choisissez-en une ou plusieurs.", options: CAUSES, multiple: true },
  { cle: "disponibilites", titre: "Quand êtes-vous disponible ?", aide: "Plusieurs réponses possibles.", options: DISPONIBILITES, multiple: true },
  { cle: "zone", titre: "Où voulez-vous vous engager ?", aide: "Choisissez une zone, puis la distance maximale.", options: ZONES, multiple: false },
  { cle: "competences", titre: "Qu'aimeriez-vous faire ?", aide: "Vos envies et vos compétences, plusieurs réponses possibles.", options: COMPETENCES, multiple: true },
];

const CRITERES_VIDES = { causes: [], disponibilites: [], zone: null, distance: 10, competences: [] };

// ---------- Écran 1 : accueil ----------
function Accueil({ onCommencer, nbAssociations, aDejaUneSelection, onReprendre }) {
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
      <div className="mt-10 flex flex-col sm:flex-row gap-3 justify-center">
        <button onClick=${onCommencer} className="bouton-principal text-lg px-9 py-4 justify-center">
          ${aDejaUneSelection ? "Refaire le questionnaire" : "Commencer"} <${Icone} nom="ArrowRight" />
        </button>
        ${aDejaUneSelection && html`
          <button onClick=${onReprendre} className="bouton-secondaire text-lg px-7 py-4 justify-center">
            <${Icone} nom="Sparkles" /> Voir ma sélection
          </button>`}
      </div>
      <ul className="mt-14 grid grid-cols-1 sm:grid-cols-3 gap-4 text-left">
        ${[
          ["ListChecks", "4 questions", "Vos causes, vos disponibilités, votre quartier, vos envies."],
          ["Sparkles", "5 à 6 associations", `Choisies parmi ${nbAssociations} associations de la métropole.`],
          ["CalendarDays", "Carte et calendrier", "Où et quand vous engager, selon vos disponibilités."],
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
    <button type="button" onClick=${onClick} aria-pressed=${multiple ? choisi : undefined} role=${multiple ? undefined : "radio"} aria-checked=${multiple ? undefined : choisi}
      className=${`carte-option group ${choisi ? "carte-option-choisie" : ""}`}>
      <span className=${`w-12 h-12 shrink-0 rounded-2xl grid place-items-center transition-colors ${choisi ? "bg-white/25 text-white" : "bg-creme text-corail"}`}>
        <${Icone} nom=${option.icone} className="w-6 h-6" />
      </span>
      <span className="text-left">
        <span className="block font-bold leading-snug">${option.label}</span>
        ${option.detail && html`<span className=${`block text-sm mt-0.5 ${choisi ? "text-white/85" : "text-anthracite/60"}`}>${option.detail}</span>`}
      </span>
      <span className=${`ml-auto w-6 h-6 shrink-0 rounded-full grid place-items-center border-2 transition-all ${choisi ? "bg-white border-white text-corail" : "border-anthracite/20 text-transparent"}`}>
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
