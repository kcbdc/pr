# V99 - mini pond relocation, fountain water streams, exact GLB trees

## Source basis
- Built directly on the V96 project source.
- Reused the three original embedded GLB assets already present in `assets/models/model-pack-1.js` and supplied to the scene through `embedded-glbs`:
  - `round_tree_green`
  - `pine_tree`
  - `round_tree_autumn`

## Changes
1. Mini pond
   - Removed the old pond at (-4, 8), where it intersected the road/stream junction.
   - Re-created it in a clear grass-side plot using the existing landscape placement checks.
   - Kept all road and stream path geometry unchanged.
   - Added an oval stone rim, water surface, shoreline rocks, lily pads and small flowers.
2. Fountain
   - Kept the existing animated ballistic water particles and expanding basin ripples.
   - Added a central water jet and eight curved continuous water arcs.
   - Added subtle stream opacity animation and slightly improved particle visibility.
3. Trees
   - Replaced procedural approximations with the exact three existing GLB assets from the original model pack.
   - Applied them to main-island trees, roadside trees, outer trees and background-island trees.
   - Kept the existing V96 grass/stone/flower tree-base treatment.
   - Added `window.__v99TreeAssetCounts` diagnostics to verify which exact assets were used.

## Changed files
- `assets/js/village-3d.js`
- `assets/js/ui-07.js`

## Apply
Overwrite these two files in the existing V96 project. Keep the existing `assets/models/model-pack-1.js` through `model-pack-5.js` and `assets/js/ui-04.js` unchanged; they provide the embedded GLB model data used by this patch. Then hard-refresh the browser.
