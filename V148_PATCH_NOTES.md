# V148
Apply over V147. Changed files only. No DB or storage-schema changes.
- Model-pack progress: idle/loading/error/ready, loaded/total count, retry and shared cache retained. 3D loader shows engine, model and scene phases, not estimated byte percentage.
- Research navigation: remove duplicate model links, preserve access to all experiments and 3D village, add local shortcuts and anchor offset. Existing research modules and records unchanged.
- Individual model viewer: pointer ID matching, pointer-loss/blur/visibility cleanup, hidden tab rendering skip, software triangle reference released on close.
- Cache query updated to 148. No new runtime dependency.
Tests: node tools/test-v147.cjs; node tools/test-v148.cjs; node --check and inline HTML script syntax. All passed. Browser loader test attempted but ERR_BLOCKED_BY_ADMINISTRATOR. Three.js CDN DNS failed. Actual WebGL, device gestures, navigation visual layout and full GPU lifecycle not verified. No collision redesign or research module consolidation in this patch.
