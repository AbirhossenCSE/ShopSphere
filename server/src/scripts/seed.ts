import dns from 'dns';
try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch (e) {}

import path from 'path';
import dotenv from 'dotenv';

// Load environment variables reliably across environments
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config({ path: path.resolve(process.cwd(), 'server/.env') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { env } from '../config/env';
import { User } from '../models/user.model';
import { Category } from '../models/category.model';
import { Product } from '../models/product.model';
import { Supplier } from '../models/supplier.model';
import { PurchaseOrder } from '../models/purchaseOrder.model';
import { Sale } from '../models/sale.model';
import { StockMovement } from '../models/stockMovement.model';
import { AuditLog } from '../models/auditLog.model';
import { PaymentMethod, ProductUnit } from '@shopsphere/shared';

// Helper to subtract days/hours from now
function pastDate(daysAgo: number, hoursAgo: number = 0, minutesAgo: number = 0): Date {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(d.getHours() - hoursAgo, d.getMinutes() - minutesAgo, 0, 0);
  return d;
}

export async function runSeeder(): Promise<void> {
  console.log('\n======================================================');
  console.log('🚀 ShopSphere Supershop - Demo Data Seeder');
  console.log('======================================================\n');

  try {
    console.log(`[1/8] Connecting to MongoDB: ${env.MONGODB_URI.split('@').pop() || 'local'}...`);
    await mongoose.connect(env.MONGODB_URI, {
      serverSelectionTimeoutMS: 8000,
    });
    console.log('✅ Connected to MongoDB successfully.\n');

    // 1. Clean existing collections
    console.log('[2/8] Cleaning existing demo collections...');
    await Promise.all([
      User.deleteMany({}),
      Category.deleteMany({}),
      Product.deleteMany({}),
      Supplier.deleteMany({}),
      PurchaseOrder.deleteMany({}),
      Sale.deleteMany({}),
      StockMovement.deleteMany({}),
      AuditLog.deleteMany({}),
    ]);
    console.log('✅ All collections cleared.\n');

    // 2. Seed Users
    console.log('[3/8] Creating default Owner and Salesman staff accounts...');
    const ownerPasswordHash = await bcrypt.hash(env.DEFAULT_OWNER_PASSWORD || 'owner123456', 10);
    const salesmanPasswordHash = await bcrypt.hash('salesman123456', 10);

    const owner = await User.create({
      name: env.DEFAULT_OWNER_NAME || 'SuperShop Owner',
      phone: env.DEFAULT_OWNER_PHONE || '01700000000',
      email: env.DEFAULT_OWNER_EMAIL || 'owner@shopsphere.com',
      passwordHash: ownerPasswordHash,
      role: 'owner',
      isActive: true,
      createdAt: pastDate(30),
    });

    const salesman1 = await User.create({
      name: 'Rafiqul Islam (Day Shift)',
      phone: '01711111111',
      email: 'salesman1@shopsphere.com',
      passwordHash: salesmanPasswordHash,
      role: 'salesman',
      isActive: true,
      createdAt: pastDate(25),
    });

    const salesman2 = await User.create({
      name: 'Tanvir Hasan (Evening Shift)',
      phone: '01722222222',
      email: 'salesman2@shopsphere.com',
      passwordHash: salesmanPasswordHash,
      role: 'salesman',
      isActive: true,
      createdAt: pastDate(20),
    });

    console.log(`✅ Created 3 user accounts:`);
    console.log(`   - Owner:    ${owner.email} (Password: ${env.DEFAULT_OWNER_PASSWORD || 'owner123456'})`);
    console.log(`   - Salesman: ${salesman1.email} (Password: salesman123456)`);
    console.log(`   - Salesman: ${salesman2.email} (Password: salesman123456)\n`);

    // 3. Seed Categories
    console.log('[4/8] Creating 6 real-world supershop categories...');
    const categoriesData = [
      {
        name: 'Beverages & Drinks',
        description: 'Refreshing juices, soft drinks, carbonated beverages, mineral water, and premium tea & coffee brands.',
      },
      {
        name: 'Dairy & Eggs',
        description: 'Farm fresh poultry eggs, pasteurized liquid milk, butter, cheese, and traditional sweet curd.',
      },
      {
        name: 'Rice, Oil & Staples',
        description: 'Daily essential cooking ingredients: aromatic rice, fortified edible oils, lentils, flour, and spices.',
      },
      {
        name: 'Snacks & Confectionery',
        description: 'Crisp potato chips, biscuits, instant noodles, chocolates, candies, and tea-time bakery snacks.',
      },
      {
        name: 'Personal Care & Hygiene',
        description: 'Soaps, haircare shampoo, moisturizing handwash, oral toothpastes, and personal hygiene essentials.',
      },
      {
        name: 'Household & Cleaning',
        description: 'Detergents, floor and toilet disinfectants, lemon dishwashing liquids, and paper tissue rolls.',
      },
    ];

    const categoryMap = new Map<string, any>();
    for (const catData of categoriesData) {
      const cat = await Category.create(catData);
      categoryMap.set(cat.name, cat);
    }
    console.log(`✅ Created ${categoryMap.size} supershop categories.\n`);

    // 4. Seed Suppliers
    console.log('[5/8] Creating 5 top FMCG suppliers and distributors in Bangladesh...');
    const suppliersData = [
      {
        name: 'Pran-RFL Foods Ltd',
        phone: '01712345678',
        address: 'PRAN-RFL Center, 105 Middle Badda, Dhaka-1212',
        notes: 'Primary distributor of Pran juices, confectionery, spices, and snacks.',
      },
      {
        name: 'Meghna Group of Industries (Fresh)',
        phone: '01812345678',
        address: 'Fresh Villa, House 15, Road 34, Gulshan-1, Dhaka',
        notes: 'Official vendor for Fresh Soybean Oil, Super Fine Flour (Atta/Maida), and Mineral Water.',
      },
      {
        name: 'Square Consumer Products Ltd',
        phone: '01912345678',
        address: 'Square Centre, 48 Mohakhali C/A, Dhaka-1212',
        notes: 'Distributor of Radhuni Pure Spices, Ruchi Chanachur, and Chashi Chinigura Rice.',
      },
      {
        name: 'Unilever Bangladesh Ltd',
        phone: '01798765432',
        address: 'Unilever House, ZN Tower, Plot 2, Road 8, Gulshan-2, Dhaka',
        notes: 'Sole vendor for Lux, Lifebuoy, Sunsilk, Rin, Surf Excel, and CloseUp toothpastes.',
      },
      {
        name: 'ACI Consumer Goods',
        phone: '01612345678',
        address: 'ACI Centre, 245 Tejgaon Industrial Area, Dhaka-1208',
        notes: 'Distributor of ACI Pure Salt, Savlon antiseptics, and household care lines.',
      },
    ];

    const supplierMap = new Map<string, any>();
    for (const supData of suppliersData) {
      const sup = await Supplier.create(supData);
      supplierMap.set(sup.name, sup);
    }
    console.log(`✅ Created ${supplierMap.size} suppliers.\n`);

    // 5. Seed 26 Realistic Products with BD Market Pricing
    console.log('[6/8] Creating 26 realistic supershop products (healthy, low stock, out-of-stock)...');
    interface RawProduct {
      name: string;
      sku: string;
      categoryName: string;
      unit: ProductUnit;
      purchasePrice: number;
      sellingPrice: number;
      stock: number;
      minStock: number;
    }

    const rawProducts: RawProduct[] = [
      // Beverages & Drinks
      {
        name: 'Fresh Apple Juice 1L',
        sku: 'BEV-APL-1L',
        categoryName: 'Beverages & Drinks',
        unit: 'litre',
        purchasePrice: 120,
        sellingPrice: 160,
        stock: 45,
        minStock: 10,
      },
      {
        name: 'Coca-Cola 500ml Pet Bottle',
        sku: 'BEV-COKE-500',
        categoryName: 'Beverages & Drinks',
        unit: 'pcs',
        purchasePrice: 38,
        sellingPrice: 45,
        stock: 80,
        minStock: 15,
      },
      {
        name: 'Kinley Mineral Water 500ml',
        sku: 'BEV-WAT-500',
        categoryName: 'Beverages & Drinks',
        unit: 'pcs',
        purchasePrice: 15,
        sellingPrice: 20,
        stock: 120,
        minStock: 25,
      },
      {
        name: 'Taaza Black Tea Leaf 400g',
        sku: 'BEV-TEA-400',
        categoryName: 'Beverages & Drinks',
        unit: 'packet',
        purchasePrice: 210,
        sellingPrice: 250,
        stock: 35,
        minStock: 8,
      },

      // Dairy & Eggs
      {
        name: 'Aarong Pasteurized Liquid Milk 1L',
        sku: 'DAIRY-MILK-1L',
        categoryName: 'Dairy & Eggs',
        unit: 'litre',
        purchasePrice: 82,
        sellingPrice: 95,
        stock: 28,
        minStock: 10,
      },
      {
        name: 'Farm Fresh White Eggs (Dozen)',
        sku: 'DAIRY-EGG-12',
        categoryName: 'Dairy & Eggs',
        unit: 'box',
        purchasePrice: 135,
        sellingPrice: 155,
        stock: 40,
        minStock: 10,
      },
      {
        name: 'Pran Sweet Curd / Mishti Doi 500g',
        sku: 'DAIRY-DOI-500',
        categoryName: 'Dairy & Eggs',
        unit: 'box',
        purchasePrice: 130,
        sellingPrice: 160,
        stock: 18,
        minStock: 6,
      },
      {
        name: 'Aarong Salted Butter 200g',
        sku: 'DAIRY-BTR-200',
        categoryName: 'Dairy & Eggs',
        unit: 'pcs',
        purchasePrice: 220,
        sellingPrice: 260,
        stock: 4, // LOW STOCK (minStock 8)
        minStock: 8,
      },

      // Rice, Oil & Staples
      {
        name: 'Fresh Fortified Soybean Oil 5L',
        sku: 'STAPLE-OIL-5L',
        categoryName: 'Rice, Oil & Staples',
        unit: 'litre',
        purchasePrice: 790,
        sellingPrice: 850,
        stock: 30,
        minStock: 8,
      },
      {
        name: 'Chashi Chinigura Aromatic Rice 1kg',
        sku: 'STAPLE-RICE-1KG',
        categoryName: 'Rice, Oil & Staples',
        unit: 'packet',
        purchasePrice: 135,
        sellingPrice: 160,
        stock: 55,
        minStock: 12,
      },
      {
        name: 'Teer Whole Wheat Atta 2kg',
        sku: 'STAPLE-ATTA-2KG',
        categoryName: 'Rice, Oil & Staples',
        unit: 'packet',
        purchasePrice: 115,
        sellingPrice: 135,
        stock: 42,
        minStock: 10,
      },
      {
        name: 'ACI Pure Vacuum Salt 1kg',
        sku: 'STAPLE-SALT-1KG',
        categoryName: 'Rice, Oil & Staples',
        unit: 'packet',
        purchasePrice: 32,
        sellingPrice: 40,
        stock: 65,
        minStock: 15,
      },
      {
        name: 'Radhuni Turmeric Powder 200g',
        sku: 'STAPLE-TURM-200',
        categoryName: 'Rice, Oil & Staples',
        unit: 'packet',
        purchasePrice: 75,
        sellingPrice: 95,
        stock: 50,
        minStock: 10,
      },
      {
        name: 'Deshi Masoor Dal (Red Lentil) 1kg',
        sku: 'STAPLE-DAL-1KG',
        categoryName: 'Rice, Oil & Staples',
        unit: 'kg',
        purchasePrice: 125,
        sellingPrice: 145,
        stock: 3, // LOW STOCK (minStock 10)
        minStock: 10,
      },

      // Snacks & Confectionery
      {
        name: 'Lays Classic Salted Potato Chips 50g',
        sku: 'SNCK-LAYS-50',
        categoryName: 'Snacks & Confectionery',
        unit: 'packet',
        purchasePrice: 40,
        sellingPrice: 50,
        stock: 70,
        minStock: 15,
      },
      {
        name: 'Olympic Energy Plus Biscuits 300g',
        sku: 'SNCK-OLY-ENG',
        categoryName: 'Snacks & Confectionery',
        unit: 'packet',
        purchasePrice: 52,
        sellingPrice: 65,
        stock: 60,
        minStock: 15,
      },
      {
        name: 'Maggi 2-Minute Masala Noodles 8-Pack',
        sku: 'SNCK-MAG-8PK',
        categoryName: 'Snacks & Confectionery',
        unit: 'packet',
        purchasePrice: 160,
        sellingPrice: 190,
        stock: 40,
        minStock: 10,
      },
      {
        name: 'Cadbury Dairy Milk Silk Chocolate 60g',
        sku: 'SNCK-CAD-60G',
        categoryName: 'Snacks & Confectionery',
        unit: 'pcs',
        purchasePrice: 150,
        sellingPrice: 180,
        stock: 25,
        minStock: 8,
      },
      {
        name: 'Pran Potato Crackers 25g',
        sku: 'SNCK-POT-25G',
        categoryName: 'Snacks & Confectionery',
        unit: 'packet',
        purchasePrice: 12,
        sellingPrice: 15,
        stock: 0, // OUT OF STOCK (minStock 20)
        minStock: 20,
      },

      // Personal Care & Hygiene
      {
        name: 'Lux Velvet Touch Soap 100g',
        sku: 'PC-LUX-100',
        categoryName: 'Personal Care & Hygiene',
        unit: 'pcs',
        purchasePrice: 60,
        sellingPrice: 75,
        stock: 55,
        minStock: 12,
      },
      {
        name: 'Lifebuoy Total Handwash Refill 170ml',
        sku: 'PC-LB-HW170',
        categoryName: 'Personal Care & Hygiene',
        unit: 'packet',
        purchasePrice: 68,
        sellingPrice: 85,
        stock: 35,
        minStock: 10,
      },
      {
        name: 'Sunsilk Black Shine Shampoo 375ml',
        sku: 'PC-SUN-375',
        categoryName: 'Personal Care & Hygiene',
        unit: 'pcs',
        purchasePrice: 320,
        sellingPrice: 380,
        stock: 22,
        minStock: 6,
      },
      {
        name: 'CloseUp Ever Fresh Red Toothpaste 150g',
        sku: 'PC-CLP-150',
        categoryName: 'Personal Care & Hygiene',
        unit: 'pcs',
        purchasePrice: 110,
        sellingPrice: 135,
        stock: 40,
        minStock: 10,
      },

      // Household & Cleaning
      {
        name: 'Rin Advanced Detergent Powder 1kg',
        sku: 'HH-RIN-1KG',
        categoryName: 'Household & Cleaning',
        unit: 'packet',
        purchasePrice: 145,
        sellingPrice: 175,
        stock: 36,
        minStock: 10,
      },
      {
        name: 'Vim Dishwash Liquid Lemon 500ml',
        sku: 'HH-VIM-500',
        categoryName: 'Household & Cleaning',
        unit: 'pcs',
        purchasePrice: 118,
        sellingPrice: 140,
        stock: 30,
        minStock: 8,
      },
      {
        name: 'Bashundhara Facial Tissue Box (120x2 Ply)',
        sku: 'HH-BASH-TIS',
        categoryName: 'Household & Cleaning',
        unit: 'box',
        purchasePrice: 65,
        sellingPrice: 80,
        stock: 45,
        minStock: 12,
      },
    ];

    const productMap = new Map<string, any>();
    const stockMovementsToInsert: any[] = [];

    for (const p of rawProducts) {
      const categoryDoc = categoryMap.get(p.categoryName);
      if (!categoryDoc) continue;

      const product = await Product.create({
        name: p.name,
        sku: p.sku,
        category: categoryDoc._id,
        unit: p.unit,
        purchasePrice: p.purchasePrice,
        sellingPrice: p.sellingPrice,
        stock: p.stock,
        minStock: p.minStock,
        isActive: true,
        createdAt: pastDate(14),
      });

      productMap.set(p.sku, product);

      // Record opening stock ledger movement
      if (p.stock > 0) {
        stockMovementsToInsert.push({
          product: product._id,
          type: 'purchase',
          qtyChange: p.stock,
          balanceAfter: p.stock,
          refId: 'INITIAL-OPENING-STOCK',
          reason: 'Initial supershop opening inventory check-in',
          user: owner._id,
          createdAt: pastDate(14),
        });
      }
    }

    if (stockMovementsToInsert.length > 0) {
      await StockMovement.insertMany(stockMovementsToInsert);
    }
    console.log(`✅ Created ${productMap.size} products and initial stock ledger entries.\n`);

    // 6. Seed Purchase Orders
    console.log('[7/8] Creating realistic Purchase Orders (Fulfilled & Pending In-Transit)...');
    const pranSupplier = supplierMap.get('Pran-RFL Foods Ltd');
    const meghnaSupplier = supplierMap.get('Meghna Group of Industries (Fresh)');

    const prodAppleJuice = productMap.get('BEV-APL-1L');
    const prodDoi = productMap.get('DAIRY-DOI-500');
    const prodOil = productMap.get('STAPLE-OIL-5L');
    const prodAtta = productMap.get('STAPLE-ATTA-2KG');

    // PO 1: Completed / Received
    const po1 = await PurchaseOrder.create({
      poNumber: 'PO-20261103-1001',
      supplier: pranSupplier._id,
      items: [
        {
          product: prodAppleJuice._id,
          productName: prodAppleJuice.name,
          qtyOrdered: 50,
          qtyReceived: 50,
          unitCost: 115,
          totalCost: 5750,
        },
        {
          product: prodDoi._id,
          productName: prodDoi.name,
          qtyOrdered: 20,
          qtyReceived: 20,
          unitCost: 125,
          totalCost: 2500,
        },
      ],
      status: 'received',
      totalAmount: 8250,
      notes: 'Urgent weekend beverage and yogurt stock replenishment.',
      createdBy: owner._id,
      orderedAt: pastDate(6, 4),
      receivedAt: pastDate(5, 2),
      createdAt: pastDate(6, 4),
      updatedAt: pastDate(5, 2),
    });

    // Record Stock Movement for PO 1
    await StockMovement.create([
      {
        product: prodAppleJuice._id,
        type: 'purchase',
        qtyChange: 50,
        balanceAfter: prodAppleJuice.stock,
        refId: po1.poNumber,
        reason: `Goods receipt for ${po1.poNumber} (${pranSupplier.name})`,
        user: owner._id,
        createdAt: pastDate(5, 2),
      },
      {
        product: prodDoi._id,
        type: 'purchase',
        qtyChange: 20,
        balanceAfter: prodDoi.stock,
        refId: po1.poNumber,
        reason: `Goods receipt for ${po1.poNumber} (${pranSupplier.name})`,
        user: owner._id,
        createdAt: pastDate(5, 2),
      },
    ]);

    // PO 2: Pending / Ordered
    const po2 = await PurchaseOrder.create({
      poNumber: 'PO-20261107-1002',
      supplier: meghnaSupplier._id,
      items: [
        {
          product: prodOil._id,
          productName: prodOil.name,
          qtyOrdered: 25,
          qtyReceived: 0,
          unitCost: 790,
          totalCost: 19750,
        },
        {
          product: prodAtta._id,
          productName: prodAtta.name,
          qtyOrdered: 30,
          qtyReceived: 0,
          unitCost: 115,
          totalCost: 3450,
        },
      ],
      status: 'ordered',
      totalAmount: 23200,
      notes: 'Monthly staples restock for high-demand soybean oil and atta flour. Awaiting delivery.',
      createdBy: owner._id,
      orderedAt: pastDate(1, 3),
      createdAt: pastDate(1, 3),
    });

    console.log(`✅ Created 2 Purchase Orders:`);
    console.log(`   - ${po1.poNumber}: Status '${po1.status}', Total ৳${po1.totalAmount} (Supplier: ${pranSupplier.name})`);
    console.log(`   - ${po2.poNumber}: Status '${po2.status}', Total ৳${po2.totalAmount} (Supplier: ${meghnaSupplier.name})\n`);

    // 7. Seed 18 Realistic POS Sales + 1 Voided Sale over 14 days
    console.log('[8/8] Generating 18 completed POS sales & 1 voided sale across past 14 days...');

    interface SaleBlueprint {
      daysAgo: number;
      hoursAgo: number;
      salesman: any;
      paymentMethod: PaymentMethod;
      discount: number;
      paidOffset: number; // e.g. +50 for cash change
      items: { sku: string; qty: number }[];
    }

    const saleBlueprints: SaleBlueprint[] = [
      // Day 0 (Today - 3 sales)
      {
        daysAgo: 0,
        hoursAgo: 1,
        salesman: salesman1,
        paymentMethod: 'cash',
        discount: 0,
        paidOffset: 50,
        items: [
          { sku: 'BEV-APL-1L', qty: 2 },
          { sku: 'SNCK-LAYS-50', qty: 3 },
          { sku: 'DAIRY-MILK-1L', qty: 1 },
        ],
      },
      {
        daysAgo: 0,
        hoursAgo: 3,
        salesman: salesman1,
        paymentMethod: 'bkash',
        discount: 10,
        paidOffset: 0,
        items: [
          { sku: 'STAPLE-OIL-5L', qty: 1 },
          { sku: 'STAPLE-RICE-1KG', qty: 2 },
        ],
      },
      {
        daysAgo: 0,
        hoursAgo: 5,
        salesman: salesman2,
        paymentMethod: 'card',
        discount: 0,
        paidOffset: 0,
        items: [
          { sku: 'HH-RIN-1KG', qty: 2 },
          { sku: 'PC-LUX-100', qty: 4 },
          { sku: 'PC-CLP-150', qty: 1 },
        ],
      },

      // Day 1 (Yesterday - 3 sales)
      {
        daysAgo: 1,
        hoursAgo: 2,
        salesman: salesman2,
        paymentMethod: 'cash',
        discount: 5,
        paidOffset: 100,
        items: [
          { sku: 'DAIRY-EGG-12', qty: 2 },
          { sku: 'STAPLE-ATTA-2KG', qty: 1 },
          { sku: 'BEV-WAT-500', qty: 4 },
        ],
      },
      {
        daysAgo: 1,
        hoursAgo: 4,
        salesman: salesman1,
        paymentMethod: 'nagad',
        discount: 0,
        paidOffset: 0,
        items: [
          { sku: 'SNCK-MAG-8PK', qty: 2 },
          { sku: 'SNCK-CAD-60G', qty: 3 },
        ],
      },
      {
        daysAgo: 1,
        hoursAgo: 7,
        salesman: salesman1,
        paymentMethod: 'cash',
        discount: 0,
        paidOffset: 20,
        items: [
          { sku: 'BEV-COKE-500', qty: 4 },
          { sku: 'SNCK-OLY-ENG', qty: 3 },
        ],
      },

      // Day 2 (2 sales)
      {
        daysAgo: 2,
        hoursAgo: 3,
        salesman: salesman2,
        paymentMethod: 'bkash',
        discount: 20,
        paidOffset: 0,
        items: [
          { sku: 'STAPLE-OIL-5L', qty: 2 },
          { sku: 'STAPLE-SALT-1KG', qty: 2 },
        ],
      },
      {
        daysAgo: 2,
        hoursAgo: 6,
        salesman: salesman1,
        paymentMethod: 'cash',
        discount: 0,
        paidOffset: 40,
        items: [
          { sku: 'PC-SUN-375', qty: 1 },
          { sku: 'PC-LB-HW170', qty: 2 },
          { sku: 'HH-VIM-500', qty: 1 },
        ],
      },

      // Day 3 (2 sales)
      {
        daysAgo: 3,
        hoursAgo: 2,
        salesman: salesman1,
        paymentMethod: 'card',
        discount: 0,
        paidOffset: 0,
        items: [
          { sku: 'BEV-TEA-400', qty: 2 },
          { sku: 'DAIRY-MILK-1L', qty: 2 },
          { sku: 'DAIRY-DOI-500', qty: 1 },
        ],
      },
      {
        daysAgo: 3,
        hoursAgo: 5,
        salesman: salesman2,
        paymentMethod: 'cash',
        discount: 10,
        paidOffset: 50,
        items: [
          { sku: 'HH-BASH-TIS', qty: 3 },
          { sku: 'STAPLE-TURM-200', qty: 2 },
        ],
      },

      // Day 4 (2 sales)
      {
        daysAgo: 4,
        hoursAgo: 4,
        salesman: salesman1,
        paymentMethod: 'cash',
        discount: 0,
        paidOffset: 100,
        items: [
          { sku: 'STAPLE-RICE-1KG', qty: 5 },
          { sku: 'STAPLE-DAL-1KG', qty: 2 },
        ],
      },
      {
        daysAgo: 4,
        hoursAgo: 8,
        salesman: salesman2,
        paymentMethod: 'nagad',
        discount: 0,
        paidOffset: 0,
        items: [
          { sku: 'BEV-APL-1L', qty: 3 },
          { sku: 'BEV-WAT-500', qty: 6 },
        ],
      },

      // Day 5 (1 sale)
      {
        daysAgo: 5,
        hoursAgo: 3,
        salesman: salesman1,
        paymentMethod: 'bkash',
        discount: 15,
        paidOffset: 0,
        items: [
          { sku: 'STAPLE-OIL-5L', qty: 1 },
          { sku: 'DAIRY-EGG-12', qty: 2 },
          { sku: 'SNCK-LAYS-50', qty: 2 },
        ],
      },

      // Day 6 (1 sale)
      {
        daysAgo: 6,
        hoursAgo: 5,
        salesman: salesman2,
        paymentMethod: 'cash',
        discount: 0,
        paidOffset: 60,
        items: [
          { sku: 'HH-RIN-1KG', qty: 1 },
          { sku: 'HH-VIM-500', qty: 2 },
          { sku: 'PC-LUX-100', qty: 2 },
        ],
      },

      // Day 7 (2 sales)
      {
        daysAgo: 7,
        hoursAgo: 2,
        salesman: salesman1,
        paymentMethod: 'cash',
        discount: 0,
        paidOffset: 200,
        items: [
          { sku: 'STAPLE-RICE-1KG', qty: 4 },
          { sku: 'STAPLE-OIL-5L', qty: 1 },
          { sku: 'STAPLE-SALT-1KG', qty: 1 },
        ],
      },
      {
        daysAgo: 7,
        hoursAgo: 6,
        salesman: salesman2,
        paymentMethod: 'card',
        discount: 0,
        paidOffset: 0,
        items: [
          { sku: 'PC-SUN-375', qty: 1 },
          { sku: 'PC-CLP-150', qty: 2 },
          { sku: 'BEV-TEA-400', qty: 1 },
        ],
      },

      // Day 9 (1 sale)
      {
        daysAgo: 9,
        hoursAgo: 4,
        salesman: salesman1,
        paymentMethod: 'bkash',
        discount: 0,
        paidOffset: 0,
        items: [
          { sku: 'DAIRY-MILK-1L', qty: 3 },
          { sku: 'DAIRY-EGG-12', qty: 1 },
          { sku: 'SNCK-OLY-ENG', qty: 4 },
        ],
      },

      // Day 11 (1 sale)
      {
        daysAgo: 11,
        hoursAgo: 5,
        salesman: salesman2,
        paymentMethod: 'cash',
        discount: 10,
        paidOffset: 100,
        items: [
          { sku: 'SNCK-MAG-8PK', qty: 3 },
          { sku: 'BEV-COKE-500', qty: 5 },
          { sku: 'BEV-WAT-500', qty: 5 },
        ],
      },
    ];

    let invoiceCounter = 5001;
    let totalRevenueSum = 0;
    let totalGrossProfitSum = 0;

    for (const b of saleBlueprints) {
      const saleDate = pastDate(b.daysAgo, b.hoursAgo, Math.floor(Math.random() * 50));
      const dateStr = saleDate.toISOString().slice(0, 10).replace(/-/g, '');
      const invoiceNo = `INV-${dateStr}-${invoiceCounter++}`;

      let subtotal = 0;
      let totalCost = 0;
      const saleItems: any[] = [];

      for (const itemRef of b.items) {
        const prod = productMap.get(itemRef.sku);
        if (!prod) continue;

        const lineSubtotal = prod.sellingPrice * itemRef.qty;
        subtotal += lineSubtotal;
        totalCost += prod.purchasePrice * itemRef.qty;

        saleItems.push({
          product: prod._id,
          name: prod.name,
          sku: prod.sku,
          unit: prod.unit,
          qty: itemRef.qty,
          unitPrice: prod.sellingPrice,
          unitCost: prod.purchasePrice,
          subtotal: lineSubtotal,
        });
      }

      const total = Math.max(0, subtotal - b.discount);
      const paidAmount = b.paymentMethod === 'cash' ? total + b.paidOffset : total;
      const changeAmount = b.paymentMethod === 'cash' ? b.paidOffset : 0;

      const sale = await Sale.create({
        invoiceNo,
        salesman: b.salesman._id,
        items: saleItems,
        subtotal,
        discount: b.discount,
        total,
        paymentMethod: b.paymentMethod,
        paidAmount,
        changeAmount,
        status: 'completed',
        createdAt: saleDate,
        updatedAt: saleDate,
      });

      totalRevenueSum += total;
      totalGrossProfitSum += total - totalCost;

      // Add Stock Movement for each item in the sale
      for (const item of saleItems) {
        await StockMovement.create({
          product: item.product,
          type: 'sale',
          qtyChange: -item.qty,
          balanceAfter: Math.max(0, 50 - item.qty),
          refId: invoiceNo,
          reason: `POS Counter Bill ${invoiceNo}`,
          user: b.salesman._id,
          createdAt: saleDate,
        });
      }
    }

    // 1 Voided Sale (Day 3)
    const voidSaleDate = pastDate(3, 4, 15);
    const voidDateStr = voidSaleDate.toISOString().slice(0, 10).replace(/-/g, '');
    const voidInvoiceNo = `INV-${voidDateStr}-9901`;

    const prodAarongButter = productMap.get('DAIRY-BTR-200');
    const prodCoke = productMap.get('BEV-COKE-500');

    const voidSale = await Sale.create({
      invoiceNo: voidInvoiceNo,
      salesman: salesman1._id,
      items: [
        {
          product: prodAarongButter._id,
          name: prodAarongButter.name,
          sku: prodAarongButter.sku,
          unit: prodAarongButter.unit,
          qty: 2,
          unitPrice: prodAarongButter.sellingPrice,
          unitCost: prodAarongButter.purchasePrice,
          subtotal: prodAarongButter.sellingPrice * 2,
        },
        {
          product: prodCoke._id,
          name: prodCoke.name,
          sku: prodCoke.sku,
          unit: prodCoke.unit,
          qty: 4,
          unitPrice: prodCoke.sellingPrice,
          unitCost: prodCoke.purchasePrice,
          subtotal: prodCoke.sellingPrice * 4,
        },
      ],
      subtotal: prodAarongButter.sellingPrice * 2 + prodCoke.sellingPrice * 4,
      discount: 0,
      total: prodAarongButter.sellingPrice * 2 + prodCoke.sellingPrice * 4,
      paymentMethod: 'cash',
      paidAmount: 700,
      changeAmount: 0,
      status: 'voided',
      voidReason: 'Customer mistakenly left wallet in vehicle; transaction cancelled before checkout completion.',
      voidedAt: pastDate(3, 3, 45),
      voidedBy: owner._id,
      createdAt: voidSaleDate,
      updatedAt: pastDate(3, 3, 45),
    });

    // Stock Movement for voided sale (Restoration)
    await StockMovement.create({
      product: prodAarongButter._id,
      type: 'void',
      qtyChange: 2,
      balanceAfter: prodAarongButter.stock,
      refId: voidInvoiceNo,
      reason: `Sale ${voidInvoiceNo} voided: Customer left wallet in vehicle. Restored stock.`,
      user: owner._id,
      createdAt: pastDate(3, 3, 45),
    });

    console.log(`✅ Seeded 18 completed sales (Total Revenue: ৳${totalRevenueSum.toFixed(2)}, Est. Profit: ৳${totalGrossProfitSum.toFixed(2)})`);
    console.log(`✅ Seeded 1 voided sale (${voidInvoiceNo}) with stock restoration record.\n`);

    // 8. Seed Audit Logs
    console.log('[*] Inserting system audit trail records...');
    const auditLogs = [
      {
        user: owner._id,
        action: 'PRICE_CHANGE',
        entity: 'Product',
        entityId: prodAppleJuice._id.toString(),
        before: { sellingPrice: 150 },
        after: { sellingPrice: 160 },
        details: 'Retail price adjusted to ৳160 due to supplier price increase.',
        createdAt: pastDate(7, 5),
      },
      {
        user: owner._id,
        action: 'STOCK_ADJUSTMENT',
        entity: 'Product',
        entityId: productMap.get('BEV-WAT-500')._id.toString(),
        before: { stock: 110 },
        after: { stock: 120 },
        details: 'Inventory physical recount adjustment (+10 pcs extra stock reconciled).',
        createdAt: pastDate(6, 6),
      },
      {
        user: owner._id,
        action: 'PURCHASE_RECEIVED',
        entity: 'PurchaseOrder',
        entityId: po1._id.toString(),
        details: `Goods receipt fulfilled for ${po1.poNumber} (${pranSupplier.name}) - 70 items received into live inventory.`,
        createdAt: pastDate(5, 2),
      },
      {
        user: owner._id,
        action: 'SALE_VOIDED',
        entity: 'Sale',
        entityId: voidSale._id.toString(),
        details: `Invoice ${voidSale.invoiceNo} voided by Owner: ${voidSale.voidReason}`,
        createdAt: pastDate(3, 3, 45),
      },
      {
        user: owner._id,
        action: 'STAFF_STATUS_CHANGE',
        entity: 'User',
        entityId: salesman1._id.toString(),
        before: { isActive: false },
        after: { isActive: true },
        details: 'Salesman Rafiqul Islam account activated after POS onboarding orientation.',
        createdAt: pastDate(14, 8),
      },
    ];

    await AuditLog.insertMany(auditLogs);
    console.log(`✅ Inserted ${auditLogs.length} audit log entries.\n`);

    console.log('======================================================');
    console.log('🎉 SEEDING COMPLETED SUCCESSFULLY!');
    console.log('======================================================');
    console.log('Store Credentials for Testing:');
    console.log('------------------------------------------------------');
    console.log('👑 OWNER ACCOUNT:');
    console.log('   Email:    owner@shopsphere.com');
    console.log('   Password: owner123456');
    console.log('   Access:   Full Dashboard, Profit/Loss, Restock, Inventory, Staff\n');
    console.log('👨‍💼 SALESMAN 1 (Day Shift):');
    console.log('   Email:    salesman1@shopsphere.com');
    console.log('   Password: salesman123456');
    console.log('   Access:   POS Counter Billing, Today Receipts, Product Catalog (Cost Hidden)\n');
    console.log('👨‍💼 SALESMAN 2 (Evening Shift):');
    console.log('   Email:    salesman2@shopsphere.com');
    console.log('   Password: salesman123456');
    console.log('   Access:   POS Counter Billing, Today Receipts, Product Catalog (Cost Hidden)');
    console.log('======================================================\n');
  } catch (error: any) {
    console.error('❌ Seeding failed with error:', error);
    throw error;
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
      console.log('[Database] MongoDB connection closed.');
    }
  }
}

// Auto-run if executed directly via CLI
if (require.main === module || process.argv[1]?.includes('seed.ts')) {
  runSeeder()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

