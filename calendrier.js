/* ITAK : onglet Calendrier.
   1. Semaine type : les créneaux des associations sélectionnées qui tombent dans vos disponibilités.
      « Accueil » = horaires d'accueil publiés par l'association ; « Indicatif » = déduit de ses disponibilités habituelles.
   2. Prochaines dates : les événements datés publiés sur leurs sites officiels. */

const PERIODES = {
  "En semaine": { jours: [1, 2, 3, 4, 5], libelle: "En journée" },
  "Le soir": { jours: [1, 2, 3, 4, 5], libelle: "En soirée" },
  "Le week-end": { jours: [6, 7], libelle: "Le week-end" },
};

// Créneaux d'une association : ceux qu'elle publie, sinon déduits de ses disponibilités
function creneauxDe(asso) {
  if (asso.creneaux?.length) return asso.creneaux.map((c) => ({ ...c, type: "publié" }));
  return asso.disponibilites.filter((d) => PERIODES[d]).map((d) => ({ jours: PERIODES[d].jours, libelle: PERIODES[d].libelle, periode: d, type: "indicatif" }));
}
// À quelle disponibilité du questionnaire correspond un créneau, pour un jour donné
function periodeDe(creneau, jour) {
  if (creneau.periode) return creneau.periode;
  if (jour >= 6) return "Le week-end";
  if (creneau.debut && creneau.debut >= "18:00") return "Le soir";
  return "En semaine";
}
function horaire(c) {
  if (!c.debut) return c.libelle;
  const h = (t) => t.replace(/^0/, "").replace(":00", "h").replace(":", "h");
  return `${h(c.debut)}${c.fin ? `–${h(c.fin)}` : ""}`;
}
function correspondAuxDispos(e, dispos) {
  const [a, m, j] = e.date.split("-").map(Number);
  const jour = ((new Date(a, m - 1, j).getDay() + 6) % 7) + 1;
  return dispos.includes(periodeDe({ debut: e.debut }, jour)) || dispos.includes("Missions ponctuelles");
}

function PuceCreneau({ asso, creneaux, onOuvrir }) {
  const c = causeDe(asso);
  const creneau = { type: creneaux.some((x) => x.type === "publié") ? "publié" : "indicatif" };
  return html`
    <button onClick=${() => onOuvrir(asso)} title=${creneaux.map((x) => x.detail).filter(Boolean)[0] || ""} className="w-full text-left rounded-2xl px-3 py-2 transition-all hover:-translate-y-0.5 hover:shadow-md"
      style=${{ background: c.couleur + "17", borderLeft: `4px solid ${c.couleur}` }}>
      <span className="block text-[13px] font-bold text-anthracite leading-tight">${nomCourt(asso)}</span>
      <span className="flex items-center gap-1.5 mt-0.5 text-[11px] text-anthracite/60">
        ${creneaux.map(horaire).join(" · ")}
        <span className=${`rounded-full px-1.5 py-px font-bold ${creneau.type === "publié" ? "bg-sauge/20 text-[#3F7F62]" : "bg-anthracite/10 text-anthracite/55"}`}>${creneau.type === "publié" ? "accueil" : "indicatif"}</span>
      </span>
    </button>`;
}

function OngletCalendrier({ resultats, criteres, onRejoindre, onModifier }) {
  const dispos = criteres.disponibilites;
  const jourActuel = ((new Date().getDay() + 6) % 7) + 1;

  // Pour chaque jour de la semaine : les créneaux qui tombent dans vos disponibilités
  const semaine = JOURS.map((nom, i) => {
    const jour = i + 1;
    const debut = (c) => c.debut || (c.periode === "Le soir" ? "18:00" : "09:00");
    // une seule puce par association et par jour (matin + après-midi regroupés)
    const entrees = resultats
      .map((a) => ({ asso: a, creneaux: creneauxDe(a).filter((c) => c.jours.includes(jour) && dispos.includes(periodeDe(c, jour))).sort((x, y) => debut(x).localeCompare(debut(y))) }))
      .filter((e) => e.creneaux.length)
      .sort((x, y) => debut(x.creneaux[0]).localeCompare(debut(y.creneaux[0])));
    return { nom, jour, entrees };
  });
  const total = semaine.reduce((n, j) => n + j.entrees.length, 0);
  const ponctuelles = dispos.includes("Missions ponctuelles") ? resultats.filter((a) => a.disponibilites.includes("Missions ponctuelles")) : [];

  const dates = prochainesDates(resultats);
  const parMois = dates.reduce((acc, e) => {
    const mois = formaterDate(e.date, { month: "long", year: "numeric" });
    (acc[mois] ||= []).push(e);
    return acc;
  }, {});

  return html`
    <section className="max-w-5xl mx-auto px-5 pt-6 pb-32">
      <div className="apparition">
        <p className="text-sauge font-bold flex items-center gap-1.5"><${Icone} nom="CalendarDays" className="w-4 h-4" /> Calendrier</p>
        <h2 className="text-3xl font-extrabold text-anthracite mt-1">Quand vous engager</h2>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-anthracite/60">Vos disponibilités :</span>
          ${dispos.map((d) => html`<span key=${d} className="rounded-full bg-white shadow-douce px-3 py-1 font-semibold">${d}</span>`)}
          <button onClick=${onModifier} className="text-corail font-bold hover:underline ml-1">Modifier</button>
        </div>
      </div>

      <div className="mt-7 flex items-baseline justify-between gap-3">
        <h3 className="text-xl font-extrabold text-anthracite">Votre semaine type</h3>
        <span className="text-sm text-anthracite/55">${total} créneau${total > 1 ? "x" : ""}</span>
      </div>
      <div className="mt-3 grid gap-3 lg:grid-cols-7">
        ${semaine.map((j) => html`
          <div key=${j.jour} className=${`rounded-3xl p-3 ${j.jour === jourActuel ? "bg-white ring-2 ring-corail/40 shadow-douce" : "bg-white/70 shadow-douce"} ${j.entrees.length ? "" : "opacity-60"}`}>
            <p className="font-extrabold text-anthracite text-sm mb-2 flex items-center gap-1.5">
              ${j.nom}${j.jour === jourActuel && html`<span className="text-[10px] font-bold text-white bg-corail rounded-full px-1.5 py-px">aujourd'hui</span>`}
            </p>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
              ${j.entrees.length
                ? j.entrees.map((e) => html`<${PuceCreneau} key=${e.asso.id} asso=${e.asso} creneaux=${e.creneaux} onOuvrir=${onRejoindre} />`)
                : html`<p className="text-xs text-anthracite/45">Rien dans vos disponibilités</p>`}
            </div>
          </div>`)}
      </div>
      <p className="mt-3 text-xs text-anthracite/55 flex items-start gap-1.5">
        <${Icone} nom="Info" className="w-4 h-4 shrink-0" />
        « Accueil » : horaires d'accueil ou d'ouverture publiés par l'association, pour passer ou l'appeler. « Indicatif » : déduit de ses disponibilités habituelles, à confirmer avec elle.
      </p>
      ${ponctuelles.length > 0 && html`
        <div className="mt-4 rounded-3xl bg-white shadow-douce p-4 flex flex-wrap items-center gap-2">
          <span className="font-bold text-anthracite flex items-center gap-1.5"><${Icone} nom="Zap" className="w-4 h-4 text-corail" /> Missions ponctuelles possibles avec</span>
          ${ponctuelles.map((a) => html`<button key=${a.id} onClick=${() => onRejoindre(a)} className="rounded-full bg-creme px-3 py-1 text-sm font-semibold hover:bg-corail/10">${nomCourt(a)}</button>`)}
        </div>`}

      <h3 className="mt-10 text-xl font-extrabold text-anthracite">Prochaines dates</h3>
      ${dates.length === 0
        ? html`<p className="mt-3 rounded-3xl bg-white shadow-douce p-5 text-anthracite/65">Aucune date publiée pour le moment par vos associations. Les créneaux de la semaine type restent valables : contactez-les pour convenir d'un moment.</p>`
        : Object.entries(parMois).map(([mois, evts]) => html`
          <div key=${mois} className="mt-4">
            <p className="text-sm font-bold uppercase tracking-wide text-anthracite/45 mb-2">${mois}</p>
            <ul className="grid gap-3">
              ${evts.map((e, k) => {
                const ok = correspondAuxDispos(e, dispos);
                const [, , jj] = e.date.split("-");
                return html`
                  <li key=${k} className="bg-white rounded-3xl shadow-douce p-4 flex items-center gap-4 apparition">
                    <div className="w-14 shrink-0 text-center rounded-2xl py-2" style=${{ background: causeDe(e.asso).couleur + "1a", color: causeDe(e.asso).couleur }}>
                      <span className="block text-[11px] font-bold uppercase">${formaterDate(e.date, { weekday: "short" }).replace(".", "")}</span>
                      <span className="block text-2xl font-extrabold leading-none">${Number(jj)}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-anthracite leading-snug">${e.titre}</p>
                      <p className="text-sm text-anthracite/60 mt-0.5">${nomCourt(e.asso)}${e.debut ? ` · ${horaire(e)}` : ""}${e.lieu ? ` · ${e.lieu}` : ""}</p>
                      ${!ok && html`<p className="text-xs text-anthracite/45 mt-0.5">En dehors de vos disponibilités</p>`}
                    </div>
                    <div className="flex flex-col gap-1.5 shrink-0">
                      <button onClick=${() => onRejoindre(e.asso)} className="bouton-principal !px-3 !py-2 text-sm">Rejoindre</button>
                      ${e.lien && html`<a href=${e.lien} target="_blank" rel="noopener" className="text-xs text-center font-semibold text-anthracite/55 hover:text-corail">Source ↗</a>`}
                    </div>
                  </li>`;
              })}
            </ul>
          </div>`)}
    </section>`;
}
