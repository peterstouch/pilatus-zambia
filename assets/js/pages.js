/* ==========================================================================
   PILATUS: Page controllers (selected by <body data-page="…">)
   ========================================================================== */
(function () {
  const P = window.Pilatus, api = P.api, C = window.PILATUS_CONFIG;
  const { $, $$, esc, href, I } = P;
  const page = document.body.dataset.page;
  const brandSlug = document.body.dataset.brand || null;
  const ROOT = document.body.dataset.root || "./";

  const mount = (el, html) => { el.innerHTML = html; P.fixLinks(el); P.reveal(el); };
  const stagger = (el) => $$(".vcard", el).forEach((c, i) => c.style.setProperty("--stagger", (i % 4) * 0.06 + "s"));

  /* ---------------------- Catalogue with filters -------------------------- */
  const GROUPS = [
    ["brand", "Make"], ["model", "Model"], ["condition", "Condition"], ["body", "Type"], ["fuel", "Engine type"], ["engine", "Engine size"],
    ["transmission", "Transmission"], ["availability", "Availability"]
  ];
  const label = (k, v) => k === "brand" ? P.brandName(v) : k === "condition" ? P.condLabel(v) : k === "availability" ? P.availLabel(v) : v;
  const RANGES = ["q", "min", "max", "ymin", "ymax", "km"];

  async function mountCatalogue(root, { lockBrand = null, syncURL = true } = {}) {
    const host = document.createElement("div"); root.replaceChildren(host); root = host; // fresh node = no stacked listeners
    const all = await api.vehicles(lockBrand ? { brand: lockBrand } : {});
    const qs = new URLSearchParams(location.search);
    const state = { sort: qs.get("sort") || "featured", view: localStorage.getItem("pilatus.view") || "grid" };
    RANGES.forEach((k) => (state[k] = qs.get(k) || ""));
    GROUPS.forEach(([k]) => (state[k] = new Set((qs.get(k) || "").split(",").filter(Boolean))));

    const groups = GROUPS.filter(([k]) => !(lockBrand && k === "brand")).map(([k, l]) => {
      const counts = {}; all.forEach((v) => { if (v[k] != null) counts[v[k]] = (counts[v[k]] || 0) + 1; });
      return { k, l, vals: Object.entries(counts).sort((a, b) => b[1] - a[1]) };
    }).filter((g) => g.vals.length > 1 || state[g.k].size);

    root.innerHTML = `<div class="cat">
      <aside class="filters" aria-label="Filters">
        <div class="sheet-head"><h3 class="h3">Filters</h3><button class="close-x" type="button" data-close-filters aria-label="Close filters">${I.close}</button></div>
        <div class="search"><label class="sr-only" for="q">Search vehicles</label>${I.search}<input id="q" type="search" placeholder="Search make or model" value="${esc(state.q)}"></div>
        ${groups.map((g) => `<div class="fgroup"><h4>${g.l}</h4><div class="chips">${g.vals.map(([v, n]) => `<button type="button" class="chip" data-k="${g.k}" data-v="${esc(v)}" aria-pressed="${state[g.k].has(v)}">${esc(label(g.k, v))} <span class="n">${n}</span></button>`).join("")}</div></div>`).join("")}
        <div class="fgroup"><h4>Price (USD)</h4><div class="range"><input inputmode="numeric" data-r="min" placeholder="Min" value="${esc(state.min)}" aria-label="Minimum price"><input inputmode="numeric" data-r="max" placeholder="Max" value="${esc(state.max)}" aria-label="Maximum price"></div></div>
        <div class="fgroup"><h4>Year</h4><div class="range"><input inputmode="numeric" data-r="ymin" placeholder="From" value="${esc(state.ymin)}" aria-label="Year from"><input inputmode="numeric" data-r="ymax" placeholder="To" value="${esc(state.ymax)}" aria-label="Year to"></div></div>
        <div class="fgroup"><h4>Max mileage (km)</h4><div class="range" style="grid-template-columns:1fr"><input inputmode="numeric" data-r="km" placeholder="Any" value="${esc(state.km)}" aria-label="Maximum mileage"></div></div>
        <button type="button" class="btn btn-outline btn-sm" data-reset>Clear all filters</button>
        <button type="button" class="btn btn-primary btn-block sheet-apply" data-close-filters>Show results</button>
      </aside>
      <div>
        <div class="cat-bar">
          <p class="count" aria-live="polite"></p>
          <div class="cat-tools">
            <button type="button" class="btn btn-outline btn-sm filter-toggle" data-open-filters>Filters <span class="fcount"></span></button>
            <label class="sr-only" for="sort">Sort by</label>
            <select id="sort"><option value="featured">Recommended</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option><option value="year-desc">Year: newest first</option><option value="name">Name A–Z</option></select>
            <div class="viewtoggle" role="group" aria-label="Layout"><button type="button" data-view="grid" aria-label="Grid view" aria-pressed="${state.view === "grid"}">${I.grid}</button><button type="button" data-view="list" aria-label="List view" aria-pressed="${state.view === "list"}">${I.list}</button></div>
          </div>
        </div>
        <div class="active-filters" data-active></div>
        <div class="vgrid ${state.view === "list" ? "is-list" : ""}" data-results></div>
      </div></div>`;
    $("#sort", root).value = state.sort;

    const num = (s) => (s === "" ? null : Number(String(s).replace(/[^\d.]/g, "")));
    function apply() {
      const q = state.q.toLowerCase().trim();
      let list = all.filter((v) => {
        for (const [k] of GROUPS) if (state[k].size && !state[k].has(String(v[k]))) return false;
        if (q && !`${v.title} ${v.model} ${P.brandName(v.brand)} ${v.body || ""} ${v.fuel || ""}`.toLowerCase().includes(q)) return false;
        const mn = num(state.min), mx = num(state.max), y0 = num(state.ymin), y1 = num(state.ymax), km = num(state.km);
        if ((mn != null || mx != null) && v.price == null) return false;
        if (mn != null && v.price < mn) return false;
        if (mx != null && v.price > mx) return false;
        if (y0 != null && (v.year == null || v.year < y0)) return false;
        if (y1 != null && (v.year == null || v.year > y1)) return false;
        if (km != null && (v.mileage == null || v.mileage > km)) return false;
        return true;
      });
      const by = {
        featured: (a, b) => (b.availability === "available") - (a.availability === "available") || (b.featured ? 1 : 0) - (a.featured ? 1 : 0),
        "price-asc": (a, b) => (a.price ?? Infinity) - (b.price ?? Infinity),
        "price-desc": (a, b) => (b.price ?? -1) - (a.price ?? -1),
        "year-desc": (a, b) => (b.year ?? 0) - (a.year ?? 0),
        name: (a, b) => a.title.localeCompare(b.title)
      };
      list = [...list].sort(by[state.sort] || by.featured);
      $(".count", root).innerHTML = `<b>${list.length}</b> vehicle${list.length === 1 ? "" : "s"} found`;
      // active filter pills
      const pills = [];
      GROUPS.forEach(([k]) => state[k].forEach((v) => pills.push([k, v, label(k, v)])));
      if (state.min || state.max) pills.push(["price", "", `${state.min ? P.money(+state.min) : "$0"} – ${state.max ? P.money(+state.max) : "any"}`]);
      if (state.ymin || state.ymax) pills.push(["year", "", `Year ${state.ymin || "any"} – ${state.ymax || "any"}`]);
      if (state.km) pills.push(["km", "", `Under ${(+state.km).toLocaleString()} km`]);
      if (state.q) pills.push(["q", "", `“${state.q}”`]);
      $("[data-active]", root).innerHTML = pills.length ? pills.map(([k, v, l]) => `<button type="button" class="pill" data-unset="${k}" data-v="${esc(v)}">${esc(l)} ${I.close.replace(/18/g, "12")}</button>`).join("") + `<button type="button" class="pill clear" data-reset>Clear all</button>` : "";
      $(".fcount", root).textContent = pills.length ? `(${pills.length})` : "";
      const res = $("[data-results]", root);
      mount(res, list.length ? list.map(P.card).join("") : `<div class="no-results">${I.car}<p style="margin:0">No vehicles match your search.</p><button type="button" class="btn btn-outline btn-sm" data-reset>Clear filters</button></div>`);
      stagger(res);
      if (syncURL) {
        const out = new URLSearchParams();
        GROUPS.forEach(([k]) => state[k].size && out.set(k, [...state[k]].join(",")));
        RANGES.forEach((k) => state[k] && out.set(k, state[k]));
        if (state.sort !== "featured") out.set("sort", state.sort);
        history.replaceState(null, "", location.pathname + (out.toString() ? "?" + out : "") + location.hash);
      }
      document.dispatchEvent(new CustomEvent("catalogue:change"));
    }
    const resetAll = () => {
      GROUPS.forEach(([k]) => state[k].clear()); RANGES.forEach((k) => (state[k] = ""));
      $$(".chip[data-k]", root).forEach((c) => c.setAttribute("aria-pressed", "false")); $$("[data-r], #q", root).forEach((i) => (i.value = ""));
    };
    root.addEventListener("click", (e) => {
      const c = e.target.closest(".chip[data-k]");
      if (c) { const s = state[c.dataset.k]; s.has(c.dataset.v) ? s.delete(c.dataset.v) : s.add(c.dataset.v); c.setAttribute("aria-pressed", s.has(c.dataset.v)); apply(); }
      const u = e.target.closest("[data-unset]");
      if (u) {
        const k = u.dataset.unset;
        if (state[k] instanceof Set) { state[k].delete(u.dataset.v); const ch = $(`.chip[data-k="${k}"][data-v="${CSS.escape(u.dataset.v)}"]`, root); ch && ch.setAttribute("aria-pressed", "false"); }
        else { (k === "price" ? ["min", "max"] : k === "year" ? ["ymin", "ymax"] : [k]).forEach((r) => { state[r] = ""; const i = r === "q" ? $("#q", root) : $(`[data-r="${r}"]`, root); if (i) i.value = ""; }); }
        apply();
      }
      if (e.target.closest("[data-reset]")) { resetAll(); apply(); }
      const vt = e.target.closest("[data-view]");
      if (vt) { state.view = vt.dataset.view; localStorage.setItem("pilatus.view", state.view); $$("[data-view]", root).forEach((b) => b.setAttribute("aria-pressed", b === vt)); $("[data-results]", root).classList.toggle("is-list", state.view === "list"); }
      if (e.target.closest("[data-open-filters]")) document.body.classList.add("filters-open");
      if (e.target.closest("[data-close-filters]")) document.body.classList.remove("filters-open");
    });
    let t; $("#q", root).addEventListener("input", (e) => { clearTimeout(t); t = setTimeout(() => { state.q = e.target.value; apply(); }, 180); });
    $$("[data-r]", root).forEach((i) => i.addEventListener("input", () => { clearTimeout(t); t = setTimeout(() => { state[i.dataset.r] = i.value; apply(); }, 350); }));
    $("#sort", root).addEventListener("change", (e) => { state.sort = e.target.value; apply(); });
    apply();
  }

  /* ---------------------------------- HOME -------------------------------- */
  async function home() {
    P.searchBar($("[data-search]"));
    const all = await api.vehicles();
    $$("[data-count-brand]").forEach((el) => { const n = all.filter((v) => v.brand === el.dataset.countBrand).length; el.textContent = `${n} vehicle${n === 1 ? "" : "s"}`; });
    $$("[data-count-type]").forEach((el) => { const [k, v] = el.dataset.countType.split(":"); const n = all.filter((x) => x[k] === v).length; el.textContent = `${n} vehicle${n === 1 ? "" : "s"}`; });
    $$("[data-count-cond]").forEach((el) => { el.textContent = all.filter((x) => x.condition === el.dataset.countCond).length; });
    // featured tabs
    const tabs = $("[data-ftabs]"), grid = $("[data-featured]");
    const F = { featured: (v) => v.featured, new: (v) => v.condition === "new", pickup: (v) => v.body === "Pickup", electric: (v) => v.fuel === "Electric" || v.fuel === "Plug-in hybrid", truck: (v) => v.body === "Truck" || v.body === "Specialist" };
    const draw = (k) => {
      let list = all.filter(F[k] || F.featured).sort((a, b) => (b.availability === "available") - (a.availability === "available"));
      mount(grid, list.slice(0, 8).map(P.card).join("")); stagger(grid);
      const more = $("[data-ftabs-more]"); if (more) more.setAttribute("href", href("vehicles/", { featured: "", new: "?condition=new", pickup: "?body=Pickup", electric: "?fuel=Electric,Plug-in%20hybrid", truck: "?body=Truck,Specialist" }[k] || ""));
    };
    tabs.addEventListener("click", (e) => { const b = e.target.closest("[data-f]"); if (!b) return; $$("[data-f]", tabs).forEach((x) => x.setAttribute("aria-selected", x === b)); draw(b.dataset.f); });
    draw("featured");
  }

  /* ------------------------------ VEHICLES -------------------------------- */
  async function catalogue() {
    const root = $("[data-catalogue]");
    const bar = await P.searchBar($("[data-search]"), {
      onSearch: (p) => { history.replaceState(null, "", location.pathname + (p.toString() ? "?" + p : "")); mountCatalogue(root); root.scrollIntoView({ behavior: "smooth", block: "start" }); }
    });
    const qs = new URLSearchParams(location.search), b = qs.get("brand"), c = qs.get("condition");
    const h = $("[data-cat-title]");
    if (h && b && !b.includes(",")) h.textContent = `${P.brandName(b)} vehicles`;
    else if (h && c === "new") h.textContent = "New vehicles";
    else if (h && c === "pre-owned") h.textContent = "Pre-owned vehicles";
    mountCatalogue(root);
  }

  /* ---------------------------- VEHICLE DETAIL ---------------------------- */
  async function detail() {
    const id = new URLSearchParams(location.search).get("id");
    const v = id && (await api.vehicle(id));
    const root = $("[data-detail]");
    if (!v) { mount(root, `<div class="no-results" style="margin-top:2rem">${I.car}<h2 class="h3">Vehicle not found</h2><p style="margin:0">It may have been sold or the link is incorrect.</p><a class="btn btn-primary" href="${href("vehicles/")}">Browse all vehicles</a></div>`); $("[data-related]").closest("section").remove(); return; }
    document.title = `${v.title} | Pilatus Zambia`;
    $("[data-crumb]").textContent = v.title;
    const specs = [["Make", P.brandName(v.brand)], ["Model", v.model], ["Year", v.year], ["Condition", P.condLabel(v.condition)], ["Mileage", v.mileage === 0 ? "0 km" : v.mileage ? v.mileage.toLocaleString() + " km" : null], ["Transmission", v.transmission], ["Fuel", v.fuel], ["Engine", v.engine], ["Type", v.body], ["Exterior colour", v.exterior], ["Interior colour", v.interior], ["Stock no.", v.sku]];
    const ok = v.availability === "available", inCart = api.cart.has(v.id);
    const dep = C.checkout.depositPercent, SHOP = P.SHOP;
    mount(root, `<div class="vd">
      <div class="vd-main">
        <div class="gallery" data-reveal="fade"><div class="main"><span class="img-fallback">Image coming soon</span><img src="${esc(v.image)}" alt="${esc(v.title)}" onerror="this.remove()"><div class="tags">${P.condLabel(v.condition) ? `<span class="tag">${P.condLabel(v.condition)}</span>` : ""}<span class="tag dot ${v.availability}">${P.availLabel(v.availability)}</span></div></div></div>
        <section data-reveal><h2 class="h3">Specifications</h2><dl class="kv">${specs.map(([k, val]) => `<div><dt>${k}</dt><dd class="${val == null ? "na" : ""}">${val == null ? "—" : esc(val)}</dd></div>`).join("")}</dl></section>
        ${v.features.length ? `<section data-reveal><h2 class="h3">Highlights</h2><ul class="ticks" style="margin-top:1rem">${v.features.map((f) => `<li>${esc(f)}</li>`).join("")}</ul></section>` : ""}
        <section data-reveal><h2 class="h3">Description</h2><p class="lead" style="margin-top:.75rem;max-width:64ch">${v.description ? esc(v.description) : `Available now from the Pilatus showroom on Leopards Hill Road, Lusaka. Contact our sales team for the full specification, brochure and additional photos of this vehicle.`}</p></section>
      </div>
      <aside class="buy" data-reveal>
        <div><p class="eyebrow">${esc(P.brandName(v.brand))}${v.year ? " · " + v.year : ""} · ${esc(v.sku || "")}</p><h1>${esc(v.title)}</h1></div>
        <div class="buy-price"><span class="plabel">Price</span>${P.priceHTML(v)}${SHOP && v.price != null ? `<span class="muted small">or ${P.money(Math.round(v.price * dep / 100))} deposit (${dep}%) to secure it</span>` : ""}</div>
        <div class="stock-line"><span class="tag dot ${v.availability}">${P.availLabel(v.availability)}</span><span class="muted small">${ok ? "Ready for collection in Lusaka" : v.availability === "order" ? "Our sales team will confirm stock and lead time" : v.availability === "sold" ? "This vehicle has been sold" : "On hold for another customer"}</span></div>
        <div class="buy-ctas">${!SHOP ? `
          <button type="button" class="btn btn-primary btn-block btn-lg" data-act="quote" ${v.availability === "sold" ? "disabled" : ""}>Request a quote</button>
          <button type="button" class="btn btn-outline btn-block" data-act="test-drive">Book a test drive</button>` : `
          <button type="button" class="btn btn-primary btn-block btn-lg" data-buy="${esc(v.id)}" ${ok ? "" : "disabled"}>${I.lock} Buy now</button>
          <button type="button" class="btn btn-outline btn-block" data-cart-add="${esc(v.id)}" ${ok ? "" : "disabled"}>${inCart ? "In your cart" : "Add to cart"}</button>`}
          ${P.can3D(v) ? `<a class="cust3d" href="${href("configurator/", "?vehicle=" + encodeURIComponent(v.id))}"><span class="ci">${I.cube}</span><span><b>Customise in 3D</b><small>Paint, wheels, tyres, seats, mirrors and more. Get a quote for your build.</small></span><span class="arr" aria-hidden="true">→</span></a>` : ""}
          <div class="row2">${SHOP ? `<button type="button" class="btn btn-ghost-dark btn-sm" data-act="test-drive">Book a test drive</button>` : `<a class="btn btn-ghost-dark btn-sm" href="tel:${P.salesTel(v).replace(/\s/g, "")}">${I.phone} Talk to sales</a>`}<button type="button" class="btn btn-ghost-dark btn-sm" data-act="contact">Ask a question</button></div>
        </div>
        <ul class="assure">
          ${SHOP ? `<li>${I.card}<span><b>Pay your way</b> Card, mobile money or bank transfer</span></li>` : `<li>${I.check.replace(/26/g, "22")}<span><b>No payment online</b> Our sales team prepares your quote and finance options</span></li>`}
          <li>${I.shield}<span><b>Buy with confidence</b> Sold and supported by Pilatus since 1981</span></li>
          <li>${I.pin}<span><b>Collect or deliver</b> Collect in Lusaka or ask about delivery</span></li>
        </ul>
        <p class="muted small" style="margin:0">Questions? Call sales on <a href="tel:${C.company.phoneHref}"><b>${C.company.phone}</b></a></p>
      </aside></div>`);
    root.addEventListener("click", (e) => {
      const a = e.target.closest("[data-act]"); if (a) P.openEnquiry({ type: a.dataset.act, vehicle: v });
      const c = e.target.closest("[data-cart-add]"); if (c) setTimeout(() => (c.textContent = "In your cart"), 0);
    });
    const ld = document.createElement("script"); ld.type = "application/ld+json";
    ld.textContent = JSON.stringify({ "@context": "https://schema.org", "@type": "Vehicle", name: v.title, brand: { "@type": "Brand", name: P.brandName(v.brand) }, model: v.model, vehicleModelDate: v.year || undefined, sku: v.sku, image: v.image, offers: v.price != null ? { "@type": "Offer", price: v.price, priceCurrency: v.currency, availability: "https://schema.org/" + (ok ? "InStock" : "LimitedAvailability"), seller: { "@type": "AutoDealer", name: C.company.name } } : undefined });
    document.head.append(ld);
    const pool = await api.vehicles();
    const rel = [...pool.filter((x) => x.brand === v.brand && x.id !== v.id), ...pool.filter((x) => x.brand !== v.brand && x.body === v.body)].slice(0, 4);
    const relEl = $("[data-related]");
    if (rel.length) { mount(relEl, rel.map(P.card).join("")); stagger(relEl); } else relEl.closest("section").remove();
  }

  /* ------------------------------- CHECKOUT ------------------------------- */
  function checkout() {
    const form = $("#checkout"), sum = $("[data-summary]");
    const pays = C.checkout.payments, dep = C.checkout.depositPercent;
    $("[data-pay-methods]").innerHTML = Object.entries(pays).map(([k, p], i) => `<label class="pay"><input type="radio" name="payment_method" value="${k}" ${i === 0 ? "checked" : ""}><span class="pay-ic">${I[k === "bank" ? "bank" : k === "mobile" ? "mobile" : "card"]}</span><span><span class="t">${p.label}</span><span class="d">${p.sub}</span></span></label>`).join("");
    $("[data-dep-label]").textContent = `Pay a ${dep}% deposit now`;
    const totals = () => {
      const items = api.cart.items(), sub = items.reduce((a, i) => a + (i.price || 0), 0);
      const isDep = form.amount.value === "deposit";
      return { items, sub, due: isDep ? Math.round(sub * dep / 100) : sub, isDep };
    };
    const draw = () => {
      const { items, sub, due, isDep } = totals();
      if (!items.length) {
        $("[data-co-main]").innerHTML = `<div class="form-card empty-co">${I.cart}<h2 class="h3">Your cart is empty</h2><p class="muted" style="margin:0">Add a vehicle to your cart to check out.</p><a class="btn btn-primary" href="${href("vehicles/")}">Browse vehicles</a></div>`;
        sum.hidden = true; P.fixLinks(); return;
      }
      sum.innerHTML = `<h2 class="h3">Order summary</h2>
        ${items.map((i) => `<div class="citem"><img src="${esc(i.image)}" alt="" onerror="this.style.visibility='hidden'"><div><div class="t">${esc(i.title)}</div><div class="s">${esc(P.brandName(i.brand))} · ${esc(i.sku || "")}</div><button type="button" class="rm" data-rm="${esc(i.id)}">Remove</button></div><div class="p">${P.money(i.price)}</div></div>`).join("")}
        <div class="sum-rows">
          <div class="row-between"><span>Subtotal</span><span>${P.money(sub)}</span></div>
          <div class="row-between"><span>${form.delivery.value === "delivery" ? "Delivery" : "Collection in Lusaka"}</span><span>${form.delivery.value === "delivery" ? "Quoted separately" : "Free"}</span></div>
          ${isDep ? `<div class="row-between"><span>Balance on collection</span><span>${P.money(sub - due)}</span></div>` : ""}
          <div class="row-between total"><span>${isDep ? "Deposit due now" : "Total due now"}</span><b>${P.money(due)}</b></div>
        </div>
        <p class="pay-note">${I.lock} Prices in US dollars. ZMW payments are converted at the rate confirmed on your invoice.</p>`;
      $$("[data-rm]", sum).forEach((b) => b.addEventListener("click", () => api.cart.remove(b.dataset.rm)));
      $("[data-place] span").textContent = `Place order · ${P.money(due)}`;
    };
    const syncFields = () => {
      $("[data-delivery-fields]").hidden = form.delivery.value !== "delivery";
      $("[data-mobile-fields]").hidden = form.payment_method.value !== "mobile";
      $$("[data-delivery-fields] input").forEach((i) => (i.required = form.delivery.value === "delivery"));
      $("#co-mm").required = form.payment_method.value === "mobile";
    };
    form.addEventListener("change", () => { syncFields(); draw(); });
    P.liveValidate(form);
    document.addEventListener("cart:change", draw);
    syncFields(); draw();
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (form.website.value) return;
      if (!P.validate(form)) return;
      const btn = $("[data-place]"); btn.disabled = true; btn.querySelector("span").textContent = "Placing order…";
      const { items, sub, due, isDep } = totals();
      const data = Object.fromEntries(new FormData(form)); delete data.website;
      try {
        const order = await api.orders.place({ customer: data, items, subtotal: sub, due, deposit: isDep, method: data.payment_method });
        P.go("order/", "?no=" + encodeURIComponent(order.number));
      } catch (err) { console.error(err); P.toast("We couldn't place your order. Please try again or call " + C.company.phone + "."); btn.disabled = false; draw(); }
    });
  }

  /* --------------------------- ORDER CONFIRMATION ------------------------- */
  function order() {
    const no = new URLSearchParams(location.search).get("no");
    const o = no && api.orders.get(no);
    const root = $("[data-order]");
    if (!o) { mount(root, `<div class="form-card empty-co"><h1 class="h3">Order not found</h1><p class="muted" style="margin:0">Check the link in your confirmation, or contact our sales team.</p><a class="btn btn-primary" href="${href("vehicles/")}">Browse vehicles</a></div>`); return; }
    const pm = C.checkout.payments[o.method], bank = C.checkout.bank, c = o.customer;
    const draw = () => {
      const isBank = o.method === "bank";
      mount(root, `<div class="order">
        <div class="order-main">
          <div class="order-head" data-reveal>
            <span class="tick">${I.check}</span>
            <div><p class="eyebrow">Order ${esc(o.number)}</p><h1 class="h2">Thank you, ${esc(c.first_name)}. Your order is placed.</h1>
            <p class="lead" style="margin-top:.5rem">${o.items.length > 1 ? "These vehicles are" : "This vehicle is"} now on hold for you for ${C.checkout.holdHours} hours while we receive your payment.</p></div>
          </div>
          <div class="form-card" data-reveal>
            <div class="row-between"><h2 class="h3">${isBank ? "Pay by bank transfer" : "Complete your payment"}</h2><span class="status-pill">Awaiting payment</span></div>
            ${isBank ? `
              <p class="muted" style="margin:0">Transfer <b>${P.money(o.due)}</b> to the account below and use your order number as the payment reference. Your order is confirmed once our finance team has verified the payment, usually within one working day.</p>
              <dl class="bank">
                <div><dt>Amount</dt><dd>${P.money(o.due)}</dd></div>
                <div><dt>Reference</dt><dd><b>${esc(o.number)}</b> <button type="button" class="linklike" data-copy="${esc(o.number)}">Copy</button></dd></div>
                <div><dt>Account name</dt><dd>${esc(bank.accountName)}</dd></div>
                <div><dt>Bank</dt><dd class="ph">${esc(bank.name)}</dd></div>
                <div><dt>Account number</dt><dd class="ph">${esc(bank.accountNumber)}</dd></div>
                <div><dt>Branch</dt><dd class="ph">${esc(bank.branch)}</dd></div>
                <div><dt>SWIFT</dt><dd class="ph">${esc(bank.swift)}</dd></div>
              </dl>
              <p class="note" style="margin:0">After paying, email your proof of payment to <a href="mailto:${C.company.email}?subject=Payment%20for%20order%20${esc(o.number)}"><b>${C.company.email}</b></a>. Uploading proof does not confirm the order on its own: our team checks that the funds have arrived first.</p>
            ` : `
              <p class="muted" style="margin:0">You chose <b>${esc(pm.label)}</b>${o.customer.mobile_number ? ` (${esc(o.customer.mobile_network)} · ${esc(o.customer.mobile_number)})` : ""}. Amount due: <b>${P.money(o.due)}</b>.</p>
              ${pm.connected ? `<a class="btn btn-primary" href="#">${I.lock} Continue to secure payment</a>` : `
              <div class="note"><b>Online ${o.method === "card" ? "card" : "mobile money"} payments are being set up.</b> In the live store you'll go straight to our secure payment page at this step. For now, a member of our sales team will contact you to complete the payment, or you can pay by bank transfer.</div>
              <div class="row2"><button type="button" class="btn btn-primary" data-switch-bank>${I.bank} Pay by bank transfer instead</button><a class="btn btn-outline" href="tel:${C.company.phoneHref}">${I.phone} Call sales</a></div>`}
            `}
          </div>
          <div class="form-card steps-card" data-reveal>
            <h2 class="h3">What happens next</h2>
            <ol class="next"><li><b>Payment</b><span>${isBank ? "Make your transfer using the reference above." : "Complete your payment."}</span></li><li><b>Confirmation</b><span>We verify your payment and email your invoice.</span></li><li><b>${c.delivery === "delivery" ? "Delivery" : "Collection"}</b><span>${c.delivery === "delivery" ? "We contact you to arrange delivery." : "Collect your vehicle at Plot 2319M Leopards Hill Road, Lusaka."}</span></li></ol>
          </div>
        </div>
        <aside class="co-summary" data-reveal>
          <h2 class="h3">Order ${esc(o.number)}</h2>
          ${o.items.map((i) => `<div class="citem"><img src="${esc(i.image)}" alt=""><div><div class="t">${esc(i.title)}</div><div class="s">${esc(i.sku || "")}</div></div><div class="p">${P.money(i.price)}</div></div>`).join("")}
          <div class="sum-rows"><div class="row-between"><span>Subtotal</span><span>${P.money(o.subtotal)}</span></div>
          ${o.deposit ? `<div class="row-between"><span>Balance on collection</span><span>${P.money(o.subtotal - o.due)}</span></div>` : ""}
          <div class="row-between total"><span>${o.deposit ? "Deposit due" : "Total due"}</span><b>${P.money(o.due)}</b></div></div>
          <p class="pay-note">Confirmation sent to ${esc(c.email)}${o.delivered ? "" : " (client preview: no email is sent)"}.</p>
          <a class="btn btn-outline btn-block" href="${href("vehicles/")}">Continue shopping</a>
        </aside></div>`);
      const sw = $("[data-switch-bank]", root); if (sw) sw.addEventListener("click", () => { o.method = "bank"; const all = api.orders.all().map((x) => (x.number === o.number ? o : x)); localStorage.setItem("pilatus.orders.v1", JSON.stringify(all)); draw(); scrollTo({ top: 0, behavior: "smooth" }); });
      const cp = $("[data-copy]", root); if (cp) cp.addEventListener("click", () => navigator.clipboard && navigator.clipboard.writeText(cp.dataset.copy).then(() => P.toast("Reference copied")));
    };
    draw();
  }

  /* --------------- Pages kept for later (currently "coming soon") ---------- */
  async function brandPage() {
    const b = P.brand(brandSlug); if (!b) return;
    $$("[data-b-name]").forEach((e) => (e.textContent = b.name));
    $$("[data-b-tagline]").forEach((e) => (e.textContent = b.tagline));
    $$("[data-b-intro]").forEach((e) => (e.textContent = b.intro));
    $$("[data-b-hero]").forEach((e) => { e.src = ROOT + b.hero; e.alt = b.name + " at Pilatus"; });
    const fe = $("[data-featured]"); if (fe) { const list = await api.vehicles({ brand: brandSlug }); mount(fe, list.slice(0, 3).map(P.card).join("")); }
    const cat = $("[data-catalogue]"); if (cat) mountCatalogue(cat, { lockBrand: brandSlug, syncURL: false });
  }
  /* --------------------------------- PARTS -------------------------------- */
  async function parts() {
    const all = window.PILATUS_PARTS || [], root = $("[data-parts]"), form = $("#parts-q");
    const qs = new URLSearchParams(location.search);
    const brands = [...new Set(all.flatMap((p) => p.fits))].sort();
    const cats = [...new Set(all.map((p) => p.cat))].sort();
    form.brand.innerHTML = `<option value="">All makes</option>` + brands.map((b) => `<option value="${P.esc(b)}">${P.esc(P.brandName(b))}</option>`).join("");
    form.cat.innerHTML = `<option value="">All categories</option>` + cats.map((c) => `<option>${P.esc(c)}</option>`).join("");
    form.q.value = qs.get("q") || ""; form.brand.value = qs.get("brand") || ""; form.cat.value = qs.get("cat") || "";
    const STOCK = { in: ["In stock", "available"], low: ["Low stock", "reserved"], out: ["Sold out", "sold"] };
    const draw = () => {
      const q = form.q.value.trim().toLowerCase(), b = form.brand.value, c = form.cat.value, only = form.instock.checked;
      const list = all.filter((p) => (!q || (p.name + " " + p.sku + " " + p.cat).toLowerCase().includes(q)) && (!b || p.fits.includes(b)) && (!c || p.cat === c) && (!only || p.stock !== "out"));
      $("[data-parts-count]").textContent = `${list.length} part${list.length === 1 ? "" : "s"}`;
      root.innerHTML = list.length ? list.map((p) => `<article class="pcard${p.stock === "out" ? " is-out" : ""}">
        <div class="pc-top"><span class="tag dot ${STOCK[p.stock][1]}">${STOCK[p.stock][0]}</span><span class="ref">${P.esc(p.sku)}</span></div>
        <h3>${P.esc(p.name)}</h3>
        <p class="muted small">${P.esc(p.cat)} · Fits ${p.fits.map(P.brandName).map(P.esc).join(", ")}</p>
        <div class="pc-foot"><button class="btn btn-sm ${p.stock === "out" ? "btn-outline" : "btn-primary"}" type="button" data-part="${P.esc(p.sku)}">${p.stock === "out" ? "Ask when it's back" : "Request a quote"}</button></div>
      </article>`).join("") : `<div class="no-results">${I.wrench}<h2 class="h3">No parts match</h2><p style="margin:0">Try another search, or ask the parts team. They can order what is not listed.</p></div>`;
    };
    form.addEventListener("input", draw); form.addEventListener("submit", (e) => { e.preventDefault(); draw(); });
    root.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-part]"); if (!btn) return;
      const p = all.find((x) => x.sku === btn.dataset.part);
      P.openEnquiry({ type: "parts", summary: `<b>${P.esc(p.name)}</b><br><span class="small">${P.esc(p.sku)} · ${STOCK[p.stock][0]}</span>`, context: { part: p } });
    });
    draw();
  }

  async function services() {
    const tabs = $$(".svc-tabs [role=tab]");
    const show = (id) => { if (!document.getElementById(id)) id = "service"; tabs.forEach((t) => t.setAttribute("aria-selected", t.dataset.tab === id)); $$(".svc-panel").forEach((p) => p.classList.toggle("on", p.id === id)); };
    tabs.forEach((t) => t.addEventListener("click", () => { show(t.dataset.tab); history.replaceState(null, "", "#" + t.dataset.tab); }));
    show((location.hash || "#service").slice(1));
    $$("form[data-form]").forEach((f) => P.bindForm(f, f.dataset.form, (rec) => { f.closest(".form-card").innerHTML = P.successHTML(rec, "Request received", "Our team will contact you to confirm."); }));
  }

  if (P.soon(brandSlug || page)) return;
  ({ home, vehicles: catalogue, vehicle: detail, checkout, order, brand: brandPage, services, parts }[page] || (() => {}))();
})();
