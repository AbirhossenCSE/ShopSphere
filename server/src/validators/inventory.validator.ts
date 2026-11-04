import { z } from 'zod';

export const manualAdjustmentSchema = z.object({
  productId: z
    .string({ required_error: 'Product ID is required' })
    .regex(/^[0-9a-fA-F]{24}$/, 'Invalid Product ID format'),
  qtyChange: z
    .number({ required_error: 'Quantity change is required' })
    .refine((val) => val !== 0, 'Quantity change cannot be 0'),
  reason: z
    .string({ required_error: 'Reason for manual adjustment is mandatory' })
    .trim()
    .min(3, 'Reason must be at least 3 characters long (e.g. "expired", "damaged in storage", "audit correction")'),
});

export const stockMovementQuerySchema = z.object({
  productId: z.string().regex(/^[0-9a-fA-F]{24}$/).optional(),
  type: z.enum(['sale', 'purchase', 'adjustment', 'void']).optional(),
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20),
});

