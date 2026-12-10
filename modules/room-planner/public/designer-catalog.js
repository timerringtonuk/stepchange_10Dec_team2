// ILLUSTRATIVE designer collection for the luxury persona. Brands, products and prices are fictional:
// no real retailer is involved and the links go nowhere. Product images are rendered by the app's 3D engine.
// Shape matches data/catalog.json so the same recommendation engine can use either.

const BRANDS = ['Maison Aldous', 'Atelier Verre', 'Studio Hartwell', 'Casa Lumen', 'Nord & Vale', 'Orso Interiors'];
let n = 0;
// d(category, name, brand#, price, widthCm, depthCm, heightCm, description, colours[], materials[])
// Names start with a collection name (not a colour) and include colour/material words that the 3D engine uses to colour the model.
const d = (category, name, brand, price, w, dp, h, description, colours = [], materials = []) => ({
  id: `d-${String(++n).padStart(3, '0')}`, name, retailer: BRANDS[brand], url: '#illustrative', imageUrl: null,
  price, currency: 'GBP', category, widthCm: w, depthCm: dp, heightCm: h, description, colours, materials, illustrative: true,
});

export const DESIGNER_CATALOG = [
  // sofas
  d('sofa', 'Aldous designer modular sofa, ivory boucle', 0, 12500, 320, 112, 78, 'A generous five-piece modular sofa in textured ivory bouclé, made to order and configurable to the room.', ['Ivory', 'Stone', 'Champagne'], ['Bouclé', 'Kiln-dried hardwood frame']),
  d('sofa', 'Verona curved sofa, champagne velvet', 0, 9800, 280, 105, 76, 'A softly curved three-seat sofa in hand-finished velvet with a plinth base.', ['Champagne', 'Emerald', 'Blush'], ['Cotton velvet', 'Solid ash frame']),
  d('sofa', 'Hartwell chesterfield, emerald velvet', 5, 7400, 232, 96, 78, 'A modern take on the chesterfield, deep-buttoned in emerald velvet with brass-capped feet.', ['Emerald', 'Navy'], ['Velvet', 'Brass']),
  d('sofa', 'Soane three-seat sofa, stone linen', 5, 6200, 222, 98, 80, 'Feather-filled seat cushions in washed Belgian linen on a walnut plinth.', ['Stone', 'Sand'], ['Belgian linen', 'Walnut']),
  // armchairs
  d('armchair', 'Atelier bespoke accent chair, cognac leather', 1, 7800, 85, 88, 82, 'Hand-stitched aniline leather over a sculpted beech frame. Made to order in your choice of hide.', ['Cognac', 'Ebony', 'Ivory'], ['Aniline leather', 'Beech']),
  d('armchair', 'Lune sculptural armchair, ivory boucle', 3, 4950, 90, 92, 76, 'A sculptural, enveloping armchair in curly ivory bouclé.', ['Ivory', 'Stone'], ['Bouclé']),
  d('armchair', 'Pallas swivel chair, navy velvet', 3, 3600, 78, 80, 82, 'A swivelling tub chair in deep navy velvet with a brass base.', ['Navy', 'Emerald'], ['Velvet', 'Brass']),
  // tables
  d('coffee_table', 'Hartwell sculptural marble coffee table, white marble', 2, 4800, 130, 75, 38, 'Carved from a single block of honed white marble on a bronze base.', ['White', 'Smoke'], ['Carrara marble', 'Bronze']),
  d('coffee_table', 'Travertine drum coffee table, travertine', 2, 3900, 100, 100, 35, 'A solid travertine drum with a softly honed finish.', ['Travertine'], ['Travertine']),
  d('coffee_table', 'Verre brass and glass coffee table, brass', 1, 2850, 110, 60, 40, 'Smoked glass top on a hand-finished brass frame.', ['Brass'], ['Brass', 'Smoked glass']),
  d('side_table', 'Onyx side table, smoke marble', 2, 1900, 45, 45, 55, 'A smoke marble drum with a polished edge.', ['Smoke'], ['Marble']),
  d('side_table', 'Lumen brass drum side table, brass', 2, 1350, 42, 42, 52, 'A hand-spun brass drum side table with a satin finish.', ['Brass'], ['Brass']),
  d('console_table', 'Verre brass and marble console, brass', 1, 3200, 130, 35, 85, 'A slim brass console with a honed marble top.', ['Brass', 'White'], ['Brass', 'Marble']),
  // storage and media
  d('tv_unit', 'Nord fumed oak media cabinet, fumed oak', 4, 5600, 200, 45, 55, 'Cabinet in fumed oak with fluted doors and concealed cable management.', ['Fumed oak'], ['Fumed oak']),
  d('tv_unit', 'Hartwell walnut media console, walnut', 2, 4300, 180, 45, 50, 'A low walnut console with brass-edged drawers.', ['Walnut'], ['Walnut', 'Brass']),
  d('bookcase', 'Hartwell walnut library shelving unit, walnut', 2, 6900, 120, 38, 210, 'Floor-to-ceiling library shelving in book-matched walnut with integrated lighting.', ['Walnut'], ['Walnut']),
  d('bookcase', 'Orso ebony and brass etagere, ebony', 5, 3800, 90, 35, 190, 'An open ebony-stained etagere with brass uprights.', ['Ebony'], ['Ash', 'Brass']),
  d('sideboard', 'Nord fumed oak sideboard, fumed oak', 4, 5900, 200, 50, 80, 'A four-door sideboard in fumed oak with a leather-wrapped handle.', ['Fumed oak'], ['Fumed oak', 'Leather']),
  d('sideboard', 'Casa travertine and bronze credenza, travertine', 3, 8400, 220, 48, 82, 'A monolithic travertine credenza with bronze inlay.', ['Travertine', 'Bronze'], ['Travertine', 'Bronze']),
  // bedroom
  d('bed', 'Atelier upholstered bed, ivory linen (king)', 1, 8900, 190, 225, 120, 'A tall, softly padded headboard in ivory linen. King size; made to order.', ['Ivory', 'Stone'], ['Linen', 'Oak']),
  d('bed', 'Verdant velvet bed, emerald velvet (king)', 0, 7200, 195, 225, 118, 'A channelled emerald velvet headboard on a solid oak base.', ['Emerald', 'Navy'], ['Velvet', 'Oak']),
  d('nightstand', 'Lumen marble and brass bedside table, marble', 2, 1450, 50, 40, 52, 'A marble-topped bedside table with a brass drawer front.', ['White', 'Brass'], ['Marble', 'Brass']),
  d('dresser', 'Hartwell walnut chest of drawers, walnut', 2, 4600, 140, 50, 90, 'Six dovetailed drawers in figured walnut.', ['Walnut'], ['Walnut']),
  d('wardrobe', 'Orso bespoke walnut wardrobe, walnut', 5, 11500, 200, 62, 240, 'A fitted-look wardrobe in walnut with a lit interior, made to measure.', ['Walnut'], ['Walnut', 'Brass']),
  d('pouffe', 'Aldous boucle pouffe, ivory', 0, 850, 70, 70, 40, 'A round ivory bouclé pouffe.', ['Ivory'], ['Bouclé']),
  // dining and office
  d('dining_table', 'Casa travertine dining table, travertine (240cm)', 3, 9600, 240, 110, 75, 'Seats ten. A solid travertine top on twin plinths.', ['Travertine'], ['Travertine']),
  d('dining_table', 'Nord fumed oak dining table, fumed oak (220cm)', 4, 6800, 220, 100, 75, 'Seats eight. Fumed oak with a hand-rubbed oil finish.', ['Fumed oak'], ['Fumed oak']),
  d('dining_chair', 'Aldous velvet dining chair, emerald velvet', 0, 690, 52, 58, 88, 'A curved-back dining chair in emerald velvet.', ['Emerald', 'Stone'], ['Velvet', 'Ash']),
  d('dining_chair', 'Atelier leather dining chair, cognac leather', 1, 820, 52, 58, 88, 'Saddle-stitched cognac leather on a slim brass-capped frame.', ['Cognac'], ['Leather', 'Brass']),
  d('desk', 'Hartwell walnut partner desk, walnut', 2, 5400, 180, 85, 76, 'A partner desk in walnut with leather inlay and concealed charging.', ['Walnut'], ['Walnut', 'Leather']),
  d('office_chair', 'Atelier leather desk chair, cognac leather', 1, 2100, 62, 62, 98, 'A swivelling desk chair in cognac leather with a polished chrome base.', ['Cognac'], ['Leather', 'Chrome']),
  // lighting
  d('pendant_lamp', 'Verre statement chandelier, brass', 1, 6500, 80, 80, 45, 'A hand-blown glass and brass chandelier with six lit globes.', ['Brass'], ['Brass', 'Blown glass']),
  d('pendant_lamp', 'Lumen sphere pendant, smoke glass', 3, 2800, 50, 50, 45, 'A single oversized sphere in smoked blown glass.', ['Smoke'], ['Blown glass']),
  d('floor_lamp', 'Lumen brass arc floor lamp, brass', 3, 2950, 40, 40, 200, 'A sweeping arc floor lamp in brushed brass on a marble base.', ['Brass'], ['Brass', 'Marble']),
  d('floor_lamp', 'Orso alabaster floor lamp, ivory alabaster', 5, 2200, 38, 38, 165, 'A glowing alabaster column on a bronze base.', ['Ivory'], ['Alabaster', 'Bronze']),
  d('table_lamp', 'Orso alabaster table lamp, ivory', 5, 780, 30, 30, 55, 'A carved alabaster table lamp with a linen shade.', ['Ivory'], ['Alabaster', 'Linen']),
  d('table_lamp', 'Lumen brass table lamp, brass', 3, 640, 28, 28, 52, 'A hand-turned brass lamp with a pleated silk shade.', ['Brass'], ['Brass', 'Silk']),
  // soft furnishings and decor
  d('rug', 'Casa handwoven silk rug, ivory silk', 3, 9200, 300, 400, 1, 'A hand-knotted silk rug in ivory, made over eight months.', ['Ivory', 'Sand'], ['Silk']),
  d('rug', 'Casa hand-knotted wool rug, sand wool', 3, 5400, 250, 350, 1, 'A thick hand-knotted wool rug in a soft sand tone.', ['Sand', 'Stone'], ['Wool']),
  d('curtains', 'Nord Belgian linen curtains, stone linen', 4, 580, 150, 4, 270, 'Pencil-pleat curtains in heavy Belgian linen, interlined. Price is per panel.', ['Stone', 'Ivory', 'Sand'], ['Belgian linen']),
  d('cushion', 'Maison silk velvet cushion, champagne', 0, 180, 50, 50, 14, 'A silk velvet cushion with a feather inner.', ['Champagne', 'Emerald', 'Blush'], ['Silk velvet']),
  d('cushion', 'Maison cashmere cushion, ivory', 0, 220, 50, 50, 14, 'A cashmere cushion in ivory with a feather inner.', ['Ivory', 'Stone'], ['Cashmere']),
  d('mirror', 'Verre gilded floor mirror, gold', 1, 3400, 90, 4, 200, 'A tall, softly arched mirror in a hand-gilded frame.', ['Gold'], ['Gilded wood', 'Mirror glass']),
  d('mirror', 'Verre round brass mirror, brass', 1, 1650, 100, 4, 100, 'A slim round mirror in brushed brass.', ['Brass'], ['Brass', 'Mirror glass']),
  d('wall_art', 'Original abstract canvas, ivory and gold', 5, 2400, 120, 4, 90, 'An original abstract oil on canvas by a UK artist, framed in oak. Illustrative listing.', ['Ivory', 'Gold'], ['Oil on canvas', 'Oak frame']),
  d('wall_art', 'Limited-edition print, framed', 5, 850, 70, 3, 90, 'A limited-edition giclée print (edition of 50) in a bronze frame.', ['Ivory', 'Bronze'], ['Giclée print']),
  d('plant', 'Orso olive tree in stone planter, stone', 5, 690, 60, 60, 180, 'A mature olive tree in a hand-finished stone planter.', ['Green', 'Stone'], ['Stone']),
];
