export interface CatalogProduct {
  id: number;
  sku: string;
  name: string;
  category: string;
  price: number;
  compareAtPrice: number;
  cost: number;
  margin: number;
  stock: number;
  rating: number;
  reviewCount: number;
  sizes: string[];
  tags: string[];
  images: string[];
  description: string;
  fitWarning?: string;
}

export const CATALOG_PRODUCTS: CatalogProduct[] = [
  {
    id: 1,
    sku: 'SKU-8821',
    name: 'Merino Wool Trench Coat',
    category: 'Outerwear',
    price: 340.0,
    compareAtPrice: 420.0,
    cost: 136.0,
    margin: 0.60,
    stock: 14,
    rating: 4.9,
    reviewCount: 128,
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    tags: ['Best Seller', 'Sustainable', 'Low margin'],
    images: [
      'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=1200&q=80'
    ],
    description: 'Immaculately tailored from Italian double-faced merino wool. Features a relaxed drape, structured shoulders, and horn buttons.',
    fitWarning: 'Runs slightly large; size down for a slimmer silhouette.'
  },
  {
    id: 2,
    sku: 'SKU-102',
    name: 'Cashmere Ribbed Turtleneck',
    category: 'Knitwear',
    price: 185.0,
    compareAtPrice: 220.0,
    cost: 65.0,
    margin: 0.65,
    stock: 28,
    rating: 4.8,
    reviewCount: 94,
    sizes: ['S', 'M', 'L'],
    tags: ['New Arrival', 'Luxury Blend'],
    images: [
      'https://images.unsplash.com/photo-1434389677669-e08b4cac3105?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=1200&q=80'
    ],
    description: 'Supremely soft Grade-A Mongolian cashmere with ribbed trims. Designed for effortless layering during transitional seasons.'
  },
  {
    id: 3,
    sku: 'SKU-402',
    name: 'Architectural Leather Tote',
    category: 'Accessories',
    price: 290.0,
    compareAtPrice: 350.0,
    cost: 87.0,
    margin: 0.70,
    stock: 8,
    rating: 4.7,
    reviewCount: 62,
    sizes: ['One Size'],
    tags: ['Handcrafted', 'Limited Edition'],
    images: [
      'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=1200&q=80'
    ],
    description: 'Structured vegetable-tanned calfskin tote with reinforced handles and an interior suede compartment.'
  },
  {
    id: 4,
    sku: 'SKU-309',
    name: 'Pleated Silk Midi Skirt',
    category: 'Apparel',
    price: 210.0,
    compareAtPrice: 260.0,
    cost: 63.0,
    margin: 0.70,
    stock: 19,
    rating: 4.6,
    reviewCount: 45,
    sizes: ['XS', 'S', 'M', 'L'],
    tags: ['Sustainable', 'Bestseller'],
    images: [
      'https://images.unsplash.com/photo-1583496661160-fb5886a0aaaa?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1576995853123-5a10305d93c0?auto=format&fit=crop&w=1200&q=80'
    ],
    description: 'Fluid heavyweight silk georgette with precise knife pleats that move with architectural grace.'
  },
  {
    id: 5,
    sku: 'SKU-512',
    name: 'Minimalist Ceramic Diffuser',
    category: 'Lifestyle',
    price: 95.0,
    compareAtPrice: 120.0,
    cost: 28.5,
    margin: 0.70,
    stock: 35,
    rating: 4.9,
    reviewCount: 210,
    sizes: ['Standard'],
    tags: ['Design Object', 'Handmade'],
    images: [
      'https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1200&q=80'
    ],
    description: 'Matte porcelain ultrasonic diffuser emitting ultra-fine botanical vapor with ambient LED warmth.'
  },
  {
    id: 6,
    sku: 'SKU-618',
    name: 'Tailored Linen Blazer',
    category: 'Outerwear',
    price: 280.0,
    compareAtPrice: 340.0,
    cost: 98.0,
    margin: 0.65,
    stock: 12,
    rating: 4.7,
    reviewCount: 88,
    sizes: ['S', 'M', 'L', 'XL'],
    tags: ['Breathable', 'Summer Essential'],
    images: [
      'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&w=1200&q=80'
    ],
    description: 'Washed Belgian linen jacket featuring a relaxed boxy cut, notch lapels, and interior besom pockets.'
  },
  {
    id: 7,
    sku: 'SKU-724',
    name: 'Handcrafted Brass Table Lamp',
    category: 'Lifestyle',
    price: 320.0,
    compareAtPrice: 390.0,
    cost: 112.0,
    margin: 0.65,
    stock: 6,
    rating: 5.0,
    reviewCount: 31,
    sizes: ['Standard'],
    tags: ['Handcrafted', 'Lighting'],
    images: [
      'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?auto=format&fit=crop&w=1200&q=80'
    ],
    description: 'Unlacquered solid brass fixture with a pivoting shade and dimmable warm LED filament bulb.'
  },
  {
    id: 8,
    sku: 'SKU-809',
    name: 'Structured Leather Loafers',
    category: 'Footwear',
    price: 240.0,
    compareAtPrice: 290.0,
    cost: 72.0,
    margin: 0.70,
    stock: 22,
    rating: 4.8,
    reviewCount: 115,
    sizes: ['38', '39', '40', '41', '42', '43', '44'],
    tags: ['Italian Leather', 'Classic'],
    images: [
      'https://images.unsplash.com/photo-1533867617858-e7d97e06085e?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1560769629-975ec94e6a86?auto=format&fit=crop&w=1200&q=80'
    ],
    description: 'Hand-stitched calfskin loafers with cushioned leather insoles and stacked leather soles.'
  },
  {
    id: 9,
    sku: 'SKU-910',
    name: 'Organic Cotton Heavyweight Tee',
    category: 'Apparel',
    price: 75.0,
    compareAtPrice: 95.0,
    cost: 21.0,
    margin: 0.72,
    stock: 50,
    rating: 4.9,
    reviewCount: 340,
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    tags: ['Organic', 'Everyday'],
    images: [
      'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=1200&q=80'
    ],
    description: '280gsm combed organic cotton jersey. Preshrunk with a vintage garment wash for lived-in softness.'
  },
  {
    id: 10,
    sku: 'SKU-105',
    name: 'Scented Soy Wax Candle',
    category: 'Lifestyle',
    price: 48.0,
    compareAtPrice: 60.0,
    cost: 12.0,
    margin: 0.75,
    stock: 45,
    rating: 4.9,
    reviewCount: 180,
    sizes: ['250g'],
    tags: ['Clean Burn', 'Fragrance'],
    images: [
      'https://images.unsplash.com/photo-1603006905003-be475563bc59?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1602928321679-560bb453f190?auto=format&fit=crop&w=1200&q=80'
    ],
    description: 'Hand-poured coconut soy wax infused with notes of hinoki wood, black pepper, and cedar.'
  },
  {
    id: 11,
    sku: 'SKU-112',
    name: 'Pleated Wool Trousers',
    category: 'Apparel',
    price: 230.0,
    compareAtPrice: 280.0,
    cost: 73.6,
    margin: 0.68,
    stock: 16,
    rating: 4.7,
    reviewCount: 73,
    sizes: ['28', '30', '32', '34', '36'],
    tags: ['Tailored', 'Wool'],
    images: [
      'https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&w=1200&q=80'
    ],
    description: 'High-waisted pleated trousers in lightweight virgin wool with a relaxed wide-leg drape.'
  },
  {
    id: 12,
    sku: 'SKU-120',
    name: 'Minimalist Titanium Watch',
    category: 'Accessories',
    price: 395.0,
    compareAtPrice: 480.0,
    cost: 130.0,
    margin: 0.67,
    stock: 10,
    rating: 4.9,
    reviewCount: 54,
    sizes: ['40mm'],
    tags: ['Swiss Movement', 'Titanium'],
    images: [
      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1539185441755-769473a23570?auto=format&fit=crop&w=1200&q=80'
    ],
    description: 'Grade 2 titanium case with sapphire crystal glass, minimalist matte dial, and interchangeable leather strap.'
  }
];
