# Pilatus Zambia: Technical Architecture & Implementation Plan

Status: **Phase 1 (discovery and architecture) complete. Phase 2 (design system and front end) built as a working preview.**
Phases 3–6 depend on the client-supplied items listed in §9.

---

## 1. Discovery summary (from pilatus.co.zm, December 2026)

| Area | Findings |
|---|---|
| Company | Pilatus Engineering Company Limited, Zambian-owned. Founded 1981 as a motor vehicle repair centre. BMW dealership 1983, Land Rover distribution 1997, Mazda franchise 1999, BYD now. |
| Address | Plot 2319M Leopards Hill Road, Lusaka |
| Main line | +260 572 888 680 · salesone@pilatus.co.zm |
| Departments | Sales +260 953 657 035; Aftersales +260 957 682 392; Service advisor +260 974 513 406; Parts +260 960 310 915; plus salesassistant@, parts@, serviceadvisor@, servicemanager@, stores@ |
| Opening hours | **Not published. Must be supplied.** |
| Social | facebook.com/Pilatusengineering · instagram.com/pilatus_zambia · x.com/PilatusZambia |
| Brand colours | Logo (PEM-LOGO.png) is white with green `#A0CC74`, designed for dark backgrounds |
| Current inventory | ~18 listings on /sales/ (WordPress), plus a **separate third-party store at shop.mwebantu.com/pilatus** whose prices differ from /sales/ (e.g. 2026 BT-50: "price on request" vs US$50,240) |
| Sub-sites | mazda.pilatus.co.zm, bydzambia.com (not reviewed) |

**The four brand experiences** are configured as **Mazda, BYD, BMW, Saurer**, the four brands the current site presents as departments. They live in `assets/js/config.js` → `brands[]`, and in WordPress as terms of the `product_brand` taxonomy, so they can be changed without code. Non-franchise stock (Mercedes-Benz, Volvo, Puch, Steyr-Daimler, Land Rover, SANY…) appears only in the central catalogue.

> **Decision for the client:** confirm these four brands, and confirm which of /sales/ and the Mwebantu store is the inventory source of truth.

---

## 2. Target architecture

```
                 ┌──────────────────────────── ONE WordPress install ────────────────────────────┐
  Visitors ──►   │  Theme: pilatus (this front end, ported to PHP templates)                     │
  /              │    /            central showroom                                              │
  /mazda/        │    /{brand}/    brand landing = taxonomy archive template, brand-scoped query │
  /byd/          │    /vehicles/   WooCommerce shop archive + filters                            │
  /bmw/          │    /vehicle/x/  single product template                                       │
  /saurer/       │    /configurator/  lazy-loaded Three.js app                                   │
                 │                                                                               │
                 │  ONE WooCommerce: products · stock · cart · checkout · orders · customers     │
                 │                                                                               │
                 │  Plugins (custom, in /wp-content/plugins):                                    │
                 │   pilatus-vehicles     vehicle attributes, brand taxonomy, schema.org, REST   │
                 │   pilatus-inventory    connector framework → external inventory system        │
                 │   pilatus-reservations stock lock, expiry, deposit / pending-payment flow     │
                 │   pilatus-enquiries    test drive / service / parts / bodyshop / quote /      │
                 │                        configuration submissions, routing, notifications      │
                 └───────────────────────────────────────────────────────────────────────────────┘
                         ▲ REST / webhooks / scheduled import            ▲ payment gateway (TBC)
                 External inventory system (TBC)                  Card / mobile money / EFT
```

Rules this enforces:
- **One** product record per vehicle. Brand pages are filtered queries (`tax_query` on `product_brand`), never copies.
- **One** cart and session, because every brand experience is a path on the same domain. Moving brands to separate domains later needs a shared-session or SSO arrangement (e.g. WooCommerce on a primary domain with brand domains linking into its cart). That cannot be assumed to work out of the box.
- Custom logic lives in plugins, not the theme.

### Front end ↔ data contract
The preview reads everything through `assets/js/api.js`:
- `dataSource: "seed"` loads `seed-inventory.js` (a transcription of /sales/, preview only).
- `dataSource: "woocommerce"` loads the **WooCommerce Store API** (`/wp-json/wc/store/v1/products`), mapping product attributes into the same normalised vehicle shape.

No inventory or prices are hard-coded into components.

---

## 3. Data model

**Product type:** WooCommerce *simple* product, `sold_individually = yes`, `manage_stock = yes`, `stock_quantity = 1`. Category `vehicles`; parts and accessories use other categories.

| Field | Storage |
|---|---|
| Brand | `product_brand` taxonomy (WooCommerce ≥ 9.6 core) |
| Model, Year, Condition, Transmission, Fuel, Body type, Exterior colour, Interior colour | Global attributes `pa_model`, `pa_year`, `pa_condition`, `pa_transmission`, `pa_fuel`, `pa_body`, `pa_exterior-colour`, `pa_interior-colour` (filterable, indexed via the WooCommerce attribute lookup table) |
| Mileage, Engine capacity, Stock ref (SKU), VIN (private), External ID | Post meta `_pil_mileage`, `_pil_engine`, `_sku`, `_pil_vin`, `_pil_external_id` (unique) |
| Availability | Derived: `instock` = available · `onbackorder` repurposed as **reserved** by the reservations plugin · `outofstock` = sold |
| Price / currency | WooCommerce price, store currency USD. ZMW shown as indicative, locked at confirmation |
| Gallery, video, brochure | Product gallery; meta `_pil_video_url`, `_pil_brochure_id` |
| Configurator | Meta `_pil_configurator` → config key (e.g. `bt50-2026`) pointing to a GLB + option set |

Custom tables (pilatus-enquiries, pilatus-inventory): `wp_pil_enquiries` (type, payload JSON, vehicle_id, status, assignee, ref), `wp_pil_sync_runs`, `wp_pil_sync_log`.

---

## 4. Inventory integration (pilatus-inventory)

**Not built against a real system yet, because the system is unknown.** No API is assumed and no connection is simulated.

Discovery checklist for the client / provider:
1. Product name and version of the current inventory software (DMS)
2. REST/SOAP API? Documentation URL?
3. Webhooks for create / update / sold?
4. Authentication: API key, OAuth2, IP allow-list?
5. Field list: VIN, stock no., price, status, photos?
6. Can price, stock and availability be read? Can reservations or orders be written back?
7. Rate limits, sandbox environment?

Framework design (provider-agnostic):
```php
interface Pilatus_Inventory_Provider {
  public function fetch_changed( DateTimeInterface $since ): iterable; // yields normalised vehicles
  public function fetch_one( string $external_id ): ?array;
  public function push_reservation( string $external_id, array $order ): bool; // optional
  public function verify_webhook( WP_REST_Request $r ): bool;               // optional
}
```
- Providers: `REST_Provider` (once docs exist), `CSV_Feed_Provider` (scheduled export over SFTP/URL), `Manual_Provider` (staff edit in WooCommerce).
- Upsert keyed on `_pil_external_id`, which prevents duplicates. Images are downloaded once and hashed.
- Scheduling with Action Scheduler (bundled with WooCommerce), every 15 min configurable. Webhook endpoint `/wp-json/pilatus/v1/inventory/webhook`.
- Admin screen: credentials (stored encrypted with `sodium_crypto_secretbox`, key in `wp-config.php`), **Sync now**, run history, per-item log, failure email to configured staff.
- The external system stays the source of truth: synced fields are read-only in the product editor.

---

## 5. Reservations & payments (pilatus-reservations)

```
Add to selection ─► Checkout (reservation request)
     │                    │ creates WC order, status "pending-confirmation"
     │                    │ vehicle stock → reserved (hidden "Reserve" on all brand pages)
     │                    ▼
     │          Sales confirms price/deposit ─► order "awaiting-payment" ─► payment
     │                    │                                   │
     │          expiry (configurable, default 48h) ◄── no payment ── stock released
     ▼                                                          ▼
                               Staff verify payment ─► "deposit-paid" / "processing" ─► "completed" = SOLD
```
- Stock locks atomically (`wc_update_product_stock` inside a DB transaction, with a row lock on `_stock`) so two customers cannot reserve the same vehicle.
- **Bank transfer stays pending until authorised staff verify it.** Uploaded proof-of-payment never changes order status automatically.
- Gateways are to be investigated, not assumed. Shortlist for Zambia: DPO Pay, Flutterwave, Lenco, and the bank merchant offering (the current site mentions FNB Zambia conversion rates). Mobile money (Airtel Money, MTN MoMo) is usually reached through an aggregator. Each needs merchant onboarding, KYC and a tested sandbox before going live. The preview checkout labels card and mobile money as **"Gateway pending"**.

---

## 6. 3D configurator

- Three.js r170, loaded only on `/configurator/` (import map + dynamic import), DPR capped at 1.75, render loop paused off-screen and in hidden tabs, WebGL capability check with an options-only fallback.
- Per-model option sets (paint, interior, upholstery, wheels, accessories). The state is shareable via a URL hash and submitted with enquiries.
- **Asset contract for real models** (GLB, Draco/Meshopt compressed, ≤ 8 MB):
  materials named `paint`, `glass`, `interior`, `rim`, `tyre`; accessory nodes `acc_<id>`; real-world scale in metres, +X forward.
  Set `glb` in `CONFIGS` and the loader binds the materials automatically.
- Currently shows a **procedural demonstration vehicle**, labelled as such on screen, in the summary and in every submission.

---

## 7. Admin & roles

WooCommerce handles products, orders and customers. Custom screens: Enquiries (filter by type / status / department, assign, notes), Test drives, Service bookings, Configurations, Inventory sync, Settings (brands, notification routing, reservation expiry).

Roles: `pil_sales` (vehicles, orders, enquiries), `pil_service` (service / bodyshop bookings), `pil_parts` (parts enquiries), `pil_finance` (payment verification only), Administrator. Important actions (payment verified, price changed, sync settings changed) are written to an audit log.

---

## 8. Performance, security, SEO

- **Performance:** WebP/AVIF via image CDN, responsive `srcset`, lazy loading (already in place), CSS < 40 KB, no framework JS on content pages, 3D isolated to one route, full-page caching with cart fragments excluded, CloudFront in front of Lightsail, S3 for media and GLBs.
- **Security:** nonces on every REST write (`X-WP-Nonce`), server-side validation that mirrors the client rules, honeypot plus rate limiting on forms, capability checks per role, encrypted credentials, WAF, daily off-site backups, 2FA for staff.
- **SEO:** `AutoDealer` JSON-LD (home), `Vehicle` + `Offer` JSON-LD (detail; rendered server-side in production), canonical URLs, brand-specific titles and descriptions, OG tags, XML sitemap, semantic headings, alt text, a Google Business Profile aligned with the NAP above.

---

## 9. Required from Pilatus before Phases 3–6

| # | Item | Blocks |
|---|---|---|
| 1 | Confirm the four brands (Mazda, BYD, BMW, Saurer) | brand pages |
| 2 | Official Mazda / BYD / BMW / Saurer logos and campaign imagery, plus permission to use them | brand heroes |
| 3 | **High-resolution Saurer, parts and bodyshop photos** (current files are 270–560 px) | Saurer page, bento tiles |
| 4 | Inventory system name, API docs, sandbox credentials (§4) | automatic sync |
| 5 | Which source is authoritative: /sales/ or the Mwebantu store? | prices |
| 6 | Payment providers and merchant accounts; deposit policy; reservation expiry | online payment |
| 7 | Opening hours (sales, workshop, parts) | contact section |
| 8 | Vehicle specs, descriptions, brochures, galleries per listing | detail pages |
| 9 | Manufacturer-approved GLB models with separated materials (§6) | real 3D |
| 10 | Notification email per department; staff list for roles | enquiries routing |
| 11 | Privacy policy, terms of sale, cookie policy text | footer links |
| 12 | Hosting / AWS account access, domain DNS | deployment |

---

## 10. Phase plan

| Phase | Scope | State |
|---|---|---|
| 1 | Discovery, architecture, design system | ✅ this document |
| 2 | Front end: home, 4 brand pages, catalogue + filters, detail, services and forms, checkout, configurator, responsive | ✅ preview build |
| 3 | WordPress + WooCommerce install, `pilatus-vehicles`, port templates to PHP, data migration from /sales/, `pilatus-inventory` framework | next |
| 4 | Configurator with supplied GLBs, configuration → enquiry record | needs item 9 |
| 5 | `pilatus-enquiries`, `pilatus-reservations`, notifications, roles | next |
| 6 | Gateway integration and sandbox tests, load / security / SEO audit, staging → production | needs items 6, 12 |
