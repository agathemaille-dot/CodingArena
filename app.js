/* ITAK : assemblage de l'application.
   Parcours : accueil → questionnaire → chargement → 4 onglets (Carte, Calendrier, Chat, Profil).
   Les onglets ne montrent que les associations choisies à partir du questionnaire. */

// ---------- Stockage sur l'appareil ----------
function lire(cle, defaut) {
  try { const v = localStorage.getItem(cle); return v == null ? defaut : JSON.parse(v); }
  catch { return defaut; }
}
function usePersistant(cle, defaut) {
  const [valeur, setValeur] = useState(() => lire(cle, defaut));
  useEffect(() => { localStorage.setItem(cle, JSON.stringify(valeur)); }, [cle, valeur]);
  return [valeur, setValeur];
}
const CLES = ["itak-criteres", "itak-termine", "itak-prenom", "itak-favoris", "itak-contactees", "itak-chat"];

const ONGLETS = [
  { id: "carte", label: "Carte", icone: "Map" },
  { id: "calendrier", label: "Calendrier", icone: "CalendarDays" },
  { id: "chat", label: "Chat", icone: "MessageCircle" },
  { id: "profil", label: "Profil", icone: "User" },
];

function BarreOnglets({ onglet, setOnglet, nbFavoris }) {
  return html`
    <nav className="fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur border-t border-anthracite/5 pb-[env(safe-area-inset-bottom)]" aria-label="Onglets">
      <div className="max-w-xl mx-auto grid grid-cols-4 h-[72px]">
        ${ONGLETS.map((o) => {
          const actif = onglet === o.id;
          return html`
            <button key=${o.id} onClick=${() => setOnglet(o.id)} aria-current=${actif ? "page" : undefined}
              className=${`relative flex flex-col items-center justify-center gap-1 text-xs font-bold transition-colors ${actif ? "text-corail" : "text-anthracite/45 hover:text-anthracite/70"}`}>
              <span className=${`grid place-items-center w-12 h-8 rounded-full transition-all ${actif ? "bg-corail/10 scale-105" : ""}`}>
                <${Icone} nom=${o.icone} className="w-[22px] h-[22px]" strokeWidth=${actif ? 2.4 : 2} />
              </span>
              ${o.label}
              ${o.id === "profil" && nbFavoris > 0 && html`<span className="absolute top-2 right-[calc(50%-22px)] min-w-[18px] h-[18px] px-1 rounded-full bg-corail text-white text-[10px] grid place-items-center">${nbFavoris}</span>`}
            </button>`;
        })}
      </div>
    </nav>`;
}

function App() {
  const [criteres, setCriteres] = usePersistant("itak-criteres", CRITERES_VIDES);
  const [termine, setTermine] = usePersistant("itak-termine", false);
  const [prenom, setPrenom] = usePersistant("itak-prenom", "");
  const [favoris, setFavoris] = usePersistant("itak-favoris", {});
  const [contactees, setContactees] = usePersistant("itak-contactees", {});
  const [messages, setMessages] = usePersistant("itak-chat", []);

  const [ecran, setEcran] = useState(termine ? "app" : "accueil"); // accueil | questionnaire | chargement | app
  const [onglet, setOnglet] = useState("carte");
  const [etape, setEtape] = useState(0);
  const [resultats, setResultats] = useState(() => (termine ? trouverAssociations({ ...CRITERES_VIDES, ...criteres }) : []));
  const [contact, setContact] = useState(null);
  const [toast, setToast] = useState("");

  useEffect(() => { window.scrollTo({ top: 0 }); }, [ecran, etape, onglet]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(""), 2200); return () => clearTimeout(t); }, [toast]);

  async function terminer() {
    setEcran("chargement");
    const [liste] = await Promise.all([rechercherAssociations(criteres), new Promise((r) => setTimeout(r, 1600))]);
    setResultats(liste);
    setTermine(true);
    setMessages([]); // nouvelle sélection : nouvelle conversation
    setOnglet("carte");
    setEcran("app");
  }
  const ouvrirQuestionnaire = (n = 0) => { setEtape(n); setEcran("questionnaire"); };
  const basculerFavori = (id) => {
    const suivant = { ...favoris };
    if (suivant[id]) delete suivant[id]; else suivant[id] = true;
    setFavoris(suivant);
    setToast(suivant[id] ? "Ajoutée à mes associations ♥" : "Retirée de mes associations");
  };
  const marquerContactee = (id) => { if (!contactees[id]) setContactees({ ...contactees, [id]: Date.now() }); };
  function effacer() {
    if (!window.confirm("Effacer votre prénom, vos réponses, vos associations et la conversation sur cet appareil ?")) return;
    setCriteres(CRITERES_VIDES); setTermine(false); setPrenom(""); setFavoris({}); setContactees({}); setMessages([]);
    setResultats([]); setEcran("accueil");
    setTimeout(() => CLES.forEach((c) => localStorage.removeItem(c)), 0);
  }

  const propsOnglet = { resultats, criteres, onRejoindre: setContact, favoris, onFavori: basculerFavori };

  return html`
    <div className="min-h-screen flex flex-col">
      <${EnTete} onAccueil=${() => setEcran("accueil")} prenom=${prenom} onProfil=${ecran === "app" ? () => setOnglet("profil") : null} />
      <main className="flex-1">
        ${ecran === "accueil" && html`<${Accueil} nbAssociations=${ASSOCIATIONS.length} aDejaUneSelection=${termine}
          onCommencer=${() => ouvrirQuestionnaire(0)} onReprendre=${() => setEcran("app")} />`}
        ${ecran === "questionnaire" && html`<${Questionnaire} criteres=${criteres} setCriteres=${setCriteres} etape=${etape} setEtape=${setEtape}
          onTerminer=${terminer} onAccueil=${() => setEcran(termine ? "app" : "accueil")} />`}
        ${ecran === "chargement" && html`<${Chargement} />`}
        ${ecran === "app" && onglet === "carte" && html`<${OngletCarte} ...${propsOnglet} />`}
        ${ecran === "app" && onglet === "calendrier" && html`<${OngletCalendrier} ...${propsOnglet} onModifier=${() => ouvrirQuestionnaire(1)} />`}
        ${ecran === "app" && onglet === "chat" && html`<${OngletChat} resultats=${resultats} messages=${messages} setMessages=${setMessages} prenom=${prenom} onRejoindre=${setContact} />`}
        ${ecran === "app" && onglet === "profil" && html`<${OngletProfil} ...${propsOnglet} prenom=${prenom} setPrenom=${setPrenom} contactees=${contactees}
          onRefaire=${() => ouvrirQuestionnaire(0)} onEffacer=${effacer} />`}
      </main>
      ${ecran === "app" && html`<${BarreOnglets} onglet=${onglet} setOnglet=${setOnglet} nbFavoris=${Object.keys(favoris).length} />`}
      ${contact && html`<${ModaleContact} asso=${contact} onFermer=${() => setContact(null)} onToast=${setToast}
        favori=${favoris[contact.id]} onFavori=${basculerFavori} onContact=${marquerContactee} />`}
      <div role="status" aria-live="polite"
        className=${`fixed left-1/2 -translate-x-1/2 bottom-28 z-[60] px-5 py-3 rounded-2xl bg-anthracite text-white font-semibold shadow-xl transition-all duration-300 ${toast ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3 pointer-events-none"}`}>
        ${toast}
      </div>
    </div>`;
}

ReactDOM.createRoot(document.getElementById("root")).render(html`<${App} />`);
