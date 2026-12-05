/* ITAK : onglet Profil. Prénom, réponses au questionnaire, associations mises de côté ou contactées.
   Tout est enregistré sur cet appareil (localStorage), sans compte. */

function OngletProfil({ prenom, setPrenom, criteres, resultats, favoris, contactees, onFavori, onRejoindre, onRefaire, onEffacer }) {
  const [brouillon, setBrouillon] = useState(prenom);
  const [confirmer, setConfirmer] = useState(false); // confirmation intégrée (les fenêtres confirm() sont bloquées dans certains cadres)
  useEffect(() => setBrouillon(prenom), [prenom]);
  const enregistrer = () => setPrenom(brouillon.trim().slice(0, 30));

  const zone = ZONES.find((z) => z.id === criteres.zone);
  const reponses = [
    { titre: "Causes", icone: "Heart", valeurs: criteres.causes },
    { titre: "Disponibilités", icone: "CalendarDays", valeurs: criteres.disponibilites },
    { titre: "Zone", icone: "MapPin", valeurs: zone ? [zone.label + (zone.id !== "mel" ? ` · ${criteres.distance >= 999 ? "20 km et +" : `${criteres.distance} km`}` : "")] : [] },
    { titre: "Envies", icone: "Sparkles", valeurs: criteres.competences },
  ];

  // Mes associations : favoris et contactées (y compris hors de la sélection actuelle)
  const ids = [...new Set([...Object.keys(favoris), ...Object.keys(contactees)].map(Number))];
  const miennes = ids.map((id) => resultats.find((a) => a.id === id) || ASSOCIATIONS.find((a) => a.id === id)).filter(Boolean);

  return html`
    <section className="max-w-2xl mx-auto px-5 pt-6 pb-32">
      <div className="bg-white rounded-3xl shadow-douce p-6 flex items-center gap-4 apparition">
        <span className="w-16 h-16 shrink-0 rounded-full bg-gradient-to-br from-corail to-[#F2A65A] text-white text-2xl font-extrabold grid place-items-center shadow-md shadow-corail/30">
          ${prenom ? initiales(prenom) : html`<${Icone} nom="User" className="w-8 h-8" />`}
        </span>
        <form className="flex-1 min-w-0" onSubmit=${(e) => { e.preventDefault(); enregistrer(); e.target.querySelector("input").blur(); }}>
          <label className="text-sm font-semibold text-anthracite/55" for="prenom">Votre prénom</label>
          <input id="prenom" value=${brouillon} onInput=${(e) => setBrouillon(e.target.value)} onBlur=${enregistrer} maxLength="30" placeholder="Ex. Camille" autocomplete="given-name"
            className="block w-full text-2xl font-extrabold text-anthracite bg-transparent outline-none border-b-2 border-transparent focus:border-corail/40 placeholder:text-anthracite/25" />
        </form>
      </div>

      <div className="mt-8 flex items-center justify-between">
        <h2 className="text-xl font-extrabold text-anthracite">Mes réponses</h2>
        <button onClick=${onRefaire} className="text-corail font-bold text-sm flex items-center gap-1.5 hover:underline"><${Icone} nom="RotateCcw" className="w-4 h-4" /> Refaire le questionnaire</button>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        ${reponses.map((r) => html`
          <div key=${r.titre} className="bg-white rounded-3xl shadow-douce p-4">
            <p className="font-bold text-anthracite flex items-center gap-2"><${Icone} nom=${r.icone} className="w-4 h-4 text-sauge" /> ${r.titre}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              ${r.valeurs.length ? r.valeurs.map((v) => html`<span key=${v} className="rounded-full bg-creme px-2.5 py-1 text-xs font-semibold text-anthracite/80">${v}</span>`) : html`<span className="text-sm text-anthracite/45">—</span>`}
            </div>
          </div>`)}
      </div>

      <h2 className="mt-8 text-xl font-extrabold text-anthracite">Mes associations</h2>
      ${miennes.length === 0
        ? html`<p className="mt-3 bg-white rounded-3xl shadow-douce p-5 text-anthracite/65">
            Touchez le <${Icone} nom="Heart" className="w-4 h-4 inline text-corail -mt-0.5" /> d'une association pour la garder ici. Celles que vous contactez (email, téléphone, site) s'y ajoutent aussi.
          </p>`
        : html`<ul className="mt-3 grid gap-3">
            ${miennes.map((a) => html`
              <li key=${a.id} className="bg-white rounded-3xl shadow-douce p-4 flex items-center gap-3">
                <span className="w-11 h-11 shrink-0 rounded-2xl grid place-items-center" style=${{ background: causeDe(a).couleur + "22", color: causeDe(a).couleur }}><${Icone} nom=${causeDe(a).icone} /></span>
                <button onClick=${() => onRejoindre(a)} className="min-w-0 flex-1 text-left">
                  <span className="block font-bold text-anthracite leading-snug truncate">${a.nom}</span>
                  <span className="flex flex-wrap items-center gap-1.5 mt-1 text-xs">
                    <span className="text-anthracite/55">${a.ville}</span>
                    ${contactees[a.id] && html`<span className="rounded-full bg-sauge/20 text-[#3F7F62] font-bold px-2 py-px">Contactée le ${new Date(contactees[a.id]).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}</span>`}
                    ${!resultats.some((x) => x.id === a.id) && html`<span className="rounded-full bg-anthracite/10 text-anthracite/55 font-bold px-2 py-px">hors sélection</span>`}
                  </span>
                </button>
                <button onClick=${() => onFavori(a.id)} aria-pressed=${!!favoris[a.id]} aria-label=${favoris[a.id] ? "Retirer des favoris" : "Ajouter aux favoris"} className=${`w-10 h-10 rounded-full grid place-items-center ${favoris[a.id] ? "text-corail" : "text-anthracite/30 hover:text-corail"}`}>
                  <${Icone} nom="Heart" className="w-6 h-6" fill=${favoris[a.id] ? "currentColor" : "none"} />
                </button>
              </li>`)}
          </ul>`}

      <div className="mt-10 text-center">
        ${confirmer
          ? html`<div className="inline-flex flex-col items-center gap-3 bg-white rounded-3xl shadow-douce p-5" role="alertdialog" aria-label="Confirmer l'effacement">
              <p className="font-semibold text-anthracite">Effacer votre prénom, vos réponses, vos associations et la conversation sur cet appareil ?</p>
              <div className="flex gap-2">
                <button onClick=${() => setConfirmer(false)} className="bouton-secondaire">Annuler</button>
                <button onClick=${onEffacer} className="bouton-principal"><${Icone} nom="Trash2" className="w-4 h-4" /> Oui, effacer</button>
              </div>
            </div>`
          : html`<button onClick=${() => setConfirmer(true)} className="text-sm font-semibold text-anthracite/45 hover:text-corail inline-flex items-center gap-1.5">
              <${Icone} nom="Trash2" className="w-4 h-4" /> Effacer mes données sur cet appareil
            </button>`}
      </div>
    </section>`;
}
