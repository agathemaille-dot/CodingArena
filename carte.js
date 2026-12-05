/* ITAK : onglet Carte. La carte des associations sélectionnées, et leur liste en dessous.
   Si le fond de carte ne peut pas se charger (pas de connexion, page Claude), un plan simplifié le remplace. */

// Villes repères du plan simplifié
const REPERES = [
  { nom: "Lille", lat: 50.6365, lng: 3.0635 }, { nom: "Roubaix", lat: 50.6905, lng: 3.1817 },
  { nom: "Tourcoing", lat: 50.7239, lng: 3.1612 }, { nom: "Villeneuve-d'Ascq", lat: 50.6233, lng: 3.145 },
  { nom: "Croix", lat: 50.6781, lng: 3.1506 }, { nom: "Marcq-en-Barœul", lat: 50.6714, lng: 3.0975 },
];

function PlanSimplifie({ resultats, zone, active, onChoisir }) {
  const points = [...resultats, ...REPERES, ...(zone && zone.id !== "mel" ? [zone] : [])];
  const k = Math.cos((50.65 * Math.PI) / 180);
  const xs = points.map((p) => p.lng * k), ys = points.map((p) => p.lat);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const W = 600, H = 400, marge = 48;
  const echelle = Math.min((W - 2 * marge) / (x1 - x0 || 1), (H - 2 * marge) / (y1 - y0 || 1));
  const px = (p) => [W / 2 + (p.lng * k - (x0 + x1) / 2) * echelle, H / 2 - (p.lat - (y0 + y1) / 2) * echelle];
  return html`
    <svg viewBox=${`0 0 ${W} ${H}`} className="absolute inset-0 w-full h-full bg-[#F1ECE4]" role="img" aria-label="Plan simplifié des associations sélectionnées">
      <defs><pattern id="quadrillage" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="#2D3142" stroke-opacity=".05" /></pattern></defs>
      <rect width=${W} height=${H} fill="url(#quadrillage)" />
      ${REPERES.map((r) => { const [x, y] = px(r); return html`<g key=${r.nom}>
        <circle cx=${x} cy=${y} r="4" fill="#2D3142" fill-opacity=".25" />
        <text x=${x} y=${y - 9} text-anchor="middle" font-size="12" font-weight="700" fill="#2D3142" fill-opacity=".45">${r.nom}</text></g>`; })}
      ${zone && zone.id !== "mel" && (() => { const [x, y] = px(zone); return html`<circle cx=${x} cy=${y} r="7" fill="#2D3142" stroke="#fff" stroke-width="3" />`; })()}
      ${resultats.map((a, i) => { const [x, y] = px(a); const c = causeDe(a).couleur; return html`
        <g key=${a.id} transform=${`translate(${x} ${y})`} onClick=${() => onChoisir(a)} style=${{ cursor: "pointer" }}>
          <title>${a.nom}, ${a.ville}</title>
          <circle r=${active === a.id ? 19 : 15} fill=${c} stroke="#fff" stroke-width="3" />
          <text text-anchor="middle" dy="5" font-size="14" font-weight="800" fill="#fff">${i + 1}</text>
        </g>`; })}
      <text x=${W - 12} y=${H - 12} text-anchor="end" font-size="11" fill="#2D3142" fill-opacity=".5">Plan simplifié · fond de carte indisponible</text>
    </svg>`;
}

function OngletCarte({ resultats, criteres, onRejoindre, favoris, onFavori }) {
  const conteneur = useRef(null);
  const carte = useRef(null);
  const [active, setActive] = useState(null);
  const [sansFond, setSansFond] = useState(typeof maplibregl === "undefined");
  const zone = ZONES.find((z) => z.id === criteres.zone);

  // Création de la carte (OpenStreetMap via OpenFreeMap : gratuit, sans clé)
  useEffect(() => {
    if (typeof maplibregl === "undefined") return;
    let m;
    try {
      m = new maplibregl.Map({
        container: conteneur.current,
        style: "https://tiles.openfreemap.org/styles/liberty",
        center: [3.0635, 50.6365], zoom: 10.5,
        attributionControl: { compact: true },
        cooperativeGestures: true,
      });
    } catch { setSansFond(true); return; }
    m.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    const delai = setTimeout(() => { if (!m.isStyleLoaded()) setSansFond(true); }, 6000);
    m.on("load", () => clearTimeout(delai));
    m.on("error", () => { if (!m.isStyleLoaded()) setSansFond(true); });
    carte.current = m;
    return () => { clearTimeout(delai); m.remove(); };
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
        ${sansFond && html`<${PlanSimplifie} resultats=${resultats} zone=${zone} active=${active}
          onChoisir=${(a) => { setActive(a.id); document.getElementById(`asso-${a.id}`)?.scrollIntoView({ behavior: "smooth", block: "center" }); }} />`}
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
