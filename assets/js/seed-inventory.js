/* ==========================================================================
   SEED INVENTORY: client preview only.
   Vehicles and photos come from the public listings at pilatus.co.zm/sales
   (photos are the full-resolution originals of those uploads).
   ⚠ PLACEHOLDER values, to be replaced with Pilatus-confirmed data:
     - every price except Mercedes-Benz, Volvo, Puch and Steyr (listed on the site)
       and the 2026 BT-50 3.0L AT (from the Pilatus online store)
     - steering (assumed right-hand drive for all)
   In production this file is not loaded: vehicles come from WooCommerce.
   ========================================================================== */
window.PILATUS_SEED = (function () {
  const v = (o) => Object.assign({
    year: null, condition: null, price: null, currency: "USD", availability: "available",
    mileage: null, transmission: null, fuel: null, engine: null, body: null, steering: "Right-hand drive",
    exterior: null, interior: null, description: null, features: [], gallery: []
  }, o);

  return [
    v({ id: "mazda-bt50-2026-30-at", sku: "PIL-0005", brand: "mazda", model: "BT-50", title: "Mazda BT-50 3.0L Automatic", year: 2026, condition: "new", mileage: 0, transmission: "Automatic", fuel: "Diesel", engine: "3.0L", body: "Pickup", price: 50240, img: "bt50-2026-at", featured: true, configurator: "demo-pickup" }),
    v({ id: "mazda-bt50-2026-30-mt", sku: "PIL-0006", brand: "mazda", model: "BT-50", title: "Mazda BT-50 3.0L Manual", year: 2026, condition: "new", mileage: 0, transmission: "Manual", fuel: "Diesel", engine: "3.0L", body: "Pickup", price: 47900, img: "bt50-2026-mt", configurator: "demo-pickup" }),
    v({ id: "mazda-bt50-2025-19-mt", sku: "PIL-0011", brand: "mazda", model: "BT-50", title: "Mazda BT-50 1.9L Manual", year: 2025, condition: "new", mileage: 0, transmission: "Manual", fuel: "Diesel", engine: "1.9L", body: "Pickup", price: 36500, img: "bt50-19-mt", featured: true, configurator: "demo-pickup" }),
    v({ id: "mazda-bt50-2025-19-at", sku: "PIL-0012", brand: "mazda", model: "BT-50", title: "Mazda BT-50 1.9L Automatic", year: 2025, condition: "new", mileage: 0, transmission: "Automatic", fuel: "Diesel", engine: "1.9L", body: "Pickup", price: 38900, img: "bt50-19-at", configurator: "demo-pickup" }),
    v({ id: "mazda-bt50-2025-diesel", sku: "PIL-0018", brand: "mazda", model: "BT-50", title: "Mazda BT-50 Diesel Manual", year: 2025, condition: "new", mileage: 0, transmission: "Manual", fuel: "Diesel", body: "Pickup", price: 35900, img: "bt50-diesel", configurator: "demo-pickup" }),

    v({ id: "byd-shark6-2025-phev", sku: "PIL-0009", brand: "byd", model: "Shark 6", title: "BYD Shark 6 Plug-in Hybrid", year: 2025, condition: "new", mileage: 0, transmission: "Automatic", fuel: "Plug-in hybrid", body: "Pickup", price: 54900, img: "shark6-phev", featured: true, configurator: "demo-pickup" }),
    v({ id: "byd-shark6-2025-super-hybrid", sku: "PIL-0013", brand: "byd", model: "Shark 6", title: "BYD Shark 6 Super Hybrid", year: 2025, condition: "new", mileage: 0, transmission: "Automatic", fuel: "Plug-in hybrid", body: "Pickup", price: 56500, img: "shark6-sh", configurator: "demo-pickup" }),
    v({ id: "byd-atto3-2025", sku: "PIL-0010", brand: "byd", model: "Atto 3", title: "BYD Atto 3 EV Standard Range", year: 2025, condition: "new", mileage: 0, transmission: "Automatic", fuel: "Electric", body: "SUV", price: 42500, img: "atto3", featured: true, features: ["Standard range: 345 km (as listed)"], configurator: "demo-suv" }),
    v({ id: "byd-ev-2025", sku: "PIL-0017", brand: "byd", model: "Electric Vehicle", title: "BYD Electric Vehicle", year: 2025, condition: "new", mileage: 0, transmission: "Automatic", fuel: "Electric", price: 37100, img: "byd-ev" }),

    v({ id: "bmw-pre-owned", sku: "PIL-0014", brand: "bmw", model: "3 Series", title: "BMW Pre-Owned Sedan", condition: "pre-owned", body: "Sedan", price: 18500, img: "bmw-po", featured: true }),

    v({ id: "saurer-10dm-6x6", sku: "PIL-0015", brand: "saurer", model: "10DM", title: "Saurer 10DM 6×6", fuel: "Diesel", body: "Truck", price: 68000, img: "saurer-10dm", featured: true }),
    v({ id: "saurer-6dm-4x4-2024", sku: "PIL-0016", brand: "saurer", model: "6DM", title: "Saurer 6DM 4×4", year: 2024, transmission: "Manual", fuel: "Diesel", body: "Truck", price: 45000, img: "saurer-6dm" }),

    v({ id: "mb-380hp", sku: "PIL-0001", brand: "mercedes-benz", model: "Truck", title: "Mercedes-Benz 380 HP Fire Truck", fuel: "Diesel", body: "Truck", price: 59500, img: "mb-380" }),
    v({ id: "mb-unimog", sku: "PIL-0002", brand: "mercedes-benz", model: "Unimog", title: "Mercedes-Benz Unimog", transmission: "Manual", fuel: "Diesel", body: "Truck", price: 65000, img: "unimog", featured: true }),
    v({ id: "volvo-fm-mixer", sku: "PIL-0003", brand: "volvo", model: "FM", title: "Volvo FM Concrete Mixer", transmission: "Automatic", fuel: "Diesel", body: "Truck", price: 75000, img: "volvo-mixer" }),
    v({ id: "volvo-fl220", sku: "PIL-0004", brand: "volvo", model: "FL220", title: "Volvo FL220 18-Tonne Truck", transmission: "Manual", fuel: "Diesel", body: "Truck", price: 28000, img: "volvo-fl220", features: ["18-tonne load", "6-speed manual"] }),
    v({ id: "puch-game-viewer", sku: "PIL-0007", brand: "puch", model: "G-Class", title: "Puch Game Viewer", transmission: "Automatic", fuel: "Petrol", engine: "2.3L", body: "Specialist", price: 19250, img: "puch" }),
    // SANY: models listed on sanytrucks.pilatus.co.zm. Stock and prices to be confirmed by Pilatus.
    v({ id: "sany-tractor-6x4", sku: "PIL-SANY-01", brand: "sany", model: "Tractor head", title: "SANY 6x4 Diesel Tractor Head", condition: "new", fuel: "Diesel", body: "Truck", availability: "order", img: "sany-tractor", featured: true, features: ["6x4 heavy commercial tractor", "High-roof and low-roof cabs listed"] }),
    v({ id: "sany-light-ev", sku: "PIL-SANY-02", brand: "sany", model: "Light truck", title: "SANY 6-Ton Electric Light Truck", condition: "new", fuel: "Electric", body: "Truck", availability: "order", img: "sany-light-truck", features: ["106 kWh battery (as listed by Pilatus SANY)"] }),
    v({ id: "steyr-ambulance", sku: "PIL-0008", brand: "steyr-daimler", model: "G-Class", title: "Steyr-Daimler Ambulance", transmission: "Automatic", fuel: "Petrol", engine: "2.3L", body: "Specialist", price: 24500, img: "steyr" })
  ];
})();
