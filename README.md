# Portfolabs

Pick a design, add your details, and publish a portfolio at a link you can share.

- **Frontend:** Next.js (`frontend/`), deployed on Vercel.
- **Backend:** FastAPI (`backend/`), deployed on Railway with PostgreSQL.
- **Images:** Cloudflare R2. **Email:** Resend or SMTP. **Writing help:** Google Gemini (free tier).

## Run it locally

```bash
# 1. Backend (Windows paths shown; use .venv/bin/python on macOS/Linux)
cd backend
python -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt -r requirements-dev.txt
copy .env.example .env          # then set AUTH_CODE_SECRET to 32+ random characters
.venv\Scripts\python.exe seed_dev.py
.venv\Scripts\python.exe -m uvicorn app.main:app --port 8000

# 2. Frontend (new terminal)
cd frontend
npm install
npm run dev
```

Open http://localhost:3000. `seed_dev.py` creates a **local-only** test account
(`tester@portfolabs.dev` / `Portfolabs-Test-2026!`) and a demo portfolio at `/p/demo-alex`.
It refuses to run against PostgreSQL. With no email service configured, verification
codes are printed in the backend terminal.

## Customize portfolio colors

The 15 customizable templates support custom colors, including the admin-only Trainer Journal and Elastic Persona. The additional admin-only Neon Boulevard template has a fixed personal portrait and palette, with content-only editing.
In the editor, open **Colors**, enable **Click to select a color**, and click text,
a button, or a background in the live preview. Choose one of the detected colors,
then edit it with the visual color picker, a six-digit HEX value, or RGB values (0–255).
On mobile, use the **Preview** tab to select an area, then return to **Edit**.

Matching colors update together within the selected template. Use **Show all template
colors** to browse its full palette. **Reset this color**, **Undo color change**, and
**Restore template defaults** let you revert edits. Uploaded images retain their colors.
Original template colors remain the default whenever no override is saved.

Use **Save draft** to keep changes private, then publish to update the live portfolio.
Each portfolio stores a separate palette for each template in its content JSON, so switching
templates keeps earlier palettes. Published colors also apply on custom domains and are
included in static exports to a user's Vercel account. Deploy both frontend and backend
for this feature; no new environment variables or database columns are required.

## Arsenal template

Arsenal is available to all users. Public portfolio visits open with a silent, skippable
cowboy-revolver animation that reveals the owner's name. **Skip intro**, **Enter portfolio**,
or Escape dismiss it; **Replay intro** runs it again. Gallery/editor previews do not autoplay.
Reduced-motion visitors bypass the automatic intro; manually replaying it shows a static
name card instead. The opening uses original SVG illustrations and the template's custom palette.

It combines a graphite/orange design, oversized
typography, project case files, experience, credentials, and contact/résumé shortcuts
with an original interactive WebGL energy driver. Drag the 3D model to orbit it through a full 360° (mouse or touch), or focus it and
use the arrow keys. Select **Reset view** or press **Home** to restore the original
camera. Manual rotation works even with motion paused or reduced-motion enabled. Select **Fire a reveal** to cycle through project highlights. Project content
remains accessible without firing. Sound starts off and only plays after the visitor
enables it and fires. **Pause motion** and reduced-motion preferences stop nonessential
animation. Mobile screens use a lower rendering resolution and frame rate; WebGL-unavailable
browsers and static exports receive an illustrated fallback. Model metal and energy colors
can be changed through the portfolio color editor. No external models, video services,
or new environment variables are needed.

## Tests

```bash
cd backend && .venv\Scripts\python.exe -m pytest tests -q
cd frontend && npm run lint && npm run build
```

The suite runs on SQLite by default. The live site uses PostgreSQL, so before a release also run it
against an empty PostgreSQL database (`TEST_DATABASE_URL=postgresql://user:pass@localhost:5432/db`).
That turns on extra checks for simultaneous requests and for upgrading an older database.

There are also browser tests that click through the real screens (sign-up, publishing, images,
two tabs, renaming, the AI helper). See `frontend/e2e/README.md`.

For the color editor, run `npm run build` followed by `npm run e2e:colors` in `frontend/`.
This starts an isolated backend fixture and frontend, checking click selection, HEX/RGB/picker
inputs, draft/publish behavior, public rendering, reset/undo, all template defaults, and mobile
width. It uses Chrome by default; set `E2E_BROWSER` to choose another installed browser.
It does not contact real account, email, or hosting services.

Template colors use scoped CSS variables with their original values as fallbacks.
`npm run build` first validates template CSS declaration names, catching accidental
color-variable substitutions into properties such as `white-space` before compilation.
When adding or changing editable color variables, run
`node scripts/template-color-catalog.mjs` from `frontend/` and commit the generated
`lib/template-color-catalog.ts`. Palette values are validated as HEX colors by the backend
and filtered against that catalog by the frontend.

## How the live site is connected

GitHub holds the code only. Passwords, API keys and hosting logins are never stored in it.
The live site is wired together inside each service's own dashboard:

- **Vercel** builds the `frontend/` folder from this GitHub repo every time `main` is pushed.
- **Railway** builds the `backend/` folder from the same repo and runs the database.
- Each service has its own **Variables** screen where the settings below are typed in.

Whoever created those projects owns the logins. To work on the deployment, ask them to invite you
(Vercel: project → Settings → Members; Railway: project → Settings → Members) or to share the
variable names they used. Share secret values privately, never in GitHub, chats or screenshots.

**Railway service settings:** Root Directory `backend`. Start command:

```
uvicorn app.main:app --host 0.0.0.0 --port $PORT
```

## Going live checklist

**Railway (backend)**

| Setting | Notes |
|---|---|
| `DATABASE_URL` | `${{Postgres.DATABASE_URL}}` |
| `FRONTEND_URL` | `https://www.portfolabs.com` |
| `AUTH_CODE_SECRET` | 32+ random characters |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | redirect URI `https://www.portfolabs.com/api/auth/google/callback` |
| `SMTP_USERNAME`, `SMTP_PASSWORD` | Gmail sender `portfolabs@gmail.com` and its Google app password. Leave `MAIL_FROM` unset to use the SMTP address. |
| `RESEND_API_KEY`, `MAIL_FROM` | Optional alternative to Gmail SMTP. Use a verified Resend sender. |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET` | image uploads to a private bucket |
| `GEMINI_API_KEY` | optional; free key from https://aistudio.google.com/apikey. Without it the "Improve with AI" buttons are hidden |
| `REPORT_EMAIL`, `REVALIDATE_SECRET` | optional; use `portfolabs@gmail.com` for report notifications and set the secret for the takedown tool |

**Vercel (frontend, Root Directory = `frontend`)**: `BACKEND_URL` (the Railway URL),
optionally `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_CONTACT_EMAIL` (defaults to `portfolabs@gmail.com`),
and `REVALIDATE_SECRET`.

**Cloudflare R2**: create a private bucket and an API token with Object Read & Write
on that bucket. Portfolabs serves images at `/media/…`. Draft images require the
owner’s session. Images used in a published portfolio are accessible to visitors.
When switching an existing bucket to private, deploy both apps and confirm that
existing images load through `/media/…` before turning off the bucket’s public access.

**Subdomains (optional)**: point wildcard DNS (`*.portfolabs.com`) at Vercel, add the wildcard
domain in Vercel, then set `ROOT_DOMAIN` and `NEXT_PUBLIC_ROOT_DOMAIN` to `portfolabs.com`.

## Moderation

Reports are stored in the database. From the backend's environment:

```bash
python moderate.py reports                # list recent reports
python moderate.py unpublish some-address # take a portfolio offline immediately
```

## Notes

- A deleted portfolio address is held for 30 days so nobody can take over old links.
- The template list lives in two places that must match: `frontend/components/templates/meta.ts`
  and `TEMPLATE_IDS` in `backend/app/portfolios.py`. A test fails if they drift apart.
- Schema changes only ever add tables and columns (`backend/app/migrate.py` never drops anything).

### Ember Dragon

Ember Dragon is a public crimson-and-gold template with original illustrated dragon artwork, animated fire, floating glass panels, and a skippable name-reveal intro. Its exit moves the dragon and name toward the hero while dissolving the overlay; Skip, Enter, Escape, and automatic completion share that transition. Reduced motion closes immediately. Its project carousel supports full-turn dragging, keyboard navigation, and case-study dialogs. The orbit holds up to eight projects; Grid shows every project with its full description. Phones use a swipeable shelf, and reduced-motion or script-free exports show the readable grid. Pause motion stops ambient effects. The detailed dragon illustration is rigged to a WebGL mesh: a travelling wave bends its neck, coiled body, mane, and tail, with gentle pointer-following head movement. Fire is a mouth-attached particle plume; the carousel uses CSS 3D transforms. This is articulated 2.5D artwork, not a freely rotatable 3D dragon model. WebGL failure and script-free exports retain the original illustration.

The editor supports project images, contact email, and custom colors while preserving the original palette by default. Published portfolios and static exports include the artwork. Deploy both frontend and backend to enable the new template.

Run `npm run e2e:ember-dragon` from `frontend` after a production build to check the intro, artwork, carousel, case studies, mobile layout, saved palette, motion controls, and readable export fallback. This test also refreshes the gallery thumbnail from the rendered template. The illustration’s painted colors stay fixed; custom palette controls change the surrounding UI and generated fire effects.

### Spiral Studio

A public template with an original dark vermilion-red design, warm white typography, and peach accents. On larger screens, an original WebGL ribbon bends the owner's first six project previews along a finite, open 3D spiral whose axis climbs from the bottom-left to the top-right. Repeated panels fill the visual ribbon without changing the actual project count. The approximately 26-second autoplay sequence with a longer, faster-spinning ribbon introduces the owner, moves the curved ribbon continuously across the page through depth, takes it completely beyond the top-right corner, then fades in a balanced project grid beneath the full-size original introduction. The greeting and name split off opposite sides during the ribbon sequence, then ease back to their original position and size before the final gallery appears. Skip also restores the original full-size introduction above the grid. A wide right-hand bend carries panels back across an upper rear arc before they rise out at the top-right, rather than tracing a direct diagonal. Panels feed into the spiral one after another from a leading edge; their shared sine-eased path starts and finishes at rest. There is no whole-strip launch or exit translation. The final panels follow the same spiral off the top-right before the original introduction returns and the gallery fades in. Skip is the only playback control; reload starts the intro again. Scrolling is normal and never drives playback. The ribbon pauses offscreen or in a hidden tab and disposes its textures and geometry on unmount. Motion does not alter published data.

Below the hero, a moving project-title band, alternating large project images, case-study buttons, section reveals, a floating profile photo, career cards, and a rotating contact graphic extend the visual design. Every project remains in the detailed work section, including projects beyond the six featured previews. All content and image uploads come from the owner. Colors retain their original defaults and remain editable. Phones, reduced-motion settings, unavailable WebGL, and script-free exports receive a readable normal gallery. A lost graphics context also restores the gallery. No CrazyUI source, assets, or preview footage are included.

After a production build, run `npm run e2e:spiral-studio` in `frontend` to verify the curved ribbon, persistent name, autoplay and Skip behavior, precise gallery landing, normal scrolling, case studies, layouts, motion settings, color overrides, and fallback content. It also refreshes the gallery thumbnail from the rendered template.


### Neon Boulevard — admin only

An approved magazine-style portrait of Sandesh in front of a rotating project wall. Its plum, magenta, and warm lighting blends into a matching background derived from the same image. Select **Neon Boulevard** from **New portfolio** while signed in as the admin. Only content is editable: the portrait, palette, and design are fixed; project images and all normal portfolio text, links, experience, credentials, résumé, and contact fields remain editable. Published pages remain public. An original coastal project map below the hero scatters project pins and four fictional discovery landmarks across the district. Build an explicitly numbered itinerary, reorder or remove stops, and start a route from the fixed departure point. Project identifiers and tour stop numbers are distinct. Click a pin or the map surface for an immediate image and summary, then add that destination to the route, drive there, or open full project details. Surprise me creates a random four-stop tour with its order shown before the first arrival. Restart resets to stop 1, and the active itinerary stays fixed until the tour stops. A navigation marker follows the roads and parks for 3½ seconds at each destination, revealing project information or city lore; project details remain available in a dialog. Stop navigation cancels the trip, global Pause freezes travel, and reduced motion skips driving animation. Without JavaScript, project pins jump to project cards. A project ticker, map route/beacons, hover lighting, ambient glow, and contact orbit extend the motion through the page. Staggered text and career-entry reveals, stable project imagery, About glow, timeline pulses, and contact-link shine carry the choreography through every section. The Pause control and reduced-motion preferences stop decorative movement. Custom domains and static exports include the bundled cutout.

Run `npm run e2e:neon-boulevard` after a frontend production build. See [implementation, photo provenance, and visual references](docs/neon-boulevard.md).

### Elastic Persona — admin only

Elastic Persona uses **Snow v4.2 by Blender Studio**, a professionally sculpted CC-BY character with facial poses baked from the original rig. It supports six expression choices, real blinking, textured eye tracking, local cheek stretching, spring-back, and keyboard/touch controls. A full-viewport hero frames Snow as a head-and-shoulders portrait with the source sleeves trimmed; custom attire and headphones are deferred. The midnight, ivory, and citron palette continues through project cards, the career timeline, and contact links, with reduced-motion-aware entrance and scroll reveals. The page uses the owner's projects, profile photo, biography, links, résumé, experience, and credentials. Saved colors tint the source materials; reset restores their original appearance. Studio lighting is locally bundled with Three.js. Reduced motion and pause stop idle movement, while static exports and WebGL failures show a matching rendered Snow portrait.

Only admins can select, create, update, and publish it. Public template listings and gallery previews exclude it; the private editor preview checks admin status. To use it, sign into the admin account, open New portfolio, and choose Elastic Persona, or select it in an existing portfolio's editor. Published admin portfolios are publicly viewable and interactive.

The asset's required **Character credit** disclosure links to Blender Studio and CC BY 4.0 and identifies the web adaptation. It remains on admin-owned portfolios independently of Portfolabs branding. [Source, license, archive checksum, and conversion instructions](docs/snow-character-source.md) document the exact asset and reproducible export. The current standalone Vercel export stays static; the interactive character runs on Portfolabs-hosted sites.

After a production build, run `npm run e2e:elastic-persona` in `frontend` to verify source textures under the production security policy, attribution, admin-only access, actual facial morphs, springs, gaze, touch/keyboard controls, saved colors, and fallbacks. The check refreshes the character-only transparent fallback directly from the neutral WebGL frame and verifies it contains no baked page background. Snow’s required credit appears below the contact section. The model is preloaded while the portrait holds the same camera framing during startup.

Trainer Journal’s optional **Other portfolios** section appears below the owner name, above Signal Town. In the editor, use **Other portfolios** to show or hide the section, customize its heading, and add up to ten labeled portfolio URLs. Hiding the section preserves saved links; empty sections do not render.
