/* ==========================================================================
   PILATUS — Site configuration
   Everything a non-developer may need to change lives here.
   In the WordPress build these values come from the "Pilatus Platform"
   settings screen and are printed into the page by wp_localize_script().
   ========================================================================== */
window.PILATUS_CONFIG = {
  /* "seed"        → bundled snapshot of pilatus.co.zm/sales (preview build)
     "woocommerce" → live WooCommerce Store API (/wp-json/wc/store/v1)       */
  dataSource: "seed",
  apiBase: "/wp-json",          // WordPress REST root (used when dataSource = "woocommerce")
  enquiryEndpoint: null,        // e.g. "/wp-json/pilatus/v1/enquiries" once the plugin is installed
  previewMode: false,           // shows the "preview build" ribbon; set false in production

  /* Pages shown to visitors as "Coming soon". Their full content stays in
     the page files: remove a key here to publish that page. */
  comingSoon: ["mazda", "byd", "sany", "bmw", "saurer", "policies"],

  /* Analytics: paste the GA4 measurement ID (G-XXXXXXX) to switch on page
     views and the enquiry, quote and test-drive events used in the weekly
     or monthly reports. null = nothing is loaded. */
  analytics: { ga4Id: null },

  /* Test-drive slots offered in the central booking form. PLACEHOLDER:
     confirm showroom hours with Pilatus. */
  testDriveTimes: ["08:00", "09:00", "10:00", "11:00", "12:00", "14:00", "15:00", "16:00"],

  company: {
    name: "Pilatus Engineering Company Limited",
    shortName: "Pilatus",
    founded: 1981,
    address: "Plot 2319M Leopards Hill Road, Lusaka, Zambia",
    phone: "+260 572 888 680",
    phoneHref: "+260572888680",
    email: "salesone@pilatus.co.zm",
    hours: null, // not published on the current site: confirm with the client before display
    departments: [
      { label: "Vehicle Sales",      phone: "+260 953 657 035", email: "salesone@pilatus.co.zm" },
      { label: "Sales Assistant",    phone: "+260 977 150 552", email: "salesassistant@pilatus.co.zm" },
      { label: "Aftersales",         phone: "+260 957 682 392", email: null },
      { label: "Service Advisor",    phone: "+260 974 513 406", email: "serviceadvisor@pilatus.co.zm" },
      { label: "Workshop",           phone: null,               email: "servicemanager@pilatus.co.zm" },
      { label: "Parts",              phone: "+260 960 310 915", email: "parts@pilatus.co.zm" }
    ],
    social: {
      facebook: "https://www.facebook.com/Pilatusengineering/",
      instagram: "https://www.instagram.com/pilatus_zambia",
      x: "https://x.com/PilatusZambia"
    },
    logo: "assets/img/logo.png"
  },

  /* Brands. `site: false` = sold in the store but no brand site in the
     Pilatus group plan (Pilatus/PEM, Mazda, BYD and SANY each have one). Slugs map 1:1 to the WooCommerce
     "vehicle_brand" taxonomy terms and to the URL folders (/mazda/ …).
     Accent colours are Pilatus-chosen UI accents, NOT manufacturer identities.
     Official manufacturer logos go in `logo` once supplied/approved. */
  brands: [
    {
      slug: "mazda", name: "Mazda", logo: null, accent: "#C8102E",
      tagline: "The BT-50, built for Zambian roads.",
      intro: "Pilatus has held the Mazda franchise since 1999, with the BT-50 at the centre of the range: new and pre-owned, sold, serviced and supported from our Leopards Hill Road facility.",
      hero: "assets/img/v/hero-bt50.jpg",
      // Coming-soon page: imagery from mazda.pilatus.co.zm
      showcase: {
        hero: "assets/img/brands/mazda-img-5609.jpg", site: "https://mazda.pilatus.co.zm",
        line: "Creating the joy of living with a joy of driving.",
        gallery: [
          { src: "assets/img/brands/mazda-img-5616.jpg", alt: "Mazda BT-50 in blue, front view" },
          { src: "assets/img/brands/mazda-img-1153.jpg", alt: "Mazda BT-50 driving through long grass" },
          { src: "assets/img/brands/mazda-dji-20260311152152-0088-d.jpg", alt: "Aerial view of a Mazda BT-50 on a bush track" },
          { src: "assets/img/brands/mazda-dsc-5805.jpg", alt: "Mazda event at the Pilatus showroom" }
        ]
      },
      since: 1999, sells: true, services: true, configurator: true
    },
    {
      slug: "byd", name: "BYD", logo: null, accent: "#3FA7B5",
      tagline: "Electric mobility, supported locally.",
      intro: "BYD electric and plug-in hybrid vehicles, from city EVs to the Shark 6, with EV battery checks, servicing and after-sales support from the Pilatus workshop.",
      hero: "assets/img/v/dolphin.jpg",
      // Coming-soon page: imagery from bydzambia.com (Pilatus Electric Mobility Zambia)
      showcase: {
        hero: "assets/img/v/dolphin.jpg", site: "https://www.bydzambia.com",
        line: "Electrified ingenuity, from Pilatus Electric Mobility Zambia.",
        lineup: [
          { src: "assets/img/brands/byd-atto.png", name: "BYD Atto 3", line: "Prepare to be amazed" },
          { src: "assets/img/brands/byd-dolphin.png", name: "BYD Dolphin", line: "City-friendly electric hatchback" },
          { src: "assets/img/brands/byd-seal.png", name: "BYD Seal", line: "Electrified ingenuity" }
        ],
        gallery: [{ src: "assets/img/brands/byd-platform.jpg", alt: "BYD electric vehicle platform with Blade Battery" }]
      },
      since: null, sells: true, services: true, configurator: true
    },
    {
      slug: "bmw", name: "BMW", logo: null, accent: "#3D7DD8",
      tagline: "Forty years of BMW expertise.",
      intro: "Pilatus secured the BMW dealership for Zambia in 1983. Today we provide BMW servicing, repairs, maintenance and genuine parts, with selected pre-owned BMW vehicles.",
      hero: "assets/img/v/bmw-po.jpg",
      showcase: { hero: "assets/img/v/bmw-po.jpg", line: "BMW servicing, repairs and genuine parts since 1983.", gallery: [{ src: "assets/img/v/facility.jpg", alt: "The Pilatus workshop on Leopards Hill Road" }] },
      since: 1983, sells: true, services: true, configurator: false, site: false
    },
    {
      slug: "saurer", name: "Saurer", logo: null, accent: "#8C9A5B",
      tagline: "Swiss specialist trucks, exclusive to Pilatus.",
      intro: "Saurer 4×4 and 6×6 Swiss Army trucks, built for terrain that ordinary vehicles avoid, are available in Zambia exclusively through Pilatus.",
      hero: "assets/img/v/saurer-10dm.jpg",
      showcase: {
        hero: "assets/img/v/facility.jpg", line: "Swiss 4×4 and 6×6 trucks, exclusive to Pilatus in Zambia.",
        gallery: [{ src: "assets/img/v/saurer-10dm.jpg", alt: "Saurer 10DM truck" }, { src: "assets/img/v/saurer-6dm.jpg", alt: "Saurer 6DM truck" }]
      },
      since: null, sells: true, services: true, configurator: false, site: false
    },
    {
      slug: "sany", name: "SANY", logo: null, accent: "#D7261E",
      tagline: "Built for Zambia. Backed by Pilatus.",
      intro: "Pilatus SANY Trucks supplies diesel and electric trucks for Zambia's mining, construction, logistics, agriculture and fleet operations: tractor heads, dump trucks and light trucks.",
      hero: "assets/img/brands/sany-fleet.jpg",
      // Coming-soon page: imagery and wording from sanytrucks.pilatus.co.zm
      showcase: {
        hero: "assets/img/brands/sany-fleet.jpg", site: "https://sanytrucks.pilatus.co.zm",
        line: "Driving Zambia's commercial transport future.",
        gallery: [
          { src: "assets/img/brands/sany-tractor.jpg", alt: "White SANY 6x4 tractor head" },
          { src: "assets/img/brands/sany-light-truck.jpg", alt: "Blue SANY light truck" },
          { src: "assets/img/brands/sany-cab.jpg", alt: "Inside a SANY truck cab" }
        ]
      },
      phone: "+260 96 6750714", whatsapp: "https://wa.me/260966750714",
      since: null, sells: true, services: true, configurator: false
    }
  ],

  /* Checkout & payments. Gateways are NOT connected yet: `connected: false`
     makes checkout create the order as "awaiting payment" and explain the
     next step instead of taking money. */
  checkout: {
    /* false = quote-led store (scope: online payment is an optional add-on).
       Vehicles show "Request a quote" and "Talk to sales"; the cart and
       checkout stay in the code, ready to switch on later. */
    enabled: false,
    depositPercent: 10,        // PLACEHOLDER: confirm deposit policy with Pilatus
    holdHours: 48,             // vehicle is held for this long while payment is pending
    payments: {
      card:   { label: "Debit / credit card", sub: "Visa · Mastercard", connected: false, provider: "to be confirmed" },
      mobile: { label: "Mobile money", sub: "Airtel Money · MTN MoMo · Zamtel Kwacha", connected: false, provider: "to be confirmed" },
      bank:   { label: "Bank transfer (EFT)", sub: "Pay directly into the Pilatus account", connected: true }
    },
    bank: {                    // PLACEHOLDER: real account details to be supplied by Pilatus finance
      name: "To be supplied by Pilatus",
      accountName: "Pilatus Engineering Company Limited",
      accountNumber: "To be supplied",
      branch: "To be supplied",
      swift: "To be supplied"
    }
  }
};
