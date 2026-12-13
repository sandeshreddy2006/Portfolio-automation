export type TemplateInfo = {
  /** Stored as template_id in PortfolioContent. Must stay a valid slug and match TEMPLATE_IDS in backend/app/portfolios.py. */
  id: string;
  name: string;
  tagline: string;
  bestFor: string;
  swatches: string[];
  adminOnly?: boolean;
};

export const templateInfo: TemplateInfo[] = [
  {
    id: "neon-boulevard",
    name: "Neon Boulevard",
    tagline: "A fixed personal portrait, revolving project wall, and purple sunset atmosphere.",
    bestFor: "The admin’s personal portfolio with content-only editing.",
    swatches: ["#160b2b", "#ff83bf", "#ffbc96"],
    adminOnly: true,
  },
  {
    id: "elastic-persona",
    name: "Elastic Persona",
    tagline: "An original interactive character with elastic cheeks, expressive eyes, and a playful portfolio.",
    bestFor: "The Portfolabs admin’s personal character portfolio.",
    swatches: ["#151a20", "#f9eeda", "#be5d35"],
    adminOnly: true,
  },
  {
    id: "spiral-studio",
    name: "Spiral Studio",
    tagline: "Bold introductions and a cinematic project spiral that unfolds into a gallery.",
    bestFor: "Designers, developers, and creators with visual projects and a distinct point of view.",
    swatches: ["#ad281a", "#fff4e4", "#20100e"],
  },
  {
    id: "ember-dragon",
    name: "Ember Dragon",
    tagline: "A crimson dragon, living embers, and a revolving holographic project archive.",
    bestFor: "Creators who want a cinematic introduction and an interactive showcase.",
    swatches: ["#100709", "#ff3b1f", "#ffbd59"],
  },
  {
    id: "arsenal",
    name: "Arsenal",
    tagline: "Graphite, electric orange, and an interactive 3D energy driver. Built to leave a mark.",
    bestFor: "Developers, designers, and creators who want a cinematic portfolio with bold project visuals.",
    swatches: ["#0b0e10", "#ff6a2a", "#f0ece3"],
  },
  {
    id: "astral-nexus",
    name: "Astral Nexus",
    tagline: "A cosmic observatory with a holographic dragon and orbiting project worlds.",
    bestFor: "Developers, artists and creators who want an immersive celestial portfolio.",
    swatches: ["#060812", "#91d8ff", "#8465e9"],
  },
  {
    id: "editorial",
    name: "Editorial",
    tagline: "Magazine-style layout with big serif type.",
    bestFor: "Writers, designers and anyone whose story matters as much as the work.",
    swatches: ["#f6f1e7", "#1b1a17", "#b3400f"],
  },
  {
    id: "terminal",
    name: "Terminal",
    tagline: "A shell window that introduces you one command at a time.",
    bestFor: "Developers, data and security folks, and open-source contributors.",
    swatches: ["#070b08", "#7ee787", "#f2cc60"],
  },
  {
    id: "bento",
    name: "Bento",
    tagline: "A playful grid of colourful cards.",
    bestFor: "Product designers, creators and people with lots of small projects.",
    swatches: ["#ffd9ec", "#cfe3ff", "#ffe9a8"],
  },
  {
    id: "brutalist",
    name: "Brutalist",
    tagline: "Loud, high-contrast and impossible to forget.",
    bestFor: "Artists, students and anyone who wants to stand out in a pile of CVs.",
    swatches: ["#ffe24a", "#0a0a0a", "#ff6fb5"],
  },
  {
    id: "blocky",
    name: "Blocky",
    tagline: "A pixel-block world inspired by sandbox games.",
    bestFor: "Gamers, streamers, game devs and anyone who wants a fun, playful portfolio.",
    swatches: ["#5fb04a", "#7a5230", "#9fd6f7"],
  },
  {
    id: "aurora",
    name: "Aurora",
    tagline: "Dark glass and soft gradient light.",
    bestFor: "Product, AI and startup people who want a modern, polished feel.",
    swatches: ["#07060f", "#6d3bff", "#22d3ee"],
  },
  {
    id: "storefront",
    name: "Storefront",
    tagline: "An Amazon-inspired storefront with a product-grid layout.",
    bestFor: "Designers, makers and people with a catalogue of projects.",
    swatches: ["#131921", "#ffbf69", "#e8ecec"],
  },
  {
    id: "cinema",
    name: "Cinema",
    tagline: "A Netflix-inspired layout with a featured project and a scrollable shelf.",
    bestFor: "Filmmakers, game developers and anyone with strong project visuals.",
    swatches: ["#141414", "#ff3340", "#601b30"],
  },
  {
    id: "desktop",
    name: "Desktop",
    tagline: "A retro workspace with draggable windows and a working taskbar.",
    bestFor: "Developers, designers and anyone who wants visitors to explore their work.",
    swatches: ["#34195e", "#8775f2", "#35a8ef"],
  },
  {
    id: "trainer-journal",
    name: "Trainer Journal",
    tagline: "A walkable pixel town with playable project encounters.",
    bestFor: "The Portfolabs admin’s personal portfolio.",
    swatches: ["#b8e3f7", "#fff8db", "#dc5b4d"],
    adminOnly: true,
  },
];

export const publicTemplateInfo = templateInfo.filter((template) => !template.adminOnly);
