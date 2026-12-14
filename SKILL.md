---
name: threejs-models
description: Build and render local Three.js scenes, PNGs and camera videos with GLB/glTF models, Poly Haven assets, furnished rooms, procedural roads, forests, cities and landscapes. Use for 3D scene composition and visibility checks, including Turkish requests for yol, şehir, orman and iç mekân. Skip for plain photo editing or unrelated web UI.
---
# Three.js Models

Use the directory containing this file as SKILL. Read [scene settings](references/scene.md) before changing camera, lighting, roads or output settings. Respect existing projects and their approval notes. Use local tools. Never publish scenes or fetch unrelated assets as part of rendering.

1. Identify the subjects, aspect ratio, movement and shot duration. Keep the original engine for revisions. For a new project run `node SKILL/scripts/init.mjs shot forest` from its parent. Choose room, studio, road, city, forest or valley. Work inside shot. Run `npm ci` and `npx playwright install chromium` if needed. Use Node 22+, Python 3.10+ for optional models and FFmpeg for MP4.
2. Outdoor examples are seeded, stylized environments. Use detailed licensed local models for foreground subjects. Never silently replace a requested prop. For Poly Haven use `python SKILL/scripts/polyhaven.py search "armchair"` then `python SKILL/scripts/polyhaven.py get modern_arm_chair_01`. Fetch serially, only what is used. Name Poly Haven in the live search interface. Preserve models/credits.json. Render local canvas without labels. For room fetch all three slugs from examples/room.json or replace items with local files.
3. Edit scene.json in metres, +Y up. Keep main objects readable, grounded and proportionate. For real traffic instruction check local standards, signs, dimensions, markings and paths against authoritative sources and respect project approval steps. The demo roads are illustrative. Never claim regulatory compliance from a preset.
4. Run `node render.mjs check`. Inspect all five PNGs and check.json under out/scene. Check clipped bounds, object visibility changes, overlaps, silhouettes, horizon, contact shadows and road continuity. Adjust and repeat. Run `node render.mjs still` for a midpoint PNG or `node render.mjs video` for a silent MP4 only if requested.
5. Retain source inputs and approved frame ranges. Preserve supplied narration and wording, align cuts to word boundaries, and inspect consecutive frames at each edit. Reuse compatible segments with FFmpeg stream copy. Report what was actually rendered and which tests ran.
