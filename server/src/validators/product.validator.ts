import { z } from 'zod';

const unitEnum = z.enum(['pcs', 'kg', 'litre', 'packet', 'gm', 'box']);

export const createProductSchema = z.object({
  name: z
    .string({ required_error: 'Product name is required' })
    .trim()
    .min(2, 'Product name must be at least 2 characters long'),
  sku: z
    .string({ required_error: 'SKU or Barcode is required' })
    .trim()
    .min(1, 'SKU/Barcode cannot be empty')
    .toUpperCase(),
  brand: z.string().trim().optional(),
  category: z
    .string({ required_error: 'Category ID is required' })
    .regex(/^[0-9a-fA-F]{24}$/, 'Invalid Category ID format'),
  unit: unitEnum.default('pcs'),
  purchasePrice: z
    .number({ required_error: 'Purchase price is required' })
    .min(0, 'Purchase price cannot be negative'),
  sellingPrice: z
    .number({ required_error: 'Selling price is required' })
    .min(0, 'Selling price cannot be negative'),
  stock: z
    .number({ required_error: 'Initial stock is required' })
    .min(0, 'Stock cannot be negative')
    .default(0),
  minStock: z
    .number()
    .min(0, 'Minimum stock cannot be negative')
    .default(5),
  batchNo: z.string().trim().optional(),
  mfgDate: z.string().trim().optional(),
  expDate: z.string().trim().optional(),
  shelfLocation: z.string().trim().optional(),
  description: z.string().trim().optional(),
  isClearance: z.boolean().optional(),
  clearanceDiscountPercent: z.number().min(0).max(100).optional(),
  clearancePrice: z.number().min(0).optional(),
  clearanceReason: z.string().trim().optional(),
});

export const updateProductSchema = z.object({
  name: z.string().trim().min(2).optional(),
  sku: z.string().trim().min(1).toUpperCase().optional(),
  brand: z.string().trim().optional(),
  category: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid Category ID format').optional(),
  unit: unitEnum.optional(),
  purchasePrice: z.number().min(0).optional(),
  sellingPrice: z.number().min(0).optional(),
  stock: z.number().min(0).optional(),
  minStock: z.number().min(0).optional(),
  batchNo: z.string().trim().optional(),
  mfgDate: z.string().trim().optional(),
  expDate: z.string().trim().optional(),
  shelfLocation: z.string().trim().optional(),
  description: z.string().trim().optional(),
  isClearance: z.boolean().optional(),
  clearanceDiscountPercent: z.number().min(0).max(100).optional(),
  clearancePrice: z.number().min(0).optional(),
  clearanceReason: z.string().trim().optional(),
  isActive: z.boolean().optional(),
});

export const setClearanceSchema = z.object({
  isClearance: z.boolean(),
  clearanceDiscountPercent: z.number().min(0).max(100).optional(),
  clearancePrice: z.number().min(0).optional(),
  clearanceReason: z.string().trim().optional(),
});

