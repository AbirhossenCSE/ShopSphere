import { z } from 'zod';

export const createProductReturnSchema = z.object({
  returnType: z.enum(['customer_return', 'supplier_return'], {
    required_error: 'Return type is required',
  }),
  productId: z
    .string({ required_error: 'Product ID is required' })
    .regex(/^[0-9a-fA-F]{24}$/, 'Invalid Product ID format'),
  quantity: z
    .number({ required_error: 'Quantity is required' })
    .min(0.001, 'Quantity must be greater than 0'),
  unitPrice: z.number().min(0).optional(),
  totalAmount: z.number().min(0).optional(),
  invoiceNo: z.string().trim().optional(),
  customerPhone: z.string().trim().optional(),
  supplierId: z
    .string()
    .regex(/^[0-9a-fA-F]{24}$/, 'Invalid Supplier ID format')
    .optional(),
  supplierName: z.string().trim().optional(),
  batchNo: z.string().trim().optional(),
  expiryDate: z.string().optional(),
  reason: z
    .string({ required_error: 'Reason is required' })
    .trim()
    .min(2, 'Reason must be at least 2 characters'),
  condition: z.enum(['resellable', 'damaged', 'expired']).optional().default('resellable'),
  restockToInventory: z.boolean().optional().default(true),
});

