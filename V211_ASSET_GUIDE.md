# V211 GLB/PBR integration readiness
Apply to V210. Default configuration intentionally contains no asset URLs; the repaired procedural guides work without downloads.

## Installing assets
1. Install a GLTFLoader matching the project's Three.js revision (r128 for the original project), locally under assets/vendor, and load it after THREE is available and before a gallery opens. Expose it as THREE.GLTFLoader or window.GLTFLoader. Do not mix different Three revisions. Use uncompressed GLB with embedded textures; Draco/KTX2 assets require additional decoder integration not provided here.
2. Put licensed GLB files under assets/gallery/guide/ and textures under assets/gallery/pbr/. GLB should have a standing neutral pose, +Z facing forward, and optional named idle/wave animation clips. The loader fits height to 1.76 scene units, grounds and centers the model. `yaw` is radians for orientation correction.
3. Edit assets/js/gallery-assets-config-v211.js. Example (illustrative paths; files not supplied):
```js
window.CoinGalleryAssetConfig={halls:[{
  guide:{url:'./assets/gallery/guide/history.glb',idle:'Idle',wave:'Wave',yaw:0},
  materials:{floor:{map:'./assets/gallery/pbr/wood-color.jpg',normalMap:'./assets/gallery/pbr/wood-normal.jpg',roughnessMap:'./assets/gallery/pbr/wood-roughness.jpg',repeat:3,roughness:1,metalness:0}}
},{},{},{}]};
```
Hall order: history, mint, finance, AI. Material slots: floor, wall, trim, pedestal, ceiling. Supported textures: map (sRGB), normalMap, roughnessMap, metalnessMap (linear). Grayscale roughness and metalness textures should be replicated across RGB channels. Normal maps should use OpenGL tangent-space convention. Each slot loads atomically; failure leaves original material. Keep assets locally hosted and verify licenses. Config is read at page startup. No new external network calls by default.

## Verification limits
Custom GLB models, external PBR image packs, GLTFLoader binary and actual GPU quality are not supplied or certified. Tests exercise fallback and adapter lifecycle with mocked loaders. On real hardware, test model orientation, joint deformation, textures, animation clip names, touch selection, reopening during load, memory, and FPS. No claim of photorealism.
