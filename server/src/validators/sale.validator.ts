import { z } from 'zod';

const saleItemInputSchema = z.object({
  productId: z
    .string({ required_error: 'Product ID is required' })
    .regex(/^[0-9a-fA-F]{24}$/, 'Invalid Product ID format'),
  qty: z
    .number({ required_error: 'Quantity is required' })
    .min(0.001, 'Quantity must be greater than 0'),
});

export const createSaleSchema = z.object({
  items: z
    .array(saleItemInputSchema)
    .min(1, 'Sale must include at least one product item'),
  customerId: z
    .string()
    .regex(/^[0-9a-fA-F]{24}$/, 'Invalid Customer ID format')
    .optional()
    .or(z.literal('')),
  customerPhone: z
    .string()
    .trim()
    .max(20, 'Customer phone cannot exceed 20 characters')
    .optional()
    .or(z.literal('')),
  customerName: z
    .string()
    .trim()
    .max(100, 'Customer name cannot exceed 100 characters')
    .optional()
    .or(z.literal('')),
  discount: z
    .number()
    .min(0, 'Discount cannot be negative')
    .optional()
    .default(0),
  discountType: z
    .enum(['flat', 'percent'])
    .optional()
    .default('flat'),
  discountValue: z
    .number()
    .min(0, 'Discount value cannot be negative')
    .optional()
    .default(0),
  pointsRedeemed: z
    .number()
    .min(0, 'Points redeemed cannot be negative')
    .optional()
    .default(0),
  paymentMethod: z
    .enum(['cash', 'card', 'bkash', 'nagad'], {
      required_error: 'Payment method is required',
    })
    .default('cash'),
  paidAmount: z
    .number({ required_error: 'Paid amount is required' })
    .min(0, 'Paid amount cannot be negative'),
});

export const voidSaleSchema = z.object({
  reason: z
    .string({ required_error: 'Void reason is mandatory' })
    .trim()
    .min(3, 'Void reason must be at least 3 characters long')
    .max(255, 'Void reason cannot exceed 255 characters'),
});

export const processSaleReturnSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z
          .string({ required_error: 'Product ID is required' })
          .regex(/^[0-9a-fA-F]{24}$/, 'Invalid Product ID format'),
        quantity: z
          .number({ required_error: 'Return quantity is required' })
          .min(0.001, 'Return quantity must be greater than 0'),
        reason: z.string().optional(),
        condition: z.enum(['resellable', 'damaged', 'expired']).optional().default('resellable'),
        restockToInventory: z.boolean().optional().default(true),
      })
    )
    .min(1, 'At least one item must be selected for return'),
  reason: z
    .string({ required_error: 'Return reason is required' })
    .trim()
    .min(2, 'Return reason must be at least 2 characters long'),
  refundMethod: z.enum(['cash', 'card', 'bkash', 'nagad']).optional(),
});

