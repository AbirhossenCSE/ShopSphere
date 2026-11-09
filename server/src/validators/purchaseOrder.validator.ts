import { z } from 'zod';

const poItemSchema = z.object({
  productId: z
    .string({ required_error: 'Product ID is required' })
    .regex(/^[0-9a-fA-F]{24}$/, 'Invalid Product ID format'),
  qtyOrdered: z
    .number({ required_error: 'Quantity ordered is required' })
    .min(0.01, 'Quantity must be greater than 0'),
  unitCost: z
    .number({ required_error: 'Unit cost is required' })
    .min(0, 'Unit cost cannot be negative'),
});

export const createPurchaseOrderSchema = z.object({
  supplierId: z
    .string({ required_error: 'Supplier ID is required' })
    .regex(/^[0-9a-fA-F]{24}$/, 'Invalid Supplier ID format'),
  items: z
    .array(poItemSchema)
    .min(1, 'Purchase order must have at least one product item'),
  status: z.enum(['draft', 'ordered']).default('ordered'),
  notes: z.string().trim().optional(),
});

const receiveItemSchema = z.object({
  productId: z
    .string({ required_error: 'Product ID is required' })
    .regex(/^[0-9a-fA-F]{24}$/, 'Invalid Product ID format'),
  qtyReceived: z
    .number({ required_error: 'Quantity received is required' })
    .min(0.01, 'Quantity received must be greater than 0'),
  newUnitCost: z.number().min(0).optional(),
  batchNo: z.string().trim().optional(),
  mfgDate: z.string().trim().optional(),
  expDate: z.string().trim().optional(),
});

export const receivePurchaseOrderSchema = z.object({
  items: z
    .array(receiveItemSchema)
    .min(1, 'At least one received item is required'),
});

export const updatePoStatusSchema = z.object({
  status: z.enum(['ordered', 'cancelled']),
});
