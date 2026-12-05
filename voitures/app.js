(function () {
  "use strict";

  var CARS = [
    { id: 1, brand: "Renault", model: "Clio V", year: 2021, km: 38000, price: 14900, fuel: "Essence", gearbox: "Manuelle", city: "Lille", emoji: "🚗", color: "#dbeafe" },
    { id: 2, brand: "Peugeot", model: "208", year: 2022, km: 24000, price: 16500, fuel: "Essence", gearbox: "Automatique", city: "Roubaix", emoji: "🚙", color: "#fde68a" },
    { id: 3, brand: "Tesla", model: "Model 3", year: 2021, km: 52000, price: 29900, fuel: "Électrique", gearbox: "Automatique", city: "Lille", emoji: "⚡", color: "#e5e7eb" },
    { id: 4, brand: "Toyota", model: "Yaris Hybrid", year: 2020, km: 45000, price: 15800, fuel: "Hybride", gearbox: "Automatique", city: "Villeneuve-d'Ascq", emoji: "🚗", color: "#fecaca" },
    { id: 5, brand: "Volkswagen", model: "Golf 8", year: 2020, km: 61000, price: 19900, fuel: "Diesel", gearbox: "Manuelle", city: "Tourcoing", emoji: "🚙", color: "#d1fae5" },
    { id: 6, brand: "Citroën", model: "C3", year: 2019, km: 72000, price: 9800, fuel: "Essence", gearbox: "Manuelle", city: "Lille", emoji: "🚗", color: "#ede9fe" },
    { id: 7, brand: "BMW", model: "Série 1", year: 2022, km: 29000, price: 27500, fuel: "Diesel", gearbox: "Automatique", city: "Lambersart", emoji: "🏎️", color: "#cffafe" },
    { id: 8, brand: "Dacia", model: "Sandero", year: 2023, km: 12000, price: 12900, fuel: "Essence", gearbox: "Manuelle", city: "Roubaix", emoji: "🚗", color: "#fef3c7" },
    { id: 9, brand: "Renault", model: "Zoe", year: 2021, km: 33000, price: 13500, fuel: "Électrique", gearbox: "Automatique", city: "Lille", emoji: "⚡", color: "#dcfce7" },
    { id: 10, brand: "Peugeot", model: "3008", year: 2021, km: 48000, price: 24900, fuel: "Hybride", gearbox: "Automatique", city: "Marcq-en-Barœul", emoji: "🚙", color: "#fbcfe8" }
  ];

  var STORE_KEY = "automarche.favoris";
  var favs = loadFavs();

  var $ = function (id) { return document.getElementById(id); };
  var el = {
    q: $("q"), brand: $("brand"), fuel: $("fuel"), maxPrice: $("maxPrice"), priceLabel: $("priceLabel"),
    sort: $("sort"), grid: $("grid"), empty: $("empty"), count: $("count"),
    favToggle: $("favToggle"), favCount: $("favCount"),
    modal: $("modal"), detail: $("detail"), close: $("close"), contact: $("contact"), sent: $("sent")
  };
  var onlyFavs = false;

  function loadFavs() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY)) || []; } catch (e) { return []; }
  }
  function saveFavs() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(favs)); } catch (e) { /* stockage indisponible */ }
  }

  var eur = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
  var num = new Intl.NumberFormat("fr-FR");

  function make(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }

  function filtered() {
    var q = el.q.value.trim().toLowerCase();
    var max = Number(el.maxPrice.value);
    var list = CARS.filter(function (c) {
      var name = (c.brand + " " + c.model).toLowerCase();
      return (!q || name.indexOf(q) !== -1) &&
        (!el.brand.value || c.brand === el.brand.value) &&
        (!el.fuel.value || c.fuel === el.fuel.value) &&
        c.price <= max &&
        (!onlyFavs || favs.indexOf(c.id) !== -1);
    });
    var s = el.sort.value;
    list.sort(function (a, b) {
      if (s === "price-asc") return a.price - b.price;
      if (s === "price-desc") return b.price - a.price;
      if (s === "year-desc") return b.year - a.year;
      return a.km - b.km;
    });
    return list;
  }

  function card(c) {
    var art = make("article", "card");
    var pic = make("div", "pic", c.emoji);
    pic.style.background = c.color;
    var heart = make("button", "heart" + (favs.indexOf(c.id) !== -1 ? " on" : ""), "♥");
    heart.type = "button";
    heart.setAttribute("aria-label", "Ajouter aux favoris");
    heart.addEventListener("click", function (e) { e.stopPropagation(); toggleFav(c.id); });
    pic.appendChild(heart);

    var body = make("div", "body");
    body.appendChild(make("h2", "", c.brand + " " + c.model));
    body.appendChild(make("span", "tag", c.fuel));
    body.appendChild(make("div", "meta", c.year + " · " + num.format(c.km) + " km · " + c.gearbox));
    body.appendChild(make("div", "meta", c.city));
    body.appendChild(make("div", "price", eur.format(c.price)));
    var more = make("button", "ghost", "Voir l'annonce");
    more.type = "button";
    more.addEventListener("click", function () { openDetail(c); });
    body.appendChild(more);

    art.appendChild(pic);
    art.appendChild(body);
    return art;
  }

  function render() {
    var list = filtered();
    el.grid.textContent = "";
    list.forEach(function (c) { el.grid.appendChild(card(c)); });
    el.empty.hidden = list.length !== 0;
    el.count.textContent = list.length + " annonce" + (list.length > 1 ? "s" : "");
    el.favCount.textContent = favs.length;
    el.priceLabel.textContent = eur.format(Number(el.maxPrice.value));
  }

  function toggleFav(id) {
    var i = favs.indexOf(id);
    if (i === -1) favs.push(id); else favs.splice(i, 1);
    saveFavs();
    render();
  }

  function openDetail(c) {
    el.detail.textContent = "";
    var pic = make("div", "pic", c.emoji);
    pic.style.background = c.color;
    el.detail.appendChild(pic);
    el.detail.appendChild(make("h2", "", c.brand + " " + c.model));
    el.detail.appendChild(make("div", "price", eur.format(c.price)));
    var ul = make("ul");
    ["Année : " + c.year, "Kilométrage : " + num.format(c.km) + " km", "Énergie : " + c.fuel,
     "Boîte : " + c.gearbox, "Localisation : " + c.city].forEach(function (t) { ul.appendChild(make("li", "", t)); });
    el.detail.appendChild(ul);
    el.sent.hidden = true;
    el.contact.reset();
    if (typeof el.modal.showModal === "function") el.modal.showModal(); else el.modal.setAttribute("open", "");
  }

  function init() {
    var brands = CARS.map(function (c) { return c.brand; })
      .filter(function (b, i, a) { return a.indexOf(b) === i; }).sort();
    brands.forEach(function (b) {
      var o = make("option", "", b);
      o.value = b;
      el.brand.appendChild(o);
    });
    [el.q, el.brand, el.fuel, el.maxPrice, el.sort].forEach(function (n) {
      n.addEventListener("input", render);
    });
    el.favToggle.addEventListener("click", function () {
      onlyFavs = !onlyFavs;
      el.favToggle.setAttribute("aria-pressed", String(onlyFavs));
      render();
    });
    el.close.addEventListener("click", function () { el.modal.close(); });
    el.modal.addEventListener("click", function (e) { if (e.target === el.modal) el.modal.close(); });
    el.contact.addEventListener("submit", function (e) {
      e.preventDefault();
      el.sent.hidden = false;
      el.contact.reset();
    });
    render();
  }

  init();
})();
