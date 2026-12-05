/* ITAK : onglet Chat, avec l'assistant ITAK.
   L'assistant répond uniquement à partir des données de l'appli (vos associations sélectionnées) :
   pas d'IA externe, pas de clé API, pas de réponses inventées au nom des associations. */

const sansAccents = (t) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

// Mots qui permettent de reconnaître chaque association dans une question
const MOTS_ASSO = (a) => {
  const n = sansAccents(a.nom);
  const mots = [];
  if (n.includes("secours populaire")) mots.push("secours", "spf");
  if (n.includes("banque alimentaire")) mots.push("banque");
  if (n.includes("petits freres")) mots.push("petits freres", "pfp");
  if (n.includes("habitat")) mots.push("habitat", "humanisme");
  if (n.includes("blongios")) mots.push("blongios");
  if (n.includes("spa")) mots.push("spa", "refuge");
  if (n.includes("afev")) mots.push("afev", "mentorat");
  if (n.includes("ligue")) mots.push("ligue", "cancer");
  if (n.includes("non-lieu")) mots.push("non-lieu", "non lieu");
  if (n.includes("croix-rouge")) mots.push("croix-rouge", "croix rouge");
  return mots;
};
const MOTS_CAUSE = {
  "Social & Solidarité": ["social", "solidar", "precarit", "alimentaire", "pauvre", "sdf", "isole"],
  "Écologie & Environnement": ["ecolo", "environnement", "nature", "climat", "planete"],
  "Protection animale": ["animal", "animaux", "chien", "chat"],
  "Éducation & Jeunesse": ["educat", "jeune", "enfant", "scolaire", "devoirs", "etudiant"],
  "Santé": ["sante", "malade", "hopital", "cancer"],
  "Culture": ["culture", "art", "musee", "patrimoine", "expo"],
};
const MOTS_JOUR = { lundi: 1, mardi: 2, mercredi: 3, jeudi: 4, vendredi: 5, samedi: 6, dimanche: 7 };

const liste = (assos) => assos.map((a) => `• ${nomCourt(a)} (${a.ville})`).join("\n");

function repondre(question, assos, prenom) {
  const q = sansAccents(question);
  const r = (texte, ids = []) => ({ de: "itak", texte, assos: ids });

  if (/^(salut|bonjour|hello|coucou|hey|bonsoir)\b/.test(q))
    return r(`Bonjour${prenom ? ` ${prenom}` : ""} ! Je connais vos ${assos.length} associations. Demandez-moi par exemple « qui est dispo le samedi ? », « la plus proche ? » ou « comment contacter la SPA ? ».`);
  if (/merci/.test(q)) return r("Avec plaisir ! Bon engagement 💛");

  // Une association précise
  const citee = ASSOCIATIONS.find((a) => MOTS_ASSO(a).some((m) => new RegExp(`(^|[^a-z])${m}([^a-z]|$)`).test(q)));
  if (citee && !assos.some((a) => a.id === citee.id))
    return r(`${nomCourt(citee)} ne fait pas partie de votre sélection : elle ne correspond pas à vos réponses au questionnaire. Vous pouvez refaire le questionnaire depuis votre profil.`);
  if (citee) {
    const a = assos.find((x) => x.id === citee.id);
    const prochaine = prochainesDates([a])[0];
    const lignes = [
      `${a.nom} (${a.ville}) : ${a.description}`,
      a.email ? `Email : ${a.email}` : null,
      a.telephone ? `Téléphone : ${a.telephone}` : null,
      a.adresse ? `Adresse : ${a.adresse}` : null,
      prochaine ? `Prochaine date : ${formaterDate(prochaine.date)}${prochaine.debut ? ` à ${prochaine.debut.replace(":", "h")}` : ""}, ${prochaine.titre}.` : null,
      `Disponibilités habituelles : ${a.disponibilites.join(", ").toLowerCase()}.`,
    ].filter(Boolean);
    return r(lignes.join("\n"), [a.id]);
  }

  // Dates
  if (/(date|quand|prochain|agenda|evenement|calendrier)/.test(q)) {
    const dates = prochainesDates(assos).slice(0, 4);
    if (!dates.length) return r("Vos associations n'ont pas publié de date précise pour le moment. Regardez la semaine type dans l'onglet Calendrier et contactez-les pour convenir d'un moment.");
    return r("Les prochaines dates publiées :\n" + dates.map((e) => `• ${formaterDate(e.date)}${e.debut ? ` à ${e.debut.replace(":", "h")}` : ""} : ${e.titre} (${nomCourt(e.asso)})`).join("\n"),
      [...new Set(dates.map((e) => e.asso.id))]);
  }

  // Un jour ou une période
  const jour = Object.entries(MOTS_JOUR).find(([m]) => q.includes(m))?.[1];
  const periode = /week-?end/.test(q) ? "Le week-end" : /soir/.test(q) ? "Le soir" : /semaine|journee/.test(q) ? "En semaine" : /ponctuel/.test(q) ? "Missions ponctuelles" : null;
  if (jour || periode) {
    const ok = assos.filter((a) => {
      if (periode === "Missions ponctuelles") return a.disponibilites.includes(periode);
      return creneauxDe(a).some((c) => (jour ? c.jours.includes(jour) : true) && (!periode || periodeDe(c, jour || c.jours[0]) === periode));
    });
    const quand = jour ? `le ${Object.keys(MOTS_JOUR)[jour - 1]}` : periode.toLowerCase();
    return ok.length
      ? r(`Disponibles ${quand} (d'après leurs créneaux publiés ou habituels) :\n${liste(ok)}`, ok.map((a) => a.id))
      : r(`Aucune de vos associations n'indique de créneau ${quand}.`);
  }

  // La plus proche
  if (/(proche|pres de|loin|distance|km)/.test(q)) {
    const tri = assos.filter((a) => a.distanceKm != null).sort((a, b) => a.distanceKm - b.distanceKm);
    if (!tri.length) return r("Vous avez choisi toute la métropole : je n'ai pas de point de départ pour calculer les distances. Choisissez une zone dans le questionnaire pour les avoir.");
    return r("Par distance depuis le centre de votre zone :\n" + tri.map((a) => `• ${nomCourt(a)} : ${a.distanceKm < 1 ? "moins d'1" : Math.round(a.distanceKm)} km (${a.ville})`).join("\n"), tri.slice(0, 3).map((a) => a.id));
  }

  // Une cause
  const cause = Object.entries(MOTS_CAUSE).find(([, mots]) => mots.some((m) => q.includes(m)))?.[0];
  if (cause) {
    const ok = assos.filter((a) => a.causes.includes(cause));
    return ok.length ? r(`${cause}, dans votre sélection :\n${liste(ok)}`, ok.map((a) => a.id)) : r(`Aucune association « ${cause} » dans votre sélection.`);
  }

  // Contacts
  if (/(contact|mail|telephone|tel|numero|appeler|joindre)/.test(q))
    return r("Leurs contacts :\n" + assos.map((a) => `• ${nomCourt(a)} : ${a.email || a.telephone || "via leur site"}`).join("\n"), assos.map((a) => a.id));

  if (/(qui|quelles?|liste|toutes|selection|associations?)/.test(q))
    return r(`Votre sélection :\n${liste(assos)}`, assos.map((a) => a.id));

  return r("Je n'ai pas compris. Je peux vous dire qui est disponible un jour donné, la plus proche, les prochaines dates, ou les contacts d'une association (ex. « contacter la Croix-Rouge »).");
}

const SUGGESTIONS = ["Qui est dispo le samedi ?", "La plus proche ?", "Prochaines dates", "Contacts", "Le soir ?"];

function OngletChat({ resultats, messages, setMessages, prenom, onRejoindre }) {
  const [texte, setTexte] = useState("");
  const [ecrit, setEcrit] = useState(false);
  const bas = useRef(null);
  useEffect(() => { bas.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [messages, ecrit]);

  const fil = messages.length ? messages : [repondre("bonjour", resultats, prenom)];

  function envoyer(q) {
    q = q.trim();
    if (!q || ecrit) return;
    const avec = [...fil, { de: "moi", texte: q }];
    setMessages(avec);
    setTexte("");
    setEcrit(true);
    setTimeout(() => { setMessages([...avec, repondre(q, resultats, prenom)]); setEcrit(false); }, 550);
  }

  return html`
    <section className="max-w-2xl mx-auto px-5 pt-6 pb-48">
      <div className="flex items-center gap-3 mb-5 apparition">
        <span className="w-12 h-12 rounded-2xl bg-corail text-white grid place-items-center shadow-md shadow-corail/30"><${Icone} nom="Bot" className="w-6 h-6" /></span>
        <div>
          <h2 className="text-2xl font-extrabold text-anthracite leading-tight">Assistant ITAK</h2>
          <p className="text-sm text-anthracite/60">Répond à partir de vos ${resultats.length} associations</p>
        </div>
        ${messages.length > 0 && html`<button onClick=${() => setMessages([])} className="ml-auto text-sm font-semibold text-anthracite/50 hover:text-corail flex items-center gap-1"><${Icone} nom="RotateCcw" className="w-4 h-4" /> Effacer</button>`}
      </div>

      <ol className="grid gap-3" aria-live="polite">
        ${fil.map((m, i) => html`
          <li key=${i} className=${`flex ${m.de === "moi" ? "justify-end" : "justify-start"} apparition`}>
            <div className=${`max-w-[85%] rounded-3xl px-4 py-3 whitespace-pre-line ${m.de === "moi" ? "bg-corail text-white rounded-br-lg" : "bg-white shadow-douce text-anthracite rounded-bl-lg"}`}>
              ${m.texte}
              ${m.assos?.length > 0 && html`
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  ${m.assos.map((id) => { const a = resultats.find((x) => x.id === id); return a && html`
                    <button key=${id} onClick=${() => onRejoindre(a)} className="rounded-full bg-creme px-3 py-1 text-xs font-bold text-anthracite hover:bg-corail/15 flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full" style=${{ background: causeDe(a).couleur }}></span>${nomCourt(a)}
                    </button>`; })}
                </div>`}
            </div>
          </li>`)}
        ${ecrit && html`<li className="flex"><div className="bg-white shadow-douce rounded-3xl rounded-bl-lg px-4 py-3 text-anthracite/50 flex gap-1" aria-label="L'assistant écrit">
          <span className="w-2 h-2 rounded-full bg-anthracite/30 animate-bounce"></span><span className="w-2 h-2 rounded-full bg-anthracite/30 animate-bounce [animation-delay:.15s]"></span><span className="w-2 h-2 rounded-full bg-anthracite/30 animate-bounce [animation-delay:.3s]"></span>
        </div></li>`}
      </ol>
      <div ref=${bas}></div>

      <div className="fixed inset-x-0 bottom-[72px] z-20 bg-gradient-to-t from-creme via-creme to-creme/0 pt-6">
        <div className="max-w-2xl mx-auto px-5 pb-3">
          <div className="flex gap-2 overflow-x-auto pb-2 -mx-1 px-1">
            ${SUGGESTIONS.map((s) => html`<button key=${s} onClick=${() => envoyer(s)} className="shrink-0 rounded-full bg-white shadow-douce px-3.5 py-1.5 text-sm font-semibold text-anthracite hover:bg-sauge/10">${s}</button>`)}
          </div>
          <form onSubmit=${(e) => { e.preventDefault(); envoyer(texte); }} className="flex gap-2">
            <input value=${texte} onInput=${(e) => setTexte(e.target.value)} placeholder="Posez votre question…" aria-label="Votre question"
              className="flex-1 min-w-0 rounded-2xl bg-white shadow-douce px-4 py-3 outline-none focus:ring-2 focus:ring-corail/40" />
            <button type="submit" disabled=${!texte.trim()} className="bouton-principal !px-4" aria-label="Envoyer"><${Icone} nom="Send" /></button>
          </form>
        </div>
      </div>
    </section>`;
}
