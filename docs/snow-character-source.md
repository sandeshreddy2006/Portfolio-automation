# Snow portrait source and conversion

The active Elastic Persona character is **Snow v4.2 by Blender Studio**, not the former procedural model and not a likeness of the portfolio owner. Custom attire and headphones are deferred.

## Provenance and license

- Official page: https://studio.blender.org/characters/snow/v4/
- Official archive: https://studio.blender.org/download-source/files/ba/0f/ba0fe6d810333b1d73c1c359e4dc03cb-6.zip (`snow_v42.zip`).
- Archive SHA-256: `98d58ef3a07083ede14140bc462cccb55d317062846aa0eb652d2e4a7ac422a6`.
- License: **CC BY 4.0**, https://creativecommons.org/licenses/by/4.0/.
- Required credit: **Snow Rig (CC) Blender Foundation | studio.blender.org**.
- The original archive's `ReadMe.txt` also identifies the CC-BY license.

The rendered portfolio retains an accessible **Character credit** disclosure next to the character, including the source, license, and modifications. This is an asset attribution, not Portfolabs branding; it remains visible on admin-owned published portfolios and static exports. Keep `public/elastic-persona/NOTICE.txt` with the distributed asset. This asset has its own license and is not relicensed by the repository's code license.

## Reproduce the GLB

Use Python 3.11 with the official `bpy==4.5.4` package in an isolated environment. No Blender installation is needed in Applications. The conversion disables Python scripts embedded in the source `.blend`; it uses Blender's built-in rig evaluation and the source pose-library channels.

1. Download the official archive, verify its SHA-256, and extract it outside the repository. Its `Snow/` directory contains `snow_v4.2.blend` and `textures/`.
2. From `frontend`, run `node scripts/prepare-snow-textures.mjs /path/to/Snow/textures /path/to/web-textures`.
3. With the Python environment active, run `python scripts/build-snow-character.py /path/to/Snow/snow_v4.2.blend /path/to/web-textures public/elastic-persona/snow.glb`.
4. Run the production build and `npm run e2e:elastic-persona`.

The exporter evaluates the original mesh and corrective stack, then samples the original studio poses for Happy, Surprised, Annoyed, Sleepy, Playful, and Blink. It exports a portrait with smooth surfaces, normal morph targets, eyes, eyebrows, hair, mouth interior, and Snow's original shirt, with the outstretched sleeves cut away and both cut surfaces capped to form a compact bust. Original outstretched arms and lower body are omitted from this portrait crop. Blender control rigs, helper geometry, embedded Python, and unused animation data are not shipped.

Skin UDIM tiles 1001–1003 are converted into a 3072×1024 atlas. Other textures are reduced to at most 1024 pixels wide. Complex Blender shader groups are adapted to web PBR materials; this is an approximation of the studio renderer, not a promise of identical rendered output. Original textures and default colors are retained. Editor color overrides act as tints, and resetting restores the original appearance.

## Browser adapter

The exported `Head` node contains face surfaces with `deform` metadata; the head also has `skin` for picking. `Snow_eyes` has `eyeSurface` so the viewer rotates each textured eyeball about its own center. Multi-material glTF primitives inherit node metadata. Expression buttons drive the baked poses, and cheek dragging deforms the sculpted mesh locally. Motion/reduced-motion controls, keyboard reset, context-loss handling, and a static portrait fallback remain available.

Authoring remains admin-only. Published portfolios remain viewable and interactive without an admin login. Custom domains serve the exact Snow model, portrait fallback, and notice paths through the existing asset allowlist.

References: https://docs.blender.org/manual/en/latest/addons/scene_gltf2.html and https://threejs.org/docs/pages/RoomEnvironment.html.

The loading fallback is captured directly from the transparent WebGL drawing buffer, not from a browser screenshot of the canvas element. Browser screenshots composite the underlying page and previously baked the owner’s heading into the portrait. The fallback now contains only Snow, uses the same vertical framing as the camera at different screen widths, and fades out after the model is ready. Model preload starts the asset request before the Three.js modules finish loading. The CC BY attribution remains accessible below the contact section rather than covering the character.
