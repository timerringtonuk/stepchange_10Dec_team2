// Roomwise: content and constants. All imagery is rendered by our own engine (see scripts/export-rw-images.mjs).

export const STYLES = [
  { id: 'scandinavian', theme: 'scandinavian', name: 'Scandinavian', adj: 'Warm', traits: 'natural textures, warm neutrals and light woods', blurb: 'Light wood, cosy, functional' },
  { id: 'japandi', theme: 'japandi', name: 'Japandi', adj: 'Calm', traits: 'quiet simplicity, low profiles and natural materials', blurb: 'Japanese calm meets Scandinavian warmth' },
  { id: 'minimalist', theme: 'minimalist', name: 'Modern Minimalist', adj: 'Pared-back', traits: 'clean lines, restraint and plenty of breathing space', blurb: 'Uncluttered, serene, essential' },
  { id: 'contemporary', theme: 'modern', name: 'Contemporary', adj: 'Sleek', traits: 'confident shapes, a neutral base and crisp accents', blurb: 'Clean lines with bold accents' },
  { id: 'mid-century', theme: 'mid-century', name: 'Mid-Century Modern', adj: 'Retro', traits: 'warm walnut, tapered shapes and a pop of colour', blurb: 'Warm woods, retro shapes' },
  { id: 'industrial', theme: 'industrial', name: 'Industrial', adj: 'Bold', traits: 'raw textures, dark metal and aged leather', blurb: 'Brick, metal, raw finishes' },
  { id: 'bohemian', theme: 'bohemian', name: 'Bohemian', adj: 'Layered', traits: 'rich patterns, plants and handmade textures', blurb: 'Layered, colourful, relaxed' },
  { id: 'traditional', theme: 'traditional', name: 'Traditional', adj: 'Timeless', traits: 'classic silhouettes, rich wood and deep colour', blurb: 'Classic shapes, rich colour' },
  { id: 'luxury', theme: 'luxury', name: 'Modern Luxury', adj: 'Refined', traits: 'premium materials, soft cream tones and gold accents', blurb: 'Marble, brass, bespoke pieces' },
  { id: 'coastal', theme: 'coastal', name: 'Coastal', adj: 'Fresh', traits: 'airy whites, soft blues and relaxed textures', blurb: 'Airy, bright, sea-washed' },
];
export const styleById = id => STYLES.find(s => s.id === id);

export const ROOMS = [
  { id: 'living_room', name: 'Living room', icon: 'sofa', img: 'rooms/living_room.jpg', label: 'living room' },
  { id: 'bedroom', name: 'Bedroom', icon: 'bed', img: 'rooms/bedroom.jpg', label: 'bedroom' },
  { id: 'dining_room', name: 'Dining room', icon: 'dining', img: 'rooms/dining_room.jpg', label: 'dining room' },
  { id: 'office', name: 'Home office', icon: 'laptop', img: 'rooms/office.jpg', label: 'home office' },
  { id: 'kitchen', name: 'Kitchen', icon: 'kitchen', soon: true, label: 'kitchen' },
  { id: 'bathroom', name: 'Bathroom', icon: 'bath', soon: true, label: 'bathroom' },
  { id: 'other', name: 'Other', icon: 'dots', img: 'rooms/other.jpg', label: 'room' },
];
export const roomById = id => ROOMS.find(r => r.id === id);

export const WHO = [
  { id: 'student', name: 'Student', icon: 'student', desc: 'Compact, flexible and kind to the budget', personas: ['student'], reqs: [] },
  { id: 'renting', name: 'Renting', icon: 'key', desc: 'Make a rented place feel like home', personas: ['young_pro'], reqs: ['rental'] },
  { id: 'first_home', name: 'First-time homeowner', icon: 'home', desc: 'Furnish a new place with confidence', personas: ['couple'], reqs: [] },
  { id: 'family', name: 'Family home', icon: 'family', desc: 'Durable, practical and welcoming', personas: ['family_young'], reqs: ['child'] },
  { id: 'luxury', name: 'Luxury homeowner', icon: 'diamond', desc: 'Bespoke, designer and exclusive', personas: [], reqs: [] },
  { id: 'other', name: 'Other', icon: 'sparkle', desc: 'Something a little different', personas: [], reqs: [] },
];

export const BUDGET_PRESETS = [
  { label: 'Under £1,000', value: 750, min: 0, max: 999 },
  { label: '£1,000–£5,000', value: 2500, min: 1000, max: 4999 },
  { label: '£5,000–£20,000', value: 10000, min: 5000, max: 19999 },
  { label: '£20,000–£50,000', value: 35000, min: 20000, max: 49999 },
  { label: '£50,000+', value: 75000, min: 50000, max: Infinity },
];
export const BUDGET_MIN = 250, BUDGET_TOP = 150000, DESIGNER_FROM = 8000;
const LN = Math.log(BUDGET_TOP / BUDGET_MIN);
export function budgetFromSlider(t) {            // t in 0..1000, logarithmic
  const v = BUDGET_MIN * Math.exp(LN * (t / 1000));
  const step = v < 1000 ? 50 : v < 5000 ? 100 : v < 20000 ? 500 : 1000;
  return Math.min(BUDGET_TOP, Math.max(BUDGET_MIN, Math.round(v / step) * step));
}
export const sliderFromBudget = v => Math.round(1000 * Math.log(Math.max(BUDGET_MIN, v) / BUDGET_MIN) / LN);
export const budgetTier = v => v < 1000 ? 'Essentials' : v < 5000 ? 'Comfortable' : v < 20000 ? 'Premium' : 'Luxury';
export const collectionFor = v => (v >= DESIGNER_FROM ? 'designer' : 'highstreet');

export const SIZES = [
  { id: 'small', name: 'Small', hint: 'Under 12 m²', dims: [3.2, 3.6] },
  { id: 'medium', name: 'Medium', hint: '12–20 m²', dims: [4, 4.6] },
  { id: 'large', name: 'Large', hint: '20–30 m²', dims: [4.8, 5.8] },
  { id: 'xl', name: 'Very large', hint: '30 m² +', dims: [6, 7.5] },
];
export const SHAPES = [
  { id: 'rectangle', name: 'Rectangle', dimsFactor: 1 },
  { id: 'square', name: 'Square' },
  { id: 'long', name: 'Long and narrow' },
  { id: 'lshape', name: 'L-shaped', note: 'Planned as a rectangle for now' },
  { id: 'open', name: 'Open-plan', note: 'Planned as one rectangle for now' },
];
export const KEEP_BY_ROOM = {
  living_room: [['sofa', 'Sofa'], ['armchair', 'Armchair'], ['coffee_table', 'Coffee table'], ['rug', 'Rug'], ['tv_unit', 'TV unit'], ['bookcase', 'Bookcase']],
  bedroom: [['bed', 'Bed'], ['wardrobe', 'Wardrobe'], ['dresser', 'Chest of drawers'], ['nightstand', 'Bedside tables'], ['rug', 'Rug']],
  dining_room: [['dining_table', 'Dining table'], ['dining_chair', 'Chairs'], ['sideboard', 'Sideboard'], ['rug', 'Rug']],
  office: [['desk', 'Desk'], ['office_chair', 'Desk chair'], ['bookcase', 'Bookcase'], ['rug', 'Rug']],
  other: [['sofa', 'Sofa'], ['armchair', 'Armchair'], ['rug', 'Rug'], ['bookcase', 'Bookcase']],
};
export const REQ_CHIPS = [['pet', 'Pet-friendly'], ['child', 'Child-friendly'], ['rental', 'Rental-friendly'], ['storage', 'Small-space storage'], ['accessible', 'Accessible design']];

export const CAT = {
  sofa: 'Sofa', armchair: 'Armchair', coffee_table: 'Coffee table', side_table: 'Side table', tv_unit: 'Media unit', bookcase: 'Bookcase',
  dresser: 'Chest of drawers', nightstand: 'Bedside table', bed: 'Bed', desk: 'Desk', dining_table: 'Dining table', dining_chair: 'Dining chair',
  office_chair: 'Desk chair', sideboard: 'Sideboard', console_table: 'Console table', wardrobe: 'Wardrobe', pouffe: 'Pouffe',
  floor_lamp: 'Floor lamp', table_lamp: 'Table lamp', pendant_lamp: 'Pendant light', rug: 'Rug', curtains: 'Curtains', cushion: 'Cushion',
  mirror: 'Mirror', wall_art: 'Wall art', plant: 'Plant',
};

export const PROFILES = {
  sophie: {
    key: 'sophie', name: 'Sophie', age: 27, tag: 'Budget-conscious renter', blurb: 'Small rented flat · £500–£1,500',
    ob: { who: 'renting', budget: 1000, styles: ['scandinavian', 'japandi'], room: 'living_room', size: 'small', shape: 'rectangle', keep: [], reqs: ['rental', 'storage'], dims: { l: '4.2', w: '3.4', h: '2.5', unit: 'm' } },
    hero: 'hero/welcome.jpg',
  },
  james: {
    key: 'james', name: 'James', age: 45, tag: 'Luxury homeowner', blurb: 'Bespoke interiors · £50,000–£150,000+',
    ob: { who: 'luxury', budget: 75000, styles: ['luxury', 'contemporary'], room: 'living_room', size: 'xl', shape: 'rectangle', keep: [], reqs: [], dims: { l: '7.8', w: '6.2', h: '3', unit: 'm' } },
    hero: 'hero/welcome-luxury.jpg',
  },
};

// Inspiration feed (Explore): image, tags
export const INSPO = [
  { id: 'i1', img: 'styles/scandinavian.jpg', title: 'Soft Scandinavian living', style: 'scandinavian', room: 'living_room' },
  { id: 'i2', img: 'explore/bedroom-luxury.jpg', title: 'Layered luxury bedroom', style: 'luxury', room: 'bedroom', land: true },
  { id: 'i3', img: 'styles/mid-century.jpg', title: 'Teal and walnut', style: 'mid-century', room: 'living_room' },
  { id: 'i4', img: 'explore/dining-traditional.jpg', title: 'Classic dining', style: 'traditional', room: 'dining_room', land: true },
  { id: 'i5', img: 'styles/japandi.jpg', title: 'Quiet Japandi', style: 'japandi', room: 'living_room' },
  { id: 'i6', img: 'explore/office-scandinavian.jpg', title: 'Bright home office', style: 'scandinavian', room: 'office', land: true },
  { id: 'i7', img: 'styles/industrial.jpg', title: 'Brick and leather', style: 'industrial', room: 'living_room' },
  { id: 'i8', img: 'explore/bedroom-coastal.jpg', title: 'Coastal calm', style: 'coastal', room: 'bedroom' },
  { id: 'i9', img: 'explore/living-japandi.jpg', title: 'Low and natural', style: 'japandi', room: 'living_room', land: true },
  { id: 'i10', img: 'styles/luxury.jpg', title: 'Marble and gold', style: 'luxury', room: 'living_room' },
  { id: 'i11', img: 'explore/dining-luxury.jpg', title: 'Evening dining', style: 'luxury', room: 'dining_room' },
  { id: 'i12', img: 'styles/bohemian.jpg', title: 'Boho layers', style: 'bohemian', room: 'living_room' },
  { id: 'i13', img: 'explore/office-mid-century.jpg', title: 'Mid-century study', style: 'mid-century', room: 'office', land: true },
  { id: 'i14', img: 'explore/bedroom-scandinavian.jpg', title: 'Restful bedroom', style: 'scandinavian', room: 'bedroom' },
  { id: 'i15', img: 'styles/coastal.jpg', title: 'Sea-washed living', style: 'coastal', room: 'living_room' },
  { id: 'i16', img: 'explore/office-minimalist.jpg', title: 'Minimal workspace', style: 'minimalist', room: 'office' },
  { id: 'i17', img: 'explore/bedroom-bohemian.jpg', title: 'Boho bedroom', style: 'bohemian', room: 'bedroom', land: true },
  { id: 'i18', img: 'explore/dining-scandinavian.jpg', title: 'Light dining', style: 'scandinavian', room: 'dining_room' },
];

// ---- product helpers: colour and material families (derived from the product name) ----
const COLOUR_FAMILIES = [
  ['White & cream', ['white', 'ivory', 'cream', 'off-white', 'alabaster']],
  ['Black & charcoal', ['black', 'ebony', 'anthracite', 'charcoal', 'onyx']],
  ['Grey', ['grey', 'gray', 'smoke', 'stone', 'silver']],
  ['Beige & sand', ['beige', 'sand', 'taupe', 'natural', 'linen', 'champagne', 'travertine']],
  ['Wood & brown', ['walnut', 'oak', 'birch', 'beech', 'pine', 'ash', 'bamboo', 'brown', 'cognac', 'mahogany', 'wood', 'fumed']],
  ['Green', ['green', 'emerald', 'sage', 'olive']],
  ['Blue', ['blue', 'navy', 'turquoise']],
  ['Warm accent', ['red', 'terracotta', 'pink', 'blush', 'orange', 'yellow', 'multicolour']],
  ['Metallic', ['gold', 'brass', 'bronze', 'chrome']],
];
const MATERIAL_FAMILIES = [
  ['Wood', ['oak', 'walnut', 'birch', 'pine', 'ash', 'beech', 'bamboo', 'wood', 'veneer', 'mahogany']],
  ['Metal', ['steel', 'metal', 'brass', 'chrome', 'bronze', 'aluminium']],
  ['Stone & marble', ['marble', 'travertine', 'stone', 'alabaster']],
  ['Glass', ['glass']],
  ['Leather', ['leather']],
  ['Fabric', ['velvet', 'boucle', 'bouclé', 'linen', 'cotton', 'polyester', 'fabric', 'wool', 'silk', 'cashmere', 'upholster']],
  ['Natural fibre', ['rattan', 'paper', 'jute', 'seagrass', 'wicker']],
];
const words = p => (p.name || '').toLowerCase().split(' ').slice(1).join(' ');
export function colourOf(p) {
  const t = words(p);
  for (const [fam, ws] of COLOUR_FAMILIES) if (ws.some(w => t.includes(w))) return fam;
  return 'Mixed';
}
export function materialOf(p) {
  const t = words(p) + ' ' + (p.description || '').toLowerCase();
  for (const [fam, ws] of MATERIAL_FAMILIES) if (ws.some(w => t.includes(w))) return fam;
  return 'Mixed';
}

// nearest named colour for the palette tab
const NAMED = [['Warm white', '#F4EFE6'], ['Ivory', '#EFE8D8'], ['Cream', '#ECE3CF'], ['Soft grey', '#BDBDBB'], ['Stone', '#BFB8AA'], ['Charcoal', '#3B3E42'], ['Black', '#2A2A2A'],
  ['Sand', '#D8C8A8'], ['Oak', '#C19A6B'], ['Light oak', '#E0CDA6'], ['Walnut', '#6B4A32'], ['Chestnut', '#8A5A37'], ['Terracotta', '#C56E4E'], ['Rust', '#B8651B'],
  ['Mustard', '#D9A441'], ['Sage', '#8A9A7E'], ['Olive', '#5B6B4F'], ['Forest', '#2F6B57'], ['Teal', '#2F6F73'], ['Dusty blue', '#8CA3B0'], ['Sky blue', '#7FA8BF'],
  ['Navy', '#2F3F5F'], ['Burgundy', '#6B2F35'], ['Blush', '#E0B8B0'], ['Rose', '#D98AA5'], ['Gold', '#C9A24A'], ['Brass', '#B89A4A'], ['Taupe', '#A89580']];
const rgb = h => { if (h.length === 4) h = '#' + [...h.slice(1)].map(c => c + c).join(''); return [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); };
export function nameColour(hex) {
  const [r, g, b] = rgb(hex); let best = NAMED[0], bd = 1e9;
  for (const n of NAMED) { const [R, G, B] = rgb(n[1]); const d = (r - R) ** 2 + (g - G) ** 2 + (b - B) ** 2; if (d < bd) { bd = d; best = n; } }
  return best[0];
}
