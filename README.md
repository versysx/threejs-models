# Three.js Models

Turn an editable JSON shot into a local Three.js render. Check whether a prop disappears behind another object before rendering hundreds of frames. Use the CLI directly or open [the Codex skill](SKILL.md).

![Forest drive, city street, country road and valley generated from the four example scenes](docs/gallery.png)

## First render

Install Node.js 22+ and Git. Use FFmpeg with libx264 for MP4 and Python 3.10+ for optional Poly Haven downloads.

```sh
git clone https://github.com/versysx/threejs-models.git
cd threejs-models
node scripts/init.mjs ../shot forest
cd ../shot
npm ci
npx playwright install chromium
node render.mjs still
```

Open **out/scene/still.png**. Try these from the shot directory.

```sh
node render.mjs check examples/city.json
node render.mjs still examples/valley.json
node render.mjs video examples/road.json
node render.mjs frames examples/road.json 24 47
```

The video command writes a silent MP4 and a PNG sequence. The last command replaces only the requested frames. [Scene settings and re-encoding](references/scene.md) cover camera paths, 4K output, lighting, fog, local HDR environments, SSAO and focus.

## What the check measures

A side table can hide a potted plant even when their bounding boxes never touch. The check renders the projected silhouette twice, first with other objects present and then alone. A visibleFraction of 0.61 means approximately 61% of the projected silhouette remains visible at that time. Inspect the five PNGs alongside check.json. Small objects, transparent materials and cutouts need visual review.

## Reading corner with real models

From the shot directory, download the three CC0 assets once. The downloader records credits and checksums. Use only trusted model files. The outdoor examples run without asset downloads after setup.

```sh
python ../threejs-models/scripts/polyhaven.py get modern_arm_chair_01
python ../threejs-models/scripts/polyhaven.py get side_table_01
python ../threejs-models/scripts/polyhaven.py get potted_plant_01
node render.mjs check examples/room.json
```

Use studio for your own static GLB/glTF items. Outdoor presets use stylized instanced geometry and a seeded layout. City streets are straight. Roads are schematic and have no traffic simulation or compliance guarantees. The camera moves, imported objects stay static. Rendering time and pixel values vary across hardware.

## Codex and development

Copy SKILL.md, scripts, references, LICENSE and template into a folder named threejs-models under your Codex skills directory. Exclude node_modules. Restart Codex and request e.g. “Use $threejs-models to render a forest drive at sunrise and check five views.”

[Türkçe başlangıç](docs/tr.md) · [Contributing and tests](CONTRIBUTING.md) · [Security](SECURITY.md) · [MIT license](LICENSE)

Poly Haven supplies optional [CC0 assets](https://polyhaven.com/license) through its [API](https://polyhaven.com/our-api). Third-party models and software retain their respective licenses.
