export interface Product {
  sku: string;
  name: string;
  category: string;
  price: number;
  cost: number;
  stock: number;
  rating: number;
  reviewCount: number;
  sizes: string[];
  tags: string[];
  accent: string;
  description: string;
  image?: string;
}

export const PRODUCTS: Product[] = [
  {
    sku: 'SKU-JKT-001',
    name: 'Aero Wool Overcoat',
    category: 'Outerwear',
    price: 199,
    cost: 120,
    stock: 45,
    rating: 4.8,
    reviewCount: 128,
    sizes: ['S', 'M', 'L', 'XL'],
    tags: ['Best Seller', 'Sustainable'],
    accent: 'from-amber-600 to-orange-800',
    description: 'Tailored from premium double-faced wool with a relaxed drape.'
  },
  {
    sku: 'SKU-JKT-002',
    name: 'Urban Puffer Jacket',
    category: 'Outerwear',
    price: 89,
    cost: 85,
    stock: 12,
    rating: 4.2,
    reviewCount: 64,
    sizes: ['M', 'L', 'XL'],
    tags: ['Low Stock', 'Sale'],
    accent: 'from-blue-600 to-indigo-900',
    description: 'High-loft synthetic insulation with a water-repellent matte shell.'
  },
  {
    sku: 'SKU-8821',
    name: 'Heritage Knit Cardigan',
    category: 'Knitwear',
    price: 50,
    cost: 36.46,
    stock: 85,
    rating: 4.6,
    reviewCount: 210,
    sizes: ['XS', 'S', 'M', 'L'],
    tags: ['Clearance', 'Staff Pick'],
    accent: 'from-stone-600 to-amber-900',
    description: 'Heavy gauge organic cotton knit with genuine horn buttons.'
  },
  {
    sku: 'SKU-TOP-102',
    name: 'Merino Wool Turtleneck',
    category: 'Knitwear',
    price: 110,
    cost: 45,
    stock: 60,
    rating: 4.9,
    reviewCount: 95,
    sizes: ['S', 'M', 'L'],
    tags: ['New', 'Essential'],
    accent: 'from-emerald-600 to-teal-900',
    description: 'Ultra-fine Australian merino wool engineered for seamless warmth.'
  },
  {
    sku: 'SKU-DEN-201',
    name: 'Selvedge Denim Jeans',
    category: 'Denim',
    price: 145,
    cost: 55,
    stock: 30,
    rating: 4.7,
    reviewCount: 312,
    sizes: ['30x32', '32x32', '34x32'],
    tags: ['Raw Denim', 'Durable'],
    accent: 'from-blue-700 to-slate-900',
    description: '14oz Japanese selvedge denim woven on vintage shuttle looms.'
  },
  {
    sku: 'SKU-DEN-202',
    name: 'Relaxed Fit Chinos',
    category: 'Denim',
    price: 95,
    cost: 35,
    stock: 50,
    rating: 4.5,
    reviewCount: 142,
    sizes: ['30', '32', '34', '36'],
    tags: ['Comfort', 'Everyday'],
    accent: 'from-yellow-700 to-amber-900',
    description: 'Garment-dyed cotton twill with natural stretch for all-day ease.'
  },
  {
    sku: 'SKU-ACC-301',
    name: 'Minimalist Leather Tote',
    category: 'Accessories',
    price: 220,
    cost: 90,
    stock: 18,
    rating: 4.9,
    reviewCount: 88,
    sizes: ['One Size'],
    tags: ['Handcrafted', 'Luxury'],
    accent: 'from-neutral-700 to-stone-900',
    description: 'Full-grain vegetable-tanned leather that develops a rich patina.'
  },
  {
    sku: 'SKU-ACC-302',
    name: 'Cashmere Ribbed Beanie',
    category: 'Accessories',
    price: 65,
    cost: 22,
    stock: 110,
    rating: 4.8,
    reviewCount: 175,
    sizes: ['One Size'],
    tags: ['Gift Idea', 'Soft'],
    accent: 'from-rose-700 to-pink-900',
    description: 'Luxuriously soft pure inner-mongolian cashmere.'
  },
  {
    sku: 'SKU-FTW-401',
    name: 'Classic Leather Sneakers',
    category: 'Footwear',
    price: 130,
    cost: 50,
    stock: 40,
    rating: 4.6,
    reviewCount: 220,
    sizes: ['US 8', 'US 9', 'US 10', 'US 11'],
    tags: ['Versatile', 'Clean'],
    accent: 'from-zinc-600 to-neutral-900',
    description: 'Supple Nappa leather upper on a durable stitched rubber cupsole.'
  },
  {
    sku: 'SKU-FTW-402',
    name: 'Suede Chelsea Boots',
    category: 'Footwear',
    price: 180,
    cost: 75,
    stock: 25,
    rating: 4.7,
    reviewCount: 110,
    sizes: ['US 8', 'US 9', 'US 10', 'US 11'],
    tags: ['Classic', 'Dapper'],
    accent: 'from-amber-800 to-stone-950',
    description: 'Water-resistant Italian calf suede with elastic gore panels.'
  },
  {
    sku: 'SKU-TOP-103',
    name: 'Organic Linen Shirt',
    category: 'Outerwear',
    price: 85,
    cost: 30,
    stock: 65,
    rating: 4.4,
    reviewCount: 78,
    sizes: ['S', 'M', 'L', 'XL'],
    tags: ['Breathable', 'Summer'],
    accent: 'from-sky-600 to-cyan-900',
    description: '100% French flax linen washed for supreme softness.'
  },
  {
    sku: 'SKU-ACC-303',
    name: 'Brass Signet Ring',
    category: 'Accessories',
    price: 45,
    cost: 12,
    stock: 90,
    rating: 4.3,
    reviewCount: 52,
    sizes: ['7', '8', '9', '10'],
    tags: ['Polished', 'Detail'],
    accent: 'from-yellow-600 to-amber-800',
    description: 'Solid jeweler brass cast and hand-polished to a mirror finish.'
  }
];
