/* ==========================================================================
   PILATUS 3D VIEWER  (window.Pilatus3D)
   Shared by the home-page preview and the configurator.
   - Loads a glTF test model, splits it into customisable PARTS, and lets the
     page change each part's colour and finish live.
   - Pages must declare the "three" import map (see configurator/index.html).
   - THE MODELS ARE TEST MODELS, not the vehicles Pilatus sells. Replace them
     with approved manufacturer models before launch (assets/models/CREDITS.md).
   ========================================================================== */
(function () {
  const ROOT = document.body.dataset.root || "";
  const DRACO = "https://www.gstatic.com/draco/versioned/decoders/1.5.7/";

  /* ------------------------------------------------------------------------
     Test models. `part(mesh)` maps a mesh to a customisable part, using the
     mesh's own name, its parent's name or its material name.
     ------------------------------------------------------------------------ */
  const MODELS = {
    concept: {
      name: "Concept car",
      file: "assets/models/concept.glb",
      credit: "“Car Concept”, Khronos glTF Sample Assets (CC BY 4.0), based on a CC0 model by Unity Fan",
      yaw: Math.PI / 2,
      hide: ["License_Plate", "License Plate", "InteriorSteeringEmblem"], // Khronos marks are excluded from the licence
      interior: { pos: [0.05, 1.0, 0], tgt: [1, 0.75, 0] }, // central driving position
      part(o) {
        const n = o.name || "", m = (o.material && o.material.name) || "";
        if (/Mirror(Color1|Color2)$/.test(n) || /Mirror(Color1|Color2)$/.test(o.parent && o.parent.name || "")) return "mirrors";
        if (/^Paint 1/.test(m)) return "paint";
        if (/^Paint 2/.test(m)) return "accent";
        if (m === "Glass") return "glass";
        if (m === "Rim2") return "rims";
        if (m === "Rim1") return "rims2";
        if (m === "Tireside" || m === "Tiretread") return "tyres";
        if (m === "Brake") return "calipers";
        if (/^Interior 3/.test(m)) return "seats";
        if (m === "Interior 2") return "seats2";
        if (m === "Interior 1" || m === "Dashboard") return "trim";
        if (m === "Floormat") return "floor";
        return null;
      }
    },
    coupe: {
      name: "Sports coupé",
      file: "assets/models/coupe.glb",
      credit: "“Ferrari 458 Italia” by vicent091036, from the three.js examples (CC BY 4.0)",
      yaw: -Math.PI / 2,
      hide: [],
      interior: { pos: [-0.45, 0.85, 0], tgt: [0.8, 0.65, 0] },
      part(o) {
        const n = o.name || "", p = (o.parent && o.parent.name) || "";
        const is = (x) => n === x || p === x;
        if (is("body")) return "paint";
        if (is("trim") || is("yellow_trim")) return "accent";
        if (is("glass")) return "glass";
        if (/^rim_/.test(n) || /^rim_/.test(p)) return "rims";
        if (is("tire")) return "tyres";
        if (is("brake")) return "calipers";
        if (is("leather") || is("steering_leather")) return "seats";
        if (is("interior_dark") || is("interior_light") || is("carbon fibre") || is("steering_carbon")) return "trim";
        if (is("carpet")) return "floor";
        return null;
      }
    }
  };

  /* ------------------------------------------------------------------------
     Customisation options (shared). `look` describes how a choice renders;
     choices without a `look` are included in the quote request but not
     drawn on the test model.
     ------------------------------------------------------------------------ */
  const PAINTS = [
    { id: "pilatus-green", name: "Pilatus Green", hex: "#7fae55" },
    { id: "soul-red", name: "Deep Crimson", hex: "#8e0f1c" },
    { id: "pearl-white", name: "Pearl White", hex: "#ece9e2" },
    { id: "silver", name: "Liquid Silver", hex: "#b4b8bd" },
    { id: "graphite", name: "Graphite Grey", hex: "#3a3e43" },
    { id: "jet-black", name: "Jet Black", hex: "#0c0d0f" },
    { id: "ocean-blue", name: "Ocean Blue", hex: "#1d3d66" },
    { id: "savannah", name: "Savannah Sand", hex: "#b59a70" },
    { id: "copper", name: "Zambezi Copper", hex: "#a4532a" },
    { id: "olive", name: "Bush Olive", hex: "#55603b" },
    { id: "teal", name: "Lagoon Teal", hex: "#23808a" },
    { id: "sunburst", name: "Sunburst Yellow", hex: "#e2b324" }
  ];
  const OPTIONS = {
    paint: { label: "Body colour", group: "Exterior", type: "swatch", items: PAINTS, def: "soul-red" },
    finish: { label: "Paint finish", group: "Exterior", items: [
      { id: "gloss", name: "Gloss", desc: "Deep clear-coat shine", look: { metalness: 0.05, roughness: 0.2, clearcoat: 1 } },
      { id: "metallic", name: "Metallic", desc: "Fine metallic flake", look: { metalness: 0.65, roughness: 0.3, clearcoat: 1 } },
      { id: "pearl", name: "Pearlescent", desc: "Colour-shifting pearl", look: { metalness: 0.35, roughness: 0.25, clearcoat: 1, iridescence: 1 } },
      { id: "matte", name: "Satin matte", desc: "Low-sheen wrap-style finish", look: { metalness: 0.15, roughness: 0.65, clearcoat: 0 } }
    ], def: "metallic" },
    accent: { label: "Roof & accent panels", group: "Exterior", type: "swatch", items: [
      { id: "body", name: "Body colour", hex: null },
      { id: "gloss-black", name: "Gloss black", hex: "#0b0c0d" },
      { id: "white", name: "Contrast white", hex: "#e9e7e1" },
      { id: "graphite", name: "Graphite", hex: "#3a3e43" },
      { id: "silver", name: "Silver", hex: "#b4b8bd" },
      { id: "green", name: "Pilatus green", hex: "#7fae55" }
    ], def: "gloss-black" },
    mirrors: { label: "Mirror caps", group: "Exterior", type: "swatch", items: [
      { id: "body", name: "Body colour", hex: null },
      { id: "black", name: "Gloss black", hex: "#0b0c0d" },
      { id: "chrome", name: "Chrome", hex: "#d9dde2", chrome: true },
      { id: "carbon", name: "Carbon look", hex: "#1c1e21" }
    ], def: "body" },
    glass: { label: "Window tint", group: "Exterior", items: [
      { id: "clear", name: "Factory clear", desc: "No added tint", look: { color: "#ffffff", t: 1 } },
      { id: "light", name: "Light tint (35%)", desc: "Cooler cabin, clear view", look: { color: "#9aa5a8", t: 0.75 } },
      { id: "dark", name: "Dark tint (20%)", desc: "More privacy and heat rejection", look: { color: "#4b5254", t: 0.5 } },
      { id: "privacy", name: "Privacy (5%)", desc: "Rear windows; subject to local regulations", look: { color: "#1b1e1f", t: 0.25 } }
    ], def: "light" },
    rims: { label: "Rim finish", group: "Wheels & tyres", type: "swatch", items: [
      { id: "silver", name: "Sparkle silver", hex: "#c5c9cd", metal: 1, rough: 0.25 },
      { id: "black", name: "Gloss black", hex: "#111214", metal: 0.6, rough: 0.2 },
      { id: "gunmetal", name: "Gunmetal", hex: "#4a4f55", metal: 1, rough: 0.3 },
      { id: "bronze", name: "Satin bronze", hex: "#8a6a3d", metal: 1, rough: 0.35 },
      { id: "chrome", name: "Chrome", hex: "#eef1f4", metal: 1, rough: 0.05 },
      { id: "matte-black", name: "Matte black", hex: "#1a1b1d", metal: 0.2, rough: 0.75 }
    ], def: "silver" },
    rimSize: { label: "Rim size", group: "Wheels & tyres", items: [
      { id: "std", name: "Standard size", desc: "As supplied with the vehicle" },
      { id: "17", name: "17-inch", desc: "More tyre wall, ideal off-road" },
      { id: "18", name: "18-inch", desc: "" },
      { id: "20", name: "20-inch", desc: "Larger rims, lower-profile tyres" }
    ], def: "std" },
    tyres: { label: "Tyres", group: "Wheels & tyres", items: [
      { id: "ht", name: "Highway terrain (H/T)", desc: "Quiet and economical on tar" },
      { id: "at", name: "All-terrain (A/T)", desc: "Tar and gravel, the all-rounder" },
      { id: "mt", name: "Mud-terrain (M/T)", desc: "Deep tread for mud and bush" },
      { id: "perf", name: "Performance", desc: "Grip and response on tar" }
    ], def: "at" },
    calipers: { label: "Brake calipers", group: "Wheels & tyres", type: "swatch", items: [
      { id: "red", name: "Red", hex: "#b3121c" },
      { id: "yellow", name: "Yellow", hex: "#e2b324" },
      { id: "black", name: "Black", hex: "#141517" },
      { id: "silver", name: "Silver", hex: "#b9bdc2" },
      { id: "green", name: "Pilatus green", hex: "#7fae55" },
      { id: "blue", name: "Blue", hex: "#1f4f9c" }
    ], def: "red" },
    seats: { label: "Seat colour", group: "Interior", type: "swatch", items: [
      { id: "onyx", name: "Onyx black", hex: "#1a1b1d" },
      { id: "cognac", name: "Cognac tan", hex: "#8a4f2a" },
      { id: "ivory", name: "Ivory", hex: "#d9d0bf" },
      { id: "oxblood", name: "Oxblood red", hex: "#5e1418" },
      { id: "stone", name: "Stone grey", hex: "#7b7a75" },
      { id: "navy", name: "Navy", hex: "#1d2a40" }
    ], def: "cognac" },
    seatMat: { label: "Seat material", group: "Interior", items: [
      { id: "leather", name: "Leather", desc: "Smooth, easy to clean", look: { rough: 0.45, sheen: 0 } },
      { id: "perforated", name: "Perforated leather", desc: "Breathes on hot days", look: { rough: 0.55, sheen: 0 } },
      { id: "microfibre", name: "Suede-feel microfibre", desc: "Soft, grippy finish", look: { rough: 0.95, sheen: 1 } },
      { id: "fabric", name: "Hard-wearing fabric", desc: "Durable work-vehicle cloth", look: { rough: 0.9, sheen: 0.5 } },
      { id: "vinyl", name: "Marine vinyl", desc: "Waterproof, for farm and mining use", look: { rough: 0.3, sheen: 0 } }
    ], def: "leather" },
    trim: { label: "Dashboard & trim", group: "Interior", type: "swatch", items: [
      { id: "piano", name: "Piano black", hex: "#0a0a0b", metal: 0.1, rough: 0.15 },
      { id: "carbon", name: "Carbon look", hex: "#1f2124", metal: 0.4, rough: 0.35 },
      { id: "alu", name: "Brushed aluminium", hex: "#9fa4a8", metal: 1, rough: 0.35 },
      { id: "wood", name: "Open-pore wood look", hex: "#5a3a22", metal: 0, rough: 0.6 },
      { id: "grey", name: "Matte grey", hex: "#4a4c4f", metal: 0, rough: 0.8 }
    ], def: "piano" },
    floor: { label: "Floor mats", group: "Interior", type: "swatch", items: [
      { id: "black", name: "Black carpet", hex: "#111" },
      { id: "grey", name: "Grey carpet", hex: "#4b4d50" },
      { id: "rubber", name: "All-weather rubber", hex: "#202224" },
      { id: "tan", name: "Tan carpet", hex: "#6a5038" }
    ], def: "black" },
    accessories: { label: "Accessories & body parts", group: "Accessories", multi: true, items: [
      { id: "roof-rack", name: "Roof rack or rails", desc: "For luggage, tents and equipment" },
      { id: "nudge-bar", name: "Nudge bar or bull bar", desc: "Front protection" },
      { id: "tow-bar", name: "Tow bar", desc: "For trailers and boats" },
      { id: "side-steps", name: "Side steps", desc: "Easier entry" },
      { id: "snorkel", name: "Snorkel", desc: "For river crossings and dust" },
      { id: "light-bar", name: "LED light bar or spotlights", desc: "" },
      { id: "canopy", name: "Canopy or tonneau cover (pick-ups)", desc: "" },
      { id: "bed-liner", name: "Load-bed liner (pick-ups)", desc: "" },
      { id: "body-kit", name: "Bumpers or body kit", desc: "Replacement bumpers, flares, spoilers" },
      { id: "mud-flaps", name: "Mud flaps", desc: "" },
      { id: "seat-covers", name: "Seat covers", desc: "Fitted, in your chosen colour" },
      { id: "dashcam", name: "Dash camera", desc: "" },
      { id: "reverse-cam", name: "Reverse camera and sensors", desc: "" },
      { id: "tracker", name: "Vehicle tracker", desc: "" }
    ], def: [] }
  };
  const defaults = () => Object.fromEntries(Object.entries(OPTIONS).map(([k, o]) => [k, Array.isArray(o.def) ? [...o.def] : o.def]));
  const find = (k, id) => OPTIONS[k].items.find((x) => x.id === id) || OPTIONS[k].items[0];

  /* --------------------------------- Viewer -------------------------------- */
  async function create(stage, { model = "concept", state = defaults(), autoRotate = false, interactive = true, fit = 1, onProgress = () => {} } = {}) {
    const THREE = await import("three");
    const { OrbitControls } = await import("three/addons/controls/OrbitControls.js");
    const { RoomEnvironment } = await import("three/addons/environments/RoomEnvironment.js");
    const { GLTFLoader } = await import("three/addons/loaders/GLTFLoader.js");
    const { DRACOLoader } = await import("three/addons/loaders/DRACOLoader.js");

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false; // the car is static: bake once per model
    stage.prepend(renderer.domElement);

    const scene = new THREE.Scene();
    let dirty = true; // render on demand
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    const camera = new THREE.PerspectiveCamera(32, 1.6, 0.05, 200);
    camera.position.set(6.2, 2.1, 5.4);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true; controls.dampingFactor = 0.07; controls.enablePan = false;
    controls.minDistance = 4; controls.maxDistance = 12; controls.maxPolarAngle = Math.PI * 0.49;
    controls.target.set(0, 0.7, 0); controls.autoRotate = autoRotate; controls.autoRotateSpeed = 0.8;
    controls.enabled = interactive;
    if (!interactive) controls.enableZoom = false;

    const sun = new THREE.DirectionalLight(0xffffff, 1.6);
    sun.position.set(4, 8, 3); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 20 }); sun.shadow.radius = 6; sun.shadow.bias = -0.0005;
    scene.add(sun, new THREE.HemisphereLight(0xffffff, 0x222222, 0.35));
    // soft ground: contact shadow + light floor disc
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: 0.32 }));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
    const cv = document.createElement("canvas"); cv.width = cv.height = 256;
    const g2 = cv.getContext("2d"), grd = g2.createRadialGradient(128, 128, 10, 128, 128, 128);
    grd.addColorStop(0, "rgba(0,0,0,.6)"); grd.addColorStop(1, "rgba(0,0,0,0)"); g2.fillStyle = grd; g2.fillRect(0, 0, 256, 256);
    const blob = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 3.2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false }));
    blob.rotation.x = -Math.PI / 2; blob.position.y = 0.002; scene.add(blob);

    const loader = new GLTFLoader();
    const draco = new DRACOLoader(); draco.setDecoderPath(DRACO); loader.setDRACOLoader(draco);
    const cache = {};
    let car = null, parts = {}, cur = null;
    const fades = new Set(); // materials easing towards a target colour

    function mat(part) {
      // one fresh material per part so shared source materials don't clash
      if (["paint", "accent", "mirrors"].includes(part)) return new THREE.MeshPhysicalMaterial({ color: 0x888888, metalness: 0.6, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.04, iridescenceIOR: 1.6, iridescenceThicknessRange: [200, 600] });
      if (part === "glass") return new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0.1, roughness: 0.02, transparent: true, opacity: 0.3, envMapIntensity: 1.4, depthWrite: false });
      if (part === "rims" || part === "rims2" || part === "calipers") return new THREE.MeshStandardMaterial({ color: 0xcccccc, metalness: 1, roughness: 0.25 });
      return null; // others: clone the original (keeps normal maps)
    }

    async function setModel(id) {
      const M = MODELS[id] || MODELS.concept;
      if (cur === M) return;
      cur = M;
      let gltf = cache[id];
      if (!gltf) {
        gltf = await loader.loadAsync(ROOT + M.file, (e) => e.total && onProgress(e.loaded / e.total));
        cache[id] = gltf;
      }
      if (cur !== M) return; // switched again while loading
      if (car) scene.remove(car);
      car = gltf.scene; parts = {};
      const clones = new Map();
      car.traverse((o) => {
        if (M.hide.includes(o.name) || (o.isMesh && o.material && o.material.name === "License" && id === "concept")) o.visible = false;
        if (!o.isMesh) return;
        o.castShadow = true; o.receiveShadow = true;
        if (o.userData.pPart) { (parts[o.userData.pPart] ||= new Set()).add(o.material); return; }
        const part = M.part(o); if (!part) return;
        o.userData.pPart = part;
        let m = mat(part);
        if (m) { const key = part; if (!clones.has(key)) clones.set(key, m); m = clones.get(key); }
        else { const key = part + "|" + o.material.uuid; if (!clones.has(key)) clones.set(key, o.material.clone()); m = clones.get(key); }
        if (m.name === "Tireside") { m.map = null; m.color.set("#141414"); } // removes the sample's logo artwork
        o.material = m; (parts[part] ||= new Set()).add(m);
      });
      // normalise: 4.6 units long, sitting on the ground, centred
      if (!car.userData.norm) {
        car.rotation.y = M.yaw;
        car.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(car), size = box.getSize(new THREE.Vector3());
        const len = Math.max(size.x, size.z), k = 4.6 / len;
        car.scale.setScalar(k); car.updateMatrixWorld(true);
        const b2 = new THREE.Box3().setFromObject(car), c = b2.getCenter(new THREE.Vector3());
        car.position.set(-c.x, -b2.min.y, -c.z);
        car.userData.norm = { height: b2.max.y - b2.min.y, alongX: size.x >= size.z };
      }
      scene.add(car);
      renderer.shadowMap.needsUpdate = true;
      apply(state, true);
      return M;
    }

    const each = (part, fn) => parts[part] && parts[part].forEach(fn);
    const tint = (m, hex, now) => { const c = new THREE.Color(hex); if (now) m.color.copy(c); else { m.userData.to = c; fades.add(m); } };

    function apply(s = state, now = false) {
      state = s; dirty = true;
      const paint = find("paint", s.paint).hex, fin = find("finish", s.finish).look;
      const body = (k) => { const o = find(k, s[k]); return o.hex || paint; };
      for (const p of ["paint", "accent", "mirrors"]) each(p, (m) => {
        tint(m, p === "paint" ? paint : body(p), now);
        const chrome = p === "mirrors" && find("mirrors", s.mirrors).chrome;
        const solid = p !== "paint" && find(p, s[p]).hex;
        m.metalness = chrome ? 1 : solid ? 0.3 : fin.metalness; m.roughness = chrome ? 0.05 : solid ? 0.25 : fin.roughness;
        m.clearcoat = solid ? 1 : fin.clearcoat; m.iridescence = !solid && fin.iridescence ? 1 : 0; m.needsUpdate = true;
      });
      const g = find("glass", s.glass).look;
      each("glass", (m) => { m.color.set(g.color); m.opacity = 0.92 - g.t * 0.66; });
      const r = find("rims", s.rims);
      each("rims", (m) => { tint(m, r.hex, now); m.metalness = r.metal; m.roughness = r.rough; });
      each("rims2", (m) => { const c = new THREE.Color(r.hex).multiplyScalar(0.35); m.color.copy(c); m.metalness = r.metal; m.roughness = Math.min(1, r.rough + 0.15); });
      each("calipers", (m) => { tint(m, find("calipers", s.calipers).hex, now); m.metalness = 0.3; m.roughness = 0.35; });
      const seat = find("seats", s.seats), sm = find("seatMat", s.seatMat).look;
      each("seats", (m) => { tint(m, seat.hex, now); m.roughness = sm.rough; m.metalness = 0; if ("sheen" in m) m.sheen = sm.sheen; });
      each("seats2", (m) => { tint(m, new THREE.Color(seat.hex).multiplyScalar(0.55).getHexString().replace(/^/, "#"), now); m.roughness = sm.rough; m.metalness = 0; });
      const t = find("trim", s.trim);
      each("trim", (m) => { tint(m, t.hex, now); m.metalness = t.metal; m.roughness = t.rough; });
      each("floor", (m) => { tint(m, find("floor", s.floor).hex, now); m.roughness = 0.95; });
    }

    // camera
    const VIEWS = {
      front: { pos: [6.0, 1.9, 4.6], tgt: [0, 0.7, 0] }, side: { pos: [0.01, 1.2, 8.2], tgt: [0, 0.65, 0] },
      rear: { pos: [-6.0, 2.1, -4.6], tgt: [0, 0.7, 0] }, top: { pos: [0.01, 10, 0.01], tgt: [0, 0, 0] }
    };
    let tween = null, lastK = 1;
    const zoomK = () => { const a = camera.aspect || 1.6; return Math.max(1, Math.min(2, 1.25 / a)); };
    function setView(name) {
      const inside = name === "interior";
      const v = inside ? { ...cur.interior, inside } : VIEWS[name]; if (!v) return;
      controls.autoRotate = false;
      controls.minDistance = 0.01; controls.maxDistance = 100; controls.maxPolarAngle = Math.PI;
      const k = inside ? 1 : zoomK();
      tween = { v, t: 0, t0: performance.now(), fromP: camera.position.clone(), toP: new THREE.Vector3(...v.pos).multiplyScalar(k), fromT: controls.target.clone(), toT: new THREE.Vector3(...v.tgt) };
    }

    const resize = () => {
      const r = stage.getBoundingClientRect(); if (!r.width || !r.height) return;
      renderer.setSize(r.width, r.height, false); camera.aspect = r.width / r.height; camera.updateProjectionMatrix();
      const k = zoomK(); if (k !== lastK && !tween) { camera.position.sub(controls.target).multiplyScalar(k / lastK).add(controls.target); controls.maxDistance = 12 * k; } lastK = k; dirty = true;
    };
    new ResizeObserver(resize).observe(stage); resize();
    camera.position.multiplyScalar(zoomK() * fit);

    let visible = true;
    controls.addEventListener("change", () => (dirty = true));
    new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(stage);
    const ease = (t) => 1 - Math.pow(1 - t, 3), clock = new THREE.Clock();
    renderer.setAnimationLoop(() => {
      const dt = Math.min(clock.getDelta(), 0.05);
      if (!visible || document.hidden) return;
      fades.forEach((m) => { m.color.lerp(m.userData.to, 1 - Math.pow(0.002, dt)); if (m.color.equals(m.userData.to)) fades.delete(m); });
      if (tween) {
        tween.t = Math.min(1, (performance.now() - tween.t0) / 1100); const e = ease(tween.t);
        camera.position.lerpVectors(tween.fromP, tween.toP, e); controls.target.lerpVectors(tween.fromT, tween.toT, e);
        if (tween.t >= 1) { const v = tween.v; controls.minDistance = v.inside ? 0.05 : 4; controls.maxDistance = v.inside ? tween.toP.distanceTo(tween.toT) + 0.15 : 12 * zoomK(); controls.maxPolarAngle = v.inside ? Math.PI * 0.8 : Math.PI * 0.49; tween = null; }
      }
      const moved = controls.update();
      if (moved || dirty || tween || fades.size || controls.autoRotate) { renderer.render(scene, camera); dirty = false; } // render on demand
    });

    await setModel(model);
    return {
      setModel, setView, apply, controls, camera, renderer,
      get model() { return cur; },
      shown: (part) => !!(parts[part] && parts[part].size),
      snapshot(w = 640) { renderer.render(scene, camera); const c = renderer.domElement, out = document.createElement("canvas"); out.width = w; out.height = Math.round(w * c.height / c.width); const x = out.getContext("2d"), g = x.createRadialGradient(out.width / 2, out.height * .45, 10, out.width / 2, out.height * .45, out.width * .7); g.addColorStop(0, "#2a3134"); g.addColorStop(1, "#0c0e0e"); x.fillStyle = g; x.fillRect(0, 0, out.width, out.height); x.drawImage(c, 0, 0, out.width, out.height); return out.toDataURL("image/jpeg", 0.82); }
    };
  }

  window.Pilatus3D = { MODELS, OPTIONS, defaults, find, create };
})();
