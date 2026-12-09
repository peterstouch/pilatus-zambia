# Pilatus Group website: scope review

How the preview site at https://peterstouch.github.io/pilatus-zambia/ meets the
*Pilatus Group Website Development Scope of Work*. For each scope item: what the
site does, its status, and what is still needed from Pilatus or from integration.

**Status key:** ✅ Built and working · 🟡 Built, but uses sample data or needs a system connected · ⬜ Needs a decision or content from Pilatus

---

## 1. Four sites, one group

| Scope item | What the site does | Status |
|---|---|---|
| Pilatus main site (incl. PEM) | Home, central vehicle store, parts, service, configurator, test drives. | ✅ |
| BYD (bydzambia.com) | Brand page in Pilatus style with BYD imagery and line-up; **Shop now** opens the store filtered to BYD. | ✅ placeholder page · ⬜ full brand site |
| Mazda (mazda.pilatus.co.zm) | Same pattern, with Mazda imagery and its "joy of driving" line. | ✅ placeholder page · ⬜ full brand site |
| SANY (sanytrucks.pilatus.co.zm) | **New.** SANY brand page, SANY's own contact number (+260 96 6750714), two SANY models in the store. | ✅ placeholder page · ⬜ full brand site |
| Distinct identity, clearly Pilatus | Each brand has its own accent colour (Mazda red, BYD teal, SANY red) inside the shared Pilatus layout, header and footer. | ✅ · ⬜ official brand logos and colour approval |
| Cleaner main page | Removed "Shop by type" and the extra search shortcuts. The order is now hero → search → brands → featured → why Pilatus → videos → about → after-sales → FAQ → contact. "Book a test drive" is in the hero and the header. | ✅ |

The brand sites are placeholders on purpose: each brand page already shows
the brand, links to its current site and sends shoppers to the central store.
The full sites for each brand are the next build phase.

BMW and Saurer are not brand sites in the scope, so they have been removed from
the navigation and the brand panels. Their vehicles are still in the store.

## 2. Online vehicle storefront

| Scope item | What the site does | Status |
|---|---|---|
| Browse new and pre-owned | Store with grid and list views, sort options and shareable filter links. | ✅ |
| Filter by brand, type, engine, year and more | Quick search: **Make, Type, Engine, Year, Price**. Full filters: make, model, condition, type, engine type, engine size, transmission, availability, price, year, mileage. | ✅ |
| One central store, "Shop now" pre-filtered | Each brand page's **Shop now** opens `vehicles/?brand=…`, and the buyer can change the filter. | ✅ |
| Talk to a salesperson / request a quote | Every card and vehicle page offers **Request a quote** (pre-filled with the vehicle) and **Talk to sales** (call). SANY vehicles call the SANY line. | ✅ |
| Online payment: optional add-on | Turned off (`checkout.enabled: false`), so no cart and no payment logos appear. The card, mobile money and bank checkout is already built and can be switched on as the paid add-on. | ✅ · ⬜ payment provider, if Pilatus wants it |
| Live vehicle availability | Badges show In stock, On hold, Sold and Enquire. The data layer can switch from sample stock to WooCommerce / the inventory feed in one setting. | 🟡 needs the inventory connection |

**Platform recommendation: hybrid.**

| Option | Strengths | Limits |
|---|---|---|
| Mwebantu Shop (already linked from the SANY site) | Quick to start; Pilatus already has a store there. | Little control over filters, brand pre-filtering, the configurator, test-drive booking and ERP stock sync. Each brand experience is limited to that platform's template. |
| Fully custom | Full control. | Highest build and maintenance cost; Pilatus staff would need a custom admin. |
| **Hybrid (recommended)**: WordPress + WooCommerce as the catalogue and admin, with this front end on top | Staff manage stock in a familiar admin. This front end (filters, configurator, quote and test-drive flows) is already built on that data shape. Brand sites share one store and one enquiry pipeline. | Needs a small Pilatus plugin for enquiries and the ERP / inventory sync. |

Costs are left out here, as they belong in the proposal.

## 3. Parts catalogue

| Scope item | What the site does | Status |
|---|---|---|
| Searchable catalogue | **New `/parts/` page**: search by name or number, filter by make and category, "In stock only" toggle. | ✅ |
| Live stock from Arbor / Sage | Every part shows In stock, Low stock or **Sold out**. Sold-out parts stay listed with "Ask when it's back". | 🟡 sample parts, clearly labelled, until Arbor / Sage are connected |
| Talk to sales / request a quote | **Request a quote** on each part (pre-filled), plus the parts team's phone and email. | ✅ |
| Inside the main store or separate? | **Recommendation: inside the main storefront**, under the same header, search and enquiry pipeline. One site to maintain, one place for customers, and the CRM sees parts and vehicle leads together. | ⬜ Pilatus to confirm |

## 4. Configurator

| Scope item | What the site does | Status |
|---|---|---|
| Aston Martin-style experience | Full-screen 3D studio with orbit, camera views, and exterior, wheel, interior and extras tabs. | ✅ |
| Instant exterior / interior changes | Paint, finish, wheels, tyres, calipers, seats, trim and accessories update on the model at once. | ✅ |
| Battery / engine variants | **New "Engine / battery variant" selector**, built from the real stock of the same model (e.g. BT-50 3.0L AT, 3.0L MT, 1.9L…). The variant is included in the quote. | ✅ |
| Saved as a pre-filled enquiry | **Request a quote** sends the full build with a snapshot image. Builds can also be saved and shared as a link. | ✅ · 🟡 delivery to sales email / CRM |
| Real vehicle models | The 3D cars are licensed **test models**, labelled as such on the page. Mazda / BYD 3D files are needed for the final version. | ⬜ manufacturer 3D assets |

The configurator is offered only for brands that have one (Mazda, BYD). Trucks
and specialist vehicles go straight to a quote.

## 5. Test-drive booking

| Scope item | What the site does | Status |
|---|---|---|
| Button on every vehicle page and on the main page | In the header, home hero, every vehicle page, brand pages, the service page and the footer. | ✅ |
| One central form | Every button opens the same form, and `#book-test-drive` opens it on any page. The service page's duplicate form has been removed. | ✅ |
| Choose vehicle, date **and time** | Vehicle list, date picker and **new time slots**. | ✅ · ⬜ confirm showroom hours (the slots are placeholders in config) |
| Vehicle pre-selected from its page | Yes, and the buyer can still change it. | ✅ |

## 6. Integrations

| System | Purpose | Status |
|---|---|---|
| Inventory system | Live vehicle availability | 🟡 one setting (`dataSource: "woocommerce"`) once the feed exists |
| ERP: Arbor, Sage | Parts stock | 🟡 parts page reads one list; replace the sample file with the ERP feed |
| CRM / sales email | Quotes, enquiries, test drives, configurator builds, parts and service requests | 🟡 all forms go through one function. Set `enquiryEndpoint` to send them to email or the CRM. In the preview, requests are kept in the visitor's browser only. |

None of these systems are connected in the preview. The site says so where it matters: sample parts, and the request confirmation notes.

## 7. After-sales

| Scope item | What the site does | Status |
|---|---|---|
| Service through the main Pilatus site | `/services/` is now **live**: servicing, genuine parts and bodyshop request forms, and test drive (central form). It is in the main navigation as **Service** and **Parts**, plus an "All brands" panel on the home page. | ✅ · 🟡 bookings to CRM / workshop system |

## 8. Visibility: SEO, AEO and analytics

| Scope item | What the site does | Status |
|---|---|---|
| SEO | Page titles, descriptions, canonical URLs, structured data (AutoDealer, Vehicle on each vehicle page), `robots.txt`, `sitemap.xml`. | ✅ · production sitemap generated by WordPress |
| AEO (AI answers) | FAQ section with **FAQPage** structured data, plus `llms.txt`, a plain summary of the group, its contacts and brand sites for AI answer engines. | ✅ |
| Weekly / monthly reports | Analytics hook: set `analytics.ga4Id` and GA4 loads. Every quote, test-drive, parts and service request is tracked as a `generate_lead` event. Reports can then be scheduled from GA4 / Looker Studio. | ✅ hook · ⬜ GA4 property ID |

## 9. Still needed from Pilatus

1. Real stock, prices and photos (the inventory feed), and confirmation of the two SANY models shown.
2. Showroom hours for test-drive slots.
3. Official brand logos, colours and approval for Mazda, BYD and SANY.
4. Where enquiries go: sales email addresses per brand and department, or CRM access.
5. Access to the Arbor / Sage parts feed.
6. A GA4 property for the reports.
7. Whether to add online payment now, and with which provider.
8. Manufacturer 3D files for the configurator.
