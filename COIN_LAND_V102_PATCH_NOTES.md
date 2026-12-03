# COIN LAND V102 patch

## Files
- `assets/js/village-3d.js`: add sixth island `COIN LAND`, 12 3D attraction structures, walk-up proximity prompt, E/Enter interaction, embedded game overlay and island travel destination.
- `assets/coinland-arcade.html`: copy of the supplied upgraded 12-game arcade; supports `?game=0..11` deep links so each attraction opens its corresponding game.
- `assets/js/ui-07.js`: cache-bust the 3D scene script.
- `index.html`: cache-bust the loader script.

## Apply
Unzip this patch over the current `pr-main` project, preserving folder structure. Deploy the project and hard-refresh the browser.

## Interaction
1. Enter 3D direct exploration.
2. Use the island dock to travel to COIN LAND.
3. Approach one of the 12 attractions; the attraction prompt appears.
4. Press E / Enter or tap the start button to open the matching arcade game.
5. Close the arcade overlay to return to the island.

## Notes
- The original village and existing islands are retained.
- The new island is appended to the existing island ferry destination list.
- Ride meshes are generated procedurally in Three.js; game logic is reused from the supplied arcade HTML.
- Browser/WebGL visual and gameplay QA still needs to be run in the deployed Chrome/Edge environment.
