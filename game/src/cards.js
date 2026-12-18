// Card data for Yokai Lantern Duel: elements, the card pool, and procedural SVG yokai art.
// Every card face is drawn from simple shapes at runtime — no image files, no network.

// Element cycle: Fire beats Leaf, Leaf beats Water, Water beats Fire. Moon is wild.
export const ELEMENTS = {
  fire:  { label: 'Fire',  beats: 'leaf',  main: '#e8490f', soft: '#ff9d5c' },
  water: { label: 'Water', beats: 'fire',  main: '#0f6fb8', soft: '#6fc3ee' },
  leaf:  { label: 'Leaf',  beats: 'water', main: '#2e8b3a', soft: '#8fd47a' },
  moon:  { label: 'Moon',  beats: null,    main: '#6d4fc2', soft: '#b79ced' },
};

// Distinct shape per element, so suits read by shape and colour, never by text alone.
export function elementIcon(element) {
  const shapes = {
    fire: '<path d="M12 2 C14 7 19 9 19 14 a7 7 0 1 1 -14 0 C5 9 10 7 12 2 Z" fill="#fff"/>',
    water: '<path d="M12 2 C12 2 5 11 5 15 a7 7 0 0 0 14 0 C19 11 12 2 12 2 Z" fill="#fff"/>',
    leaf: '<path d="M20 4 C11 4 5 10 5 19 C14 19 20 13 20 4 Z M6 18 C9 13 13 9 18 6" fill="#fff"/>',
    moon: '<path d="M20 14 A9 9 0 1 1 10 4 A7.5 7.5 0 0 0 20 14 Z" fill="#fff"/>',
  };
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${shapes[element] || shapes.moon}</svg>`;
}

// One small yokai face per `kind`, drawn with circles, ellipses and paths in element colours.
export function yokaiArt(kind, element) {
  const el = ELEMENTS[element] || ELEMENTS.moon;
  const face = '#fff6e0';
  const ink = '#2a1a3e';
  const eye = (x, y, r = 3.2) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${ink}"/>`;
  const parts = {
    fox: `
      <polygon points="26,34 36,12 48,30" fill="${el.main}"/><polygon points="94,34 84,12 72,30" fill="${el.main}"/>
      <ellipse cx="60" cy="52" rx="34" ry="28" fill="${face}"/>
      <polygon points="60,86 46,62 74,62" fill="${face}"/><circle cx="60" cy="80" r="4" fill="${ink}"/>
      ${eye(46, 50)}${eye(74, 50)}<path d="M40 64 q6 5 12 1 M80 64 q-6 5 -12 1" stroke="${el.main}" stroke-width="3" fill="none"/>`,
    tanuki: `
      <circle cx="34" cy="30" r="10" fill="${el.main}"/><circle cx="86" cy="30" r="10" fill="${el.main}"/>
      <ellipse cx="60" cy="54" rx="36" ry="30" fill="${face}"/>
      <path d="M60 10 q4 10 -4 14 q10 2 14 -6 q-8 -6 -10 -8Z" fill="#3f9e4d"/>
      ${eye(46, 52)}${eye(74, 52)}<ellipse cx="60" cy="66" rx="8" ry="6" fill="${el.soft}"/>
      <circle cx="60" cy="63" r="3" fill="${ink}"/><path d="M52 74 q8 5 16 0" stroke="${ink}" stroke-width="2.5" fill="none"/>`,
    kappa: `
      <ellipse cx="60" cy="54" rx="33" ry="29" fill="#bfe8a8"/>
      <ellipse cx="60" cy="28" rx="17" ry="7" fill="#7ec8e3" stroke="${el.main}" stroke-width="3"/>
      ${eye(46, 52)}${eye(74, 52)}
      <path d="M48 66 q12 8 24 0 l-4 8 q-8 4 -16 0Z" fill="#f2c14e"/>
      <circle cx="36" cy="64" r="5" fill="${el.soft}"/><circle cx="84" cy="64" r="5" fill="${el.soft}"/>`,
    tengu: `
      <ellipse cx="60" cy="52" rx="32" ry="30" fill="#f4a261"/>
      <path d="M34 30 q26 -18 52 0 l-4 -10 q-22 -10 -44 0Z" fill="${ink}"/>
      <rect x="55" y="52" width="10" height="26" rx="5" fill="#d94f30"/>
      ${eye(45, 48, 3.6)}${eye(75, 48, 3.6)}
      <path d="M38 40 l12 4 M82 40 l-12 4" stroke="${ink}" stroke-width="3"/>
      <path d="M50 84 q10 4 20 0" stroke="${ink}" stroke-width="2.5" fill="none"/>`,
    owl: `
      <ellipse cx="60" cy="54" rx="34" ry="31" fill="${el.soft}"/>
      <circle cx="46" cy="50" r="11" fill="#fff"/><circle cx="74" cy="50" r="11" fill="#fff"/>
      ${eye(46, 51, 4.5)}${eye(74, 51, 4.5)}
      <polygon points="60,66 53,58 67,58" fill="#f2c14e"/>
      <path d="M30 32 q8 -10 16 -6 M90 32 q-8 -10 -16 -6" stroke="${el.main}" stroke-width="4" fill="none"/>
      <path d="M42 78 q18 8 36 0" stroke="${el.main}" stroke-width="3" fill="none"/>`,
    cat: `
      <polygon points="30,36 36,14 52,30" fill="${el.main}"/><polygon points="90,36 84,14 68,30" fill="${el.main}"/>
      <ellipse cx="60" cy="55" rx="34" ry="28" fill="${face}"/>
      ${eye(46, 52)}${eye(74, 52)}
      <polygon points="60,64 55,58 65,58" fill="#e87a90"/>
      <path d="M28 60 h14 M30 68 l13 -3 M92 60 H78 M90 68 l-13 -3" stroke="${ink}" stroke-width="2"/>
      <circle cx="86" cy="76" r="6" fill="#f2c14e" stroke="#a87b12" stroke-width="2"/>`,
    frog: `
      <circle cx="40" cy="34" r="11" fill="#8fd47a"/><circle cx="80" cy="34" r="11" fill="#8fd47a"/>
      ${eye(40, 34, 4)}${eye(80, 34, 4)}
      <ellipse cx="60" cy="60" rx="36" ry="26" fill="#a8e063"/>
      <path d="M36 62 q24 14 48 0" stroke="${ink}" stroke-width="3" fill="none"/>
      <circle cx="34" cy="70" r="5" fill="#ffb3c1"/><circle cx="86" cy="70" r="5" fill="#ffb3c1"/>`,
    oni: `
      <polygon points="36,30 42,10 52,26" fill="#f2c14e"/><polygon points="84,30 78,10 68,26" fill="#f2c14e"/>
      <ellipse cx="60" cy="55" rx="33" ry="29" fill="#f28b82"/>
      ${eye(46, 50, 3.8)}${eye(74, 50, 3.8)}
      <path d="M38 42 l14 3 M82 42 l-14 3" stroke="${ink}" stroke-width="3"/>
      <path d="M44 70 q16 8 32 0" stroke="${ink}" stroke-width="3" fill="none"/>
      <polygon points="50,72 54,72 52,79" fill="#fff"/><polygon points="66,72 70,72 68,79" fill="#fff"/>`,
    rabbit: `
      <ellipse cx="46" cy="20" rx="7" ry="18" fill="${face}"/><ellipse cx="74" cy="20" rx="7" ry="18" fill="${face}"/>
      <ellipse cx="46" cy="21" rx="3" ry="12" fill="#ffb3c1"/><ellipse cx="74" cy="21" rx="3" ry="12" fill="#ffb3c1"/>
      <ellipse cx="60" cy="60" rx="31" ry="26" fill="${face}"/>
      ${eye(48, 58)}${eye(72, 58)}
      <polygon points="60,68 56,63 64,63" fill="#e87a90"/>
      <rect x="56" y="70" width="8" height="7" rx="2" fill="#fff" stroke="${ink}"/>`,
    lantern: `
      <ellipse cx="60" cy="52" rx="30" ry="34" fill="#ffe9a8" stroke="${el.main}" stroke-width="3"/>
      <path d="M38 30 q22 8 44 0 M34 52 h52 M38 74 q22 -8 44 0" stroke="${el.main}" stroke-width="2" fill="none"/>
      ${eye(50, 48)}${eye(70, 48)}
      <ellipse cx="60" cy="62" rx="6" ry="8" fill="${ink}"/>
      <path d="M60 86 q-4 8 2 12" stroke="${el.main}" stroke-width="3" fill="none"/>`,
    umbrella: `
      <path d="M22 44 a38 30 0 0 1 76 0 q-10 -7 -19 0 q-9 -7 -19 0 q-9 -7 -19 0 q-9 -7 -19 0Z" fill="${el.main}"/>
      <rect x="57" y="40" width="6" height="38" fill="#7a4a1e"/>
      ${eye(48, 58)}${eye(72, 58)}
      <path d="M50 70 q10 6 20 0" stroke="${ink}" stroke-width="2.5" fill="none"/>
      <path d="M60 78 q0 10 -8 10" stroke="#7a4a1e" stroke-width="4" fill="none"/>`,
  };
  const body = parts[kind] || parts.fox;
  return `<svg viewBox="14 4 92 92" role="img" aria-label="${kind} yokai">
    <rect width="120" height="96" fill="${el.soft}" opacity="0.35"/>
    <circle cx="60" cy="50" r="40" fill="#ffffff" opacity="0.35"/>
    ${body}
  </svg>`;
}

// Special effects, one per card. Text is what the card face shows.
export const EFFECT_TEXT = {
  burn: 'Burn: foe takes 2 at next round start',
  heal: 'Heal: restore 3 HP',
  shield: 'Shield: block 3 of the next hit',
  draw: 'Draw: take an extra card',
  drain: 'Drain: steal 2 HP from foe',
};

// The 16-card pool: four per element, cheap and heavy cards mixed so hands hold real choices.
export const CARD_POOL = [
  { id: 'ember-fox',     name: 'Ember Fox',        element: 'fire',  cost: 1, atk: 3, def: 1, effect: 'burn',   art: 'fox' },
  { id: 'cinder-cat',    name: 'Cinder Cat',       element: 'fire',  cost: 1, atk: 2, def: 2, effect: 'draw',   art: 'cat' },
  { id: 'lantern-oni',   name: 'Lantern Oni',      element: 'fire',  cost: 2, atk: 4, def: 2, effect: 'shield', art: 'oni' },
  { id: 'blaze-tengu',   name: 'Blaze Tengu',      element: 'fire',  cost: 3, atk: 6, def: 1, effect: 'burn',   art: 'tengu' },
  { id: 'pond-kappa',    name: 'Pond Kappa',       element: 'water', cost: 1, atk: 2, def: 3, effect: 'heal',   art: 'kappa' },
  { id: 'mist-frog',     name: 'Mist Frog',        element: 'water', cost: 1, atk: 3, def: 1, effect: 'drain',  art: 'frog' },
  { id: 'river-tanuki',  name: 'River Tanuki',     element: 'water', cost: 2, atk: 3, def: 3, effect: 'shield', art: 'tanuki' },
  { id: 'rain-umbrella', name: 'Rain Umbrella',    element: 'water', cost: 3, atk: 5, def: 2, effect: 'draw',   art: 'umbrella' },
  { id: 'moss-owl',      name: 'Moss Owl',         element: 'leaf',  cost: 1, atk: 2, def: 2, effect: 'draw',   art: 'owl' },
  { id: 'bamboo-rabbit', name: 'Bamboo Rabbit',    element: 'leaf',  cost: 2, atk: 4, def: 1, effect: 'drain',  art: 'rabbit' },
  { id: 'grove-tanuki',  name: 'Grove Tanuki',     element: 'leaf',  cost: 2, atk: 3, def: 4, effect: 'shield', art: 'tanuki' },
  { id: 'fern-fox',      name: 'Fern Fox',         element: 'leaf',  cost: 3, atk: 5, def: 3, effect: 'heal',   art: 'fox' },
  { id: 'paper-lantern', name: 'Paper Lantern',    element: 'moon',  cost: 1, atk: 2, def: 1, effect: 'drain',  art: 'lantern' },
  { id: 'moon-rabbit',   name: 'Moon Rabbit',      element: 'moon',  cost: 2, atk: 3, def: 2, effect: 'heal',   art: 'rabbit' },
  { id: 'night-owl',     name: 'Night Owl',        element: 'moon',  cost: 2, atk: 4, def: 2, effect: 'draw',   art: 'owl' },
  { id: 'crescent-cat',  name: 'Crescent Cat',     element: 'moon',  cost: 3, atk: 6, def: 2, effect: 'burn',   art: 'cat' },
];
