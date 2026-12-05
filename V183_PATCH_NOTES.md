# V183 cumulative patch (requires V176)
Copy assets/coinland-arcade.html and assets/arcade-v183.js over the existing project. Keep V176 arcade-art files. No changes to island/exhibit modules.
- V177: procedural 96px sprite atlas, 8 frames per 30 symbols; some minor symbols retain emoji-based frames.
- V178/V183: Canvas 2D background accents, HUD and card progress styling. Not a full 3D redesign.
- V179: primary pointer capture, bounded coordinates, keyboard controls, delta-based damping, collision and multi-projectile completion fixes.
- V180: lazy Web Audio init, pending win tone cancellation, bounded rounded particles, pause clock reset.
- V181: first finished play XP, mastery and expert medal records, distinct localStorage key; legacy wallet and stars retained. Not integrated with exhibit rewards or cloud accounts.
- V182: expert score thresholds +25%, first expert mastery +50 XP; not new multi-stage maps or distinct gameplay difficulty.
- Tests: 48 Chromium screen/start/pause/resume/close conditions; deterministic automated inputs reach end of each of 12 rules; duplicate progress check. No production, device, sound audition, full WebGL, or cross-device validation. Existing V176 art reused.
