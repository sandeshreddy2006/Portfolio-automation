# Neon Boulevard

A separate admin-only personal template. Selection, creation, updates, preview, and publishing use the same server-enforced admin gate as Elastic Persona. Published portfolios remain public. The fixed Sandesh cutout is intentionally shipped as a public web asset.

## Fixed art direction, editable content

The portrait, purple/pink/peach palette, project ring, lighting, and layout are fixed. The editor hides the Design and Colors sections, profile-photo upload, and profile-photo import option for this template. Text, project images/descriptions/URLs, biography, experience, credentials, links, résumé, and public contact email remain editable. Profile filling can still populate content. Stored avatar and color values have no effect on this template. Project images are content and retain normal upload/crop editing.

The background uses a perspective CSS cylinder of project panels; the photo is a stationary foreground layer. No video, Three.js download, licensed motion component, Rockstar art, game logo, or game audio is required. The Pause button freezes decorative rotation without freezing the portrait entrance. Reduced-motion preferences stop animations. A script-free export retains the portrait, projects, and links. Custom domains and ZIP exports bundle/serve the exact cutout path.

## References researched

Checked December 13, 2026. The user’s screenshot supplies the foreground-cutout / moving-project-wall composition. These references informed the visual direction, not a promise of a pixel-identical reproduction:

- [Rockstar Games official GTA VI screenshots](https://www.rockstargames.com/VI/media/screenshots): Vice City / Leonida imagery and sunset atmosphere. Original CSS gradients and geometry reinterpret the purple, pink, and warm sunset direction; no screenshots were copied into the shipped template.
- [Rockstar Games official media](https://www.rockstargames.com/VI/media): official artwork and reference source.
- [Motion UI](https://motion.dev/ui/): its official Gallery describes ring/helix/coverflow layouts. The implementation here is original CSS; no Motion+ component code or paid asset was used.
- The CrazyUI motion URL was attempted but was unavailable to the web reader. The supplied screenshot was used as the composition reference. This was a focused primary-source review, not an exhaustive search of every website.

## Photo asset and edit provenance

Input: `/Users/sandesh/Desktop/linkedin/IMG_4649.JPG` supplied by the user.

Output: `frontend/public/neon-boulevard/sandesh-cutout.webp` (transparent WebP, 1040 × 1400). Background extraction used the built-in image generation/editing tool, followed by WebP encoding. It is an AI-assisted photo edit, not a 3D reconstruction. The original photo was not modified.

Exact edit prompt:

> Use case: background-extraction. Edit target: supplied photograph of Sandesh wearing green over-ear headphones and a navy blue V-neck T-shirt. Remove ONLY the room/background, keeping the real person's exact face, expression, skin texture, hair, headphones, clothing, proportions and pose. Make a clean photographic head-and-torso cutout with genuine transparent alpha around hair and shoulders. Crop away empty space above the hair and keep torso down to the bottom edge, centered. No reinterpretation, no illustration, no face beautification, no text, no shadows on the transparent background. Intended as a large fixed portrait on a portfolio hero. Save the transparent asset.

## Validation

`npm run e2e:neon-boulevard` after a frontend production build checks private discovery and preview, admin selection, content-only editing, fixed portrait/palette despite saved avatar/color data, public publication, custom-domain asset serving, actual ring rotation and pause, reduced motion, mobile width, project links, and script-free output. Backend tests cover create/update/publish authorization and portrait ZIP bundling.
