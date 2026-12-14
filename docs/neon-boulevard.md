# Neon Boulevard

A separate admin-only personal template. Selection, creation, updates, preview, and publishing use the same server-enforced admin gate as Elastic Persona. Published portfolios remain public. The fixed Sandesh editorial portrait is intentionally shipped as a public web asset.

## Fixed art direction, editable content

The approved editorial portrait, plum/magenta/warm-peach palette, project ring, lighting, and layout are fixed. The editor hides the Design and Colors sections, profile-photo upload, and profile-photo import option for this template. Text, project images/descriptions/URLs, biography, experience, credentials, links, résumé, and public contact email remain editable. Profile filling can still populate content. Stored avatar and color values have no effect on this template. Project images are content and retain normal upload/crop editing.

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


## Approved magazine portrait integration

The user approved a separate magazine-style preview and explicitly requested its integration. The template now uses `frontend/public/neon-boulevard/sandesh-editorial.webp`, converted from the approved built-in image-tool result without regenerating it. The original cutout remains available as an unused alternative. This editorial image has its own studio background; CSS blending joins it to the hero rather than pretending the image is transparent. The fixed palette is now plum, magenta, and warm peach, with a blurred version of the same image behind the sharp portrait. Custom-domain routing and ZIP exports serve/bundle the new asset.

Approved preview prompt:

> Use case: identity-preserve editorial portrait edit. Make a striking premium fashion-magazine photographic portrait of the SAME young adult man in the input photo, clearly recognizable with the same facial structure, eyes, nose, skin tone, hairline and natural skin detail. Head-and-upper-torso vertical composition. Keep the olive-green over-ear headphones and navy T-shirt, elevate their material detail. Replace the casual room with an atmospheric deep plum studio backdrop, subtly smoky violet gradient. Give him a confident composed expression with a very subtle closed-mouth smirk, direct eye contact, relaxed brows; no exaggerated scowl. Sophisticated dramatic studio key light, magenta and violet rim light, small warm peach highlights, rich blacks, cinematic contrast, subtle analog grain, crisp detailed face, tasteful magazine editorial color grading. Slight low camera angle and relaxed confident shoulders, realistic proportions. Stylish Vice City nightlife mood, polished photography rather than cartoon or videogame illustration. No magazine masthead, no typography, no logos, no cover lines, no accessories beyond his existing headphones, no weapons. Preserve identity strongly; do not replace him with a generic model, do not exaggerate or reshape his jaw. This is a standalone visual preview, not a website mockup.


## Project district map and added motion

An original SVG coastal district sits below the hero, with fictional streets, bridges, parks, islands and neighborhood labels. Every project receives an accessible 44px marker; markers adapt to four columns and a taller map on mobile for larger collections. Selecting a marker opens a native modal dialog with the owner’s real project image, title, description, and safe HTTP(S) project link. Escape/Close dismiss it and native focus management returns to the map. Without JavaScript, each marker links directly to the corresponding project card. No live mapping service, location tracking, Rockstar map, or external API is used.

Added motion includes a dashed route, pin beacons, an owner-content project ticker, project hover lighting, a slowly drifting hero backdrop, and a contact orbit. The existing Pause control also freezes map and ambient motion. Reduced-motion mode stops these effects. Scroll reveals trigger on entering the viewport, including very long experience sections.


Section motion now includes staggered About text, individual experience/certification entries, contact heading/link reveals, a soft moving About glow, a traveling biography border highlight, timeline node pulses, project card settling, and contact-link shine. Long sections are never hidden as one large block. Pause freezes ambient accents while one-shot content entrances finish to keep text readable. Reduced motion removes these transitions and accents.
