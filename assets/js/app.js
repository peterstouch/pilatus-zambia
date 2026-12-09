/* ==========================================================================
   PILATUS: App shell
   Shared chrome (header, mobile menu, footer, cart drawer, modals), the
   vehicle card, the search bar, "coming soon" mode and the motion system.
   Page logic is in pages.js.
   ========================================================================== */
(function () {
  const C = window.PILATUS_CONFIG;
  const api = window.Pilatus.api;
  const body = document.body;
  const ROOT = body.dataset.root || "./";
  if (!/^https?:/.test(C.company.logo)) C.company.logo = ROOT + C.company.logo;
  const FILE = location.protocol === "file:";

  /* ------------------------------- Helpers -------------------------------- */
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // Folder URLs ("vehicles/") need an explicit index.html when opened from disk
  const href = (path, q = "") => ROOT + path + (FILE && (path === "" || path.endsWith("/")) ? "index.html" : "") + q;
  const fixLinks = (scope = document) => {
    if (!FILE) return;
    $$("a[href]", scope).forEach((a) => {
      const h = a.getAttribute("href");
      if (/^(https?:|mailto:|tel:|#|javascript:)/.test(h) || a.dataset.fixed || /index\.html/.test(h)) return;
      const m = h.match(/^([^?#]*)(.*)$/); const p = m[1], q = m[2];
      if (p === "" || p.endsWith("/") || p === "." || p === "..") a.setAttribute("href", (p === "" || p === "." ? "./" : p === ".." ? "../" : p) + "index.html" + q);
      a.dataset.fixed = 1;
    });
  };
  const go = (path, q) => (location.href = href(path, q));

  const BRAND_NAMES = { "mercedes-benz": "Mercedes-Benz", "steyr-daimler": "Steyr-Daimler", volvo: "Volvo", puch: "Puch" };
  C.brands.forEach((b) => (BRAND_NAMES[b.slug] = b.name));
  const brandName = (slug) => BRAND_NAMES[slug] || (slug ? slug[0].toUpperCase() + slug.slice(1) : "");
  const brand = (slug) => C.brands.find((b) => b.slug === slug);

  const money = (v, cur = "USD") => v == null ? null : new Intl.NumberFormat("en-US", { style: "currency", currency: cur, maximumFractionDigits: 0 }).format(v);
  const priceHTML = (v) => v.price == null ? `<span class="price por">Price on request</span>` : `<span class="price">${money(v.price, v.currency)}</span>`;
  const condLabel = (c) => ({ new: "New", "pre-owned": "Pre-owned" }[c] || null);
  const availLabel = (a) => ({ available: "In stock", reserved: "On hold", sold: "Sold", order: "Enquire" }[a] || a);
  const SHOP = !!(C.checkout && C.checkout.enabled); // false = quote-led store
  const can3D = (v) => { const b = brand(v.brand); return !!(b && b.configurator); };
  const salesTel = (v) => { const b = v && brand(v.brand); return (b && b.phone) || C.company.phone; };

  const ic = (d, w = 20, sw = 1.6) => `<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const I = {
    arrow: ic('<path d="M5 12h14M13 6l6 6-6 6"/>', 18),
    cube: ic('<path d="M12 2.8l8 4.6v9.2l-8 4.6-8-4.6V7.4z"/><path d="M4 7.4l8 4.6 8-4.6M12 12v9.2"/>', 16, 1.6),
    arrowUR: ic('<path d="M7 17L17 7M8 7h9v9"/>', 16, 1.8),
    cart: ic('<circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/><path d="M2.5 3.5h2.6l2.4 11.2a1.6 1.6 0 001.6 1.3h8.6a1.6 1.6 0 001.6-1.2L21 7.5H6"/>'),
    cartPlus: ic('<circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/><path d="M2.5 3.5h2.6l2.4 11.2a1.6 1.6 0 001.6 1.3h8.6a1.6 1.6 0 001.6-1.2L21 7.5H6M13.5 9v4M11.5 11h4"/>', 19),
    close: ic('<path d="M6 6l12 12M18 6L6 18"/>', 18),
    check: ic('<path d="M5 12.5l4.5 4.5L19 7"/>', 26, 2),
    search: ic('<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>', 18, 1.8),
    car: ic('<path d="M3 15l1.6-4.8A2 2 0 016.5 9h11a2 2 0 011.9 1.2L21 15v3h-2.5M3 15v3h2.5M3 15h18"/><circle cx="7.5" cy="18" r="1.8"/><circle cx="16.5" cy="18" r="1.8"/>', 24, 1.5),
    phone: ic('<path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2"/>', 18),
    lock: ic('<rect x="4.5" y="10.5" width="15" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 018 0v3"/>', 18),
    card: ic('<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19M6.5 15h4"/>', 22),
    mobile: ic('<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10.5 18.5h3"/>', 22),
    bank: ic('<path d="M3 10l9-6 9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20.5h18"/>', 22),
    shield: ic('<path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6l8-3z"/><path d="M8.5 12l2.5 2.5L16 9.5"/>', 24, 1.5),
    truck: ic('<path d="M2 6h11v10H2zM13 9h4l4 4v3h-8z"/><circle cx="6" cy="18" r="1.8"/><circle cx="17" cy="18" r="1.8"/>', 24, 1.5),
    wrench: ic('<path d="M14.7 6.3a4 4 0 00-5.3 5.3L3 18l3 3 6.4-6.4a4 4 0 005.3-5.3l-2.6 2.6-2.4-.6-.6-2.4 2.6-2.6z"/>', 24, 1.5),
    gear: ic('<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1L7 17M17 7l2.1-2.1"/>', 24, 1.5),
    spray: ic('<rect x="7" y="9" width="8" height="12" rx="1.5"/><path d="M9 9V6h4v3M15 5h2M17 3v4M19 4h1M19 6h1"/>', 24, 1.5),
    bolt: ic('<path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"/>', 24, 1.5),
    pin: ic('<path d="M12 21s-7-6.2-7-11.5a7 7 0 0114 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>', 22, 1.5),
    grid: ic('<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>', 18),
    list: ic('<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>', 18),
    fb: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M14 8.5V6.8c0-.8.5-1 .9-1H17V2.2L14.1 2C10.9 2 10.2 4.4 10.2 6v2.5H8V12h2.2v10H14V12h2.7l.4-3.5H14z"/></svg>',
    ig: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>',
    x: '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.8 3h3.1l-6.8 7.7L22 21h-6.2l-4.9-6.3L5.3 21H2.2l7.3-8.3L2 3h6.4l4.4 5.8L17.8 3zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5z"/></svg>'
  };

  /* ----------------------------- Vehicle card ----------------------------- */
  const vurl = (v) => href("vehicle/", "?id=" + encodeURIComponent(v.id));
  function specList(v) {
    return [v.year, v.mileage === 0 ? "0 km" : v.mileage ? v.mileage.toLocaleString() + " km" : null, v.transmission, v.fuel, v.engine].filter(Boolean).slice(0, 4);
  }
  function card(v) {
    const cond = condLabel(v.condition), inCart = api.cart.has(v.id), ok = v.availability === "available";
    return `<article class="vcard" data-reveal style="--d:var(--stagger,0s)">
      <a class="vcard-media" href="${vurl(v)}" tabindex="-1" aria-hidden="true">
        <span class="img-fallback">Pilatus</span>
        <img src="${esc(v.thumb || v.image)}" alt="" loading="lazy" decoding="async" onerror="this.remove()">
        <div class="tags">${cond ? `<span class="tag">${cond}</span>` : "<span></span>"}<span class="tag dot ${v.availability}">${availLabel(v.availability)}</span></div>
      </a>
      <div class="vcard-body">
        <div class="vcard-top"><span class="brandname">${esc(brandName(v.brand))}</span><span class="ref">${esc(v.sku || "")}</span></div>
        <h3><a href="${vurl(v)}">${esc(v.title)}</a></h3>
        <div class="specs">${specList(v).map((s) => `<span>${esc(s)}</span>`).join("")}</div>
        ${can3D(v) ? `<a class="v3d" href="${href("configurator/", "?vehicle=" + encodeURIComponent(v.id))}">${I.cube || ""}Customise in 3D</a>` : `<span class="v3d" aria-hidden="true" style="visibility:hidden">${I.cube || ""}</span>`}
        <div class="vcard-foot">
          <div class="pblock"><span class="plabel">Price</span>${priceHTML(v)}</div>
          <div class="vactions">${!SHOP ? `
            <a class="btn-icon" href="tel:${salesTel(v).replace(/\s/g, "")}" aria-label="Talk to sales" title="Talk to sales">${I.phone}</a>
            <button class="btn btn-primary btn-sm" data-quote="${esc(v.id)}" ${v.availability === "sold" ? "disabled" : ""}>${v.availability === "sold" ? "Sold" : "Request a quote"}</button>` : `
            <button class="btn-icon" data-cart-add="${esc(v.id)}" aria-label="${inCart ? "In your cart" : "Add to cart"}" title="${inCart ? "In your cart" : "Add to cart"}" ${!ok ? "disabled" : ""} aria-pressed="${inCart}">${inCart ? I.check.replace(/26/g, "18") : I.cartPlus}</button>
            <button class="btn btn-primary btn-sm" data-buy="${esc(v.id)}" ${!ok ? "disabled" : ""}>${ok ? "Buy now" : availLabel(v.availability)}</button>`}
          </div>
        </div>
      </div>
    </article>`;
  }
  // Card buttons (delegated so they work for any card rendered later)
  document.addEventListener("click", async (e) => {
    const q = e.target.closest("[data-quote]");
    if (q) { e.preventDefault(); const qv = await api.vehicle(q.dataset.quote); return qv && openEnquiry({ type: "quote", vehicle: qv }); }
    const add = e.target.closest("[data-cart-add]"), buy = e.target.closest("[data-buy]");
    if (!add && !buy) return;
    e.preventDefault();
    const v = await api.vehicle((add || buy).dataset.cartAdd || (add || buy).dataset.buy);
    if (!v) return;
    if (buy) { if (!api.cart.has(v.id)) { const r = api.cart.add(v); if (!r.ok) return toast(r.reason); } return go("checkout/"); }
    if (api.cart.has(v.id)) return openCart();
    const r = api.cart.add(v);
    if (!r.ok) return toast(r.reason);
    add.innerHTML = I.check.replace(/26/g, "18"); add.setAttribute("aria-pressed", "true"); add.title = "In your cart";
    toast(`${v.title} added to your cart`, { label: "View cart", fn: openCart });
  });

  /* ------------------------------ Search bar ------------------------------ */
  // The quick-search bar (home + vehicles). Reads/writes the same URL params
  // as the full catalogue filters, so a search is always a shareable link.
  const PRICE_RANGES = [["", "", "Any price"], ["", "20000", "Under $20,000"], ["20000", "35000", "$20,000 – $35,000"], ["35000", "50000", "$35,000 – $50,000"], ["50000", "75000", "$50,000 – $75,000"], ["75000", "", "Over $75,000"]];
  async function searchBar(el, { onSearch } = {}) {
    const all = await api.vehicles();
    const uniq = (k, list = all) => [...new Set(list.map((v) => v[k]).filter((x) => x != null))];
    const qs = new URLSearchParams(location.search);
    const makes = uniq("brand").sort((a, b) => brandName(a).localeCompare(brandName(b)));
    const years = uniq("year").sort((a, b) => b - a);
    const opt = (val, label, cur) => `<option value="${esc(val)}" ${String(cur ?? "") === String(val) ? "selected" : ""}>${esc(label)}</option>`;
    const curPrice = PRICE_RANGES.findIndex(([a, b]) => a === (qs.get("min") || "") && b === (qs.get("max") || ""));
    el.innerHTML = `<form class="sbar" role="search" aria-label="Find a vehicle" novalidate>
      <div class="sf"><label for="sb-make">Make</label><select id="sb-make" name="brand">${opt("", "Any make")}${makes.map((m) => opt(m, brandName(m), qs.get("brand"))).join("")}</select></div>
      <div class="sf"><label for="sb-type">Type</label><select id="sb-type" name="body">${opt("", "Any type")}${uniq("body").sort().map((b) => opt(b, b, qs.get("body"))).join("")}</select></div>
      <div class="sf"><label for="sb-fuel">Engine</label><select id="sb-fuel" name="fuel">${opt("", "Any engine")}${uniq("fuel").sort().map((b) => opt(b, b, qs.get("fuel"))).join("")}</select></div>
      <div class="sf sf-year"><label for="sb-y0">Year</label><div class="yr2"><select id="sb-y0" name="ymin" aria-label="Year from">${opt("", "From")}${years.map((y) => opt(y, y, qs.get("ymin"))).join("")}</select><span aria-hidden="true">–</span><select id="sb-y1" name="ymax" aria-label="Year to">${opt("", "To")}${years.map((y) => opt(y, y, qs.get("ymax"))).join("")}</select></div></div>
      <div class="sf"><label for="sb-price">Price</label><select id="sb-price" name="price">${PRICE_RANGES.map(([, , l], i) => opt(i, l, curPrice < 0 ? 0 : curPrice)).join("")}</select></div>
      <div class="sbar-go"><button class="btn btn-primary" type="submit">${I.search} <span>Search</span></button></div>
    </form>`;
    const f = $("form", el);
    const params = () => {
      const p = new URLSearchParams(); const [mn, mx] = PRICE_RANGES[+f.price.value || 0];
      [["brand", f.brand.value], ["body", f.body.value], ["fuel", f.fuel.value], ["min", mn], ["max", mx], ["ymin", f.ymin.value], ["ymax", f.ymax.value]].forEach(([k, v]) => v && p.set(k, v));
      return p;
    };
    f.addEventListener("submit", (e) => { e.preventDefault(); const p = params(); onSearch ? onSearch(p) : go("vehicles/", p.toString() ? "?" + p : ""); });
    return { reset() { f.reset(); } };
  }

  /* -------------------------------- Shell --------------------------------- */
  const page = body.dataset.page;
  const pageKey = body.dataset.brand || page;
  const soon = (key) => (C.comingSoon || []).includes(key);
  const navLinks = [
    ["Vehicles", "vehicles/", "", "vehicles"],
    ["Mazda", "mazda/", "", "mazda"],
    ["BYD", "byd/", "", "byd"],
    ["SANY", "sany/", "", "sany"],
    ["Configurator", "configurator/", "", "configurator"],
    ["Service", "services/", "", "services"],
    ["Parts", "parts/", "", "parts"]
  ];
  const isCur = (k) => pageKey === k || (page === "vehicle" && k === "vehicles");

  function renderShell() {
    const nav = document.createElement("header");
    nav.className = "nav" + (body.dataset.navSolid ? " is-solid" : "");
    nav.innerHTML = `<div class="wrap">
      <a class="nav-logo" href="${href("")}" aria-label="Pilatus home"><img src="${C.company.logo}" alt="Pilatus" width="138" height="22"></a>
      <nav class="nav-links" aria-label="Primary">${navLinks.map(([l, p, q, k]) => `<a href="${href(p, q)}" ${isCur(k) ? 'aria-current="page"' : ""}>${l}</a>`).join("")}</nav>
      <div class="nav-actions">
        <button class="btn btn-ghost btn-sm" type="button" data-enquire="test-drive">Book a test drive</button>
        <button class="icon-btn" type="button" data-cart-open aria-label="Open cart" ${SHOP ? "" : "hidden"}>${I.cart}<span class="badge-count" data-cart-count>0</span></button>
        <button class="icon-btn burger" type="button" aria-label="Menu" aria-expanded="false"><span><span></span><span></span></span></button>
      </div></div>`;
    body.prepend(nav);
    const skip = document.createElement("a"); skip.className = "skip"; skip.href = "#main"; skip.textContent = "Skip to content"; body.prepend(skip);

    const mm = document.createElement("div");
    mm.className = "mmenu"; mm.setAttribute("aria-hidden", "true");
    mm.innerHTML = `<nav aria-label="Mobile">${[["Home", "", ""], ...navLinks.map(([l, p, q, k]) => [l, p, q, k])].map(([l, p, q, k], i) => `<a href="${href(p, q)}" style="transition-delay:${0.12 + i * 0.04}s">${l}</a>`).join("")}</nav>
      <button class="btn btn-primary" type="button" data-enquire="test-drive">Book a test drive ${I.arrow}</button>
      <p class="muted" style="margin:0"><a href="tel:${C.company.phoneHref}">${C.company.phone}</a> · <a href="mailto:${C.company.email}">${C.company.email}</a></p>`;
    nav.after(mm);
    const burger = $(".burger", nav);
    const setMenu = (open) => { body.classList.toggle("menu-open", open); burger.setAttribute("aria-expanded", open); mm.setAttribute("aria-hidden", !open); };
    burger.addEventListener("click", () => setMenu(!body.classList.contains("menu-open")));
    mm.addEventListener("click", (e) => { if (e.target.closest("a,button")) setMenu(false); });

    // coming soon
    if (soon(pageKey)) renderSoon();

    // footer
    const f = document.createElement("footer");
    f.className = "footer"; f.id = "footer";
    const shop = [["All vehicles", ""], ["New vehicles", "?condition=new"], ["Pre-owned", "?condition=pre-owned"], ...C.brands.filter((b) => b.site !== false).map((b) => [b.name, "?brand=" + b.slug])];
    f.innerHTML = `<div class="wrap">
      <div class="footer-top">
        <div class="brand-blurb">
          <img src="${C.company.logo}" alt="Pilatus Engineering" width="150" height="24">
          <p>${esc(C.company.name)}. Zambian-owned, serving motorists in Zambia since ${C.company.founded}.</p>
          <div class="socials">
            <a href="${C.company.social.facebook}" target="_blank" rel="noopener" aria-label="Pilatus on Facebook">${I.fb}</a>
            <a href="${C.company.social.instagram}" target="_blank" rel="noopener" aria-label="Pilatus on Instagram">${I.ig}</a>
            <a href="${C.company.social.x}" target="_blank" rel="noopener" aria-label="Pilatus on X">${I.x}</a>
          </div>
        </div>
        <div><h4>Shop</h4><ul>${shop.map(([l, q]) => `<li><a href="${href("vehicles/", q)}">${l}</a></li>`).join("")}</ul></div>
        <div><h4>Services</h4><ul><li><a href="${href("services/", "#service")}">Book a service</a></li><li><a href="${href("parts/")}">Parts catalogue</a></li><li><a href="${href("services/", "#bodyshop")}">Bodyshop</a></li><li><button type="button" class="linklike" data-enquire="test-drive">Book a test drive</button></li><li><button type="button" class="linklike" data-enquire="quote">Request a quotation</button></li></ul></div>
        <div><h4>Contact</h4><ul><li><a href="tel:${C.company.phoneHref}">${C.company.phone}</a></li><li><a href="mailto:${C.company.email}">${C.company.email}</a></li><li>${esc(C.company.address)}</li></ul></div>
      </div>
      ${!SHOP ? "" : `<div class="footer-pay"><span>We accept</span><span class="paychip">${I.card} Card</span><span class="paychip">${I.mobile} Mobile money</span><span class="paychip">${I.bank} Bank transfer</span></div>`}
      <div class="footer-bottom"><span>© ${new Date().getFullYear()} ${esc(C.company.name)}. All rights reserved.</span>
        <nav aria-label="Policies"><a href="${href("policies/", "#privacy")}">Privacy policy</a><a href="${href("policies/", "#terms")}">Terms of sale</a><a href="${href("policies/", "#cookies")}">Cookies</a></nav></div>
    </div>`;
    body.append(f);

    // cart drawer
    const scrim = document.createElement("div"); scrim.className = "scrim";
    const dr = document.createElement("aside");
    dr.className = "drawer"; dr.setAttribute("aria-label", "Your cart"); dr.setAttribute("aria-hidden", "true");
    dr.innerHTML = `<header><h2 class="h3">Your cart</h2><button class="close-x" type="button" data-cart-close aria-label="Close cart">${I.close}</button></header>
      <div class="items" data-cart-items></div>
      <footer data-cart-foot></footer>`;
    body.append(scrim, dr);
    scrim.addEventListener("click", () => { closeCart(); body.classList.remove("filters-open"); });
    $("[data-cart-close]", dr).addEventListener("click", closeCart);
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") { closeCart(); setMenu(false); body.classList.remove("filters-open"); } });
    document.addEventListener("click", (e) => { if (e.target.closest("[data-cart-open]")) openCart(); if (e.target.closest("[data-cart-dismiss]")) closeCart(); });
    document.addEventListener("cart:change", renderCart);
    renderCart();

    if (C.previewMode && !sessionStorage.getItem("pilatus.ribbon")) {
      const r = document.createElement("div"); r.className = "ribbon"; r.setAttribute("role", "status");
      r.innerHTML = `<span><b>Client preview:</b> prices are placeholders and online payments are not live yet.</span><button type="button" aria-label="Dismiss">${I.close}</button>`;
      body.append(r);
      $("button", r).addEventListener("click", () => { r.remove(); sessionStorage.setItem("pilatus.ribbon", 1); });
    }
    fixLinks();
  }

  const SOON_INFO = {
    parts: ["Parts", "The parts catalogue is on its way."],
    services: ["Service & Parts", "Online booking for servicing, genuine parts, bodyshop work and test drives is on its way."],
    configurator: ["3D Configurator", "Choose paint, interior, wheels and accessories on a 3D model of your next vehicle."],
    policies: ["Policies", "Our privacy policy, terms of sale and cookie policy will be published here."]
  };
  function renderSoon() {
    const b = brand(pageKey), sc = (b && b.showcase) || null;
    const [title, text] = b ? [b.name, `The ${b.name} website is being rebuilt as part of the Pilatus group. Until it opens, shop every ${b.name} vehicle in the Pilatus store, already filtered to ${b.name}, or talk to our sales team.`] : (SOON_INFO[pageKey] || ["This page", "This page is on its way."]);
    const main = $("main");
    if (main) { main.hidden = true; main.removeAttribute("id"); }
    const img = (src) => (src && !/^https?:/.test(src) ? ROOT + src : src);
    const s = document.createElement("main"); s.id = "main"; s.className = "soon" + (sc ? " soon-brand" : "");
    if (b && b.accent) s.style.setProperty("--brand-accent", b.accent);
    const tel = (b && b.phone) || C.company.phone;
    s.innerHTML = `${sc ? `<div class="soon-bg" aria-hidden="true"><img src="${img(sc.hero)}" alt=""></div>` : ""}
      <div class="wrap soon-inner">
      <span class="soon-pill">Coming soon</span>
      <h1 class="display">${esc(b ? `${b.name} showroom` : title)}</h1>
      ${sc && sc.line ? `<p class="soon-line">${esc(sc.line)}</p>` : ""}
      <p class="lead">${esc(text)}</p>
      <div class="hero-ctas">
        <a class="btn btn-primary" href="${href("vehicles/", b ? "?brand=" + b.slug : "")}">${b ? "Shop now" : "Shop vehicles"} ${I.arrow}</a>
        <button class="btn btn-ghost" type="button" data-enquire="test-drive"${b ? ` data-brand-pick="${b.slug}"` : ""}>Book a test drive</button>
        <a class="btn btn-ghost" href="tel:${tel.replace(/\s/g, "")}">${I.phone} ${esc(tel)}</a>
      </div>
    </div>
    ${sc && (sc.lineup || sc.gallery) ? `<div class="wrap soon-media">
      ${sc.lineup ? `<div class="soon-lineup">${sc.lineup.map((m) => `<figure><img src="${img(m.src)}" alt="${esc(m.name)}" loading="lazy"><figcaption><b>${esc(m.name)}</b><span>${esc(m.line)}</span></figcaption></figure>`).join("")}</div>` : ""}
      ${sc.gallery ? `<div class="soon-gallery n${Math.min(sc.gallery.length, 4)}">${sc.gallery.map((g) => `<figure><img src="${img(g.src)}" alt="${esc(g.alt)}" loading="lazy"></figure>`).join("")}</div>` : ""}
    </div>` : ""}
    <div class="wrap"><div class="soon-contacts">${C.company.departments.filter((d) => d.phone).slice(0, 4).map((d) => `<div><b>${esc(d.label)}</b><a href="tel:${d.phone.replace(/\s/g, "")}">${esc(d.phone)}</a></div>`).join("")}</div></div>`;
    (main ? main.after(s) : body.append(s));
    body.classList.add("is-soon"); body.dataset.navSolid = "1";
    document.title = `${b ? b.name + " showroom" : title}: coming soon | Pilatus Zambia`;
  }


  function openCart() { body.classList.add("cart-open"); $(".drawer").setAttribute("aria-hidden", "false"); setTimeout(() => $("[data-cart-close]").focus(), 50); }
  function closeCart() { body.classList.remove("cart-open"); const d = $(".drawer"); d && d.setAttribute("aria-hidden", "true"); }
  function renderCart() {
    const items = api.cart.items();
    $$("[data-cart-count]").forEach((b) => { b.textContent = items.length; b.classList.toggle("on", items.length > 0); b.classList.remove("bump"); void b.offsetWidth; b.classList.add("bump"); });
    const box = $("[data-cart-items]"); if (!box) return;
    box.innerHTML = items.length ? items.map((i) => `<div class="citem"><img src="${esc(i.image)}" alt="" onerror="this.style.visibility='hidden'"><div><div class="t">${esc(i.title)}</div><div class="s">${esc(brandName(i.brand))}${i.sku ? " · " + esc(i.sku) : ""}</div><button type="button" class="rm" data-remove="${esc(i.id)}">Remove</button></div><div class="p">${i.price == null ? "On request" : money(i.price, i.currency)}</div></div>`).join("")
      : `<div class="empty">${I.cart}<p>Your cart is empty.</p><a class="btn btn-outline btn-sm" href="${href("vehicles/")}">Browse vehicles</a></div>`;
    $$("[data-remove]", box).forEach((b) => b.addEventListener("click", () => { api.cart.remove(b.dataset.remove); $$(`[data-cart-add="${b.dataset.remove}"]`).forEach((x) => { x.innerHTML = I.cartPlus; x.setAttribute("aria-pressed", "false"); }); }));
    const total = items.reduce((a, i) => a + (i.price || 0), 0);
    $("[data-cart-foot]").innerHTML = items.length ? `<div class="row-between"><span>Subtotal (${items.length} vehicle${items.length > 1 ? "s" : ""})</span><b class="price">${money(total)}</b></div>
      <a class="btn btn-primary btn-block" href="${href("checkout/")}">${I.lock} Checkout</a>
      <button type="button" class="btn btn-outline btn-block" data-cart-dismiss>Continue shopping</button>
      <p class="pay-note">Pay by card, mobile money or bank transfer</p>` : "";
    fixLinks(dr());
  }
  const dr = () => $(".drawer");

  /* -------------------------------- Toast --------------------------------- */
  let tt;
  function toast(msg, action) {
    let t = $(".toast"); if (!t) { t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); body.append(t); }
    t.innerHTML = `<span>${esc(msg)}</span>${action ? `<button type="button">${esc(action.label)}</button>` : ""}`;
    if (action) $("button", t).addEventListener("click", () => { t.classList.remove("on"); action.fn(); });
    t.classList.add("on"); clearTimeout(tt); tt = setTimeout(() => t.classList.remove("on"), 4200);
  }

  /* ----------------------- Validation + submission ------------------------ */
  const RULES = {
    email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) || "Enter a valid email address.",
    tel: (v) => /^\+?[\d\s()-]{9,18}$/.test(v) || "Enter a valid phone number, e.g. +260 97 123 4567.",
    date: (v) => !v || new Date(v) >= new Date(new Date().toDateString()) || "Choose today or a later date."
  };
  function validate(form) {
    let ok = true;
    $$(".field", form).forEach((f) => {
      const el = $("input,select,textarea", f); if (!el || el.disabled || f.closest("[hidden]")) return;
      const v = el.value.trim(); let msg = "";
      if (el.required && !v) msg = "This field is required.";
      else if (v && RULES[el.type]) { const r = RULES[el.type](v); if (r !== true) msg = r; }
      else if (v && el.pattern && !new RegExp("^(?:" + el.pattern + ")$").test(v)) msg = el.dataset.msg || "Check this value.";
      f.classList.toggle("invalid", !!msg);
      let e = $(".err", f); if (!e) { e = document.createElement("span"); e.className = "err"; f.append(e); }
      e.textContent = msg; if (msg) ok = false;
    });
    $$("input[type=checkbox][required]", form).forEach((c) => { const l = c.closest(".check"); if (!c.checked) { ok = false; l.classList.add("invalid"); } else l.classList.remove("invalid"); });
    if (!ok) { const first = $(".invalid input, .invalid select, .invalid textarea", form); first && first.focus(); }
    return ok;
  }
  function successHTML(rec, heading, text) {
    return `<div class="success"><span class="tick">${I.check}</span><h3 class="h3">${heading}</h3><p class="muted" style="margin:0;max-width:44ch">${text}</p><span class="ref">Reference ${esc(rec.ref)}</span>
      ${rec.delivered ? "" : `<p class="note" style="margin:0;text-align:left"><b>Client preview:</b> this request was saved in this browser and not sent to Pilatus. To reach Pilatus now, call <a href="tel:${C.company.phoneHref}"><b>${C.company.phone}</b></a>.</p>`}</div>`;
  }
  // once a field has shown an error, re-check it as the user fixes it
  function liveValidate(form) {
    const recheck = (e) => { const f = e.target.closest(".field.invalid, .check.invalid"); if (f) checkOne(f); };
    form.addEventListener("input", recheck); form.addEventListener("change", recheck);
  }
  function checkOne(f) {
    if (f.classList.contains("check")) { const c = $("input", f); f.classList.toggle("invalid", c.required && !c.checked); return; }
    const el = $("input,select,textarea", f); const v = el.value.trim(); let msg = "";
    if (el.required && !v) msg = "This field is required.";
    else if (v && RULES[el.type]) { const r = RULES[el.type](v); if (r !== true) msg = r; }
    else if (v && el.pattern && !new RegExp("^(?:" + el.pattern + ")$").test(v)) msg = el.dataset.msg || "Check this value.";
    f.classList.toggle("invalid", !!msg); const e = $(".err", f); if (e) e.textContent = msg;
  }
  function bindForm(form, type, onDone, extra = () => ({})) {
    liveValidate(form);
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (form.website && form.website.value) return; // honeypot
      if (!validate(form)) return;
      const btn = $("button[type=submit]", form); btn.disabled = true; const label = btn.innerHTML; btn.textContent = "Sending…";
      try {
        const data = Object.fromEntries(new FormData(form)); delete data.website;
        const rec = await api.submit(type, { ...data, ...extra(), page: location.pathname });
        track("generate_lead", { form_type: type });
        await onDone(rec, data);
      } catch (err) { console.error(err); toast("That didn't go through. Please try again or call " + C.company.phone + "."); btn.disabled = false; btn.innerHTML = label; }
    });
  }

  /* --------------------------- Enquiry modal ------------------------------ */
  const MODAL_TYPES = {
    "test-drive": { title: "Book a test drive", eyebrow: "Test drive", date: true, time: true, dateLabel: "Preferred date", pick: true, always: true,
      done: "We've received your test-drive request. A member of the sales team will call you to confirm the vehicle, date and time." },
    quote: { title: "Request a quotation", eyebrow: "Quotation", pick: true },
    contact: { title: "Contact our sales team", eyebrow: "Enquiry" },
    parts: { title: "Request a parts quote", eyebrow: "Parts", done: "We've received your parts request. The parts team will confirm price and availability." },
    configuration: { title: "Request a quote for your build", eyebrow: "Custom build",
      done: "We've received your build. Our team will check which of your choices can be done on this vehicle and send you a quote, usually within one working day." }
  };
  async function openEnquiry({ type = "contact", vehicle = null, context = null, summary = null, brandPick = null } = {}) {
    const T = MODAL_TYPES[type] || MODAL_TYPES.contact;
    let picker = "", vs = [];
    if (T.pick && (!vehicle || T.always)) {
      vs = (await api.vehicles()).filter((v) => v.availability !== "sold");
      if (brandPick) vs.sort((a, b) => (b.brand === brandPick) - (a.brand === brandPick));
      const cur = vehicle && vehicle.id;
      picker = `<div class="field"><select id="e-v" name="vehicle" required><option value="">Choose a vehicle</option>${vs.map((v) => `<option value="${esc(v.id)}" ${v.id === cur ? "selected" : ""}>${esc(v.title)}</option>`).join("")}<option value="other">Not sure yet</option></select><label for="e-v">Vehicle</label></div>`;
    }
    const times = C.testDriveTimes || [];
    let dlg = $("#enquiry"); if (dlg) dlg.remove();
    dlg = document.createElement("dialog"); dlg.className = "modal"; dlg.id = "enquiry"; dlg.setAttribute("aria-labelledby", "enq-title");
    dlg.innerHTML = `<div class="modal-inner">
      <div class="modal-head"><div><p class="eyebrow">${T.eyebrow}</p><h2 class="h3" id="enq-title">${T.title}</h2>${vehicle && !picker ? `<p class="muted" style="margin:.35rem 0 0">${esc(vehicle.title)}${vehicle.sku ? " · Ref " + esc(vehicle.sku) : ""}</p>` : ""}</div><button class="close-x" type="button" aria-label="Close" data-close>${I.close}</button></div>
      ${summary ? `<div class="note">${summary}</div>` : ""}
      <form class="form" novalidate>
        ${picker}
        <div class="form-row"><div class="field"><input id="e-n" name="name" placeholder=" " required autocomplete="name"><label for="e-n">Full name</label></div>
        <div class="field"><input id="e-p" name="phone" type="tel" placeholder=" " required autocomplete="tel"><label for="e-p">Phone</label></div></div>
        <div class="field"><input id="e-e" name="email" type="email" placeholder=" " required autocomplete="email"><label for="e-e">Email</label></div>
        ${T.date ? `<div class="form-row"><div class="field"><input id="e-d" name="date" type="date" placeholder=" " required min="${new Date().toISOString().slice(0, 10)}"><label for="e-d">${T.dateLabel}</label></div>
        ${T.time ? `<div class="field"><select id="e-t" name="time" required><option value="">Choose a time</option>${times.map((t) => `<option>${t}</option>`).join("")}</select><label for="e-t">Preferred time</label></div></div><div class="form-row one">` : ""}
        <div class="field"><select id="e-c" name="contact_method"><option>Phone call</option><option>WhatsApp</option><option>Email</option></select><label for="e-c">Preferred contact</label></div></div>` : ""}
        <div class="field"><textarea id="e-m" name="message" placeholder=" "></textarea><label for="e-m">Message (optional)</label></div>
        <input type="text" name="website" tabindex="-1" autocomplete="off" style="display:none">
        <label class="check"><input type="checkbox" name="consent" required> <span>I agree that Pilatus may contact me about this request.</span></label>
        <button class="btn btn-primary" type="submit">${type === "configuration" ? "Send to sales for a quote" : "Send request"} ${I.arrow}</button>
      </form></div>`;
    body.append(dlg); dlg.showModal();
    dlg.addEventListener("click", (e) => { if (e.target === dlg || e.target.closest("[data-close]")) dlg.close(); });
    bindForm($("form", dlg), type, (rec) => {
      $(".modal-inner", dlg).innerHTML = successHTML(rec, "Thank you", T.done || "We've received your request. A member of the Pilatus team will contact you to confirm.") + `<button class="btn btn-outline" type="button" data-close>Close</button>`;
    }, () => {
      const f = $("form", dlg), picked = f.vehicle && f.vehicle.value ? vs.find((x) => x.id === f.vehicle.value) : null, v = picker ? picked : vehicle;
      return { vehicle: v ? { id: v.id, sku: v.sku, title: v.title, brand: v.brand } : (f.vehicle ? f.vehicle.value : null), context };
    });
  }

  /* -------------------------------- Motion -------------------------------- */
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const io = new IntersectionObserver((ents) => ents.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -6% 0px", threshold: .05 });
  function reveal(scope = document) { $$("[data-reveal]:not(.in)", scope).forEach((el) => io.observe(el)); }
  function navScroll() {
    const nav = $(".nav"); let last = 0;
    const on = () => {
      const y = scrollY;
      nav.classList.toggle("is-solid", !!body.dataset.navSolid || y > 40);
      nav.classList.toggle("is-hidden", y > 500 && y > last + 4 && !body.classList.contains("menu-open"));
      if (y < last - 4) nav.classList.remove("is-hidden");
      last = y;
      if (!reduce) $$(".parallax").forEach((p) => { const r = p.parentElement.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) p.style.transform = `translate3d(0, ${(-(r.top) * (+p.dataset.speed || .1)).toFixed(1)}px, 0)`; });
    };
    addEventListener("scroll", on, { passive: true }); on();
  }

  /* ------------------------------ Analytics ------------------------------- */
  // GA4 loads only when config.analytics.ga4Id is set. Events: generate_lead
  // (every enquiry, quote, test drive, service and parts request).
  window.dataLayer = window.dataLayer || [];
  function track(name, params = {}) { if (window.gtag) window.gtag("event", name, params); else window.dataLayer.push({ event: name, ...params }); }
  if (C.analytics && C.analytics.ga4Id) {
    const s = document.createElement("script"); s.async = true; s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(C.analytics.ga4Id); document.head.append(s);
    window.gtag = function () { window.dataLayer.push(arguments); }; window.gtag("js", new Date()); window.gtag("config", C.analytics.ga4Id);
  }

  /* --------------------------------- Boot --------------------------------- */
  window.Pilatus = Object.assign(window.Pilatus, { $, $$, esc, href, go, fixLinks, I, card, specList, vurl, brand, brandName, money, priceHTML, condLabel, availLabel, toast, validate, liveValidate, bindForm, successHTML, openEnquiry, reveal, openCart, searchBar, soon, track, SHOP, can3D, salesTel });

  // Page load screen (see main.css): clear it once the page has loaded,
  // and never sooner than MIN_LOAD ms after navigation started.
  const MIN_LOAD = 700;
  const ready = () => setTimeout(() => document.documentElement.classList.add("loaded"), Math.max(0, MIN_LOAD - performance.now()));
  if (document.readyState === "complete") ready(); else addEventListener("load", ready, { once: true });
  addEventListener("pageshow", (e) => { if (e.persisted) document.documentElement.classList.add("loaded"); });

  renderShell();
  navScroll();
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-enquire]"); if (!t) return;
    e.preventDefault(); openEnquiry({ type: t.dataset.enquire, brandPick: t.dataset.brandPick || null });
  });
  // one central test-drive form: any page can open it with #book-test-drive
  if (location.hash === "#book-test-drive") openEnquiry({ type: "test-drive" });
  requestAnimationFrame(() => reveal());
})();
