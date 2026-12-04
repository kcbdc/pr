# V149 incremental patch (requires V148)
- Research navigation: five content views using existing DOM, preserving input values and listeners. Existing 3D world shortcut retained; hypothesis links open the combination view.
- 3D failure: one fallback activation, explicit reload retry with warning about unsaved data, scene delay message. No automatic reload or simultaneous scene boot.
- Native GLB viewer: release vertex buffer on close, allocate only when opened; delete shaders after linking; close on context loss. Software viewer avoids parsing hidden models.
- Tests: Node syntax and V146/V148 regressions, isolated Chromium navigation at 390px. Run `node tools/test-v149-all.cjs` (Python Playwright and Chromium required).
- No database changes. Three.js CDN DNS failed; library not included. Actual WebGL, collision, GPU disposal and deployment integration not verified. Research calculation modules not merged; no new 3D collision algorithm. Retry reloads the page, not hot recovery. 20-second scene delay is notification only.
