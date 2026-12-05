/* ==========================================================================
   PILATUS: Data layer
   The ONLY place the front end gets vehicles, cart state or submits forms.
   UI code calls Pilatus.api.*; it never touches inventory data directly.

   Providers
   ---------
   seed         → window.PILATUS_SEED (public listings snapshot; preview only)
   woocommerce  → WooCommerce Store API (one store, one cart, one checkout
                  for every brand experience). Brand filtering is a query
                  on the shared catalogue, never a separate store.
   ========================================================================== */
(function () {
  const C = window.PILATUS_CONFIG;

  /* ---------- Normalised vehicle shape (both providers return this) ---------- */
  // { id, sku, brand, model, title, year, condition, price, currency, availability,
  //   mileage, transmission, fuel, engine, body, exterior, interior, description,
  //   features[], image, gallery[], featured, configurator }

  /* ---------------------------- Seed provider ---------------------------- */
  const ROOT = (document.body && document.body.dataset.root) || "./";
  const seedProvider = {
    async list() {
      return (window.PILATUS_SEED || []).map((v) => ({
        ...v,
        image: v.img ? ROOT + "assets/img/v/" + v.img + ".jpg" : v.image,
        thumb: v.img ? ROOT + "assets/img/t/" + v.img + ".jpg" : v.image
      }));
    }
  };

  /* ------------------------ WooCommerce provider ------------------------- */
  // Vehicle fields are stored as WooCommerce product attributes (pa_year,
  // pa_condition, pa_transmission …) by the pilatus-inventory plugin, and the
  // brand as the product_brand taxonomy (WooCommerce ≥ 9.6). Verify the
  // attribute slugs against the installed store before switching dataSource.
  const attr = (p, slug) => {
    const a = (p.attributes || []).find((x) => x.taxonomy === "pa_" + slug || x.name.toLowerCase() === slug);
    return a && a.terms && a.terms[0] ? a.terms[0].name : null;
  };
  const wooProvider = {
    async list() {
      const out = []; let page = 1, more = true;
      while (more) {
        const r = await fetch(`${C.apiBase}/wc/store/v1/products?per_page=100&page=${page}&category=vehicles`, { credentials: "same-origin" });
        if (!r.ok) throw new Error("Store API " + r.status);
        const items = await r.json();
        items.forEach((p) => {
          const minor = Math.pow(10, p.prices.currency_minor_unit || 0);
          const priceVal = p.prices.price ? Number(p.prices.price) / minor : null;
          out.push({
            id: p.slug, wooId: p.id, sku: p.sku,
            brand: (p.brands && p.brands[0] && p.brands[0].slug) || attr(p, "brand"),
            model: attr(p, "model"), title: p.name,
            year: Number(attr(p, "year")) || null, condition: attr(p, "condition"),
            price: priceVal || null, currency: p.prices.currency_code,
            availability: p.is_in_stock ? (p.low_stock_remaining === 0 ? "reserved" : "available") : "sold",
            mileage: Number(attr(p, "mileage")) || (attr(p, "mileage") === "0" ? 0 : null),
            transmission: attr(p, "transmission"), fuel: attr(p, "fuel"), engine: attr(p, "engine"),
            body: attr(p, "body"), exterior: attr(p, "exterior-colour"), interior: attr(p, "interior-colour"),
            description: p.description, features: [],
            image: p.images[0] && p.images[0].src, gallery: p.images.map((i) => i.src),
            featured: !!p.featured, configurator: attr(p, "configurator")
          });
        });
        more = items.length === 100; page++;
      }
      return out;
    }
  };

  const provider = C.dataSource === "woocommerce" ? wooProvider : seedProvider;
  let cache = null;

  /* ------------------------------- Catalogue ------------------------------ */
  async function vehicles(filter = {}) {
    cache = cache || provider.list();
    const held = holds();
    let list = (await cache).map((v) => (held[v.id] && v.availability === "available" ? { ...v, availability: "reserved" } : v));
    if (filter.brand) list = list.filter((v) => v.brand === filter.brand);
    if (filter.featured) list = list.filter((v) => v.featured);
    return list;
  }
  async function vehicle(id) { return (await vehicles()).find((v) => v.id === id) || null; }

  /* --------------------------------- Cart --------------------------------- */
  // One cart for every brand experience. In preview it lives in localStorage;
  // with WooCommerce it is the Store API cart (session cookie + Nonce header).
  // A vehicle is a unique, single-quantity item: it cannot be added twice.
  const CART_KEY = "pilatus.cart.v1";
  const read = () => { try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; } catch { return []; } };
  const write = (items) => { localStorage.setItem(CART_KEY, JSON.stringify(items)); document.dispatchEvent(new CustomEvent("cart:change", { detail: items })); };
  const cart = {
    items: read,
    has: (id) => read().some((i) => i.id === id),
    add(v, extras = {}) {
      if (v.availability !== "available") return { ok: false, reason: "This vehicle is not currently available." };
      const items = read();
      if (items.some((i) => i.id === v.id)) return { ok: false, reason: "Already in your selection." };
      items.push({ id: v.id, sku: v.sku, title: v.title, brand: v.brand, year: v.year, price: v.price, currency: v.currency, image: v.thumb || v.image, addedAt: Date.now(), ...extras });
      write(items); return { ok: true };
    },
    remove(id) { write(read().filter((i) => i.id !== id)); },
    clear() { write([]); }
  };

  /* ------------------------------ Enquiries ------------------------------- */
  // Every form (test drive, service, parts, bodyshop, quote, configuration,
  // reservation) goes through submit(). With an endpoint configured it POSTs
  // to the pilatus-enquiries plugin; in preview it is kept in this browser
  // only and the UI says so. It never reports a submission as sent if it was not.
  async function submit(type, payload) {
    const record = { type, payload, ref: "PIL-" + type.slice(0, 2).toUpperCase() + "-" + Date.now().toString(36).toUpperCase(), createdAt: new Date().toISOString() };
    if (C.enquiryEndpoint) {
      const r = await fetch(C.enquiryEndpoint, {
        method: "POST", credentials: "same-origin",
        headers: { "Content-Type": "application/json", "X-WP-Nonce": (window.wpApiSettings && wpApiSettings.nonce) || "" },
        body: JSON.stringify(record)
      });
      if (!r.ok) throw new Error("Submission failed (" + r.status + ")");
      const data = await r.json();
      return { ...record, ref: data.ref || record.ref, delivered: true };
    }
    const box = JSON.parse(localStorage.getItem("pilatus.outbox.v1") || "[]");
    box.push(record); localStorage.setItem("pilatus.outbox.v1", JSON.stringify(box));
    return { ...record, delivered: false };
  }

  /* -------------------------------- Orders -------------------------------- */
  // Preview: orders and stock holds are kept in this browser. In production
  // the order is a WooCommerce order and the hold is the stock lock in
  // pilatus-reservations, so it applies to every visitor and brand page.
  const HOLD_KEY = "pilatus.holds.v1", ORDER_KEY = "pilatus.orders.v1";
  function holds() {
    let h = {}; try { h = JSON.parse(localStorage.getItem(HOLD_KEY)) || {}; } catch {}
    const now = Date.now(); let dirty = false;
    Object.keys(h).forEach((id) => { if (h[id] < now) { delete h[id]; dirty = true; } });
    if (dirty) localStorage.setItem(HOLD_KEY, JSON.stringify(h));
    return h;
  }
  const orders = {
    all() { try { return JSON.parse(localStorage.getItem(ORDER_KEY)) || []; } catch { return []; } },
    get(no) { return orders.all().find((o) => o.number === no) || null; },
    async place(data) {
      const number = "PZ" + Date.now().toString().slice(-7);
      const order = { number, createdAt: new Date().toISOString(), status: "awaiting-payment", ...data };
      if (C.enquiryEndpoint) {
        // production: POST /wp-json/wc/store/v1/checkout (Store API) instead
        const r = await fetch(C.apiBase + "/wc/store/v1/checkout", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json", Nonce: (window.wcStoreApiNonce || "") }, body: JSON.stringify(data) });
        if (!r.ok) throw new Error("Checkout failed (" + r.status + ")");
        Object.assign(order, await r.json(), { delivered: true });
      }
      const list = orders.all(); list.unshift(order); localStorage.setItem(ORDER_KEY, JSON.stringify(list));
      const h = holds(); const until = Date.now() + (C.checkout.holdHours || 48) * 3600e3;
      data.items.forEach((i) => (h[i.id] = until)); localStorage.setItem(HOLD_KEY, JSON.stringify(h));
      cart.clear();
      return order;
    }
  };

  window.Pilatus = window.Pilatus || {};
  window.Pilatus.api = { vehicles, vehicle, cart, submit, orders };
})();
