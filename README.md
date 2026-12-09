# Pilatus Zambia: Online Vehicle Store (client preview)

An e-commerce front end for Pilatus Engineering: search, browse, add to cart, check out and pay, across Mazda, BYD, BMW, Saurer and specialist stock, all in one shared store.

See **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)** for the WordPress/WooCommerce plan and what's needed from Pilatus.

## Run it

```bash
cd "PILATUS ZAMBIA"
python3 -m http.server 8787   # then open http://localhost:8787
```
Opening `index.html` directly from disk also works.

## What the client sees

See [docs/SCOPE-REVIEW.md](docs/SCOPE-REVIEW.md) for how each item of the scope of work is covered.

| Live | Coming soon (content kept in the files) |
|---|---|
| Home (`/`), with brand panels, FAQ and contact | Brand sites `/mazda/ /byd/ /sany/` (each has "Shop now" into the central store, filtered to that brand) |
| Vehicles (`/vehicles/`) and vehicle pages | `/bmw/ /saurer/` (no brand site in the group plan; their vehicles are in the store) |
| Parts catalogue (`/parts/`, sample data) | Policies `/policies/` |
| Service (`/services/`) and the central test-drive form | |
| 3D Configurator (`/configurator/`, Mazda and BYD) | |

To publish a coming-soon page, remove its key from `comingSoon` in [assets/js/config.js](assets/js/config.js). The page's full content is still in its file and appears immediately.

## How buying works (quote-led)

Online payment is an optional add-on in the scope, so the store is **quote-led** (`checkout.enabled: false`):

1. **Search** with the bar (Make, Type, Engine, Year, Price) or the filters on `/vehicles/`.
2. **Request a quote** (pre-filled with the vehicle), **Talk to sales** (call), or **Book a test drive** (vehicle, date and time, in one central form; `#book-test-drive` opens it on any page).
3. All requests go through one function. Set `enquiryEndpoint` to deliver them to email or the CRM. In the preview they stay in the visitor's browser.

Set `analytics.ga4Id` to load GA4. Every request is tracked as a `generate_lead` event for the weekly or monthly reports.

### Optional add-on: online checkout

Set `checkout.enabled: true` to bring back Buy now, the cart and checkout:

1. **Buy now** (straight to checkout) or **Add to cart** (one cart for all brands).
2. **Checkout:** customer details → collect in Lusaka or delivery → pay in full or a deposit (`depositPercent` in config) → card, mobile money or bank transfer.
3. **Order page:** the vehicle is held for `holdHours` and can't be bought by anyone else in the meantime.
   - **Bank transfer:** shows the amount, the order number as payment reference, and the bank details. The order stays "awaiting payment" until staff verify the funds.
   - **Card or mobile money:** gateways are not connected yet (`connected: false`), so the page explains this and offers to switch to bank transfer. Card details are never collected on this site; the live version will hand off to the gateway's hosted payment page.

## 3D customisation (quote, not checkout)

Every vehicle card and vehicle page has a **Customise in 3D** link to `/configurator/?vehicle=<id>`. The home page also has a live 3D preview, which only loads when the visitor scrolls to it.

- Customers can choose:
  - body colour and paint finish
  - roof and accent panels, mirror caps and window tint
  - rim finish and rim size, tyres and brake calipers
  - seat colour and material, dashboard trim and floor mats
  - accessories and body parts
  - free-text "anything else" requests
- **Request a quote** sends the build, with a snapshot of the 3D view, to sales. Pilatus then confirms what can be done. Custom builds are never sold through the checkout.
- **The 3D cars are test models**, not the vehicles Pilatus sells, and they are labelled that way on screen. The models and their licences are listed in [assets/models/CREDITS.md](assets/models/CREDITS.md). Choices a test model can't show (for example tyre type) are marked and still included in the request.
- To use a real vehicle model, add it to `MODELS` in [assets/js/viewer3d.js](assets/js/viewer3d.js) and map its mesh names to parts. Customisation options are in `OPTIONS` in the same file.
- The 3D view needs the site to be served over http(s). Opened from disk, the configurator still works, but without the 3D view.

## Placeholders to replace before launch

- **Prices:** placeholder for most vehicles (see the header of `assets/js/seed-inventory.js`).
- **Parts:** `assets/js/parts-sample.js` is sample data; replace it with the Arbor / Sage feed.
- **SANY vehicles:** two models from sanytrucks.pilatus.co.zm; stock, prices and photo match to be confirmed.
- **Test-drive times:** `config.js` → `testDriveTimes`.
- **Bank account details:** in `config.js` → `checkout.bank`.
- **Deposit policy and hold time:** `config.js` → `checkout`.
- **Opening hours.**
- **Policy texts.**
- **Payment gateways:** card and mobile money need a merchant account and integration.
- **Orders and enquiries:** in this preview they are stored in the visitor's browser only.

## Images

Every vehicle photo is Pilatus's own: the full-resolution originals of the uploads on pilatus.co.zm, optimised into `assets/img/v/` (detail pages, 1800px) and `assets/img/t/` (cards, 960px). The Saurer photos only exist at 270–300px, so better shots are needed.

## Videos

The home page's "Pilatus Zambia in Action" section uses Pilatus's own reels from the pilatus.co.zm media library, saved in `assets/video/`.
- The drone reels have been re-encoded to 540×960 to keep them light.
- Each video loads only when its card is on screen, and plays muted.
- Clicking a card opens it with sound.

The captions come from the "Service Highlights" block on pilatus.co.zm. Which caption goes with which clip is our best guess, so confirm it with Pilatus.

## Structure

```
index.html  vehicles/  vehicle/  checkout/  order/           live store
configurator/                                             3D customiser → quote request
mazda/ byd/ bmw/ saurer/ services/ policies/              coming soon
assets/css/main.css        design system
assets/js/config.js        company details, brands, coming-soon list, checkout & payment settings
assets/js/api.js           data layer: seed or WooCommerce Store API, cart, orders, stock holds
assets/js/app.js           header, footer, cart drawer, search bar, vehicle card, modals, coming-soon mode
assets/js/pages.js         page controllers
assets/js/viewer3d.js      3D viewer, test models, customisation options
assets/models/             3D test models (see CREDITS.md)
assets/img/brands/         brand imagery from mazda.pilatus.co.zm and bydzambia.com
assets/js/seed-inventory.js  preview inventory
assets/templates/brand.html  source for the four brand pages
```
