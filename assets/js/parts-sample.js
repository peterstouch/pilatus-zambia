/* ==========================================================================
   SAMPLE PARTS: demonstration data only.
   Names, numbers and stock levels are illustrative, NOT Pilatus stock.
   In production this list comes from the inventory system / ERP (Arbor,
   Sage) through the Pilatus plugin, with stock refreshed automatically.
   stock: "in" | "low" | "out"
   ========================================================================== */
window.PILATUS_PARTS = [
  { sku: "SAMPLE-1001", name: "Oil filter", cat: "Service parts", fits: ["mazda"], stock: "in" },
  { sku: "SAMPLE-1002", name: "Air filter element", cat: "Service parts", fits: ["mazda"], stock: "in" },
  { sku: "SAMPLE-1003", name: "Fuel filter", cat: "Service parts", fits: ["mazda", "sany"], stock: "low" },
  { sku: "SAMPLE-1004", name: "Cabin air filter", cat: "Service parts", fits: ["byd", "mazda"], stock: "in" },
  { sku: "SAMPLE-1005", name: "Front brake pad set", cat: "Brakes", fits: ["mazda"], stock: "in" },
  { sku: "SAMPLE-1006", name: "Rear brake shoe set", cat: "Brakes", fits: ["mazda"], stock: "out" },
  { sku: "SAMPLE-1007", name: "Brake disc, front", cat: "Brakes", fits: ["byd"], stock: "low" },
  { sku: "SAMPLE-1008", name: "Wiper blade set", cat: "Body & exterior", fits: ["byd", "mazda"], stock: "in" },
  { sku: "SAMPLE-1009", name: "Headlamp unit, left", cat: "Body & exterior", fits: ["mazda"], stock: "out" },
  { sku: "SAMPLE-1010", name: "12V auxiliary battery", cat: "Electrical", fits: ["byd"], stock: "in" },
  { sku: "SAMPLE-1011", name: "Starter battery, heavy duty", cat: "Electrical", fits: ["sany"], stock: "low" },
  { sku: "SAMPLE-1012", name: "Alternator belt", cat: "Engine", fits: ["mazda"], stock: "in" },
  { sku: "SAMPLE-1013", name: "Coolant, 5 L", cat: "Fluids", fits: ["byd", "mazda", "sany"], stock: "in" },
  { sku: "SAMPLE-1014", name: "Engine oil, 5 L", cat: "Fluids", fits: ["mazda", "sany"], stock: "in" },
  { sku: "SAMPLE-1015", name: "Clutch kit", cat: "Drivetrain", fits: ["mazda"], stock: "out" },
  { sku: "SAMPLE-1016", name: "Shock absorber, rear", cat: "Suspension", fits: ["mazda"], stock: "low" },
  { sku: "SAMPLE-1017", name: "Floor mat set", cat: "Accessories", fits: ["byd", "mazda"], stock: "in" },
  { sku: "SAMPLE-1018", name: "Tow bar kit", cat: "Accessories", fits: ["mazda"], stock: "in" },
  { sku: "SAMPLE-1019", name: "Air dryer cartridge", cat: "Brakes", fits: ["sany"], stock: "in" },
  { sku: "SAMPLE-1020", name: "Wheel nut set", cat: "Wheels & tyres", fits: ["sany"], stock: "out" }
];
