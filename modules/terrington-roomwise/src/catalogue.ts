import type { Category, Product } from './types'

// SAMPLE DATA ONLY. Retailers, prices and links are fictional placeholders for the prototype.
// A real build would read licensed retailer feeds (see PRD section 11).

const CHECKED = '2026-12-10'

function p(
  id: string,
  category: Category,
  title: string,
  retailer: string,
  price: number,
  w: number | null,
  d: number | null,
  styles: string[],
  colour: string,
): Product {
  return {
    id,
    category,
    title,
    retailer,
    price,
    w,
    d,
    styles,
    colour,
    checkedAt: CHECKED,
    url: `https://example.com/sample/${id}`,
    sample: true,
  }
}

export const CATALOGUE: Product[] = [
  p('s1', 'sofa', 'Nordby 2-seat sofa', 'Sample Home', 449, 1.6, 0.85, ['scandi', 'japandi'], 'grey'),
  p('s2', 'sofa', 'Oslo 3-seat sofa', 'Demo Living', 699, 2.1, 0.9, ['scandi', 'modern'], 'cream'),
  p('s3', 'sofa', 'Moss 3-seat velvet sofa', 'Mockhouse', 799, 2.0, 0.95, ['boho', 'midcentury'], 'green'),
  p('s4', 'sofa', 'Loft leather sofa', 'Sample Home', 899, 2.2, 0.95, ['industrial', 'modern'], 'black'),
  p('s5', 'sofa', 'Cloud corner sofa', 'Demo Living', 999, null, null, ['modern'], 'grey'),
  p('a1', 'armchair', 'Birch armchair', 'Mockhouse', 219, 0.7, 0.75, ['scandi', 'japandi'], 'wood'),
  p('a2', 'armchair', 'Rust accent chair', 'Sample Home', 249, 0.75, 0.8, ['boho', 'midcentury'], 'terracotta'),
  p('a3', 'armchair', 'Slate armchair', 'Demo Living', 199, 0.72, 0.78, ['modern', 'industrial'], 'grey'),
  p('c1', 'coffee-table', 'Oak round coffee table', 'Mockhouse', 119, 0.8, 0.8, ['scandi', 'japandi'], 'wood'),
  p('c2', 'coffee-table', 'Walnut coffee table', 'Sample Home', 149, 1.0, 0.55, ['midcentury'], 'wood'),
  p('c3', 'coffee-table', 'Black steel coffee table', 'Demo Living', 99, 1.1, 0.6, ['industrial', 'modern'], 'black'),
  p('c4', 'coffee-table', 'Rattan coffee table', 'Mockhouse', 129, 0.9, 0.9, ['boho'], 'wood'),
  p('r1', 'rug', 'Cream wool-blend rug 160x230', 'Sample Home', 129, 1.6, 2.3, ['scandi', 'japandi'], 'cream'),
  p('r2', 'rug', 'Terracotta kilim rug 160x230', 'Mockhouse', 139, 1.6, 2.3, ['boho', 'midcentury'], 'terracotta'),
  p('r3', 'rug', 'Grey geometric rug 120x170', 'Demo Living', 79, 1.2, 1.7, ['modern', 'industrial'], 'grey'),
  p('r4', 'rug', 'Sage woven rug 200x290', 'Sample Home', 189, 2.0, 2.9, ['japandi', 'boho'], 'green'),
  p('t1', 'tv-unit', 'Pine TV unit 120', 'Demo Living', 129, 1.2, 0.4, ['scandi', 'japandi'], 'wood'),
  p('t2', 'tv-unit', 'Black TV stand 140', 'Mockhouse', 149, 1.4, 0.4, ['modern', 'industrial'], 'black'),
  p('h1', 'shelf', 'Ladder bookcase', 'Sample Home', 89, 0.6, 0.35, ['scandi', 'boho'], 'wood'),
  p('h2', 'shelf', 'Cube storage unit', 'Demo Living', 139, 1.5, 0.38, ['modern'], 'white'),
  p('l1', 'lamp', 'Arc floor lamp', 'Mockhouse', 59, 0.35, 0.35, ['modern', 'midcentury'], 'black'),
  p('l2', 'lamp', 'Paper floor lamp', 'Sample Home', 39, 0.4, 0.4, ['japandi', 'scandi'], 'cream'),
]

export const STYLES: { id: string; name: string; blurb: string }[] = [
  { id: 'scandi', name: 'Scandinavian', blurb: 'Light, airy, pale woods' },
  { id: 'modern', name: 'Modern', blurb: 'Clean lines, restrained palette' },
  { id: 'japandi', name: 'Japandi', blurb: 'Calm minimalism, natural textures' },
  { id: 'industrial', name: 'Industrial', blurb: 'Raw materials, darker tones' },
  { id: 'boho', name: 'Boho', blurb: 'Warm, layered, earthy' },
  { id: 'midcentury', name: 'Mid-century', blurb: 'Warm woods, retro shapes' },
]

export const COLOUR_HEX: Record<string, string> = {
  green: '#556B5B',
  blue: '#8CA3B0',
  terracotta: '#C56E4E',
  grey: '#9A9A9A',
  cream: '#EFE8DE',
  black: '#2F2F2F',
  wood: '#A98F78',
  white: '#F4F2EE',
}

// APPROXIMATE typical heights in metres, used only by the 3D view. The sample catalogue has no height data;
// a real product feed should supply it per product.
export const CATEGORY_HEIGHT: Record<Category, number> = {
  sofa: 0.85,
  armchair: 0.85,
  'coffee-table': 0.42,
  rug: 0.02,
  'tv-unit': 0.5,
  shelf: 1.4,
  lamp: 1.5,
}

export const CATEGORY_LABEL: Record<Category, string> = {
  sofa: 'Sofa',
  armchair: 'Armchair',
  'coffee-table': 'Coffee table',
  rug: 'Rug',
  'tv-unit': 'TV unit',
  shelf: 'Shelving',
  lamp: 'Floor lamp',
}
