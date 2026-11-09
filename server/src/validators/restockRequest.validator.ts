import { z } from 'zod';

export const createRestockRequestSchema = z.object({
  productId: z.string({ required_error: 'Product ID is required' }).min(1),
  requestedQty: z
    .number({ required_error: 'Requested quantity is required' })
    .min(1, 'Requested quantity must be at least 1'),
  priority: z.enum(['normal', 'urgent']).optional().default('normal'),
  reason: z.string().trim().optional(),
});

export const reviewRestockRequestSchema = z.object({
  status: z.enum(['approved', 'rejected'], {
    required_error: 'Review status must be either approved or rejected',
  }),
  ownerNotes: z.string().trim().optional(),
});

export const fulfillRestockRequestSchema = z.object({
  receivedQty: z
    .number({ required_error: 'Received quantity is required' })
    .min(0.01, 'Received quantity must be greater than 0'),
  unitCost: z.number().min(0).optional(),
  notes: z.string().trim().optional(),
  batchNo: z.string().trim().optional(),
  mfgDate: z.string().trim().optional(),
  expDate: z.string().trim().optional(),
});

