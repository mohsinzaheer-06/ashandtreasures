import type {
  DiscountCode,
  Order,
  Product,
  SampleReview,
  StoreSettings,
} from '../types';

export const IMG = {
  hero: '/src/assets/images/hero_gemstone_atelier_1794915707350.jpg',
  lapisBracelet: '/src/assets/images/product_lapis_bracelet_1794915708009.jpg',
  lapisBraceletWrist: '/src/assets/images/lapis_bracelet_wrist_1795001512617.jpg',
  lapisBraceletClasp: '/src/assets/images/lapis_bracelet_clasp_1795001514907.jpg',
  jadeNecklace: '/src/assets/images/product_jade_necklace_1794915707752.jpg',
  jadeNecklaceWorn: '/src/assets/images/jade_necklace_worn_1795001517606.jpg',
  jadeNecklaceDetail: '/src/assets/images/jade_necklace_detail_1795001518346.jpg',
  k2Pendant: '/src/assets/images/product_k2_jasper_pendant_1794915708841.jpg',
  k2PendantWorn: '/src/assets/images/k2_pendant_worn_1795001516832.jpg',
  k2PendantDetail: '/src/assets/images/k2_pendant_detail_1795001517776.jpg',
  chalcedonyEarrings: '/src/assets/images/product_chalcedony_earrings_1794915709065.jpg',
  chalcedonyEarringsWorn: '/src/assets/images/chalcedony_earrings_worn_1795001520340.jpg',
  chalcedonyEarringsDetail: '/src/assets/images/chalcedony_earrings_detail_1795001520890.jpg',
  mensJasperBracelet: '/src/assets/images/product_mens_jasper_bracelet_1794915709635.jpg',
  mensJasperBraceletDetail: '/src/assets/images/mens_jasper_bracelet_detail_1795001522580.jpg',
  mensLapisRing: '/src/assets/images/product_mens_lapis_ring_1794915708710.jpg',
  mensLapisRingDetail: '/src/assets/images/mens_lapis_ring_detail_1795001522590.jpg',
  kunziteBeads: '/src/assets/images/product_kunzite_beads_1794915709851.jpg',
  kunziteWorn: '/src/assets/images/kunzite_bracelet_worn_1795001521223.jpg',
  kunziteDetail: '/src/assets/images/kunzite_bracelet_detail_1795001520925.jpg',
  guashaJade: '/src/assets/images/product_guasha_green_jade_1794915709516.jpg',
  modelGuaSha: '/src/assets/images/model_using_guasha_ritual_1794999408872.jpg',
  guashaVanity: '/src/assets/images/guasha_vanity_ritual_1795001522764.jpg',
  stoneArt: '/src/assets/images/product_stone_art_sculpture_1794915711004.jpg',
  stoneArtLiving: '/src/assets/images/stone_art_interior_living_1794999408939.jpg',
  stoneArtStudy: '/src/assets/images/stone_art_study_desk_1795001523365.jpg',
  redJasperDesk: '/src/assets/images/red_jasper_sculpture_desk_1795001524421.jpg',
  redJasperHand: '/src/assets/images/red_jasper_palm_hand_1795001525633.jpg',
  mensJadeStudio: '/src/assets/images/mens_jade_bracelet_studio_1795001526153.jpg',
  mensJadeWorn: '/src/assets/images/mens_jade_bracelet_worn_1795001526652.jpg',
  k2BraceletStudio: '/src/assets/images/k2_bracelet_studio_1795001527817.jpg',
  k2BraceletWorn: '/src/assets/images/k2_bracelet_worn_1795001527278.jpg',
  modelWomens: '/src/assets/images/model_wearing_jade_lapis_jewellery_1794999407989.jpg',
  modelMens: '/src/assets/images/model_wearing_mens_ring_bracelet_1794999408713.jpg',
} as const;

export const INITIAL_SETTINGS: StoreSettings = {
  brandName: 'Ash & Treasures',
  whatsappBusinessNumber: '923001234567',
  supportEmail: 'concierge@ashandtreasures.pk',
  supportPhoneDisplay: '+92 300 1234567',
  instagramHandle: '@ashandtreasures.pk',
  facebookHandle: 'Ash & Treasures Atelier',
  atelierAddress: 'Gulberg III, Lahore, Pakistan',
  freeShippingThreshold: 5000,
  shippingFee: 250,
  estimatedDeliveryText: '2–4 working days across major cities; 4–6 days nationwide',
  returnWindowDays: 14,
  enabledPaymentMethods: ['cod', 'bank_transfer', 'jazzcash', 'easypaisa'],
  bankTransferInstructions:
    'Bank: Meezan Bank Ltd · Account Title: Ash & Treasures Atelier · IBAN: PK12MEZN0002810104598211 · Share transfer receipt on WhatsApp with your Order ID.',
  jazzCashInstructions:
    'JazzCash Account: 0300-1234567 (Ash & Treasures) · Send exact total and reply to our WhatsApp confirmation with your Transaction ID (TID).',
  easypaisaInstructions:
    'Easypaisa Account: 0345-1234567 (Ash & Treasures) · Send exact total and share your screenshot on WhatsApp for swift dispatch.',
  onlineGatewayConfigured: false,
  onlineGatewayProvider: '',
};

export const INITIAL_DISCOUNT_CODES: DiscountCode[] = [
  {
    id: 'disc-paypak50',
    code: 'PAYPAK50',
    type: 'percentage',
    value: 50,
    minOrderAmount: 2000,
    active: true,
    usageCount: 9,
    description: 'Get up to 50% off on PayPak cards at checkout',
  },
  {
    id: 'disc-welcome10',
    code: 'WELCOME10',
    type: 'percentage',
    value: 10,
    minOrderAmount: 2500,
    active: true,
    usageCount: 14,
    description: '10% Welcome Privilege on orders Rs. 2,500+',
  },
  {
    id: 'disc-gem500',
    code: 'TREASURE500',
    type: 'fixed',
    value: 500,
    minOrderAmount: 5500,
    active: true,
    usageCount: 6,
    description: 'Rs. 500 off orders above Rs. 5,500',
  },
];

export const INITIAL_PRODUCTS: Product[] = [
  {
    id: 'prod-lapis-bracelet',
    slug: 'badakhshan-lapis-lazuli-bracelet',
    name: 'Badakhshan Lapis Lazuli Bracelet',
    category: 'Bracelets',
    collection: 'women',
    gemstone: 'Lapis Lazuli',
    price: 4200,
    originalPrice: 4950,
    rating: 4.9,
    reviewCount: 42,
    images: [
      IMG.lapisBracelet,
      IMG.lapisBraceletWrist,
      IMG.lapisBraceletClasp,
      IMG.modelWomens,
    ],
    shortDescription:
      'Deep royal blue 8mm natural Lapis Lazuli beads flecked with natural gold pyrite and antique brass accents.',
    description:
      'Hand-strung from high-grade Badakhshan Lapis Lazuli, each 8mm spherical bead exhibits celestial ultramarine depth punctuated by authentic golden pyrite inclusions that shimmer like starlight. Finished with brushed 18k gold-plated brass spacer rings and a secure lobster clasp, this heirloom wrist piece transitions seamlessly from sunlit daytime linen to evening occasion wear.',
    sizes: ['Small (6.5")', 'Medium (7.0")', 'Large (7.5")'],
    sizeGuide:
      'Measure your wrist snugly at the bone and add 0.5 inch for a tailored drape: Small fits 5.75"–6.25" wrists, Medium fits 6.25"–6.75", Large fits 6.75"–7.25".',
    colors: ['Royal Ultramarine / Antique Gold'],
    stock: 18,
    isBestseller: true,
    provenance: {
      origin: 'Badakhshan Region',
      mohsHardness: '5.0 – 5.5 Mohs',
      treatment: '100% Natural, Un-dyed',
      craftNote: 'Double-strung on braided silk-nylon cord with solid brass spacers',
    },
    usageAndMeaning: {
      howToUse:
        'Wear solo alongside a classic wristwatch or layered with a thin gold bangle on your left wrist to keep the smooth mineral beads close to your pulse point.',
      symbolismMeaning:
        'Prized from ancient Mesopotamia to Mughal courts as the stone of wisdom, inner clarity, and calm truthful expression—the natural pyrite flecks symbolize light within stillness.',
      placementOrStyling:
        'Pairs effortlessly with ivory cottons, forest green shawls, and warm gold hardware; arrives in an Ash & Treasures velvet-lined presentation box ready for gifting.',
    },
    materialAndCare:
      'Natural Lapis Lazuli & 18k gold-plated brass. Wipe gently with a soft dry cloth after wear; keep away from perfumes and prolonged soaking.',
    isDemoSample: true,
    createdAt: '2026-09-12T10:00:00Z',
  },
  {
    id: 'prod-jade-necklace',
    slug: 'imperial-nephrite-jade-pendant-necklace',
    name: 'Nephrite Jade Oval Necklace',
    category: 'Gemstone Necklaces',
    collection: 'women',
    gemstone: 'Nephrite Jade',
    price: 6800,
    originalPrice: 7900,
    rating: 4.9,
    reviewCount: 31,
    images: [
      IMG.jadeNecklace,
      IMG.jadeNecklaceWorn,
      IMG.jadeNecklaceDetail,
      IMG.modelWomens,
    ],
    shortDescription:
      'Hand-polished translucent forest Nephrite Jade cabochon suspended from a delicate antique gold box chain.',
    description:
      'Carved from natural untreated Nephrite Jade, this silky oval medallion carries subtle botanical striations unique to every stone—no two pendants ever share the same mineral grain. Paired with an adjustable 18-to-20 inch tarnish-resistant antique gold-vermeil chain, it rests gracefully at the collarbone for an understated everyday statement.',
    sizes: ['16" Collar', '18" Standard', '20" Mid-Length'],
    sizeGuide:
      '16" sits high above the collarbone; 18" rests smoothly right at the collarbone (most popular); 20" layers elegantly over kurtas, turtlenecks, or blazers.',
    colors: ['Forest Jade / Antique Gold'],
    stock: 12,
    isBestseller: true,
    provenance: {
      origin: 'Northern Mountain Deposits',
      mohsHardness: '6.0 – 6.5 Mohs',
      treatment: 'Natural Polish Only (No Resin Fill)',
      craftNote: 'Hand-beveled bail with antique filigree detail',
    },
    usageAndMeaning: {
      howToUse:
        'Clasp at 18" for open necklines or drop to 20" over knitwear and formal silks. Layer with a shorter gold chain for curated boutique depth.',
      symbolismMeaning:
        'Across South and East Asian heritage, Nephrite Jade embodies harmony, quiet protection, and longevity—traditionally worn close to the heart for serenity and grounded fortune.',
      placementOrStyling:
        'Its deep forest sheen softens warm ivory, beige, and emerald palettes while warming with skin contact over years of wear.',
    },
    materialAndCare:
      'Genuine Nephrite Jade on gold-vermeil sterling base. Store flat in the provided suede pouch.',
    isDemoSample: true,
    createdAt: '2026-09-15T10:00:00Z',
  },
  {
    id: 'prod-k2-pendant',
    slug: 'karakoram-k2-jasper-teardrop-pendant',
    name: 'Karakoram K2 Jasper Pendant',
    category: 'Pendants',
    collection: 'women',
    gemstone: 'K2 Jasper',
    price: 5600,
    originalPrice: 6400,
    rating: 5.0,
    reviewCount: 27,
    images: [IMG.k2Pendant, IMG.k2PendantWorn, IMG.k2PendantDetail],
    shortDescription:
      'Rare K2 granite from the foothills of Gilgit-Baltistan featuring vivid azurite orbs in an antique bezel.',
    description:
      'Sourced exclusively from the high peaks of northern Pakistan, K2 Jasper pairs snow-white granite with natural azure spheres of copper-rich azurite that formed only at the base of the second-highest mountain on earth. Set in a custom hand-brushed brass-gold bezel that frames the stone without obscuring its crystalline matrix.',
    sizes: ['18" Chain (32mm Pendant)', '20" Chain (32mm Pendant)'],
    sizeGuide:
      'Pendant measures 32mm × 22mm. Choose 18" for classic everyday neckline placement or 20" for layered styling.',
    colors: ['Granite & Azurite Blue / Antique Brass'],
    stock: 9,
    isBestseller: true,
    provenance: {
      origin: 'Skardu / K2 Foothills, Pakistan',
      mohsHardness: '6.0 Mohs',
      treatment: '100% Untreated & Authentic',
      craftNote: 'Individual stone selection ensuring balanced azurite orb distribution',
    },
    usageAndMeaning: {
      howToUse:
        'Wear over monochrome creams, charcoals, or navy attire so the vivid electric-blue azurite orbs become a natural conversational focal point.',
      symbolismMeaning:
        'Carrying a literal geological fragment of the Karakoram range, K2 Jasper represents resilience, clear perspective, and pride in Pakistan’s northern natural heritage.',
      placementOrStyling:
        'Ideal for travellers, mountaineering admirers, and collectors of rare regional minerals.',
    },
    materialAndCare:
      'Natural K2 Granite Jasper in brushed antique bezel. Clean with dry microfiber cloth.',
    isDemoSample: true,
    createdAt: '2026-09-18T10:00:00Z',
  },
  {
    id: 'prod-chalcedony-earrings',
    slug: 'turkish-blue-chalcedony-drop-earrings',
    name: 'Turkish Blue Chalcedony Earrings',
    category: 'Earrings',
    collection: 'women',
    gemstone: 'Turkish Blue Chalcedony',
    price: 5200,
    rating: 4.8,
    reviewCount: 19,
    images: [
      IMG.chalcedonyEarrings,
      IMG.chalcedonyEarringsWorn,
      IMG.chalcedonyEarringsDetail,
      IMG.modelWomens,
    ],
    shortDescription:
      'Luminous sky-blue Turkish Chalcedony cabochons framed in artisanal textured 18k gold-vermeil.',
    description:
      'Celebrated for its soft, misty opalescence, genuine Turkish Blue Chalcedony diffuses light like calm coastal water at dawn. Each matched oval pair is bezel-set by hand from the same rough seam so both stones share identical translucency, suspended from featherlight hammered ear wires for all-day comfort.',
    sizes: ['Petite Drop (22mm)', 'Standard Drop (28mm)'],
    sizeGuide:
      'Petite (22mm) sits closer to the lobe for understated office wear; Standard (28mm) offers gentle movement alongside evening silhouettes.',
    colors: ['Sky Chalcedony / 18k Vermeil'],
    stock: 14,
    isBestseller: true,
    provenance: {
      origin: 'Eskişehir, Turkey',
      mohsHardness: '6.5 – 7.0 Mohs',
      treatment: 'Natural Unheated',
      craftNote: 'Matched pair cut from the same rough seam for uniform translucency',
    },
    usageAndMeaning: {
      howToUse:
        'Slip effortlessly through pierced lobes—the open-back bezel allows natural daylight to pass through the translucent stone and illuminate the jawline.',
      symbolismMeaning:
        'Known historically as the stone of gentle diplomacy and calm speech, Turkish Chalcedony brings cooling visual ease and poised elegance.',
      placementOrStyling:
        'Complements pastel Chikankari, champagne silks, and crisp white tailoring alike.',
    },
    materialAndCare:
      'Natural Chalcedony & 18k gold-vermeil over 925 silver. Keep dry when not worn.',
    isDemoSample: true,
    createdAt: '2026-09-20T10:00:00Z',
  },
  {
    id: 'prod-mens-jasper-bracelet',
    slug: 'mens-red-jasper-lava-toggle-bracelet',
    name: "Men's Red Jasper & Slate Bracelet",
    category: "Men's Bracelets",
    collection: 'men',
    gemstone: 'Red Jasper',
    price: 3800,
    originalPrice: 4400,
    rating: 4.9,
    reviewCount: 38,
    images: [IMG.mensJasperBracelet, IMG.modelMens, IMG.mensJasperBraceletDetail],
    shortDescription:
      'Earthy terracotta Red Jasper paired with matte basalt slate beads and a rugged antique bronze toggle clasp.',
    description:
      'Designed for everyday resilience and grounded masculine style, this wrist piece combines iron-rich Red Jasper—prized since antiquity for courage and poise—with volcanic basalt beads and a hammered solid bronze T-bar clasp. Built on a high-tensile steel core cable so it drapes comfortably beside a mechanical watch or leather strap.',
    sizes: ['Medium (7.5")', 'Large (8.0")', 'XL (8.5")'],
    sizeGuide:
      'Measure wrist circumference above the wrist bone and add 0.75 inch: Medium suits 6.5"–7.0" wrists, Large suits 7.0"–7.5", XL suits 7.5"–8.25".',
    colors: ['Terracotta Red & Matte Slate'],
    stock: 22,
    isBestseller: true,
    provenance: {
      origin: 'Rajasthan & Balochistan Mineral Veins',
      mohsHardness: '6.5 – 7.0 Mohs',
      treatment: 'Natural Matte & Satin Polish',
      craftNote: 'Heavy-gauge stainless core cable with cast bronze toggle',
    },
    usageAndMeaning: {
      howToUse:
        'Wear on the opposite wrist from your watch or stack directly beside a brushed steel timepiece; optional drop of essential oil on the porous basalt beads lasts all day.',
      symbolismMeaning:
        'Red Jasper has served warriors, travellers, and thinkers for millennia as a stone of endurance, grounded resolve, and steady vitality.',
      placementOrStyling:
        'Rich terracotta tones elevate charcoal suits, khaki linen, and traditional shalwar kameez.',
    },
    materialAndCare:
      'Water-resistant stone & bronze. Patina deepens naturally over years of wear.',
    isDemoSample: true,
    createdAt: '2026-09-22T10:00:00Z',
  },
  {
    id: 'prod-mens-lapis-ring',
    slug: 'mens-artisan-lapis-silver-signet-ring',
    name: "Men's Lapis Lazuli Signet Ring",
    category: "Men's Rings",
    collection: 'men',
    gemstone: 'Lapis Lazuli',
    price: 8900,
    originalPrice: 10200,
    rating: 4.9,
    reviewCount: 24,
    images: [IMG.mensLapisRing, IMG.modelMens, IMG.mensLapisRingDetail],
    shortDescription:
      'Hand-forged 925 sterling silver signet ring inlaid with a deep ultramarine Lapis Lazuli oval cabochon.',
    description:
      'Cast in solid 925 sterling silver with subtle oxidized botanical engraving along the tapered shoulders, this heirloom signet cradles an intense Badakhshan Lapis Lazuli stone dusted with natural pyrite gold. The comfort-fit interior band is balanced for weighty authority without pinching during daily wear.',
    sizes: ['US 8 (18.1mm)', 'US 9 (18.9mm)', 'US 10 (19.8mm)', 'US 11 (20.6mm)', 'US 12 (21.4mm)'],
    sizeGuide:
      'Check inner diameter of an existing well-fitting ring in millimetres: US 8 = 18.1mm, US 9 = 18.9mm, US 10 = 19.8mm, US 11 = 20.6mm, US 12 = 21.4mm.',
    colors: ['925 Oxidized Silver / Deep Blue Lapis'],
    stock: 11,
    isBestseller: true,
    provenance: {
      origin: 'Badakhshan Lapis / Handcrafted 925 Silver',
      mohsHardness: '5.5 Mohs',
      treatment: 'Natural Stone, Hand-Flush Bezel',
      craftNote: 'Stamped 925 inner band with comfort-fit curvature',
    },
    usageAndMeaning: {
      howToUse:
        'Traditionally worn on the ring finger or pinky finger; remove briefly before heavy gym weights or harsh chemicals to preserve the mirror silver bezel.',
      symbolismMeaning:
        'Signet rings historically marked personal identity and word of honour—paired with Lapis Lazuli, it stands for discernment, leadership, and timeless craftsmanship.',
      placementOrStyling:
        'Matches effortlessly with silver cufflinks, dress watches, and tailored sherwanis or blazers.',
    },
    materialAndCare:
      'Solid 925 Sterling Silver & Natural Lapis Lazuli. Polish silver gently with included cloth.',
    isDemoSample: true,
    createdAt: '2026-09-24T10:00:00Z',
  },
  {
    id: 'prod-kunzite-beads',
    slug: 'natural-lilac-kunzite-faceted-beads',
    name: 'Lilac Kunzite Faceted Bead Bracelet',
    category: 'Beads',
    collection: 'women',
    gemstone: 'Kunzite',
    price: 5400,
    rating: 4.8,
    reviewCount: 16,
    images: [IMG.kunziteBeads, IMG.kunziteWorn, IMG.kunziteDetail],
    shortDescription:
      'Delicate pastel lilac-pink faceted Kunzite crystal beads finished with an antique gold toggle.',
    description:
      'Sourced from pegmatite pockets of northern Pakistan and Afghanistan, natural Kunzite exhibits a serene violet-rose pleochroism that shifts from blush pink to soft lavender depending on the angle of daylight. Micro-faceted 7mm beads catch light delicately at the wrist with an heirloom antique gold toggle.',
    sizes: ['Small (6.5")', 'Medium (7.0")', 'Large (7.5")', 'Loose Strand (15")'],
    sizeGuide:
      'Select 6.5"–7.5" finished bracelets ready to wear, or choose the 15" Loose Strand for bespoke necklace/tasbih crafting.',
    colors: ['Soft Lilac Rose / Gold Clasp'],
    stock: 10,
    isBestseller: false,
    provenance: {
      origin: 'Nuristan / Chitral Pegmatite Belt',
      mohsHardness: '6.5 – 7.0 Mohs',
      treatment: '100% Natural Color',
      craftNote: 'Hand-faceted diamond-cut bead surfaces',
    },
    usageAndMeaning: {
      howToUse:
        'Wear during daytime gatherings or sunset events where soft natural light awakens Kunzite’s rose-violet optical flash.',
      symbolismMeaning:
        'Celebrated as the stone of gentle affection and emotional openness, natural Kunzite reminds its wearer to move through busy days with grace and warmth.',
      placementOrStyling:
        'Pairs gracefully with pearl studs, rose-gold timepieces, and soft neutral fabrics.',
    },
    materialAndCare:
      'Store Kunzite out of prolonged harsh midday sun to preserve its natural pastel hue.',
    isDemoSample: true,
    createdAt: '2026-09-26T10:00:00Z',
  },
  {
    id: 'prod-guasha-green-jasper',
    slug: 'sculpted-green-jasper-jade-guasha-set',
    name: 'Green Jasper & Jade Gua Sha Set',
    category: 'Gua Sha Stones',
    collection: 'stone-art',
    gemstone: 'Green Jasper',
    price: 3400,
    originalPrice: 4100,
    rating: 5.0,
    reviewCount: 54,
    images: [IMG.guashaJade, IMG.modelGuaSha, IMG.guashaVanity],
    shortDescription:
      'Ergonomic facial sculpting Gua Sha paired with a matching heart palm stone carved from natural Green Jasper.',
    description:
      'Hand-carved from dense, naturally cool-touch Green Jasper and Nephrite mineral veins, this two-piece facial wellness & stone art set glides smoothly along facial contours to release jaw tension, encourage lymphatic drainage, and awaken morning radiance. Delivered in a fitted velvet-lined keepsake box with a quick-reference ritual guide.',
    sizes: ['2-Piece Set (Gua Sha + Palm Stone)', 'Single Sculpted Gua Sha'],
    sizeGuide:
      'Full 2-Piece Set includes the 85mm contoured facial Gua Sha plus a 55mm grounding palm stone for meditation or desk use.',
    colors: ['Natural Forest Green Marbling'],
    stock: 28,
    isBestseller: true,
    provenance: {
      origin: 'Natural Mineral Quarry',
      mohsHardness: '6.5 Mohs',
      treatment: 'Pure Hand-Polished Stone',
      craftNote: 'Beveled comb and curved jawline notches for versatile ritual use',
    },
    usageAndMeaning: {
      howToUse:
        'Apply 3–4 drops of facial oil onto clean skin. Hold the Gua Sha nearly flat (15-degree angle) and sweep gently upward and outward along the neck, jawline, cheekbones, and brow for 3–5 minutes morning or evening.',
      symbolismMeaning:
        'Rooted in centuries of traditional stone-scraping wellness, Green Jasper carries cool mineral density that slows down rushed mornings into an intentional self-care ritual.',
      placementOrStyling:
        'Keep the sculpted Gua Sha on a ceramic bathroom vanity tray or chill it for 10 minutes before ritual use; place the companion palm stone beside your bedside candle or work journal.',
    },
    materialAndCare:
      'Wash with mild soap and lukewarm water after use with facial oils; pat dry.',
    isDemoSample: true,
    createdAt: '2026-09-28T10:00:00Z',
  },
  {
    id: 'prod-stone-art-obelisk',
    slug: 'natural-lapis-jasper-mineral-stone-art',
    name: 'Polished Mineral Obelisk & Freeform Art',
    category: 'Stone Art',
    collection: 'stone-art',
    gemstone: 'Jasper',
    price: 7500,
    originalPrice: 8800,
    rating: 4.9,
    reviewCount: 14,
    images: [IMG.stoneArt, IMG.stoneArtLiving, IMG.stoneArtStudy],
    shortDescription:
      'Gallery-grade sculpted Red Jasper, Green Jasper, and Lapis Lazuli decorative mineral obelisk & monolith.',
    description:
      'Transform study desks, architectural bookshelves, and living room consoles with solid natural stone sculptures shaped from genuine quarry blocks. Each faceted obelisk or organic freeform monolith is cut and diamond-polished by lapidary artisans to reveal millions of years of banded jasper and pyrite-rich lapis—bringing quiet natural architecture indoors.',
    sizes: ['Lapis Obelisk (6")', 'Red Jasper Freeform (5")', 'Green Jasper Monolith (5.5")'],
    sizeGuide:
      'Dimensions range 5"–6" tall with weighted flat felt-backed bases (approx. 550g–850g) ideal for books, consoles, or executive desks.',
    colors: ['Lapis Ultramarine', 'Red Jasper', 'Green Jasper'],
    stock: 7,
    isBestseller: true,
    provenance: {
      origin: 'Curated Artisan Quarries',
      mohsHardness: '5.5 – 7.0 Mohs',
      treatment: 'Diamond-Polished Natural Stone',
      craftNote: 'Flat-cut felt-backed base for surface protection',
    },
    usageAndMeaning: {
      howToUse:
        'Style upright as a standalone focal sculpture on stacked coffee-table art books, beside brass desk lamps, in meditation alcoves, or along hallway console tables where side light catches the polished facets.',
      symbolismMeaning:
        'Having natural stone art in your living or working space anchors modern interiors to ancient earth geology—an obelisk traditionally directs upward focus and clarity, while freeform jasper promotes grounded calm.',
      placementOrStyling:
        'Pair a 6" Lapis Obelisk beside warm travertine trays or group a Red & Green Jasper monolith together on a walnut bookshelf.',
    },
    materialAndCare:
      'Dust with a dry soft cloth. Avoid acidic stone cleaners.',
    isDemoSample: true,
    createdAt: '2026-10-01T10:00:00Z',
  },
  {
    id: 'prod-red-jasper-palm-art',
    slug: 'earthy-red-jasper-sculpture-pebble',
    name: 'Terracotta Red Jasper Desk Sculpture',
    category: 'Stone Art',
    collection: 'stone-art',
    gemstone: 'Red Jasper',
    price: 2950,
    rating: 4.8,
    reviewCount: 11,
    images: [IMG.redJasperDesk, IMG.redJasperHand, IMG.stoneArtLiving],
    shortDescription:
      'Smoothly contoured freeform Red Jasper decorative stone with rich terracotta iron-oxide banding.',
    description:
      'A grounding sculptural accent cut from dense iron-rich Red Jasper. Its warm rust, ochre, and umber geological ribbons bring natural warmth to minimalist workspaces, study corners, and reading tables while doubling as a tactile palm stone during deep thinking or meditation.',
    sizes: ['Compact (4" Height)', 'Gallery (6" Height)'],
    sizeGuide:
      'Compact (4") sits naturally atop notebooks or bedside tables; Gallery (6") anchors open shelving and reception credenzas.',
    colors: ['Earthy Terracotta'],
    stock: 15,
    isBestseller: false,
    provenance: {
      origin: 'Natural Sedimentary Silica Vein',
      mohsHardness: '6.5 – 7.0 Mohs',
      treatment: 'Natural Satin Polish',
      craftNote: 'Each silhouette is one-of-a-kind',
    },
    usageAndMeaning: {
      howToUse:
        'Use as an heirloom paperweight on your study desk, a calming tactile anchor to hold during calls or meditation, or a warm colour accent atop neutral stone or wood shelves.',
      symbolismMeaning:
        'Known as the Stone of Endurance, keeping Red Jasper on your desk symbolizes steady creativity, patience, and rooted confidence amidst fast-paced workdays.',
      placementOrStyling:
        'Complements warm oak, matte black stationery, brass desk pens, and indoor ceramic planters.',
    },
    materialAndCare:
      'Wipe gently with a dry linen cloth.',
    isDemoSample: true,
    createdAt: '2026-10-03T10:00:00Z',
  },
  {
    id: 'prod-mens-jade-bracelet',
    slug: 'mens-nephrite-jade-minimalist-bracelet',
    name: "Men's Deep Nephrite Jade Bracelet",
    category: "Men's Bracelets",
    collection: 'men',
    gemstone: 'Nephrite Jade',
    price: 4600,
    rating: 4.9,
    reviewCount: 21,
    images: [IMG.mensJadeStudio, IMG.mensJadeWorn, IMG.modelMens],
    shortDescription:
      '10mm dark forest Nephrite Jade beads accented with sterling silver collars for understated everyday wear.',
    description:
      'Crafted from deep emerald-charcoal Nephrite Jade, this structured men’s bracelet balances serene mineral weight with clean architectural 925 silver accents. Its muted botanical green tone reads almost midnight indoors yet reveals lush mossy translucency in sunlight.',
    sizes: ['Medium (7.5")', 'Large (8.0")', 'XL (8.5")'],
    sizeGuide:
      'Medium fits 6.5"–7.0" wrists; Large fits 7.0"–7.6"; XL fits 7.6"–8.25" comfortable athletic or broad wrists.',
    colors: ['Deep Forest Jade / Sterling Silver'],
    stock: 16,
    isBestseller: false,
    provenance: {
      origin: 'Natural Nephrite Vein',
      mohsHardness: '6.5 Mohs',
      treatment: 'Untreated Natural Stone',
      craftNote: 'Knotted core construction for lasting drape',
    },
    usageAndMeaning: {
      howToUse:
        'Slide onto the right wrist to balance a silver or leather dress watch on the left, or wear daily as an understated signature piece.',
      symbolismMeaning:
        'Historically worn by scholars and artisans as an emblem of integrity, calm decision-making, and enduring vitality.',
      placementOrStyling:
        'Blends seamlessly with charcoal knitwear, olive overshirts, and bespoke menswear.',
    },
    materialAndCare:
      'Safe for daily wear; wipe dry after washing hands.',
    isDemoSample: true,
    createdAt: '2026-10-05T10:00:00Z',
  },
  {
    id: 'prod-k2-beaded-bracelet',
    slug: 'k2-jasper-artisan-bead-bracelet',
    name: 'K2 Azurite Granite Bead Bracelet',
    category: 'Bracelets',
    collection: 'unisex',
    gemstone: 'K2 Jasper',
    price: 4500,
    rating: 4.9,
    reviewCount: 18,
    images: [IMG.k2BraceletStudio, IMG.k2BraceletWorn, IMG.k2PendantDetail],
    shortDescription:
      'Distinctive speckled white granite and azure blue K2 beads hand-matched in an effortless unisex fit.',
    description:
      'A wearable piece of the Karakoram range. Each 8mm bead showcases crisp natural contrast between crystalline white feldspar granite and vibrant electric-blue azurite dots, strung to bring contemporary minimalism together with northern Pakistani mineral rarity.',
    sizes: ['Small (6.5")', 'Medium (7.2")', 'Large (8.0")'],
    sizeGuide:
      'Unisex sizing: Small (6.5") suits petite wrists, Medium (7.2") is the universal everyday fit, Large (8.0") fits broader wrists comfortably.',
    colors: ['Granite White & Azurite'],
    stock: 13,
    isBestseller: false,
    provenance: {
      origin: 'Gilgit-Baltistan, Pakistan',
      mohsHardness: '6.0 Mohs',
      treatment: '100% Natural',
      craftNote: 'High-tensile elastic or antique brass clasp option',
    },
    usageAndMeaning: {
      howToUse:
        'Wear alone for crisp graphic contrast against dark sleeves or stack alongside royal blue Lapis Lazuli for a coordinated northern-mountain pairing.',
      symbolismMeaning:
        'Celebrated for harmonizing grounded granite strength with high-altitude azurite clarity—an inspiring everyday keepsake or meaningful travel gift.',
      placementOrStyling:
        'Ideal unisex gift for partners, graduates, and collectors of Pakistani natural stones.',
    },
    materialAndCare:
      'Avoid harsh chemical cleaners.',
    isDemoSample: true,
    createdAt: '2026-10-07T10:00:00Z',
  },

  // ---- EXPANDED COLLECTION: WIDENING CATEGORIES, STYLES & PRICE TIERS (RS. 1,650 – RS. 13,500) ----
  {
    id: 'prod-kunzite-collar-necklace',
    slug: 'imperial-lilac-kunzite-statement-necklace',
    name: 'Imperial Lilac Kunzite Statement Necklace',
    category: 'Gemstone Necklaces',
    collection: 'women',
    gemstone: 'Kunzite',
    price: 11800,
    originalPrice: 13500,
    rating: 5.0,
    reviewCount: 15,
    images: [IMG.kunziteWorn, IMG.kunziteBeads, IMG.kunziteDetail, IMG.modelWomens],
    shortDescription:
      'Heirloom graduated pastel Kunzite stone strand hand-strung with antique 18k gold-vermeil clasp for formal occasions.',
    description:
      'Cut from gem-clarity northern pegmatite crystals, our signature Kunzite Statement Necklace graduates from 7mm collarbone beads to lush 11mm focal stones in serene twilight lilac and rose hues. Hand-knotted on silk thread with an engraved antique box clasp.',
    sizes: ['17" Princess', '19" Matinee'],
    sizeGuide:
      '17" sits cleanly at the collarbone above boat and jewel necklines; 19" drapes gracefully over formal silk silhouettes and shawls.',
    colors: ['Twilight Lilac Rose / 18k Vermeil'],
    stock: 6,
    isBestseller: false,
    provenance: {
      origin: 'Chitral / Nuristan Pegmatite Deposits',
      mohsHardness: '6.5 – 7.0 Mohs',
      treatment: '100% Natural Pleochroic Color',
      craftNote: 'Individual silk-knotting between every graduated gemstone bead',
    },
    usageAndMeaning: {
      howToUse:
        'Wear as a singular focal neckpiece for Nikah ceremonies, festive dinners, or formal receptions where candlelit warmth highlights its lilac shimmer.',
      symbolismMeaning:
        'Long prized as the Evening Gemstone, Kunzite evokes calm tenderness, emotional poise, and celebratory elegance.',
      placementOrStyling:
        'Pairs harmoniously with champagne jamawar, pearl ear drops, and muted sage or ivory formalwear.',
    },
    materialAndCare:
      'Store wrapped in satin inside its presentation case away from bright midday sunlight.',
    isDemoSample: true,
    createdAt: '2026-10-10T10:00:00Z',
  },
  {
    id: 'prod-lapis-bar-necklace',
    slug: 'badakhshan-lapis-gold-medallion-necklace',
    name: 'Badakhshan Lapis Medallion Necklace',
    category: 'Gemstone Necklaces',
    collection: 'women',
    gemstone: 'Lapis Lazuli',
    price: 7600,
    originalPrice: 8500,
    rating: 4.9,
    reviewCount: 22,
    images: [IMG.jadeNecklaceWorn, IMG.lapisBraceletWrist, IMG.lapisBraceletClasp],
    shortDescription:
      'Cobalt ultramarine Lapis Lazuli cabochon with golden pyrite stars set on a fine antique gold satellite chain.',
    description:
      'Inspired by antique Mughal miniature medallions, this sculpted ultramarine Lapis Lazuli cabochon glows with pinpoint veins of natural iron pyrite. Framed in hand-beaded 18k gold-vermeil and suspended along a delicate satellite station chain.',
    sizes: ['18" Standard', '20" Layering Chain'],
    sizeGuide:
      '18" sits right below the hollow of the throat; 20" pairs smoothly stacked underneath shorter gold chokers.',
    colors: ['Cobalt Ultramarine / Antique Gold'],
    stock: 11,
    isBestseller: false,
    provenance: {
      origin: 'Badakhshan Mountains',
      mohsHardness: '5.5 Mohs',
      treatment: 'Natural Un-dyed Stone',
      craftNote: 'Hand-rubbed satin bezel with beaded gold rim',
    },
    usageAndMeaning: {
      howToUse:
        'Style everyday with crisp white cotton shirts or wear layered beside delicate gold chains for evening depth.',
      symbolismMeaning:
        'Known through royal ateliers as an emblem of discernment, creative vision, and serene confidence.',
      placementOrStyling:
        'Matches seamlessly with our Badakhshan Lapis Lazuli Bracelet for an effortlessly coordinated gifting set.',
    },
    materialAndCare:
      'Keep away from perfumes and pool water; polish bezel softly with a microfiber cloth.',
    isDemoSample: true,
    createdAt: '2026-10-12T10:00:00Z',
  },
  {
    id: 'prod-chalcedony-wrist-bracelet',
    slug: 'turkish-blue-chalcedony-calm-bracelet',
    name: 'Turkish Chalcedony Serenity Bracelet',
    category: 'Bracelets',
    collection: 'women',
    gemstone: 'Turkish Blue Chalcedony',
    price: 3150,
    rating: 4.8,
    reviewCount: 19,
    images: [IMG.chalcedonyEarringsDetail, IMG.lapisBraceletWrist, IMG.chalcedonyEarringsWorn],
    shortDescription:
      'Milky sky-blue 6mm Turkish Chalcedony beads finished with minimalist 18k gold-plated spacers.',
    description:
      'Crafted for lightweight, breathable wrist layering, these dreamy frosted-blue Chalcedony beads showcase misty translucency in daylight. Slim 6mm profile drapes delicately next to rose or yellow gold bangles.',
    sizes: ['Small (6.5")', 'Medium (7.0")', 'Large (7.5")'],
    sizeGuide:
      'Measure wrist at bone and add 0.5 inch: Small fits up to 6.2", Medium up to 6.7", Large up to 7.3".',
    colors: ['Misty Sky Blue / Brushed Gold'],
    stock: 20,
    isBestseller: false,
    provenance: {
      origin: 'Eskişehir, Turkey',
      mohsHardness: '6.5 – 7.0 Mohs',
      treatment: '100% Natural Untreated',
      craftNote: 'Delicate 6mm calibrated spheres on braided high-tensile cord',
    },
    usageAndMeaning: {
      howToUse:
        'Stack with crisp watch cuffs or pair effortlessly alongside Turkish Blue Chalcedony Drop Earrings.',
      symbolismMeaning:
        'Revered as a cooling mineral of calm communication, tranquil energy, and gentle optimism.',
      placementOrStyling:
        'Complements powder blue lawns, cream silks, and pastel summer ensembles.',
    },
    materialAndCare:
      'Safe for everyday wear; store in linen pouch to prevent scratches.',
    isDemoSample: true,
    createdAt: '2026-10-14T10:00:00Z',
  },
  {
    id: 'prod-jade-medallion-pendant',
    slug: 'minimalist-nephrite-jade-medallion-pendant',
    name: 'Minimalist Nephrite Jade Disc Pendant',
    category: 'Pendants',
    collection: 'unisex',
    gemstone: 'Nephrite Jade',
    price: 3900,
    originalPrice: 4500,
    rating: 4.9,
    reviewCount: 25,
    images: [IMG.jadeNecklaceDetail, IMG.jadeNecklace, IMG.jadeNecklaceWorn],
    shortDescription:
      'Hand-carved round Nephrite Jade amulet pendant on an adjustable woven cord or slender gold chain.',
    description:
      'A sleek unisex talisman shaped from dark mossy Nephrite Jade into a smooth circular disc. Designed to sit close against the skin where natural body warmth deepens the stone’s satin surface patina over the years.',
    sizes: ['18" Adjustable Chain', '22" Long Unisex Cord'],
    sizeGuide:
      '18" Chain offers a refined tailored necklace silhouette; 22" Woven Cord slips smoothly over heads for minimalist unisex wear.',
    colors: ['Botanical Forest Jade'],
    stock: 19,
    isBestseller: false,
    provenance: {
      origin: 'Northern Alpine Deposits',
      mohsHardness: '6.5 Mohs',
      treatment: 'Zero Resin or Dye — Pure Hand Polish',
      craftNote: 'Chamfered edges for frictionless comfort',
    },
    usageAndMeaning: {
      howToUse:
        'Wear tucked lightly inside collars for personal grounding or displayed over dark sweaters and linen kurtas.',
      symbolismMeaning:
        'The continuous circular disc symbolizes unbroken harmony, quiet protection, and steady resilience.',
      placementOrStyling:
        'An approachable luxury gift under Rs. 4,000 suitable for both men and women.',
    },
    materialAndCare:
      'Rinse occasionally with lukewarm water and buff gently with soft cotton.',
    isDemoSample: true,
    createdAt: '2026-10-16T10:00:00Z',
  },
  {
    id: 'prod-lapis-teardrop-pendant',
    slug: 'celestial-lapis-lazuli-teardrop-pendant',
    name: 'Celestial Lapis Lazuli Teardrop Pendant',
    category: 'Pendants',
    collection: 'women',
    gemstone: 'Lapis Lazuli',
    price: 4850,
    rating: 4.9,
    reviewCount: 17,
    images: [IMG.lapisBraceletClasp, IMG.k2PendantWorn, IMG.lapisBracelet],
    shortDescription:
      'Tapering ultramarine Lapis Lazuli teardrop pendant cradled in hammered antique brass.',
    description:
      'Cut into an elongated raindrop silhouette from prized royal blue Badakhshan Lapis Lazuli, showcasing natural golden pyrite constellations suspended inside matte cobalt blue stone.',
    sizes: ['18" Chain (28mm Teardrop)', '20" Chain (28mm Teardrop)'],
    sizeGuide:
      '28mm vertical pendant profile elongates the neckline naturally; choose 18" for daily collars or 20" for layered necklines.',
    colors: ['Midnight Lapis / Antique Brass'],
    stock: 14,
    isBestseller: false,
    provenance: {
      origin: 'Badakhshan Belt',
      mohsHardness: '5.5 Mohs',
      treatment: '100% Natural',
      craftNote: 'Open lattice reverse bezel lets natural mineral grain show from both sides',
    },
    usageAndMeaning: {
      howToUse:
        'Centre over deep emerald, mustard, or crisp cream necklines for immediate richness without excessive bulk.',
      symbolismMeaning:
        'Embodies ancient starlit sky wisdom, thoughtful focus, and authentic geological rarity.',
      placementOrStyling:
        'Beautiful solo everyday talisman or thoughtful birthday keepsake under Rs. 5,000.',
    },
    materialAndCare:
      'Keep dry and wipe gently after wear with a non-abrasive jewellery cloth.',
    isDemoSample: true,
    createdAt: '2026-10-18T10:00:00Z',
  },
  {
    id: 'prod-lapis-stud-earrings',
    slug: 'midnight-lapis-lazuli-cabochon-studs',
    name: 'Midnight Lapis Cabochon Stud Earrings',
    category: 'Earrings',
    collection: 'women',
    gemstone: 'Lapis Lazuli',
    price: 2750,
    rating: 4.9,
    reviewCount: 29,
    images: [IMG.chalcedonyEarringsDetail, IMG.lapisBracelet, IMG.chalcedonyEarrings],
    shortDescription:
      'Petite round Badakhshan Lapis Lazuli cabochon studs in hypoallergenic 925 silver & 18k gold bezels.',
    description:
      'Effortless everyday colour under Rs. 3,000. Matched 8mm domed Lapis Lazuli cabochons framed in minimalist bevel-edged studs with secure butterfly backs—light enough to sleep or travel in comfortably.',
    sizes: ['8mm Petite Stud'],
    sizeGuide:
      '8mm diameter sits crisply inside the earlobe silhouette—subtle for workplace dress codes and multi-piercing stacks.',
    colors: ['Ultramarine Blue / Gold Vermeil', 'Ultramarine Blue / 925 Silver'],
    stock: 25,
    isBestseller: false,
    provenance: {
      origin: 'Badakhshan Lapis / Hypoallergenic Posts',
      mohsHardness: '5.5 Mohs',
      treatment: 'Natural Stone',
      craftNote: 'Nickel-free sterling posts for sensitive lobes',
    },
    usageAndMeaning: {
      howToUse:
        'Pop on in seconds for university, studio, or office wear when you want authentic natural stone lustre without dangling weight.',
      symbolismMeaning:
        'Minimalist wisdom and calm focus right where you catch your reflection each morning.',
      placementOrStyling:
        'Easy affordable luxury gift under Rs. 3,000 for friends, colleagues, and sisters.',
    },
    materialAndCare:
      'Clean sterling posts occasionally with a soft dry cloth.',
    isDemoSample: true,
    createdAt: '2026-10-20T10:00:00Z',
  },
  {
    id: 'prod-kunzite-drop-earrings',
    slug: 'lilac-kunzite-cushion-drop-earrings',
    name: 'Lilac Kunzite Cushion Drop Earrings',
    category: 'Earrings',
    collection: 'women',
    gemstone: 'Kunzite',
    price: 5950,
    originalPrice: 6700,
    rating: 4.9,
    reviewCount: 14,
    images: [IMG.chalcedonyEarringsWorn, IMG.kunziteDetail, IMG.chalcedonyEarrings],
    shortDescription:
      'Soft pastel pink-violet Kunzite cushion cabochons suspended from artisanal gold-vermeil filigree hooks.',
    description:
      'Translucent rose-lavender Kunzite stones cut into soft square cushions that catch warm sunset and indoor evening light with delicate violet glow. Balanced lightweight drops crafted for effortless wear through long celebrations.',
    sizes: ['Standard Drop (25mm)'],
    sizeGuide:
      'Measures 25mm from top wire to stone base (~3.8g per earring for featherlight ear comfort).',
    colors: ['Blush Lilac / 18k Gold Vermeil'],
    stock: 11,
    isBestseller: false,
    provenance: {
      origin: 'Chitral Pegmatite Belt',
      mohsHardness: '6.5 – 7.0 Mohs',
      treatment: 'Natural Unheated',
      craftNote: 'Open-gallery backs highlight pastel translucency',
    },
    usageAndMeaning: {
      howToUse:
        'Wear with swept-back hair or sheer dupattas to let translucent lilac flashes frame your cheekbones.',
      symbolismMeaning:
        'Associated with serene heart warmth, gentle poise, and feminine grace.',
      placementOrStyling:
        'Matches Lilac Kunzite Faceted Bead Bracelets or Statement Necklaces seamlessly.',
    },
    materialAndCare:
      'Store dry inside velvet box away from hairspray.',
    isDemoSample: true,
    createdAt: '2026-10-22T10:00:00Z',
  },
  {
    id: 'prod-jade-tasbih-beads',
    slug: 'nephrite-jade-33-bead-tasbih-strand',
    name: 'Nephrite Jade 33-Bead Prayer & Calm Strand',
    category: 'Beads',
    collection: 'unisex',
    gemstone: 'Nephrite Jade',
    price: 2450,
    rating: 5.0,
    reviewCount: 36,
    images: [IMG.mensJadeStudio, IMG.jadeNecklaceDetail, IMG.mensJadeWorn],
    shortDescription:
      'Hand-turned 8mm natural forest Nephrite Jade 33-bead tasbih & mindfulness strand with solid brass imam dividers.',
    description:
      'Carved from serene moss-green Nephrite Jade and smoothly barrel-polished for tactile rhythmic stillness during prayer, dhikr, or breathwork. Divided cleanly at intervals of 11 with brushed brass marker beads and a braided forest cord tassel.',
    sizes: ['33-Bead Strand (8mm Beads)'],
    sizeGuide:
      'Compact 33-bead palm strand slips easily into pockets, handbags, bedside drawers, or car consoles.',
    colors: ['Forest Green Jade / Brass Dividers'],
    stock: 30,
    isBestseller: false,
    provenance: {
      origin: 'Northern Mountain Deposits',
      mohsHardness: '6.5 Mohs',
      treatment: 'Pure Hand-Polished Natural Stone',
      craftNote: 'Tied with double-braided high-durability silk-nylon thread',
    },
    usageAndMeaning: {
      howToUse:
        'Pass smoothly between thumb and index finger during daily prayer, contemplative walks, or mindful pauses away from screens.',
      symbolismMeaning:
        'Natural stone develops a warm silk-like sheen from human touch—symbolizing devotion, peaceful presence, and heartfelt intention.',
      placementOrStyling:
        'A treasured, lasting gift under Rs. 2,500 for Ramadan, Eid, parents, and spiritual milestones.',
    },
    materialAndCare:
      'Wipe gently with clean cotton; stone lustre enriches naturally with touch.',
    isDemoSample: true,
    createdAt: '2026-10-24T10:00:00Z',
  },
  {
    id: 'prod-lapis-rosary-strand',
    slug: 'badakhshan-lapis-lazuli-crafting-beads-strand',
    name: 'Natural Lapis Lazuli 8mm Bead Strand',
    category: 'Beads',
    collection: 'unisex',
    gemstone: 'Lapis Lazuli',
    price: 2850,
    rating: 4.9,
    reviewCount: 18,
    images: [IMG.lapisBracelet, IMG.lapisBraceletClasp, IMG.lapisBraceletWrist],
    shortDescription:
      'Full 15-inch artisan strand of authentic gold-pyrite speckled Badakhshan Lapis Lazuli beads for bespoke crafting or mindful carry.',
    description:
      'Whether you wish to craft custom bracelets, restring heirlooms, or carry an authentic strand of golden-flecked Badakhshan Lapis Lazuli, this full 15-inch calibrated strand delivers genuine deep cobalt colour under Rs. 3,000.',
    sizes: ['8mm Strand (Approx. 48 Beads · 15")', '10mm Strand (Approx. 38 Beads · 15")'],
    sizeGuide:
      'One 15-inch strand creates two full standard wrist bracelets or one collarbone-length necklace.',
    colors: ['Ultramarine Blue / Natural Pyrite'],
    stock: 22,
    isBestseller: false,
    provenance: {
      origin: 'Badakhshan Belt',
      mohsHardness: '5.5 Mohs',
      treatment: '100% Untreated & Authentic',
      craftNote: 'Precision-drilled 1mm centres for silk cord or silver wire',
    },
    usageAndMeaning: {
      howToUse:
        'Craft bespoke matching family bracelets or ask our boutique concierge to finish it into your custom-sized necklace.',
      symbolismMeaning:
        'Carries timeless ultramarine clarity and creative craftsmanship straight from northern quarry workshops.',
      placementOrStyling:
        'Collectible raw strand for bespoke designers and mineral enthusiasts under Rs. 3,000.',
    },
    materialAndCare:
      'Avoid ultrasonic baths; rinse softly and dry completely before storage.',
    isDemoSample: true,
    createdAt: '2026-10-26T10:00:00Z',
  },
  {
    id: 'prod-mens-k2-bracelet',
    slug: 'mens-karakoram-k2-granite-steel-bracelet',
    name: "Men's Karakoram K2 & Onyx Bracelet",
    category: "Men's Bracelets",
    collection: 'men',
    gemstone: 'K2 Jasper',
    price: 4950,
    originalPrice: 5600,
    rating: 4.9,
    reviewCount: 20,
    images: [IMG.k2BraceletWorn, IMG.k2BraceletStudio, IMG.modelMens],
    shortDescription:
      'Bold 10mm snow granite & azure blue K2 Jasper beads framed by matte black slate spacers.',
    description:
      'Built around dramatic geological fragments from Skardu’s K2 range, 10mm mottled white-and-blue K2 Jasper spheres meet matte black slate accents and a brushed steel clasp. Crisp monochrome texture tailored for contemporary men’s dressing.',
    sizes: ['Medium (7.5")', 'Large (8.0")', 'XL (8.5")'],
    sizeGuide:
      'Medium suits 6.6"–7.1" wrists, Large suits 7.2"–7.7", XL suits 7.8"–8.4" wrists.',
    colors: ['Granite Azurite / Matte Onyx'],
    stock: 15,
    isBestseller: false,
    provenance: {
      origin: 'Skardu / Gilgit-Baltistan, Pakistan',
      mohsHardness: '6.0 Mohs',
      treatment: '100% Natural Stone',
      craftNote: 'Reinforced braided wire cable with brushed stainless barrel clasp',
    },
    usageAndMeaning: {
      howToUse:
        'Pair directly next to titanium or matte-dial watches for distinctive northern heritage character.',
      symbolismMeaning:
        'Draws inspiration from Karakoram endurance, unshakeable altitude calm, and grounded perspective.',
      placementOrStyling:
        'Sharp alongside navy blazers, black sweaters, or crisp weekend cottons.',
    },
    materialAndCare:
      'Splash resistant; wipe hardware dry after humidity exposure.',
    isDemoSample: true,
    createdAt: '2026-10-28T10:00:00Z',
  },
  {
    id: 'prod-mens-jade-signet-ring',
    slug: 'mens-925-silver-nephrite-jade-signet-ring',
    name: "Men's 925 Silver Forest Jade Signet Ring",
    category: "Men's Rings",
    collection: 'men',
    gemstone: 'Nephrite Jade',
    price: 9800,
    originalPrice: 11200,
    rating: 5.0,
    reviewCount: 16,
    images: [IMG.mensLapisRingDetail, IMG.modelMens, IMG.mensJadeStudio],
    shortDescription:
      'Architectural rectangular 925 sterling silver ring inlaid with a silky dark forest Nephrite Jade tablet.',
    description:
      'Precision bezel-set into solid hallmarked 925 sterling silver, this rectangular emerald-black Nephrite Jade tablet captures timeless gentleman’s craftsmanship. Heavyweight gallery shoulder silhouette with satin-brushed sides and mirror interior finish.',
    sizes: ['US 8 (18.1mm)', 'US 9 (18.9mm)', 'US 10 (19.8mm)', 'US 11 (20.6mm)', 'US 12 (21.4mm)'],
    sizeGuide:
      'Match an existing band’s inside width in mm: US 8 (18.1mm), US 9 (18.9mm), US 10 (19.8mm), US 11 (20.6mm), US 12 (21.4mm).',
    colors: ['925 Sterling Silver / Forest Nephrite'],
    stock: 9,
    isBestseller: true,
    provenance: {
      origin: 'Northern Nephrite & Hallmarked 925 Silver',
      mohsHardness: '6.5 Mohs',
      treatment: 'Natural Cushion-Cut Stone',
      craftNote: 'Individually hand-cast bezel seat with satin shoulder chamfer',
    },
    usageAndMeaning: {
      howToUse:
        'Wear on your dominant or ring finger as an heirloom anchor during formal dinners, weddings, and daily boardroom attire.',
      symbolismMeaning:
        'Nephrite Jade signets historically signified dignity, benevolent authority, and enduring wisdom.',
      placementOrStyling:
        'Elevated wedding or anniversary gift paired seamlessly with Men’s Deep Nephrite Jade Bracelet.',
    },
    materialAndCare:
      'Buff 925 sterling band gently with the complimentary polishing cloth.',
    isDemoSample: true,
    createdAt: '2026-10-30T10:00:00Z',
  },
  {
    id: 'prod-mens-red-jasper-ring',
    slug: 'mens-red-jasper-sterling-cabochon-ring',
    name: "Men's Red Jasper Heritage Silver Ring",
    category: "Men's Rings",
    collection: 'men',
    gemstone: 'Red Jasper',
    price: 7900,
    rating: 4.8,
    reviewCount: 13,
    images: [IMG.modelMens, IMG.mensJasperBraceletDetail, IMG.mensLapisRing],
    shortDescription:
      'Warm terracotta Red Jasper oval cabochon set in oxidized 925 sterling silver with beaded rope edge.',
    description:
      'Rich iron-oxide Red Jasper cut into a confident dome cabochon and embraced by darkened artisan rope-border 925 silver. Inspired by classic Indus valley heritage rings designed for warm character and comfortable daily wear.',
    sizes: ['US 8 (18.1mm)', 'US 9 (18.9mm)', 'US 10 (19.8mm)', 'US 11 (20.6mm)'],
    sizeGuide:
      'True-to-US ring sizing: measure finger circumference in mm at mid-day when hands are warm.',
    colors: ['Terracotta Jasper / Oxidized 925 Silver'],
    stock: 10,
    isBestseller: false,
    provenance: {
      origin: 'Balochistan Red Jasper / 925 Silver',
      mohsHardness: '6.5 – 7.0 Mohs',
      treatment: 'Natural Unheated Cabochon',
      craftNote: 'Hand-oxidized detail around bezels to frame warm terracotta shades',
    },
    usageAndMeaning: {
      howToUse:
        'Wear daily alongside leather strap watches or stack subtly with our Men’s Red Jasper & Slate Bracelet.',
      symbolismMeaning:
        'Revered through South Asian gemstone tradition (Yaqoot-family warm jaspers) for vitality, focus, and courageous stillness.',
      placementOrStyling:
        'Rich warm contrast against cream waistcoats, camel wool coats, and tailored suits.',
    },
    materialAndCare:
      'Keep dry around soaps; wipe stone gently with dry lint-free cotton.',
    isDemoSample: true,
    createdAt: '2026-11-01T10:00:00Z',
  },
  {
    id: 'prod-guasha-jade-comb',
    slug: 'petite-nephrite-jade-eye-jawline-guasha',
    name: 'Petite Nephrite Jade Eye & Jaw Gua Sha',
    category: 'Gua Sha Stones',
    collection: 'unisex',
    gemstone: 'Nephrite Jade',
    price: 2250,
    rating: 4.9,
    reviewCount: 31,
    images: [IMG.guashaVanity, IMG.modelGuaSha, IMG.guashaJade],
    shortDescription:
      'Pocket-sized natural Nephrite Jade sculpting wing shaped specifically for delicate under-eye & jawline depuffing under Rs. 2,500.',
    description:
      'A sleek travel-friendly Nephrite Jade Gua Sha designed for targeted morning depuffing beneath eyes, temples, and jawline contours. Dense genuine mineral holds natural coolness longer than glass or resin.',
    sizes: ['Travel Wing (70mm)'],
    sizeGuide:
      'Ergonomic 70mm length fits effortlessly inside vanity pouches, skincare kits, or carry-on luggage.',
    colors: ['Cool Moss Nephrite'],
    stock: 26,
    isBestseller: false,
    provenance: {
      origin: 'Natural Nephrite Vein',
      mohsHardness: '6.5 Mohs',
      treatment: '100% Natural Undyed Stone',
      craftNote: 'Featherlight tapered edges polished to a silky glaze',
    },
    usageAndMeaning: {
      howToUse:
        'After applying serum or moisturiser, lightly sweep the notched arch from the inner eye corner toward temples with feather-light pressure.',
      symbolismMeaning:
        'Combines cool jade purity with five mindful breaths each morning before beginning work.',
      placementOrStyling:
        'Affordable luxury skincare companion under Rs. 2,500—perfect stocking or self-care gift.',
    },
    materialAndCare:
      'Rinse gently with lukewarm mild soap and dry thoroughly after every session.',
    isDemoSample: true,
    createdAt: '2026-11-03T10:00:00Z',
  },
  {
    id: 'prod-k2-collector-monolith',
    slug: 'gallery-karakoram-k2-jasper-collector-monolith',
    name: 'Gallery Karakoram K2 Collector Monolith',
    category: 'Stone Art',
    collection: 'stone-art',
    gemstone: 'K2 Jasper',
    price: 13500,
    originalPrice: 15200,
    rating: 5.0,
    reviewCount: 9,
    images: [IMG.stoneArtStudy, IMG.stoneArtLiving, IMG.stoneArt],
    shortDescription:
      'Museum-grade 8-inch freestanding natural K2 azurite-in-granite sculptural obelisk for executive studies and living rooms.',
    description:
      'Selected from rare boulder seams at the base of K2 in Gilgit-Baltistan, this commanding 8-inch free-standing sculptural monolith reveals dramatic electric-blue copper azurite spheres floating inside sculptural ice-white alpine granite. Includes signed provenance certificate and felt-lined presentation base.',
    sizes: ['Gallery Statement (8" Height · ~1.4kg)'],
    sizeGuide:
      'Stands 8 inches tall on a felt-protected 3.2" × 2.8" flat pedestal base; built to anchor architectural bookshelves, study tables, or console vignettes.',
    colors: ['Karakoram White Granite & Azurite Orbs'],
    stock: 4,
    isBestseller: false,
    provenance: {
      origin: 'Skardu / K2 Base, Gilgit-Baltistan, Pakistan',
      mohsHardness: '6.0 Mohs',
      treatment: 'Museum Diamond-Polished Natural Boulder',
      craftNote: 'Numbered gallery base cut flat with protective wool felt lining',
    },
    usageAndMeaning: {
      howToUse:
        'Position where directional sunlight or a reading lamp grazes the crystalline facets—on an executive desk, curated book stack, or foyer console.',
      symbolismMeaning:
        'A rare geological heirloom unique to Pakistan’s Karakoram peaks—representing lofty clarity, unshakeable stature, and architectural artistry.',
      placementOrStyling:
        'Flagship housewarming, corporate milestone, or collector’s gallery gift.',
    },
    materialAndCare:
      'Dust cleanly with a soft microfiber brush; keep felt base dry.',
    isDemoSample: true,
    createdAt: '2026-11-05T10:00:00Z',
  },
  {
    id: 'prod-pocket-palm-stone-trio',
    slug: 'trio-grounding-mineral-palm-stones-set',
    name: 'Trio of Grounding Mineral Palm Stones',
    category: 'Stone Art',
    collection: 'stone-art',
    gemstone: 'Jasper',
    price: 1650,
    rating: 4.9,
    reviewCount: 28,
    images: [IMG.redJasperHand, IMG.redJasperDesk, IMG.guashaJade],
    shortDescription:
      'Set of three smooth oval pocket & desk palm stones in natural Lapis Lazuli, Red Jasper, and Green Jasper.',
    description:
      'Our most accessible entry into authentic earth minerals: three soothing, thumb-worn oval palm stones shaped from genuine Lapis Lazuli, iron Red Jasper, and mossy Green Jasper. Slip one into your coat pocket for calm tactile focus or arrange all three atop a desk tray.',
    sizes: ['3-Stone Velvet Pouch Set (40mm each)'],
    sizeGuide:
      'Each smooth oval mineral measures approx. 40mm × 30mm—crafted to nest naturally into the hollow of your palm.',
    colors: ['Lapis + Red Jasper + Green Jasper Set'],
    stock: 35,
    isBestseller: false,
    provenance: {
      origin: 'Curated Artisanal Mineral Deposits',
      mohsHardness: '5.5 – 7.0 Mohs',
      treatment: '100% Natural Satin Tumble & Hand Polish',
      craftNote: 'Includes embroidered linen pouch and triple mineral meaning card',
    },
    usageAndMeaning: {
      howToUse:
        'Keep beside your laptop keyboard as a calming sensory break, display inside a small brass catchall bowl, or carry one daily during travel.',
      symbolismMeaning:
        'Unites wisdom (Lapis), grounded endurance (Red Jasper), and tranquil renewal (Green Jasper) in an effortless trio under Rs. 2,000.',
      placementOrStyling:
        'Thoughtful, affordable gift under Rs. 2,000 for students, colleagues, writers, and wellness lovers.',
    },
    materialAndCare:
      'Wipe clean with a dry linen cloth after handling.',
    isDemoSample: true,
    createdAt: '2026-11-07T10:00:00Z',
  },
];

export const INITIAL_SAMPLE_REVIEWS: SampleReview[] = [
  {
    id: 'rev-1',
    customerName: 'Mehreen Farooq',
    city: 'Lahore',
    productName: 'Badakhshan Lapis Lazuli Bracelet',
    productSlug: 'badakhshan-lapis-lazuli-bracelet',
    rating: 5,
    comment:
      'The natural gold pyrite specks inside the Lapis beads catch light beautifully. Arrived in a linen pouch with gemstone origin details — feels far beyond its price.',
    dateLabel: 'Sample Boutique Review · Verified Demo',
    isSample: true,
  },
  {
    id: 'rev-2',
    customerName: 'Salman Qureshi',
    city: 'Islamabad',
    productName: "Men's Lapis Lazuli Signet Ring",
    productSlug: 'mens-artisan-lapis-silver-signet-ring',
    rating: 5,
    comment:
      'Solid 925 silver weight and the lapis stone is genuine and deeply polished. Ordered via Cash on Delivery and received WhatsApp updates within minutes.',
    dateLabel: 'Sample Boutique Review · Verified Demo',
    isSample: true,
  },
  {
    id: 'rev-3',
    customerName: 'Hira Mansoor',
    city: 'Karachi',
    productName: 'Green Jasper & Jade Gua Sha Set',
    productSlug: 'sculpted-green-jasper-jade-guasha-set',
    rating: 5,
    comment:
      'The Green Jasper Gua Sha feels cool and balanced in the hand, with zero sharp edges. Packaging was exquisite enough to gift straight away.',
    dateLabel: 'Sample Boutique Review · Verified Demo',
    isSample: true,
  },
];

export const INITIAL_SEED_ORDERS: Order[] = [
  {
    id: 'ord-seed-1001',
    orderNumber: 'AT-1001',
    customer: {
      fullName: 'Ayesha Siddiqui',
      phone: '03004412890',
      whatsapp: '03004412890',
      email: 'ayesha.s@example.pk',
      address: 'House 14-B, Street 6, DHA Phase 5',
      city: 'Lahore',
      province: 'Punjab',
      postalCode: '54792',
      orderNotes: 'Please include gift box.',
    },
    items: [
      {
        productId: 'prod-jade-necklace',
        name: 'Nephrite Jade Oval Necklace',
        slug: 'imperial-nephrite-jade-pendant-necklace',
        gemstone: 'Nephrite Jade',
        quantity: 1,
        unitPrice: 6800,
        lineTotal: 6800,
        selectedSize: '18" Standard',
        selectedColor: 'Forest Jade / Antique Gold',
        image: IMG.jadeNecklace,
      },
    ],
    subtotal: 6800,
    discountAmount: 0,
    shippingFee: 0,
    total: 6800,
    paymentMethod: 'cod',
    paymentStatus: 'pending',
    status: 'confirmed',
    whatsappNotificationStatus: 'unconfigured',
    createdAt: '2026-11-12T09:30:00Z',
    updatedAt: '2026-11-12T10:15:00Z',
  },
  {
    id: 'ord-seed-1002',
    orderNumber: 'AT-1002',
    customer: {
      fullName: 'Zainab Tariq',
      phone: '03218890123',
      whatsapp: '03218890123',
      address: 'Flat 402, Clifton Block 4',
      city: 'Karachi',
      province: 'Sindh',
    },
    items: [
      {
        productId: 'prod-guasha-green-jasper',
        name: 'Green Jasper & Jade Gua Sha Set',
        slug: 'sculpted-green-jasper-jade-guasha-set',
        gemstone: 'Green Jasper',
        quantity: 1,
        unitPrice: 3400,
        lineTotal: 3400,
        selectedSize: '2-Piece Set (Gua Sha + Palm Stone)',
        selectedColor: 'Natural Forest Green Marbling',
        image: IMG.guashaJade,
      },
    ],
    subtotal: 3400,
    discountAmount: 0,
    shippingFee: 250,
    total: 3650,
    paymentMethod: 'jazzcash',
    paymentStatus: 'paid',
    paymentReference: 'JC-8841209',
    status: 'shipped',
    whatsappNotificationStatus: 'unconfigured',
    createdAt: '2026-11-14T14:20:00Z',
    updatedAt: '2026-11-15T11:00:00Z',
  },
  {
    id: 'ord-seed-1003',
    orderNumber: 'AT-1003',
    customer: {
      fullName: 'Hamza Raza',
      phone: '03335521044',
      whatsapp: '03335521044',
      address: 'Sector F-7/2, Street 19, House 8',
      city: 'Islamabad',
      province: 'Islamabad Capital Territory',
    },
    items: [
      {
        productId: 'prod-mens-lapis-ring',
        name: "Men's Lapis Lazuli Signet Ring",
        slug: 'mens-artisan-lapis-silver-signet-ring',
        gemstone: 'Lapis Lazuli',
        quantity: 1,
        unitPrice: 8900,
        lineTotal: 8900,
        selectedSize: 'US 9',
        selectedColor: '925 Oxidized Silver / Deep Blue Lapis',
        image: IMG.mensLapisRing,
      },
    ],
    subtotal: 8900,
    discountAmount: 0,
    shippingFee: 0,
    total: 8900,
    paymentMethod: 'bank_transfer',
    paymentStatus: 'awaiting_verification',
    status: 'processing',
    whatsappNotificationStatus: 'unconfigured',
    createdAt: '2026-11-16T16:10:00Z',
    updatedAt: '2026-11-16T16:10:00Z',
  },
];
