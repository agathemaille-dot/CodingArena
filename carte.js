/* ITAK : onglet Carte. La carte des associations sélectionnées, et leur liste en dessous. */

function OngletCarte({ resultats, criteres, onRejoindre, favoris, onFavori }) {
  const conteneur = useRef(null);
  const carte = useRef(null);
  const [active, setActive] = useState(null);
  const zone = ZONES.find((z) => z.id === criteres.zone);

  // Création de la carte (OpenStreetMap via OpenFreeMap : gratuit, sans clé)
  useEffect(() => {
    const m = new maplibregl.Map({
      container: conteneur.current,
      style: "https://tiles.openfreemap.org/styles/liberty",
      center: [3.0635, 50.6365], zoom: 10.5,
      attributionControl: { compact: true },
      cooperativeGestures: true,
    });
    m.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    carte.current = m;
    return () => m.remove();
  }, []);

  // Marqueurs : un par association, couleur de sa cause, + le centre de la zone choisie
  useEffect(() => {
    const m = carte.current;
    if (!m) return;
    const marqueurs = [];
    const bornes = new maplibregl.LngLatBounds();

    if (zone && zone.id !== "mel") {
      const el = document.createElement("div");
      el.className = "marqueur-zone";
      el.title = `Votre zone : ${zone.label}`;
      marqueurs.push(new maplibregl.Marker({ element: el }).setLngLat([zone.lng, zone.lat]).addTo(m));
      bornes.extend([zone.lng, zone.lat]);
    }

    resultats.forEach((a, i) => {
      const el = document.createElement("button");
      el.type = "button";
      el.className = "marqueur-asso";
      el.style.setProperty("--couleur", causeDe(a).couleur);
      el.innerHTML = `<span>${i + 1}</span>`;
      el.setAttribute("aria-label", `${a.nom}, ${a.ville}`);
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        setActive(a.id);
        document.getElementById(`asso-${a.id}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      });
      const popup = new maplibregl.Popup({ offset: 22, closeButton: false })
        .setHTML(`<strong>${a.nom.replace(/</g, "&lt;")}</strong><br><span>${a.ville}</span>`);
      marqueurs.push(new maplibregl.Marker({ element: el }).setLngLat([a.lng, a.lat]).setPopup(popup).addTo(m));
      bornes.extend([a.lng, a.lat]);
    });

    if (!bornes.isEmpty()) m.fitBounds(bornes, { padding: 60, maxZoom: 13, duration: 0 });
    return () => marqueurs.forEach((mk) => mk.remove());
  }, [resultats, criteres.zone]);

  function voirSurCarte(a) {
    setActive(a.id);
    carte.current?.flyTo({ center: [a.lng, a.lat], zoom: 13.5, duration: 900 });
    conteneur.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return html`
    <section className="max-w-5xl mx-auto px-5 pt-6 pb-32">
      <div className="flex flex-col sm:flex-row sm:items-end gap-3 mb-5 apparition">
        <div>
          <p className="text-sauge font-bold flex items-center gap-1.5"><${Icone} nom="Sparkles" className="w-4 h-4" /> Votre sélection</p>
          <h2 className="text-3xl font-extrabold text-anthracite mt-1">${resultats.length} associations faites pour vous</h2>
          <p className="text-anthracite/60 mt-1 text-sm">${zone ? zone.label : ""}${zone && zone.id !== "mel" ? ` · ${criteres.distance >= 999 ? "20 km et +" : `${criteres.distance} km max`}` : ""}</p>
        </div>
      </div>

      <div className="relative rounded-3xl overflow-hidden shadow-douce bg-white">
        <div ref=${conteneur} className="h-[45vh] min-h-[280px] w-full" role="region" aria-label="Carte des associations sélectionnées"></div>
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5 max-w-[75%] pointer-events-none">
          ${[...new Set(resultats.map((a) => a.cause))].map((id) => {
            const c = CAUSES.find((x) => x.id === id);
            return html`<span key=${id} className="bg-white/95 rounded-full px-2.5 py-1 text-[11px] font-bold shadow flex items-center gap-1.5" style=${{ color: c.couleur }}>
              <span className="w-2.5 h-2.5 rounded-full" style=${{ background: c.couleur }}></span>${c.label}</span>`;
          })}
        </div>
      </div>

      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        ${resultats.map((a, i) => html`
          <div key=${a.id} className="relative">
            <button onClick=${() => voirSurCarte(a)} className="absolute z-10 -top-2 -left-2 w-8 h-8 rounded-full text-white text-sm font-extrabold shadow-md grid place-items-center" style=${{ background: causeDe(a).couleur }} aria-label=${`Voir ${a.nom} sur la carte`}>${i + 1}</button>
            <${CarteAssociation} asso=${a} index=${i} onRejoindre=${onRejoindre} favori=${favoris[a.id]} onFavori=${onFavori} active=${active === a.id} />
          </div>`)}
      </div>
      <p className="mt-10 text-center text-xs text-anthracite/50">Coordonnées issues des sites officiels des associations. Vérifiez sur leur site avant de vous déplacer.</p>
    </section>`;
}
