# 3D test models

These are **test models used to demonstrate the configurator**. They are not models of the vehicles Pilatus sells. Replace them with approved manufacturer models before launch.

| File | Model | Source | Licence |
|---|---|---|---|
| `concept.glb` | "Car Concept" | Khronos glTF Sample Assets, based on a public-domain (CC0) model by Unity Fan | CC BY 4.0. The Khronos logos and trademarks are excluded, and the licence-plate mesh is hidden in the viewer. Draco-compressed for the web. |
| `coupe.glb` | "Ferrari 458 Italia" | three.js examples, model by vicent091036 | CC BY 4.0 (attribution as given in the three.js examples) |

The licences only require attribution. The configurator page shows these credits under "About the 3D models".

## Replacing a model with a real vehicle

Add an entry to `MODELS` in [assets/js/viewer3d.js](../js/viewer3d.js) with its file and a `parts` resolver. The resolver maps the model's mesh or material names to customisable parts: `paint`, `accent`, `mirrors`, `glass`, `rims`, `tyres`, `calipers`, `seats`, `trim` and `floor`.
